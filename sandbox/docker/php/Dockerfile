FROM php:8.3-cli-alpine

COPY run.sh /usr/local/bin/run
RUN chmod 755 /usr/local/bin/run

USER 65534:65534
ENTRYPOINT ["/usr/local/bin/run"]
