#!/usr/bin/env sh
set -eu

docker build -t ashira-sandbox/php:latest docker/php
docker build -t ashira-sandbox/c:latest docker/c
docker build -t ashira-sandbox/cpp:latest docker/cpp
docker build -t ashira-sandbox/fortran:latest docker/fortran
