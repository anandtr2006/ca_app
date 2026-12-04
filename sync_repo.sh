#!/bin/bash
# After a successful build: publish it to the branch "live" (the app's Check for updates reads it), then commit the
# source changes (VERSION bump, any fixes) and push main. Never commits an APK, a key or a password.
# usage: bash sync_repo.sh ["message"]
set -euo pipefail
cd "$(dirname "$0")"
bash publish_live.sh || echo "PUBLISH FAILED - the phone's update button will not see this build; run: bash publish_live.sh"
read -r VC VN < VERSION
git add -A; git diff --cached --quiet && { echo "nothing to commit"; exit 0; }
git -c user.name="CA build" -c user.email="ca@build" commit -qm "${1:-Build $VN (versionCode $VC)}"
if ! git push -q origin HEAD:main; then git fetch -q origin main && git rebase -q origin/main && git push -q origin HEAD:main; fi
git log --oneline -1
