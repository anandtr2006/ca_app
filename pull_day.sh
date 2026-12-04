#!/bin/bash
# 06:45 build: bring the clone up to date with main (the 05:45 run pushes the day files there).
# usage: bash pull_day.sh NN      exit 0 = day NN present; exit 2 = day NN not in the repo yet
set -euo pipefail
cd "$(dirname "$0")"; NN=$(printf %02d "$((10#$1))")
git fetch -q origin main && git reset -q --hard origin/main
echo "repo at $(git log --oneline -1)"
if [ ! -f content/day$NN.md ] || [ ! -f content/day${NN}_q.json ]; then echo "PULL_DAY: day $NN not in the repo yet"; exit 2; fi
python3 lint_day.py content/day$NN.md content/day${NN}_q.json | tail -3 || true
python3 -c "
import json,sys; d=json.load(open(sys.argv[1]))
print('counts: flash', len(d.get('flash',[])), ' '.join(f'{k} {len(v[\"q\"])}' for k,v in d.get('sets',{}).items()))" content/day${NN}_q.json
grep -P "^$((10#$NN))\t" content/days.tsv | cut -c1-90
echo "PULL_DAY OK: day $NN"
