#!/bin/bash
# Rebuild assets/index.html from content/ (text days) and prebuilt/ (picture days) plus the app template.
# usage: ./make_app.sh [version-label]     (label defaults to the name in VERSION)
set -euo pipefail
cd "$(dirname "$0")"
read -r VC VN < VERSION
LABEL=${1:-v$VN}
rm -rf build_data; mkdir -p build_data assets
while IFS=$'\t' read -r d title meta; do
  [ -z "$d" ] && continue
  dd=$(printf %02d "$d")
  if [ -f content/day$dd.md ]; then
    q=content/day${dd}_q.json; [ -f "$q" ] || q=content/day${dd}_q.md
    python3 build_day.py "$d" content/day$dd.md "$q" "$title" "$meta" > build_data/day$dd.json
  elif [ -f prebuilt/day$dd.json ]; then
    cp prebuilt/day$dd.json build_data/day$dd.json
    ls assets/img/d$dd/*.webp >/dev/null 2>&1 || { echo "MISSING pictures for day $dd (assets/img/d$dd)"; exit 1; }
  else echo "NO CONTENT for day $d"; exit 1; fi
done < content/days.tsv
python3 build_extras.py > build_data/extras.json
python3 - "$LABEL" "$VC" <<'PY'
import json,glob,sys
days={}
for f in sorted(glob.glob('build_data/day*.json')):
    d=json.load(open(f,encoding='utf-8')); days[str(d['day'])]=d
s=open('content/app.html',encoding='utf-8').read()
j=json.dumps(days,ensure_ascii=False).replace('</','<\\/')
x=open('build_data/extras.json',encoding='utf-8').read().strip().replace('</','<\\/')
s=s.replace('/*DAYS_JSON*/{}',j).replace('/*EXTRAS_JSON*/[]',x).replace('/*VERSION*/',sys.argv[1]).replace('/*VC*/0',sys.argv[2])
open('assets/index.html','w',encoding='utf-8').write(s)
print('assets/index.html', len(s)//1024, 'KB; days', sorted(days,key=int))
PY
