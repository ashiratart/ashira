FROM python:3.12-alpine

RUN apk add --no-cache docker-cli

COPY api.py /app/api.py
WORKDIR /app

EXPOSE 8080
CMD ["python", "api.py"]
