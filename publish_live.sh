#!/bin/bash
# UPDATE BUTTON RULE: publish the build the phone's "Check for updates" reads.
# Force-pushes ONE commit to the branch "live" of this repo holding version.json, index.html and CA-Inter-Daily.apk.
# The repo is public, so the app reads them from raw.githubusercontent.com without a token. main is untouched.
# usage: bash publish_live.sh [apk]     (default CA-Inter-Daily.apk, built by build.sh for the VERSION now in the file)
set -euo pipefail
cd "$(dirname "$0")"
read -r VC VN < VERSION
SHELL_N=$(grep -oP 'static final int SHELL = \K[0-9]+' src/in/anand/cainter/Updater.java)
# PAGE-ONLY RULE: a daily content build needs no signing key. When SHELL is unchanged, the phone downloads only
# index.html, so the APK already on "live" is kept as it is (new installs get it, then update the page).
# A SHELL change needs a freshly signed APK of this version: ./build.sh first, then this script.
APK=${1:-CA-Inter-Daily.apk}
test -f assets/index.html || { echo "PUBLISH: no assets/index.html - run make_app.sh first"; exit 1; }
grep -q "v$VN" assets/index.html || { echo "PUBLISH: assets/index.html does not carry v$VN - run make_app.sh"; exit 1; }
URL=$(git remote get-url origin)
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
if [ -f "$APK" ] && unzip -p "$APK" assets/index.html | grep -c "v$VN" >/dev/null; then
  cp "$APK" "$W/CA-Inter-Daily.apk"; APKSHELL=$SHELL_N; echo "publishing the new APK $APK"
else
  git fetch -q "$URL" live || { echo "PUBLISH: no APK for v$VN and no live branch to keep one from - run build.sh"; exit 1; }
  git show FETCH_HEAD:CA-Inter-Daily.apk > "$W/CA-Inter-Daily.apk"
  APKSHELL=$(git show FETCH_HEAD:version.json | python3 -c "import json,sys; d=json.load(sys.stdin); print(d.get('apkshell', d.get('shell')))")
  [ "$APKSHELL" = "$SHELL_N" ] || { echo "PUBLISH: SHELL is $SHELL_N but the live APK is shell $APKSHELL - a signed build is needed (./build.sh)"; exit 1; }
  echo "page-only update: keeping the live APK (shell $APKSHELL)"
fi
cp assets/index.html "$W/"
printf '{"vc":%s,"vn":"%s","shell":%s,"apkshell":%s,"built":"%s"}\n' "$VC" "$VN" "$SHELL_N" "$APKSHELL" "$(TZ=Asia/Kolkata date '+%d-%m-%Y %H:%M')" > "$W/version.json"
cd "$W"
git init -q && git checkout -q -b live
git -c user.name="CA build" -c user.email="ca@build" add -A
git -c user.name="CA build" -c user.email="ca@build" commit -qm "live $VN (versionCode $VC, shell $SHELL_N)"
git push -q --force "$URL" HEAD:refs/heads/live 2>&1 | tail -2
echo "PUBLISH OK v$VN (versionCode $VC, shell $SHELL_N) -> branch live"
