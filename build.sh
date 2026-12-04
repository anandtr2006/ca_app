#!/bin/bash
# Build a signed APK:  KEYSTORE=/path/cainter.p12 KEYSTORE_PASS=... ./build.sh <versionCode> <versionName>
# Needs: JDK 17+, Python 3, curl. Output: out/CA-Inter-Prep-<versionName>.apk
set -e
cd "$(dirname "$0")"
VC=${1:?versionCode}; VN=${2:?versionName}
: "${KEYSTORE:?set KEYSTORE to the .p12 signing key}"; : "${KEYSTORE_PASS:?set KEYSTORE_PASS}"
scripts/fetch-tools.sh >/dev/null
rm -rf out && mkdir -p out/classes
javac --release 8 -nowarn -cp tools/android.jar -d out/classes $(find app/src -name '*.java')
java -cp tools/dx.jar com.android.dx.command.Main --dex --min-sdk-version=24 --output=out/classes.dex out/classes
python3 scripts/mkapk.py out/unsigned.apk out/classes.dex app/icon.png app/assets "$VC" "$VN"
javac -nowarn -cp tools/apksig.jar -d out scripts/Sign.java
java --add-exports java.base/sun.security.x509=ALL-UNNAMED -cp tools/apksig.jar:out Sign \
  out/unsigned.apk "out/CA-Inter-Prep-$VN.apk" "$KEYSTORE" "$KEYSTORE_PASS"
echo "Built out/CA-Inter-Prep-$VN.apk"
