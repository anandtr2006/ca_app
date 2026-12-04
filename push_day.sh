#!/bin/bash
# 05:45 notes run: put the day's two content files into the repo (main), so the 06:45 build picks them up.
# usage (from the ca_app clone):  bash push_day.sh /path/dayNN.md /path/dayNN_q.json
# The first line of dayNN.md is the days.tsv line as a comment: <!-- days.tsv: N<TAB>Day N · title<TAB>meta -->
# Test without pushing: DRYRUN=1 bash push_day.sh ...
set -euo pipefail
R=$(cd "$(dirname "$0")" && pwd)
MD=$(readlink -f "$1"); QJ=$(readlink -f "$2")
[ -f "$MD" ] && [ -f "$QJ" ] || { echo "PUSH_DAY FAILED: file missing"; exit 1; }
cd "$R"
git fetch -q origin main && git reset -q --hard origin/main
LINE=$(head -1 "$MD" | sed -n 's/^<!-- days\.tsv: \(.*\) -->$/\1/p')
[ -n "$LINE" ] || { echo "PUSH_DAY FAILED: first line of $MD is not the <!-- days.tsv: ... --> comment"; exit 1; }
N=$(printf '%s' "$LINE" | cut -f1); [[ "$N" =~ ^[0-9]+$ ]] || { echo "PUSH_DAY FAILED: day number '$N' (tabs missing?)"; exit 1; }
[ "$(printf '%s' "$LINE" | awk -F'\t' '{print NF}')" = 3 ] || { echo "PUSH_DAY FAILED: days.tsv line needs 3 tab-separated fields"; exit 1; }
NN=$(printf %02d "$N")
python3 -c "import json,sys; json.load(open(sys.argv[1]))" "$QJ" || { echo "PUSH_DAY FAILED: $QJ is not valid JSON"; exit 1; }
[ "$MD" = "$R/content/day$NN.md" ] || cp "$MD" content/day$NN.md
[ "$QJ" = "$R/content/day${NN}_q.json" ] || cp "$QJ" content/day${NN}_q.json
python3 - "$LINE" <<'PY'
import sys
new = sys.argv[1]; n = new.split('\t')[0]
rows = [l.rstrip('\n') for l in open('content/days.tsv', encoding='utf-8') if l.strip()]
rows = [l for l in rows if l.split('\t')[0] != n] + [new]
rows.sort(key=lambda l: int(l.split('\t')[0]))
open('content/days.tsv', 'w', encoding='utf-8').write('\n'.join(rows) + '\n')
PY
python3 lint_day.py content/day$NN.md content/day${NN}_q.json | tail -3 || true
python3 -c "
import json,sys; d=json.load(open(sys.argv[1]))
print('counts: flash', len(d.get('flash',[])), ' '.join(f'{k} {len(v[\"q\"])}' for k,v in d.get('sets',{}).items()))" content/day${NN}_q.json
git add content/day$NN.md content/day${NN}_q.json content/days.tsv
git diff --cached --quiet && { echo "PUSH_DAY OK: day $NN already in the repo, unchanged"; exit 0; }
git -c user.name="CA notes" -c user.email="ca@notes" commit -qm "Day $NN content (05:45 run)"
if [ "${DRYRUN:-0}" = 1 ]; then git push --dry-run origin HEAD:main 2>&1 | tail -1; git reset -q --hard origin/main; echo "PUSH_DAY DRYRUN OK: day $NN"; exit 0; fi
if ! git push -q origin HEAD:main 2>/dev/null; then
  sleep 5; git fetch -q origin main && git rebase -q origin/main && git push -q origin HEAD:main
fi
echo "PUSH_DAY OK: day $NN pushed as $(git log --oneline -1)"
