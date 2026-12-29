#!/bin/sh
set -e
g++ -std=c++17 -O2 -Wall -Wextra -pedantic \
  -o /work/program /src/main.cpp
exec /work/program
