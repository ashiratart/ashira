#!/bin/sh
set -e
gfortran -std=f2018 -O2 -Wall -Wextra \
  -o /work/program /src/main.f90
exec /work/program
