#!/bin/sh
# Run with Terser 5.44.1 on PATH from the site root. The host has a 64 MiB ceiling.
set -eu
test "$(terser --version)" = "terser 5.44.1"
terser scripts/student/source.js --mangle --output studio/workbench/synthesis-student.js
