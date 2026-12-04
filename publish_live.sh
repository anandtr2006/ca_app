#!/bin/bash
# UPDATE BUTTON RULE: publish the build the phone's "Check for updates" reads.
# Force-pushes ONE commit to the branch "live" of this repo holding version.json, index.html and CA-Inter-Daily.apk.
# The repo is public, so the app reads them from raw.githubusercontent.com without a token. main is untouched.
# usage: bash publish_live.sh [apk]     (default CA-Inter-Daily.apk, built by build.sh for the VERSION now in the file)
set -euo pipefail
cd "$(dirname "$0")"
read -r VC VN < VERSION
SHELL_N=$(grep -oP 'static final int SHELL = \K[0-9]+' src/in/anand/cainter/Updater.java)
APK=${1:-CA-Inter-Daily.apk}
test -f assets/index.html || { echo "PUBLISH: no assets/index.html - run make_app.sh first"; exit 1; }
test -f "$APK" || { echo "PUBLISH: no $APK - run build.sh first"; exit 1; }
grep -q "v$VN" assets/index.html || { echo "PUBLISH: assets/index.html does not carry v$VN - run make_app.sh"; exit 1; }
unzip -p "$APK" assets/index.html | grep -c "v$VN" >/dev/null || { echo "PUBLISH: $APK is not the v$VN build - run build.sh"; exit 1; }
URL=$(git remote get-url origin)
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
cp "$APK" "$W/CA-Inter-Daily.apk"; cp assets/index.html "$W/"
printf '{"vc":%s,"vn":"%s","shell":%s,"built":"%s"}\n' "$VC" "$VN" "$SHELL_N" "$(TZ=Asia/Kolkata date '+%d-%m-%Y %H:%M')" > "$W/version.json"
cd "$W"
git init -q && git checkout -q -b live
git -c user.name="CA build" -c user.email="ca@build" add -A
git -c user.name="CA build" -c user.email="ca@build" commit -qm "live $VN (versionCode $VC, shell $SHELL_N)"
git push -q --force "$URL" HEAD:refs/heads/live 2>&1 | tail -2
echo "PUBLISH OK v$VN (versionCode $VC, shell $SHELL_N) -> branch live"
