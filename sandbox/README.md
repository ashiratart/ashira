# Sandbox de execução

Executa PHP, C, C++ e Fortran em containers descartáveis. O limite padrão é
de 10 linhas não vazias e 8 KB por envio.

## Aplicação inteira

Na pasta `sandbox`:

```sh
docker compose up --build
```

Acesse `http://localhost:8081`. O Compose constrói as imagens dos compiladores,
serve o site pelo Nginx e encaminha `/api/` para a API.

Para iniciar em segundo plano:

```sh
docker compose up --build -d
```

## Build

```sh
cd sandbox
./build-images.sh
SANDBOX_ALLOWED_ORIGIN=https://seu-dominio.example python3 api.py
```

Cada execução usa `--network=none`, root filesystem somente leitura,
`--read-only`, limites de CPU/memória/processos, usuário não privilegiado e
temporário em `/tmp`.

Não monte o socket do Docker em um serviço público. Este backend deve rodar
em uma VM ou host dedicado, preferencialmente com Docker rootless, atrás de
um proxy HTTPS e autenticação/rate limit no proxy. Quem obtém acesso ao Docker
socket ou à API pode escapar do isolamento.
