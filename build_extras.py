"""Build the Extras (daily-read dossiers) as one JSON list for the app's hamburger menu.
Each line of content/extras/extras.tsv: id, title, meta, notes file, flash file (optional)."""
import json, os, sys
import build_day as B
out = []
base = "content/extras"
for line in open(os.path.join(base, "extras.tsv"), encoding="utf-8"):
    if not line.strip(): continue
    xid, title, meta, md, *fl = line.rstrip("\n").split("\t")
    flash = json.load(open(os.path.join(base, fl[0]), encoding="utf-8")) if fl and fl[0] else []
    for f in flash: f["a"] = B.flash_ls(B.highlight(B.frac_only(f["a"])))
    notes = B.notes(os.path.join(base, md))
    ids = {n["id"] for n in notes}
    bad = [f["r"] for f in flash if f["r"] not in ids]
    assert not bad, f"{xid}: flash cards point to unknown cards {bad}"
    d = dict(id=xid, title=title, meta=meta, notes=notes, flash=flash)
    if len(fl) > 1 and fl[1] == "pick": d["pick"] = 1  # ready reckoner: dividers become a drop-down, no daily "Done"
    out.append(d)
print(json.dumps(out, ensure_ascii=False))
