#!/usr/bin/env python3
import json
import os
import re
import select
import subprocess
import tempfile
import threading
import time
import uuid
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HOST = os.getenv("SANDBOX_HOST", "127.0.0.1")
PORT = int(os.getenv("SANDBOX_PORT", "8080"))
MAX_LINES = int(os.getenv("SANDBOX_MAX_LINES", "10"))
MAX_BYTES = int(os.getenv("SANDBOX_MAX_BYTES", "8192"))
MAX_OUTPUT = int(os.getenv("SANDBOX_MAX_OUTPUT", "65536"))
TIMEOUT = int(os.getenv("SANDBOX_TIMEOUT", "5"))
TMP_ROOT = os.getenv("SANDBOX_TMP_ROOT")
RATE_LIMIT = int(os.getenv("SANDBOX_RATE_LIMIT", "10"))
RATE_WINDOW = int(os.getenv("SANDBOX_RATE_WINDOW", "60"))
ALLOWED_ORIGIN = os.getenv("SANDBOX_ALLOWED_ORIGIN", "")

LANGUAGES = {
    "php": ("ashira-sandbox/php:latest", "main.php"),
    "c": ("ashira-sandbox/c:latest", "main.c"),
    "cpp": ("ashira-sandbox/cpp:latest", "main.cpp"),
    "fortran": ("ashira-sandbox/fortran:latest", "main.f90"),
}

semaphore = threading.Semaphore(2)
rate_buckets = {}
rate_lock = threading.Lock()


def validate_request(payload):
    language = payload.get("language")
    code = payload.get("code")

    if language not in LANGUAGES:
        raise ValueError("Linguagem não suportada.")
    if not isinstance(code, str):
        raise ValueError("Código inválido.")
    if "\x00" in code:
        raise ValueError("Código contém byte inválido.")
    if len(code.encode("utf-8")) > MAX_BYTES:
        raise ValueError(f"Código maior que {MAX_BYTES} bytes.")

    lines = [line for line in code.splitlines() if line.strip()]
    if len(lines) > MAX_LINES:
        raise ValueError(f"O limite é de {MAX_LINES} linhas não vazias.")
    if not lines:
        raise ValueError("Envie algum código.")
    if language in ("c", "cpp"):
        includes = re.findall(r"^\s*#\s*include\s*[<\"]([^>\"]+)[>\"]", code, re.MULTILINE)
        if any("/" in include or "\\" in include for include in includes):
            raise ValueError("Inclua apenas headers nativos da linguagem.")

    return language, code


def allowed_rate(client):
    now = time.monotonic()
    with rate_lock:
        bucket = rate_buckets.setdefault(client, deque())
        while bucket and now - bucket[0] > RATE_WINDOW:
            bucket.popleft()
        if len(bucket) >= RATE_LIMIT:
            return False
        bucket.append(now)
        return True


def execute(language, code):
    image, filename = LANGUAGES[language]
    container_name = f"ashira-sandbox-{uuid.uuid4().hex}"

    with tempfile.TemporaryDirectory(prefix="ashira-sandbox-", dir=TMP_ROOT) as directory:
        source = Path(directory)
        source.chmod(0o755)
        (source / filename).write_text(code, encoding="utf-8")
        (source / filename).chmod(0o644)

        command = [
            "docker", "run", "--rm",
            "--name", container_name,
            "--init",
            "--network=none",
            "--read-only",
            "--workdir", "/work",
            "--tmpfs", "/work:rw,nosuid,nodev,exec,size=16m,mode=1777",
            "--cap-drop=ALL",
            "--security-opt=no-new-privileges",
            "--pids-limit=64",
            "--memory=128m",
            "--memory-swap=128m",
            "--cpus=0.50",
            "--ulimit", "nofile=64:64",
            "--ulimit", "fsize=1048576:1048576",
            "--user", "65534:65534",
            "--mount", f"type=bind,src={directory},dst=/src,ro",
            image,
        ]

        process = None
        try:
            process = subprocess.Popen(
                command,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
            )
            output = bytearray()
            exceeded = False
            started = time.monotonic()

            while process.poll() is None:
                remaining = TIMEOUT - (time.monotonic() - started)
                if remaining <= 0:
                    raise subprocess.TimeoutExpired(command, TIMEOUT)
                readable, _, _ = select.select([process.stdout], [], [], min(remaining, 0.1))
                if readable:
                    chunk = os.read(process.stdout.fileno(), 8192)
                    if not chunk:
                        break
                    if len(output) + len(chunk) > MAX_OUTPUT:
                        exceeded = True
                        output.extend(chunk[:MAX_OUTPUT - len(output)])
                        break
                    output.extend(chunk)

            # lê o que sobrou no pipe depois que o processo terminou
            if not exceeded:
                rest = process.stdout.read(MAX_OUTPUT - len(output) + 1) or b""
                exceeded = len(output) + len(rest) > MAX_OUTPUT
                output.extend(rest[:MAX_OUTPUT - len(output)])

            process.wait(timeout=1)
            if exceeded:
                raise RuntimeError("Saída maior que o limite permitido.")
            return output.decode("utf-8", "replace")
        except subprocess.TimeoutExpired:
            subprocess.run(
                ["docker", "stop", "--time", "1", container_name],
                capture_output=True,
                timeout=3,
                check=False,
            )
            raise TimeoutError("Tempo limite excedido.")
        except FileNotFoundError:
            raise RuntimeError("Docker não está disponível no servidor.")
        finally:
            if process is not None and process.poll() is None:
                process.kill()
                process.wait(timeout=1)
            subprocess.run(
                ["docker", "stop", "--time", "1", container_name],
                capture_output=True,
                timeout=3,
                check=False,
            )


class Handler(BaseHTTPRequestHandler):
    server_version = "AshiraSandbox/1.0"

    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        if ALLOWED_ORIGIN:
            self.send_header("Access-Control-Allow-Origin", ALLOWED_ORIGIN)
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_json(200, {})

    def do_GET(self):
        if self.path == "/api/health":
            self.send_json(200, {"status": "ok"})
            return
        self.send_json(404, {"error": "Rota não encontrada."})

    def do_POST(self):
        if self.path != "/api/execute":
            self.send_json(404, {"error": "Rota não encontrada."})
            return

        client = self.client_address[0]
        if not allowed_rate(client):
            self.send_json(429, {"error": "Muitas execuções. Aguarde um momento."})
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            if content_length > MAX_BYTES + 1024:
                raise ValueError("Requisição grande demais.")
            payload = json.loads(self.rfile.read(content_length))
            language, code = validate_request(payload)
        except (ValueError, json.JSONDecodeError) as error:
            self.send_json(400, {"error": str(error)})
            return

        if not semaphore.acquire(timeout=TIMEOUT):
            self.send_json(503, {"error": "Serviço ocupado. Tente novamente."})
            return

        try:
            output = execute(language, code)
            self.send_json(200, {"output": output})
        except TimeoutError as error:
            self.send_json(408, {"error": str(error)})
        except RuntimeError as error:
            self.send_json(503, {"error": str(error)})
        except Exception:
            self.send_json(500, {"error": "Falha ao executar o código."})
        finally:
            semaphore.release()

    def log_message(self, format_string, *args):
        print(f"{self.address_string()} - {format_string % args}", flush=True)


if __name__ == "__main__":
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
