"""PERMANENT ID RULE (v3.0): give every flashcard and question a permanent "id", written back into content/dayNN_q.json.
Progress is stored against these ids, so adding, removing or reordering questions never moves an answer to the wrong
question. An id never changes once written; never reuse or edit one. New items get "dNN-<set>-<hash>".
usage: python3 ids.py [content/day01_q.json ...]   (default: every content/day*_q.json); make_app.sh runs it."""
import glob, hashlib, json, re, sys

def h(t):
    return hashlib.sha1(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", t)).strip().lower().encode()).hexdigest()[:6]

def fix(path):
    day = int(re.search(r"day(\d+)_q\.json$", path).group(1))
    raw = open(path, encoding="utf-8").read(); d = json.loads(raw); seen = set(); added = 0
    def give(item, kind, text):
        nonlocal added
        if item.get("id"):
            if item["id"] in seen: sys.exit(f"{path}: duplicate id {item['id']}")
            seen.add(item["id"]); return
        base = f"d{day:02d}-{kind}-{h(text)}"; i, nid = 1, base
        while nid in seen: i += 1; nid = f"{base}{i}"
        item["id"] = nid; seen.add(nid); added += 1
    for f in d.get("flash", []): give(f, "f", f.get("q", ""))
    for k, s in d.get("sets", {}).items():
        for q in s.get("q", []) + s.get("nokey", []): give(q, k, json.dumps([q.get("q"), q.get("st"), q.get("o")], ensure_ascii=False))
    if added:
        open(path, "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
        print(f"{path}: {added} new ids")

for p in sys.argv[1:] or sorted(glob.glob("content/day*_q.json")): fix(p)
