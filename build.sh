#!/bin/bash
# Build the signed APK without the Android SDK (dl.google.com is not reachable from the build machines).
# usage: KEYSTORE_PASS=... ./build.sh [out.apk] [versionCode] [versionName]
#        (defaults: CA-Inter-Daily.apk and the numbers in VERSION)
# Key: $KEYSTORE (default /mnt/project-files/ca-inter-app/signing/cainter.p12); password: $KEYSTORE_PASS.
# The key and its password never go into this repository.
# Rules kept from the APFC kit: no anonymous classes or lambdas in src/ (dx cannot dex them); bump SHELL in
# Updater.java whenever anything outside content/ changes (Java, the manifest in tools_src/mkapk.py, res/).
set -euo pipefail
cd "$(dirname "$0")"
read -r FVC FVN < VERSION; OUT=${1:-CA-Inter-Daily.apk}; VC=${2:-$FVC}; VN=${3:-$FVN}
KEYSTORE=${KEYSTORE:-/mnt/project-files/ca-inter-app/signing/cainter.p12}
[ -f "$KEYSTORE" ] || { echo "NO KEY at $KEYSTORE"; exit 1; }
: "${KEYSTORE_PASS:?set KEYSTORE_PASS}"
[ -f assets/index.html ] || { echo "run ./make_app.sh first"; exit 1; }
tools_src/fetch-tools.sh
AJ=tools/android-all-34.jar
rm -rf build && mkdir -p build/classes build/assets
cp -a assets/. build/assets/
if ! javac --release 8 -nowarn -Xlint:-options -cp $AJ -d build/classes src/in/anand/cainter/*.java > build/javac.log 2>&1; then
  grep -v '_JAVA_OPTIONS\|JAVA_TOOL' build/javac.log; echo "JAVAC FAILED"; exit 1; fi
java -cp tools/dx.jar com.android.dx.command.Main --dex --min-sdk-version=24 --output=build/classes.dex build/classes 2>&1 | grep -v '_JAVA_OPTIONS\|JAVA_TOOL' || true
test -s build/classes.dex
python3 tools_src/mkapk.py build/unsigned.apk build/classes.dex res/icon.png build/assets "$VC" "$VN" >/dev/null
javac -nowarn -cp tools/apksig.jar -d build tools_src/Sign.java 2>&1 | grep -v '_JAVA_OPTIONS\|JAVA_TOOL' || true
java --add-exports java.base/sun.security.x509=ALL-UNNAMED -cp tools/apksig.jar:build Sign \
  build/unsigned.apk "$OUT" "$KEYSTORE" "$KEYSTORE_PASS" 2>&1 | grep -v '_JAVA_OPTIONS\|JAVA_TOOL' | tee build/sign.log
grep -q "verified=true" build/sign.log && ! grep -q '^ERR' build/sign.log && echo "VERIFIED $OUT (versionCode $VC, $VN)"
