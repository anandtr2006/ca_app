"""Check one day's app content before it is saved.  usage: python3 lint_day.py notes.md questions.json
Prints every problem found; exit code 1 if any is an ERROR (warnings do not fail)."""
import re, json, sys, collections
BLOCKS = {"nums": 2, "timeline": 2, "flow": 1, "ifr": 2, "compare": 2, "verdict": 2, "oldnew": 3, "eqn": 1, "ladder": 2, "bars": 2, "mnemo": 2, "tree": 1}
COLOURS = {"amber", "blue", "green", "indigo", "orange", "pink", "red", "teal", "violet"}
TYPE_NAMES = ["Plus and Minus", "Basic Timeline", "Counterbalance Arrows", "Vertical Box List", "Basic Block List", "Chevron List", "Basic Radial",
              "Basic Chevron Process", "Vertical Chevron List", "Step Up Process", "Horizontal Hierarchy", "Organization Chart", "Opposing Ideas",
              "Converging Arrows", "Nested Target", "Basic Target", "Basic Pie", "Titled Matrix", "Inverted Pyramid", "Verdict tiles", "Flow strip", "Pair row"]
err, warn = [], []
notes = open(sys.argv[1], encoding="utf-8").read()
ids = {}
for chunk in re.split(r"^## ", notes, flags=re.M)[1:]:
    head, _, body = chunk.partition("\n")
    attrs = dict(re.findall(r"\{(\w+)=([^}]*)\}", head)); title = re.sub(r"\s*\{[^}]*\}", "", head).strip()
    where = f"card '{title[:50]}'"
    if attrs.get("div") and "id" not in attrs: continue
    if "id" not in attrs: err.append(f"{where}: no {{id=...}}")
    elif attrs["id"] in ids: err.append(f"{where}: id '{attrs['id']}' is used twice")
    else: ids[attrs["id"]] = title
    if attrs.get("div"): continue
    if attrs.get("tag") not in ("HY", "MED", "RO", "CB"): err.append(f"{where}: tag must be HY, MED, RO or CB")
    if attrs.get("c") not in COLOURS: err.append(f"{where}: colour '{attrs.get('c')}' is not one of {sorted(COLOURS)}")
    if "p" in attrs: warn.append(f"{where}: remove {{p=...}} (no PDF pages)")
    lines = body.split("\n"); i = 0
    while i < len(lines):
        l = lines[i]; m = re.match(r"^\{(\w+)(?: [^}]*)?\}$", l.strip())
        if m and m.group(1) == "tree" and i + 1 < len(lines) and lines[i + 1].startswith("# "):
            # NO REPEAT ROOT RULE (1.18.5): a tree's root label must not repeat its fold title; write {tree} with no label instead
            _w = lambda s: {re.sub(r"(?<!s)s$", "", x) for x in re.sub(r"[^a-z0-9' ]", " ", s.lower()).split() if x not in ("the", "of", "a", "an", "and", "its")}
            _r = re.match(r"^\{tree ?(.*)\}$", l.strip()).group(1)
            if _r and "sec." not in _r.lower():
                _a, _b = _w(_r), _w(lines[i + 1][2:])
                if _a and len(_a & _b) / len(_a | _b) >= 0.75: err.append(f"{where}: tree root '{_r}' repeats the title '{lines[i + 1][2:]}' - write {{tree}} with no root")
        if m and m.group(1) in BLOCKS:
            name = m.group(1); j = i + 1
            while j < len(lines) and lines[j].strip() != "{/" + name + "}": j += 1
            if j == len(lines): err.append(f"{where}: {{{name}}} is never closed with {{/{name}}}"); break
            rows = [x for x in lines[i + 1:j] if x.strip() and not x.startswith("# ")]
            if not rows: err.append(f"{where}: {{{name}}} is empty")
            for r in rows:
                t = r.strip()
                if name == "ifr" and t == "---": break
                if name == "eqn" and t in ("+", "−", "-", "×", "=", "÷"): continue
                if name == "ladder" and t.startswith("> "): continue
                n = len(t.lstrip("@ ").split("|"))
                if n < BLOCKS[name]: err.append(f"{where}: {{{name}}} row needs at least {BLOCKS[name]} cells separated by ' | ': {t[:60]}")
                if name == "verdict" and t.split("|")[0].strip() not in ("✓", "✗", "⚠"): err.append(f"{where}: {{verdict}} row must start with ✓, ⚠ or ✗: {t[:60]}")
                if name == "bars" and n >= 2 and not re.fullmatch(r"[\d.]+", t.split("|")[1].strip()): err.append(f"{where}: {{bars}} second cell must be a number: {t[:60]}")
            i = j + 1; continue
        if re.match(r"^\{/?\w+", l.strip()) and not re.match(r"^\{(/?)(pm|eq|rawtraps|traps)\b|^\{/\}", l.strip()): err.append(f"{where}: unknown or misplaced block line: {l.strip()[:60]}")
        if re.match(r"^\s*(\d+\.|-)\s+\((?:[ivx]+|[a-z]{1,2})\)\s", l): err.append(f"{where}: clause label at the start of a list item: {l.strip()[:60]}")
        if l.rstrip().endswith(":") and not l.startswith(("#", "-", "|", "*")) and not re.match(r"^\d+\.", l) and i + 2 < len(lines) and re.match(r"^(\d+\.|-) ", lines[i + 2] if not lines[i + 1].strip() else lines[i + 1]):
            warn.append(f"{where}: a lead-in sentence above a list should be a '### ' heading (one-box rule): {l.strip()[:60]}")
        # 1.15.20 LEAD-IN LIST RULE (Anand, 16-11-2026): an inline enumeration of 3+ items becomes "... the following:" + {ls}a|b|c{/ls}
        for ls in re.findall(r"\{ls\}(.*?)\{/ls\}", l):
            if len([x for x in ls.split("|") if x.strip()]) < 2: err.append(f"{where}: {{ls}} needs at least 2 items: {ls[:60]}")
            # 1.20.2 EXPLAINED BOX RULE: an item explained in a later point of the card belongs inside its box ("Name:: explanation")
            _nm = lambda s: re.sub(r"[^a-z0-9]+", " ", re.sub(r"<[^>]+>|\*", "", s).lower()).strip()
            _its = {_nm(x.partition("::")[0]) for x in ls.split("|") if x.strip() and "::" not in x}
            for _l2 in lines[i + 1:i + 40]:
                if _l2.startswith("## "): break
                _lm = re.match(r"^\s*(?:\d+\.|-)\s+\*\*\+?\s*([^*|:]+?)\*\*", _l2)
                if _lm and _nm(_lm.group(1)) in _its:
                    err.append(f"{where}: '{_lm.group(1)}' is explained in a later point; put the explanation inside its box as {{ls}}Name:: explanation|...{{/ls}} (EXPLAINED BOX RULE)"); break
        if "{ls}" in l and not re.search(r":\s*\{ls\}", l): warn.append(f"{where}: the lead-in before {{ls}} should end with a colon (\"... the following:\"): {l.strip()[:60]}")
        if re.search(r"\{/ls\} [a-z]", l): err.append(f"{where}: the text after {{/ls}} starts a new sentence; begin it with a capital: {l.strip()[:60]}")
        if not re.match(r"^\s*[#|{]", l) and "{ls}" not in re.sub(r"\([^()]*\)", "", l) and not re.match(r"(Overview|§0|§1 |§2|Coverage|What UPSC|What ICAI|Map of|Colour map|Chapter map)", title) \
           and re.search(r"(?:\b[^,.;:()|]{2,40}, ){2,}[^,.;:()|]{2,40},? (?:or|and) [^,.;:()|]{2,40}", re.sub(r"\{ls\}.*?\{/ls\}", "", l)):
            warn.append(f"{where}: an inline list of 3 or more items: write \"... the following:\" + {{ls}}item|item|item{{/ls}} (LEAD-IN LIST RULE): {l.strip()[:70]}")
        i += 1
    if "÷" in body: err.append(f"{where}: '÷' found; write fractions as [[a|b]]")
    for t in TYPE_NAMES:
        if t in body: err.append(f"{where}: graphic-type name printed: {t}")
for must in ("§0", "§8 ", "§8A"):
    if not any(v.startswith(must) or must.strip() in v[:6] for v in ids.values()): warn.append(f"no card whose heading starts with {must.strip()}")

# NAMED LAW IN EVERY CARD RULE (1.19.1, 21-11-2026): a card opened on its own must say which law its sections belong to.
# The card title, or the first line of the card that cites "Sec.", names the statute ("Sec. 62 of the Industrial Relations
# Code, 2020", "Sec. 128(1) of the Companies Act, 2013"); later "Sec." in the card may be bare. The Overview's "Sec. alone
# means ..." note is not enough. Days 1-8 and 10-13 rely on that note and are listed in LEGACY until they are retrofitted.
_LAW = re.compile(r"\b(?:IR|OSH) Code\b|Code on (?:Wages|Social Security)|Industrial Relations Code|Occupational Safety, Health and Working Conditions Code"
                  r"|\b[A-Z][\w()'.&-]*(?: [\w()'.&-]+){0,6} Act\b|\bAct, \d{4}|\bRules\b|\bRegulations\b|\bOrder, \d{4}|\b[A-Z]{2,}[A-Za-z]*, \d{4}|Sanhita|Penal Code|Constitution")
_dm = re.search(r"day(\d+)\.md$", sys.argv[1]); _day = int(_dm.group(1)) if _dm else 0
LEGACY = {1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13}
if _day not in LEGACY:
    for chunk in re.split(r"^## ", notes, flags=re.M)[1:]:
        head, _, body = chunk.partition("\n")
        first = next((l for l in body.split("\n") if re.search(r"\bSecs?\.\s*\d", l)), None)
        if first is not None and not _LAW.search(first) and not _LAW.search(re.sub(r"\s*\{[^}]*\}", "", head)):
            title = re.sub(r"\s*\{[^}]*\}", "", head).strip()
            err.append(f"card '{title[:50]}': first section cited without naming its law (NAMED LAW IN EVERY CARD RULE): {first.strip()[:80]}")

# ARTICLE ORDER RULE (1.18.7, 19-11-2026): inside one numbered list, items that open with "**Art. N" / "**Sec. N" run in increasing number
import re as _ro
_run = []
for _ln in notes.split("\n") + [""]:
    _m = _ro.match(r"^\d+\.\s+\*\*(?:Arts?|Secs?)\.\s*(\d+)[A-Z]*(?:\([^)]*\))*(?:\s*(?:and|to|,)\s*[\dA-Z()]+)*\*\*:", _ln)
    if _m: _run.append(int(_m.group(1))); continue
    if _ro.match(r"^\d+\.\s", _ln): continue
    if len(_run) > 1 and _run != sorted(_run): err.append(f"notes: Article/Section items out of order in one list {_run} (ARTICLE ORDER RULE)")
    _run = []
Q = json.load(open(sys.argv[2], encoding="utf-8"))
sets = Q.get("sets", {})
# CA app: no English or Quant sets (CA Inter has none). pyq holds ICAI past questions (exam, RTP or MTP, the paper's own
# wording, label like "May 2024 Q3", "RTP Sep 2025 Q4", "MTP-1 Jan 2026 Q7"); a day whose range ICAI has not asked may omit it.
want = {"pyq": (1, 99), "prac": (30, 30), "hard": (10, 12), "curve": (3, 3), "ret": (30, 36)}
for k, (lo, hi) in want.items():
    n = len(sets.get(k, {}).get("q", []))
    if k == "pyq" and k not in sets: warn.append("no 'pyq' set: add ICAI past, RTP or MTP questions on this range when found"); continue
    if k not in sets: err.append(f"set '{k}' is missing")
    elif not lo <= n <= hi: err.append(f"set '{k}' has {n} questions; expected {lo}" + (f" to {hi}" if hi != lo else ""))
import re as _re0
_MATCH = _re0.compile(r"\bMatch\b.*\bList\b|\bList[- ]I\b.*\bList[- ]II\b", _re0.I)
# APPLY SET RULE (3.0, 04-12-2026): exercises beyond MCQs (FORMAT.md 3B). Each item has a type and the fields that type needs.
_AP = {"num": ("ans",), "je": ("accts", "lines"), "desc": ("model", "pts"), "recall": ("a",)}
for i_, q in enumerate(sets.get("apply", {}).get("q", []), 1):
    w = f"apply {i_}"; t_ = q.get("type")
    if t_ not in _AP: err.append(f"{w}: type must be one of {list(_AP)}"); continue
    if not q.get("q"): err.append(f"{w}: empty question")
    for f_ in _AP[t_]:
        if not q.get(f_) and q.get(f_) != 0: err.append(f"{w}: a '{t_}' item needs '{f_}'")
    if q.get("r") not in ids: err.append(f"{w}: 'r' = {q.get('r')!r} is not a card id in the notes")
    if t_ == "num" and not isinstance(q.get("ans"), (int, float)): err.append(f"{w}: 'ans' must be a number")
    if t_ in ("num", "je") and not q.get("x"): err.append(f"{w}: give the working in 'x'")
    if t_ == "je":
        for L in q.get("lines", []):
            if L.get("dr") not in q.get("accts", []) or L.get("cr") not in q.get("accts", []): err.append(f"{w}: every debit and credit account must be in 'accts'")
            if not isinstance(L.get("amt"), (int, float)): err.append(f"{w}: line amount must be a number")
    if t_ == "desc" and not 3 <= len(q.get("pts", [])) <= 8: warn.append(f"{w}: give 3 to 8 points to tick")
if "apply" not in sets: warn.append("no 'apply' set: add 5 to 8 exercises (numericals, journal entries, descriptive, recall)")
for k, s in sets.items():
    if k == "apply": continue
    seen = collections.Counter()
    for q in s.get("q", []) + s.get("nokey", []):
        w = f"{k} {q.get('s', '?')}"
        if not q.get("s"): err.append(f"{w}: no label 's'")
        if not q.get("q"): err.append(f"{w}: empty stem")
        if "m" in q:
            if len(q["m"].get("c", [])) != 4 or any(len(c) != 4 for c in q["m"]["c"]): err.append(f"{w}: match question needs four code rows of four")
        elif len(q.get("o", [])) != 4: err.append(f"{w}: needs exactly four options")
        # MATCH TABLE RULE (1.18.6, 19-11-2026): a Match List I / List II question keeps its lists as a table ("m", or "t" when the lists are not 4 x 4); never as loose 'st' lines
        if _MATCH.search(q.get("q", "")) and "m" not in q and "t" not in q: err.append(f"{w}: match question must use 'm' (4 x 4 with code rows) or 't' (other shapes), not loose lines")
        if any(_re0.fullmatch(r"\s*(Code|[A-D]|List I+\b.*)\s*", str(x)) for x in q.get("st", [])): err.append(f"{w}: a match list or code table has been flattened into 'st' lines")
        # SINGLE LABEL RULE (1.21.2, 22-11-2026): the app numbers match lists itself, so 'm' items never carry their own A/B/C or 1/2/3 labels
        if isinstance(q.get("m"), dict):
            for _k, _re1, _L in (("l1", r"\s*\(?([A-Ia-i])[\).:]?\s+", "ABCDEFGHI"), ("l2", r"\s*\(?([1-9])[\).:]?\s+", "123456789")):
                _a = q["m"].get(_k, [])
                if _a and all((_mm := _re0.match(_re1, str(_x))) and _mm.group(1).upper() == _L[_i] for _i, _x in enumerate(_a)): err.append(f"{w}: match list '{_k}' items carry their own labels (the app adds them); drop the leading A/B/C or 1/2/3")
        if q in s.get("nokey", []): continue
        if q.get("a") not in (0, 1, 2, 3): err.append(f"{w}: 'a' must be 0, 1, 2 or 3")
        else: seen["ABCD"[q["a"]]] += 1
        # NO EMPTY REASON RULE (1.21.6, 22-11-2026): every scored question carries a real reason; never empty, "·", or a bare "Key B." / "Answer B." / "Card 9"
        _xt = re.sub(r"<[^>]+>", "", str(q.get("x") or "")).strip()
        if not _xt or re.fullmatch(r"·|(?:Key|Answer) [A-D](?: \(\d{4}\))?\.?|Cards? \d+(?:, Card \d+)?", _xt): err.append(f"{w}: reason 'x' is empty, a placeholder or a bare key/card number; write why the answer is right")
        # OWN REASON RULE (1.24.1, 25-11-2026): a reason explains only its own question; never a shared answer block naming sibling questions ("C1: … C2: … C3: …")
        _sib = [L for L in {str(o.get("s")) for o in s.get("q", []) + s.get("nokey", []) if o.get("s")} if L != q.get("s") and re.search(r"(?<![\w.])" + re.escape(L) + r"\s*(?::|\([A-D]\))", _xt)]
        if _sib: err.append(f"{w}: reason 'x' carries the answers of other questions ({', '.join(sorted(_sib))}); keep only this question's own reason (OWN REASON RULE)")
        if k in ("eng", "quant"): continue
        if q.get("r") not in ids: err.append(f"{w}: 'r' = {q.get('r')!r} is not a card id in the notes")
    if k in ("prac", "ret", "hard", "cq") and seen and max(seen.values()) - min(seen.get(x, 0) for x in "ABCD") > 3: warn.append(f"set '{k}': answer letters are uneven {dict(seen)}")
    # OPTION LENGTH RULE (1.27.2, 29-11-2026): the key must not stand out by its length; the past papers keep their own wording
    if k not in ("pyq",):
        _ln = lambda t: len(re.sub(r"<[^>]+>", "", str(t)).strip())
        _kl, _n = 0, 0
        for q in s.get("q", []):
            o_, a_ = q.get("o"), q.get("a")
            if "m" in q or not o_ or len(o_) != 4 or a_ not in (0, 1, 2, 3): continue
            L_ = [_ln(x) for x in o_]; oth = max(L_[j] for j in range(4) if j != a_); _n += 1
            if L_[a_] > oth: _kl += 1
            if L_[a_] >= 1.3 * oth and L_[a_] - oth >= 12: err.append(f"{k} {q.get('s')}: the key ({L_[a_]} characters) is far longer than every other option (longest {oth}); give the wrong options the same length and the same kind of proviso (OPTION LENGTH RULE)")
        if _n >= 10 and _kl > 0.4 * _n: warn.append(f"set '{k}': the key is the longest option in {_kl} of {_n} questions; keep it near one in four (OPTION LENGTH RULE)")
# OLD LAW RULE (1.17.1, 18-11-2026): every past question on a repealed Act carries "law"; same/changed need a Code version in "cq"
LAWS = ("same", "changed", "obsolete", "timeless")
for q in sets.get("pyq", {}).get("q", []):
    if "law" in q and q["law"] not in LAWS: err.append(f"pyq {q.get('s')}: law must be one of {LAWS}")
cqsrc = {x for q in sets.get("cq", {}).get("q", []) for x in ([q["src"]] if isinstance(q.get("src"), str) else q.get("src") or [])}
for q in sets.get("pyq", {}).get("q", []):
    if q.get("law") in ("same", "changed") and q.get("s") not in cqsrc: err.append(f"pyq {q.get('s')}: law={q['law']} but no Code version in 'cq' (src)")
# CODE NAME RULE (1.17.3, 18-11-2026): on a Labour Code day, a question that cites a section, a Chapter, a Schedule or "the Code"
# must name the Code, because retention papers mix questions of different days and Codes
import re as _re
if "Old Acts Repealed" in open(sys.argv[1], encoding="utf-8").read():
    _ANY = _re.compile(r"Code on Social Security|Industrial Relations Code|IR Code|Code on Wages|Wage Code|SS Code|Occupational Safety, Health|OSH Code")
    _TRIG = _re.compile(r"\bSecs?\.|the Code\b|this Code|\bChapter [IVX]+\b|(First|Second|Third|Fourth|Fifth|Sixth) Schedule")
    for k, s_ in sets.items():
        if k in ("pyq", "eng", "quant"): continue
        for q in s_.get("q", []):
            full = " ".join([q.get("q", ""), q.get("q2", "")] + q.get("st", []) + q.get("si", []) + (q["m"]["l1"] + q["m"]["l2"] if "m" in q else []))
            if _TRIG.search(full) and not _ANY.search(full) and not _re.search(r"Act, \d{4}|\(Central\) Rules, 2026|Seventh Schedule", full):
                err.append(f"{k} {q.get('s')}: cites a section, Chapter or Schedule without naming the Code (CODE NAME RULE)")
    # NAMED CODE IN ANSWERS RULE (1.17.6, 18-11-2026): answers, reasons, options, statements, flashcard answers and the
    # notes never say a bare "the Code" / "this Code" / "Code Sec." — always IR Code, OSH Code, Code on Wages or
    # Code on Social Security (question stems may say "the Code" only after naming it in full)
    _NAMED = _re.compile(r"Code on Social Security|Industrial Relations Code|IR Code|Code on Wages|Occupational Safety, Health and Working Conditions Code|OSH Code|Labour Codes?|four Codes|Codes"
                         r"|Insolvency and Bankruptcy Code|Code of Discipline|Code of Conduct|Railway Establishment Code|Code of (?:Criminal|Civil) Procedure|Penal Code|\b(?:that|every|each|any|one|a) Code\b")
    def _bare(t): return isinstance(t, str) and t.strip() != "Code" and _re.search(r"\bCode\b", _NAMED.sub("#", t))
    for k, s_ in sets.items():
        if k in ("eng", "quant"): continue
        for q in s_.get("q", []):
            for f_ in ("x", "o", "st", "q2"):
                v_ = q.get(f_); vs_ = v_ if isinstance(v_, list) else [v_]
                if any(_bare(t) for t in vs_): err.append(f"{k} {q.get('s')}: field '{f_}' says a bare 'Code' — name it (IR Code, OSH Code, Code on Wages, Code on Social Security)")
            _x = q.get("x", "")
            if k not in ("eng", "quant") and _re.search(r"\bSecs?\.", _x) and not _re.search(r"Code on Social Security|IR Code|Industrial Relations Code|Code on Wages|OSH Code|Occupational Safety", _x) and not _re.search(r"\bAct\b|\b[Oo]ld\b", _x):
                err.append(f"{k} {q.get('s')}: reason cites a section without naming its Code (e.g. 'Sec. 62(1)(d) of the IR Code')")
            if _re.search(r"Code[^,]*, 20(19|20)\d", q.get("q", "")): err.append(f"{k} {q.get('s')}: stem has a Code name run into a section number")
    for f in Q.get("flash", []):
        if _bare(f.get("a")): err.append(f"flashcard '{f.get('q', '')[:40]}': answer says a bare 'Code' — name it")
    for ln_, line_ in enumerate(open(sys.argv[1], encoding="utf-8"), 1):
        if _bare(line_): err.append(f"notes line {ln_}: bare 'Code' — name it (IR Code, OSH Code, Code on Wages, Code on Social Security)")
fl = Q.get("flash", [])
if not 25 <= len(fl) <= 35: warn.append(f"{len(fl)} flashcards; expected 25 to 35")
for f in fl:
    if f.get("r") not in ids: err.append(f"flashcard '{f.get('q', '')[:40]}': 'r' is not a card id")
# 1.17.8 ALPHABETICAL FLASHCARD LIST RULE (18-11-2026): a list of 3+ parallel items in a flashcard answer is written
# {ls}item|item|item{/ls} (the build sorts it A to Z and shows numbered boxes); {ls ord} only for a true sequence
def _plain_list(a):
    t = re.sub(r"\{ls( ord)?\}.*?\{/ls\}", "#", a or "", flags=re.S)
    t = re.sub(r"\([^()]*(?:\([^()]*\)[^()]*)*\)", "", t).strip().rstrip(".")
    for seg in re.split(r"(?<=[.:])\s", t):
        seg = re.sub(r"^[^:]{0,40}:\s*", "", seg).strip().rstrip(".")
        parts = [x.strip() for x in re.split(r";\s|,\s(?:and\s|or\s)?", seg) if x.strip()]
        if len(parts) >= 3 and all(len(x.split()) <= 5 and not re.search(r"\d|%|₹|\+|×|=|–", x) for x in parts): return True
    return False
for f in fl:
    if _plain_list(f.get("a")): warn.append(f"flashcard '{f.get('q', '')[:40]}': list of 3+ items not written as {{ls}}a|b|c{{/ls}} (ALPHABETICAL FLASHCARD LIST RULE)")
    for m_ in re.finditer(r"\{ls\}(.*?)\{/ls\}", f.get("a", ""), flags=re.S):
        if len([x for x in m_.group(1).split("|") if x.strip()]) < 2: err.append(f"flashcard '{f.get('q', '')[:40]}': {{ls}} needs at least 2 items")
# CARD CHECK RULE (14-11-2026): every card needs 2+ questions (pyq, prac, hard, curve, card) pointing to it
cnt = collections.Counter(q.get("r") for k, s_ in sets.items() if k not in ("ret", "cq", "eng", "quant") for q in s_.get("q", []))
EXEMPT = ("coverage", "fold and test", "past questions:", "english and quant", "what upsc has actually asked", "what icai has actually asked", "overview", "map of", "numbers to learn", "colour map", "block 1 revision", "chapter map")
for i_, t in ids.items():
    if cnt[i_] < 2 and not any(e in t.lower() for e in EXEMPT):
        err.append(f"card '{t[:50]}' ({i_}) has {cnt[i_]} question(s); add to the 'card' set until it has 2 or 3 (CARD CHECK RULE)")
# STATEMENT BALANCE RULE (1.21.10, 22-11-2026) — inserted into lint_day.py before the report
def _stset(opt, n):
    o = re.sub(r"\bonly\b", "", opt.strip().rstrip(".").lower()).strip()
    if "neither" in o or o.startswith("none"): return frozenset()
    if o.startswith("both"): return frozenset([1, 2])
    if "all" in o and ("three" in o or "four" in o or "of the above" in o): return frozenset(range(1, n + 1))
    if re.fullmatch(r"[\d ,and]+", o):
        nums = [int(x) for x in re.findall(r"\d+", o)]
        if nums and all(1 <= x <= n for x in nums) and len(set(nums)) == len(nums): return frozenset(nums)
    return None
_odd = collections.Counter(); _keys3 = collections.Counter(); _shape3 = collections.Counter()
for k_, s_ in sets.items():
    if k_ == "pyq": continue
    for q_ in s_.get("q", []):
        st_ = q_.get("st")
        if not st_ or q_.get("m") or "si" in q_ or not isinstance(q_.get("a"), int): continue
        if re.search(r"order|chronolog|sequence|arrange", (q_.get("q", "") + " " + q_.get("q2", "")).lower()): continue
        n_ = len(st_); P_ = [_stset(o, n_) for o in q_.get("o", [])]
        if n_ < 2 or len(P_) != 4 or any(p is None for p in P_): continue
        K_ = P_[q_["a"]]
        if n_ == 2 and len(K_) == 1: _odd[(2, next(iter(K_)))] += 1
        if n_ >= 3 and len(K_) == n_ - 1: _odd[(n_, next(iter(set(range(1, n_ + 1)) - K_)))] += 1
        if n_ >= 3 and len(K_) == 1: _odd[(n_, next(iter(K_)))] += 1
        if n_ == 3:
            _shape3[len(K_)] += 1
            if 0 < len(K_) < 3: _keys3[tuple(sorted(K_))] += 1
for n_ in (2, 3):
    pos_ = {p: c for (nn, p), c in _odd.items() if nn == n_}
    tot_ = sum(pos_.values())
    if tot_ >= 6 and max(pos_.values()) > max(0.5 * tot_, -(-tot_ // n_) + 1):
        err.append(f"{n_}-statement questions: the odd statement (the only false one, or the only true one) sits at position {max(pos_, key=pos_.get)} in {max(pos_.values())} of {tot_}; spread it evenly over positions 1 to {n_} (STATEMENT BALANCE RULE)")
t3_ = sum(_keys3.values())
if t3_ >= 6 and max(_keys3.values()) > max(0.4 * t3_, -(-t3_ // 3) + 1):
    kk_ = max(_keys3, key=_keys3.get)
    err.append(f"3-statement questions: key '{' and '.join(map(str, kk_))} only' is right in {_keys3[kk_]} of {t3_} partial keys; no one key over 40% (STATEMENT BALANCE RULE)")
if sum(_shape3.values()) >= 8:
    if not _shape3[1]: warn.append("no 3-statement question whose key has exactly one true statement; include some (STATEMENT BALANCE RULE)")
    if not _shape3[3]: warn.append("no 3-statement question with all three statements true; include some (STATEMENT BALANCE RULE)")
# COMPOSITION ORDER RULE (1.32.2, Anand 03-12-2026): "all composition lists should be in the decreasing order".
# A list of member groups with counts (3+ items, each starting with its number) runs largest first; equal counts keep the Act's order.
_cur = ""
for _l in notes.split("\n"):
    if _l.startswith("## "): _cur = re.sub(r"\s*\{[^}]*\}", "", _l[3:]).strip()[:50]
    if not re.search(r"member|representative|nominat|\bMPs\b|\bMLAs\b|delegate|seats|sits on", _l, re.I): continue
    for _seg in re.split(r"\s\|\s", _l):
        _seg = _seg.rsplit(":", 1)[-1]
        for _sep in (";", ","):
            _it = [re.sub(r"^\s*(and|plus)\s+", "", x).strip() for x in re.sub(r"\([^()]*\)", "", _seg).split(_sep)]
            _it = [x for x in _it if x]
            if len(_it) >= 3 and all(re.match(r"^\d{1,3}(\s|$)", x) for x in _it):
                _n = [int(re.match(r"\d+", x).group()) for x in _it]
                if any(a < b for a, b in zip(_n, _n[1:])): err.append(f"card '{_cur}': composition list not largest first ({', '.join(map(str, _n))}): {_seg.strip()[:80]} (COMPOSITION ORDER RULE)")
                break
for e in err: print("ERROR  ", e)
for w in warn: print("warning", w)
print(f"{len(ids)} cards; {sum(len(s.get('q', [])) for s in sets.values())} questions; {len(fl)} flashcards; {len(err)} errors, {len(warn)} warnings")
sys.exit(1 if err else 0)
