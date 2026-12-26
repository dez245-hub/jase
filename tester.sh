#!/usr/bin/env bash
# Teste le texte (node) et la boucle de dictée (Java, avec un faux Android).
set -euo pipefail; cd "$(dirname "$0")"
node tests/texte.test.js
rm -rf build/tests; mkdir -p build/tests
javac -nowarn -encoding UTF-8 -d build/tests $(find tests/faux -name '*.java') src/ca/atelierdez/jase/Dictee.java tests/TestDictee.java
java -cp build/tests TestDictee
