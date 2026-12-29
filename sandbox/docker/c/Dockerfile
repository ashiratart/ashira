FROM debian:bookworm-slim

RUN apt-get update && \
    apt-get install -y --no-install-recommends gcc libc6-dev && \
    rm -rf /var/lib/apt/lists/*

COPY run.sh /usr/local/bin/run
RUN chmod 755 /usr/local/bin/run

USER 65534:65534
ENTRYPOINT ["/usr/local/bin/run"]
