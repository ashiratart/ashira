#!/bin/sh
set -e
gcc -std=c11 -O2 -Wall -Wextra -pedantic \
  -o /work/program /src/main.c
exec /work/program
