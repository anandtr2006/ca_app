"""Build one day's data bundle (notes + flashcards + question sets) as JSON.

Usage: python3 build_day.py <day_number> <notes.md> <questions file (.md or .json)> <title> <meta>
"""
import re, json, sys, markdown

TRAPS12 = [
 ("Depreciation \"values\" the asset","depreciation shows what the asset is worth","it allocates cost over useful life; book value is not market value (EO/AO 2023 Q62)."),
 ("Gross profit = sales − purchases","GP is sales less purchases","GP is sales less cost of goods sold, after opening and closing stock (EO/AO 2021 Q93, option C is the trap)."),
 ("25% on cost = 25% of sales","take 25% of ₹20,00,000 = ₹5,00,000","25% on cost is 20% on sales: ₹4,00,000 (EO/AO 2017 Q31)."),
 ("Old provision forgotten","charge = bad debts + new provision","deduct the old provision: ₹2,40,000 + ₹2,30,000 − ₹1,40,000 = ₹3,30,000; ₹2,50,000 and ₹90,000 are the traps."),
 ("Provision on gross debtors","10% of ₹25,00,000 = ₹2,50,000","10% of debtors after writing off the additional bad debts: ₹23,00,000 → ₹2,30,000."),
 ("LIFO is allowed","any of FIFO, LIFO or average may be used","AS 2 and Ind AS 2 allow only FIFO or weighted average (and specific identification); UPSC still asks the LIFO figure."),
 ("Perpetual = periodic LIFO","LIFO gives ₹10,200","perpetual LIFO prices each issue on its date: ₹10,600; ₹10,200 is periodic LIFO."),
 ("Administration overheads in stock","all overheads go into inventory","only overheads that bring goods to their present location and condition; general administration and selling costs are excluded."),
 ("Insurance claim = revenue","any claim received is income","a claim for a destroyed fixed asset is a capital receipt (APFC 2023 Q81); a claim for lost stock is revenue."),
 ("Replacement of worn-out part = capital","all spending on a machine is capital","replacing a worn-out portion only maintains capacity: revenue (2025 Q78); improving fuel efficiency is capital (EO/AO 2023 Q61)."),
 ("DER is a general reserve","dividend equalisation reserve is general","it is a specific reserve, used only to stabilise dividends (APFC 2023 Q84, option B)."),
 ("Abnormal loss to P&L direct","debit P&L and credit the consignee","credit the Consignment A/c with the cost; only the net loss after the insurance claim goes to P&L (EO/AO 2017 Q29)."),
 ("R&P = I&E","both show surplus","R&P is a real account summarising cash of any period; only I&E shows surplus or deficit."),
 ("Subscription received = income","cash received is the year's subscription","adjust arrears and advances: ₹70,000 income became ₹67,000 cash (EO/AO 2023 Q39)."),
]

FRAC = re.compile(r"\[\[([^|\]¦]+)[|¦]([^\]]+)\]\]")
HEAD = r"(?:workers?|workmen|members?|employees?)"   # headcount units (HEADCOUNT RANGE RULE)
UNITS = r"(?:days?|years?|months?|weeks?|hours?|members?|workers?|workmen|km|judges|units|litres|applicants|office-bearers)"
NUM = re.compile(
    r"((?<!from )(?<!From )₹\s?\d+(?:,\d+)*(?:\.\d+)?(?:\s(?:lakh crore|lakh|crore))?(?:\s?[–-]\s?|\sto\s)(?:₹\s?)?\d+(?:,\d+)*(?:\.\d+)?(?![\d-])(?:\s(?:lakh crore|lakh|crore)\b)?"   # MONEY RANGE RULE (1.29.3): '₹250–500 crore' whole
    r"|(?<![\d.-])\d{1,2}(?:\.\d+)?[–-]\d{1,3}(?:\.\d+)?\s?%"            # '5–10%' whole
    r"|\b\d[\d,]*(?:\.\d+)?(?:–|\sto\s)\d[\d,]*(?:\.\d+)?\s" + UNITS + r"\b"   # '10–20 years' whole
    r"|₹\s?[\d,]+(?:\.\d+)?"                      # rupees
    r"|\b\d{2}-\d{2}-\d{4}\b"                      # dates
    r"|\b\d+(?:\.\d+)?\s?%"                        # percentages
    r"|\b\d+(?:,\d{3})*\s(?:to|and|or)\s\d+(?:,\d{3})*\s" + HEAD + r"\b"          # HEADCOUNT RANGE RULE (1.27.1): '250 to 500 workers' whole
    r"|\b\d+(?:,\d{3})*\s(?:or more|or fewer|or less|or above)\s" + HEAD + r"\b"   # '250 or more workers' whole
    r"|\b\d[\d,]*(?:\.\d+)?\s" + UNITS + r"\b(?:['’](?!\w))?"      # number + unit
    r"|\bone-(?:half|third|fifth|fourth)\b|\btwo-thirds\b)")
SEC = re.compile(r"\b(Secs?\.\s\d+[A-Z]?(?:\([a-z0-9]+\))*(?:(?:–|, | and |-)(?:\d+[A-Z]?)?(?:\([a-z0-9]+\))*)*"
                 r"|paras? \d+(?:, \d+)*(?: and \d+)? \((?:AS|Ind AS) \d+\)|r\. \d+ \(IR Central Rules, 2026\))")

HEADRANGE = re.compile(r"^(.*\s(?:to|and|or|more|fewer|less|above))\s(" + HEAD + r")$")
def num_pill(m):
    """HEADCOUNT RANGE RULE (1.27.1): a long headcount pill ('20 or more employees') may wrap before its unit word
    (span.wb carries the only breakable space), so it never runs past the right edge on a phone."""
    t = m.group(1); r = HEADRANGE.match(t)
    if r: return f'<b class="n">{r.group(1)}<span class="wb"> </span>{r.group(2)}</b>'
    if t.startswith("₹") and " " in t and re.search(r"–| to ", t):  # MONEY RANGE RULE (1.29.3): a long range pill may wrap at its spaces
        return '<b class="n">' + t.replace(" ", '<span class="wb"> </span>') + '</b>'
    return f'<b class="n">{t}</b>'

def highlight(html):
    """Wrap numbers/limits and section citations found in text nodes (never inside tags)."""
    parts = re.split(r"(<[^>]+>)", html)
    out, skip = [], 0
    for p in parts:
        if p.startswith("<"):
            if re.match(r"<(th|span class=\"fr\")", p): pass
            out.append(p); continue
        p = SEC.sub(r'<b class="sec">\1</b>', p)
        # do not touch text already inside a sec tag: split again
        segs = re.split(r'(<b class="sec">.*?</b>)', p)
        segs = [s if s.startswith('<b class="sec">') else NUM.sub(num_pill, s) for s in segs]
        out.append("".join(segs))
    return "".join(out)

def md(text):
    fr = []
    def keep(m):
        fr.append((m.group(1), m.group(2))); return f"FRAC{len(fr)-1}X"
    text = FRAC.sub(keep, text)
    html = markdown.markdown(text, extensions=["tables"])
    html = li_points(html)
    html = highlight(html)
    for i, (a, b) in enumerate(fr):
        html = html.replace(f"FRAC{i}X", f'<span class="fr"><span>{a}</span><span>{b}</span></span>')
    html = re.sub(r"<table>(.*?)</table>", stack_table, html, flags=re.S)
    return html

def stack_table(m):
    t = m.group(1)
    heads = [re.sub(r"<[^>]+>", "", h).strip() for h in re.findall(r"<th[^>]*>(.*?)</th>", t, flags=re.S)]
    if len(heads) < 3:
        return '<div class="scroll"><table>' + t + "</table></div>"
    def row(rm):
        cells = re.findall(r"<td[^>]*>(.*?)</td>", rm.group(1), flags=re.S)
        return "<tr>" + "".join(f'<td data-l="{heads[i] if i < len(heads) else ""}">{c}</td>' for i, c in enumerate(cells)) + "</tr>"
    t = re.sub(r"<tr>(.*?)</tr>", lambda rm: row(rm) if "<td" in rm.group(1) else rm.group(0), t, flags=re.S)
    return '<div class="scroll"><table class="stk">' + t + "</table></div>"

def frac_only(s):
    return FRAC.sub(r'<span class="fr"><span>\1</span><span>\2</span></span>', s)

def inline(t):
    """Inline markdown (bold, italics) + fractions + number/section highlight, no <p> wrapper."""
    fr = []
    def keep(m):
        fr.append((m.group(1), m.group(2))); return f"FRAC{len(fr)-1}X"
    t = FRAC.sub(keep, t.strip())
    t = re.sub(r"^(\d+)\. ", r"\1\\. ", t)
    h = markdown.markdown(t)
    h = re.sub(r"^<p>(.*)</p>$", r"\1", h, flags=re.S)
    h = highlight(h)
    for i, (a, b) in enumerate(fr):
        h = h.replace(f"FRAC{i}X", f'<span class="fr"><span>{a}</span><span>{b}</span></span>')
    return h

def cells(line, n=None):
    # 1.17.12 CELL LIST RULE: a "|" inside {ls}...{/ls} separates list items, not cells.
    keep = []
    line = re.sub(r"\{ls( ord)?\}.*?\{/ls\}", lambda m: keep.append(m.group(0)) or f"\x00{len(keep) - 1}\x00", line)
    parts = [re.sub(r"\x00(\d+)\x00", lambda m: keep[int(m.group(1))], x).strip() for x in line.split("|")]
    return parts

def g_timeline(arg, lines):
    out = []
    for l in lines:
        d, t, *x = cells(l) + [""]
        # FOLDED TIMELINE RULE (1.21.4, 22-11-2026): an event with detail is a fold card, closed by default; the date and
        # title stay visible (so the whole chronology reads at a glance), the detail opens below them. A bare event stays plain.
        if x and x[0].strip():
            det = inline(x[0]) if len(split_points(x[0])) < 2 else multi(x[0])
            out.append(f'<details class="tl-ev tl-fd"><summary><div class="tl-d">{d}</div><b class="tl-t">{inline(t)}</b></summary><div class="tl-x">{det}</div></details>')
        else:
            out.append(f'<div class="tl-ev"><div class="tl-d">{d}</div><div class="tl-b"><b>{inline(t)}</b></div></div>')
    return f'<div class="g-tl">{"".join(out)}</div>'

def g_nums(arg, lines):
    out = "".join(f'<div class="nt"><b>{inline(cells(l)[0])}</b><span>{inline(cells(l)[1])}</span></div>' for l in lines)
    return f'<div class="g-nums">{out}</div>'


ABBR = {"sec", "secs", "r", "rr", "para", "paras", "art", "arts", "no", "nos", "ch", "sch", "v", "vs", "co", "ltd", "pvt", "rs", "st", "dr", "mr", "mrs", "ms", "smt", "shri", "viz", "etc", "e.g", "i.e", "cf", "govt", "dept", "jt", "addl", "asstt", "u.s", "approx", "fig", "vol", "p", "pp", "ibid",
        # 1.33.1 TITLE ABBR (Anand, 04-12-2026, Day 10 Card on ICAI: "Why CA stands alone"): professional and honorific titles never end a sub-point
        "ca", "cs", "cma", "prof", "adv", "sh", "hon", "capt", "col", "lt", "maj", "gen", "jr", "sr", "messrs"}
def split_points(t):
    """Anand, 14-11-2026: inside a point, a semicolon or a full stop starts the next sub-point (shown as a bullet).
    Splits only at top level: never inside ( ) or [ ], never inside an HTML tag or entity, never after an abbreviation."""
    parts, cur, depth, tag, i = [], "", 0, False, 0
    while i < len(t):
        c = t[i]
        if c == "<": tag = True
        elif c == ">" and tag: tag = False; cur += c; i += 1; continue
        if not tag:
            if c in "([": depth += 1
            elif c in ")]": depth = max(0, depth - 1)
            if depth == 0 and c == ";" and t[i + 1:i + 2] == " " and not re.search(r"&#?\w+$", cur):
                parts.append(cur.strip()); cur = ""; i += 2; continue
            if depth == 0 and c == "." and t[i + 1:i + 2] == " ":
                nxt = re.sub(r"^(?:<[^>]+>|[\s*\"“(])+", "", t[i + 2:])
                w = re.sub(r"<[^>]+>|\*", "", re.split(r"[\s(]", cur)[-1]).lower()
                if nxt[:1].isupper() and w not in ABBR and not re.fullmatch(r"[a-z]|([a-z]\.)+[a-z]", w):
                    parts.append((cur + ".").strip()); cur = ""; i += 2; continue
        cur += c; i += 1
    if cur.strip(): parts.append(cur.strip())
    return [x for x in parts if re.sub(r"<[^>]+>", "", x).strip()]

def cap(x):
    m = re.match(r"^((?:<[^>]+>)*)([a-z])", x)
    return m.group(1) + m.group(2).upper() + x[m.end():] if m else x

CELL_LS = re.compile(r"\{ls( ord)?\}(.*?)\{/ls\}", re.S)
def ls_sortkey(x):
    return re.sub(r"^(a|an|the)\s+", "", re.sub(r"<[^>]+>|\*", "", x).strip().lower())
def multi(t, wrap="span"):
    # 1.17.12 CELL LIST RULE (Anand, 18-11-2026: "This exceptions can be shown as alphabetically arranged numbered list"):
    # a graphic cell may hold {ls}a|b|c{/ls} (optional lead-in before it); the items show as numbered boxes, sorted A-Z
    # at build (leading a/an/the ignored); {ls ord} keeps the written order for a true sequence.
    m = CELL_LS.search(t)
    if m:
        items = [x.strip() for x in m.group(2).split("|") if x.strip()]
        assert len(items) >= 2, "cell {ls} needs at least 2 items: " + m.group(2)[:60]
        if not m.group(1): items = sorted(items, key=ls_sortkey)
        lead, tail = t[:m.start()].strip(), t[m.end():].strip()
        box = '<span class="lsx">' + "".join(f'<span class="lsi"><b class="lsn">{k + 1}</b><span>{inline(cap(x))}</span></span>' for k, x in enumerate(items)) + "</span>"
        return (f"<span>{inline(lead)}</span>" if lead else "") + box + (multi(tail) if tail else "")
    ps = split_points(t)
    if len(ps) < 2: return f"<{wrap}>{inline(t)}</{wrap}>" if wrap else inline(t)
    return '<ul class="mpt">' + "".join(f"<li>{inline(cap(x))}</li>" for x in ps) + "</ul>"

def li_points(html):
    """Same rule for ordinary list items of the notes: a numbered point with several sentences or semicolon parts
    becomes the point with its parts as bullets; a leading bold label ('**Term**: ...') stays as the point's lead."""
    def one(m):
        inner = m.group(1)
        if re.search(r"<(ul|ol|li|div|table)\b", inner): return m.group(0)
        lead = ""
        lm = re.match(r"^(\s*<strong>.*?</strong>(?:\s*\([^()]*\))?:?)\s+", inner, flags=re.S) \
            or re.match(r"^(\s*(?:(?:Secs?|Arts?|paras?|rr?|Rules?|Item|Clue|Example|Step)\b[^:;.<]{0,40}|[^:;<]{1,40}?(?:\([^()]*\))?):)\s+(?=\S)", inner) if not re.match(r"^\s*(?:If|When|Where|A|An|The)\b", inner) or re.match(r"^\s*<strong>", inner) else None
        if lm and not lm.group(1).strip().startswith("<strong>") and len(re.sub(r"<[^>]+>", "", lm.group(1)).split()) > 6: lm = None
        body_ = inner[lm.end():] if lm else inner
        ps = split_points(body_)
        if len(ps) < 2: return m.group(0)
        if lm and not lm.group(1).lstrip().startswith("<strong>") and any(re.match(r"^[^:;<]{1,40}(?:<[^>]+>[^<]*</[^>]+>)?:", re.sub(r"<b class=\"sec\">|</b>", "", x)) for x in split_points(body_)[1:]):
            lm = None; body_ = inner; ps = split_points(body_)
        if lm: lead = lm.group(1) if lm.group(1).lstrip().startswith("<strong>") else "<strong>" + lm.group(1).strip() + "</strong>"
        ps = [re.sub(r"^→\s*", "", x) for x in ps]
        return "<li>" + lead + '<ul class="mpt">' + "".join(f"<li>{cap(x)}</li>" for x in ps) + "</ul></li>"
    return re.sub(r"<li>((?:(?!<li>|</li>).)*)</li>", one, html, flags=re.S)

def g_ifr(arg, lines):
    rows, conds, mode = [], [], 0
    for l in lines:
        if l.strip() == "---": mode = 1; continue
        (conds if mode else rows).append(l)
    h = "".join(f'<div class="if-n">{i}</div><div class="if-a"><span>{inline(cells(r)[0])}</span></div><div class="if-e">=</div><div class="if-b">{multi(cells(r)[1])}</div>' for i, r in enumerate(rows, 1))
    c = (f'<div class="if-c"><b>{arg or "Conditions"}</b><ol>' + "".join(f"<li>{inline(x)}</li>" for x in conds) + "</ol></div>") if conds else ""
    return f'<div class="g-ifr">{h}</div>{c}'

def g_compare(arg, lines):
    terms = cells(lines[0].lstrip("@ "))
    rows = [cells(l) for l in lines[1:]]
    tiles = []
    for j, t in enumerate(terms):
        body = "".join(f'<div class="cp-r"><i>{inline(r[0])}</i>{multi(r[j+1]) if j+1 < len(r) else ""}</div>' for r in rows)
        tiles.append(f'<details class="cp-t k{j}"><summary class="cp-h"><span class="sh">{inline(t)}</span></summary>{body}</details>')
    # 1.15.34 SIDE-BY-SIDE RULE (Anand, 16-11-2026): "Only do side by side for comparisons." {compare stack} = separate definitions
    # or rules, shown one below the other at full width; plain {compare} stays side by side for real comparisons.
    stk = " cmp-stack" if "stack" in (arg or "").split() else ""
    return f'<div class="g-cmp n{len(terms)}{stk}">{"".join(tiles)}</div>'

def g_flow(arg, lines):
    out = []
    for i, l in enumerate(lines, 1):
        c = cells(l)
        det = ((inline(c[1]) if len(split_points(c[1])) < 2 else multi(c[1])) if len(c) > 1 and c[1].strip() else "")
        if det:  # Anand, 14-11-2026: each step folds; its name is the heading
            out.append(f'<div class="fl-s"><div class="fl-n">{i}</div><details class="fl-x"><summary><b>{inline(c[0])}</b></summary><div class="fl-d">{det}</div></details></div>')
        else:
            out.append(f'<div class="fl-s"><div class="fl-n">{i}</div><div class="fl-x"><b>{inline(c[0])}</b></div></div>')
    return f'<div class="g-flow">{"".join(out)}</div>'

def g_eqn(arg, lines):
    out, after_eq = [], False
    for l in lines:
        t = l.strip()
        if t in ("+", "−", "-", "×", "=", "÷"):
            out.append(f'<div class="eq-o">{"−" if t == "-" else t}</div>'); after_eq = t == "="; continue
        c = cells(t)
        out.append(f'<div class="eq-p{" res" if after_eq else ""}"><b>{inline(c[0])}</b>{("<span>" + inline(c[1]) + "</span>") if len(c) > 1 and c[1] else ""}</div>')
    return f'<div class="g-eqn">{"".join(out)}</div>'

LD_COL = ["blue", "green", "orange", "pink", "violet", "teal", "amber", "indigo"]
def ld_amount(v):
    # SECTION ORDER LADDER RULE (1.28.1): the largest rupee amount in a bar label, for bar height
    best = 0
    for m in re.finditer(r"₹\s*([\d,.]+)\s*(lakh|crore)?", v):
        x = float(m.group(1).replace(",", "") or 0) * {"lakh": 1e5, "crore": 1e7}.get(m.group(2) or "", 1)
        best = max(best, x)
    return best
def g_ladder_sec(lines):
    # SECTION ORDER LADDER RULE (1.28.1, Anand 29-11-2026): bars in section order, grouped ("> header" starts a
    # group, e.g. an offence and its repeat), each bar's height set by its amount, not by its position
    groups, k = [], 0
    for l in lines:
        t = l.strip()
        if t.startswith("> "): groups.append([t[2:], []]); continue
        if not groups: groups.append(["", []])
        groups[-1][1].append(t)
    top = max([ld_amount(cells(t)[0]) for g in groups for t in g[1]] + [1])
    out = []
    for head, rows in groups:
        bars = []
        for t in rows:
            c = cells(t); h = 35 + round(65 * ld_amount(c[0]) / top)
            bars.append(f'<div class="ld-s" style="--k:var(--{LD_COL[k % len(LD_COL)]})"><div class="ld-w"><div class="ld-b" style="height:{h}%"><b>{inline(c[0])}</b></div></div><span>{inline(c[1])}</span></div>'); k += 1
        gh = f'<div class="ld-gh">{inline(head)}</div>' if head else ""
        out.append(f'<div class="ld-g" style="flex:{len(rows)}">{gh}<div class="ld-row">{"".join(bars)}</div></div>')
    return f'<div class="g-ladder ld-sec">{"".join(out)}</div>'

def g_ladder(arg, lines):
    if arg.strip() == "sec": return g_ladder_sec(lines)
    n = len(lines)
    out = "".join(f'<div class="ld-s"><div class="ld-w"><div class="ld-b" style="height:{35 + i * (65 // max(1, n - 1))}%"><b>{inline(cells(l)[0])}</b></div></div><span>{inline(cells(l)[1])}</span></div>' for i, l in enumerate(lines))
    return f'<div class="g-ladder">{out}</div>'

def g_verdict(arg, lines):
    out = []
    for l in lines:
        v, h, *x = cells(l) + [""]
        k = {"✓": "yes", "✗": "no", "⚠": "cond"}.get(v, "cond")
        out.append(f'<div class="vd {k}"><div class="vd-v">{v}</div><div class="vd-x"><b>{inline(h)}</b>{((" → " + inline(x[0])) if len(split_points(x[0])) < 2 else multi(x[0])) if x and x[0] else ""}</div></div>')
    return f'<div class="g-vd">{"".join(out)}</div>'

def g_oldnew(arg, lines):
    out = []
    for l in lines:
        it, old, new, k = (cells(l) + ["chg"])[:4]
        out.append(f'<div class="on {k}"><div class="on-i">{inline(it)}</div><div class="on-o"><i>Old</i>{multi(old, "")}</div><div class="on-a">→</div><div class="on-n"><i>Now</i>{multi(new, "")}</div></div>')
    leg = '<div class="on-leg"><span class="same">same</span><span class="chg">changed</span><span class="add">new</span></div>'
    return f'<div class="g-on">{leg}{"".join(out)}</div>'

def g_bars(arg, lines):
    rows = [cells(l) for l in lines]
    mx = max(float(r[1]) for r in rows) or 1
    out = "".join(f'<div class="br-l">{inline(r[0])}</div><div class="br-t"><div class="br-f" style="width:{max(4, float(r[1]) / mx * 100):.0f}%"><b>{r[1]}</b></div>{("<span>" + inline(r[2]) + "</span>") if len(r) > 2 and r[2] else ""}</div>' for r in rows)
    return f'<div class="g-bars">{out}</div>'

def g_mnemo(arg, lines):
    out = "".join(f'<div class="mn-r"><div class="mn-l">{cells(l)[0]}</div><div class="mn-x">{inline(cells(l)[1])}</div></div>' for l in lines)
    return f'<div class="g-mn"><div class="mn-w">{arg}</div>{out}</div>'

def g_tree(arg, lines):
    # FOLDED BRANCH RULE (1.18.4): a branch with detail is a fold card (closed), its label the summary; a bare label stays a plain box
    def leaf(l):
        c = cells(l); lab = inline(c[0])
        if len(c) < 2 or not c[1].strip():
            return f'<div class="tr-lf"><b>{lab}</b></div>'
        # 1.21.7 (Anand, 22-11-2026, Day 9 n40): a branch may hold {ls}item|item{/ls}: numbered coloured boxes, in the order written
        src, found = lead_lists(c[1]) if "{ls}" in c[1] else (c[1], [])
        det = inline(src) if len(split_points(src)) < 2 else multi(src)
        if found: det = lead_lists_html(det, found)
        return f'<details class="tr-lf tr-fd"><summary><b>{lab}</b></summary><div class="tr-d">{det}</div></details>'
    out = "".join(leaf(l) for l in lines)
    # NO REPEAT ROOT RULE (1.18.5): {tree} with no root label (the fold title already names it) draws no root pill
    if not arg.strip():
        return f'<div class="g-tree tr-nr"><div class="tr-br">{out}</div></div>'
    return f'<div class="g-tree"><div class="tr-root">{inline(arg)}</div><div class="tr-br">{out}</div></div>'

GRAPHICS = {"timeline": g_timeline, "nums": g_nums, "ifr": g_ifr, "compare": g_compare, "flow": g_flow, "eqn": g_eqn,
            "ladder": g_ladder, "verdict": g_verdict, "oldnew": g_oldnew, "bars": g_bars, "mnemo": g_mnemo, "tree": g_tree}
GRE = re.compile(r"^\{(" + "|".join(GRAPHICS) + r")(?: ([^}]*))?\}\n(.*?)\n\{/\1\}", re.S | re.M)

REF_ITEMS = re.compile(r"\b([Ii]tems?) ((?:[a-z]|[ivx]{1,4})(?:(?:, | and | or | to )(?:[a-z]|[ivx]{1,4}))*)\b(\s*\(([^()<>]*)\))?")
REF_CLAUSES = re.compile(r"\b([Cc]lauses?|[Ss]ub-clauses?) (\([a-z0-9ivx]{1,4}\)(?:(?:, | and | or | to )\([a-z0-9ivx]{1,4}\))*)")
def bold_refs(h):
    """1.15.7 (Anand, 15-11-2026): where a point refers back to listed items ('items d, f, g and h (conveyance
    allowance, ...)', 'item f', 'Items j and k', 'clauses (g), (j) and (m)'), the item letters and the names in
    the bracket right after them are bold, so the reader links them to the list."""
    def items(m):
        letters = "".join(x if re.fullmatch(r", | and | or | to ", x) else "<strong>" + x + "</strong>" for x in re.split(r"(, | and | or | to )", m.group(2)))
        br = ""
        if m.group(3):
            inner = m.group(4)
            if inner.strip() and not re.match(r"\s*(Sec|Secs|r|rr|para|Art)\b", inner):
                toks = [x for x in re.split(r"(, | and | or | to )", m.group(2)) if not re.fullmatch(r", | and | or | to ", x)]
                names = re.split(r"(,? and |, )", inner)
                parts = [x for x in names if not re.fullmatch(r",? and |, ", x)]
                if " to " not in m.group(2) and len(toks) > 1 and len(parts) == len(toks):
                    inner_b = "".join(x if re.fullmatch(r",? and |, ", x) else "<strong>" + x + "</strong>" for x in names)
                else:
                    inner_b = "<strong>" + inner + "</strong>"
                br = m.group(3)[:m.group(3).index("(")] + "(" + inner_b + ")"
            else:
                br = m.group(3)
        return m.group(1) + " " + letters + br
    def clauses(m):
        return m.group(1) + " " + re.sub(r"\(([a-z0-9ivx]{1,4})\)", r"(<strong>\1</strong>)", m.group(2))
    parts = re.split(r"(<[^>]+>)", h)
    # only touch text outside tags; keep a running flag so text inside <summary> titles is left alone
    out = []
    for p in parts:
        if p.startswith("<"): out.append(p); continue
        p = REF_ITEMS.sub(items, p)
        p = REF_CLAUSES.sub(clauses, p)
        out.append(p)
    return "".join(out)

NEG_BOLD = re.compile(r"\b(?:(?:does|do|did|is|are|was|were|may|shall|need|must|will|would|should|could|can|has|have|had)\s+not|cannot|never|(?:does|do|is|are|was|were|has|have|can|will|need)n['’]t|won['’]t)\b(?!\s+(?:less|more|exceeding|below|above|later|earlier)\b)", re.I)
def bold_neg(h):
    """1.15.9 (Anand, 15-11-2026): negations ('does not', 'cannot', 'need not', 'never' ...) are bold for emphasis,
    except limit phrases such as 'not less than' / 'not more than' / 'not exceeding'. Text inside tags is left alone."""
    out, strong = [], 0
    for p in re.split(r"(<[^>]+>)", h):
        if p.startswith("<"):
            if re.match(r"<(strong|b)\b", p): strong += 1
            elif re.match(r"</(strong|b)>", p): strong = max(0, strong - 1)
            out.append(p); continue
        out.append(p if strong else NEG_BOLD.sub(lambda m: '<strong class="neg">' + m.group(0) + "</strong>", p))
    return "".join(out)

# 1.22.2 TIME HIGHLIGHT RULE (Anand, 23-11-2026): "Wherever time has been specified in the law, apply a highlight and
# bold the text. Red highlight and green highlight depending on the context. Do it throughout the app."
# A period of time stated by the law (minutes, hours, days, weeks, months, years), with its limit words just before it
# ("within", "at least", "not later than", "up to" ...) and its noun just after it ("notice", "leave", "service" ...),
# is bold in one coloured pill:
#   green (strong.tlg) = time the law GIVES: leave, holidays, breaks, benefit or pension periods, terms of office, validity, extensions;
#   red   (strong.tlr) = time the law LIMITS or DEMANDS: deadlines, notice, limitation, qualifying service, look-back periods,
#                        waiting, imprisonment, maximums. Red is the default.
# Ages ("the age of 58 years", "a child below three months") and wage measures ("15 days' wages") are not time limits: plain.
# The number keeps its <b class="n"> inside the pill, so the hide-numbers drill still masks it.
# Inside a bold run the pill is a <span> (same look). Notes and Extras only: questions and flashcards are untouched
# (a highlight there would give the answer away). Off on days with no statute (TIME_OFF_DAYS: accounting numericals, history).
TIME_ON = True
TIME_OFF_DAYS = set()   # CA app: TIME HIGHLIGHT is on only for law and tax days (P2, P3 or P5 in the title), see __main__
_NUMW = (r"(?:(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?"
         r"|one hundred(?: and)? \w+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen"
         r"|sixteen|seventeen|eighteen|nineteen|hundred)")
_NUMT = rf"(?:\d+(?:\.\d+)?(?:\s*(?:½|1/2))?|{_NUMW}(?: and a half)?|\d+½)"
_UNITW = r"(?:(?:working|calendar|clear|consecutive|continuous|completed|full|successive)\s+)?(?:hours?|days?|weeks?|months?|years?|minutes?)\b(?:['’](?!\w))?"
_CORE = re.compile(rf"^\s*{_NUMT}(?:\s*(?:–|-|to|or|and)\s*{_NUMT})?\s+{_UNITW}\s*$", re.I)
_PH = r"\x01\d+\x02"
_PRE = (r"(?:(?:at least|not less than|not more than|not exceeding|not later than|no later than|within|up to|less than|more than"
        r"|exceeding|at most|at the most|beyond|a minimum of|a maximum of|minimum of|maximum of|over)\s+)?")
_PLAIN = rf"{_NUMT}(?:\s*(?:–|-|to|or|and)\s*{_NUMT})?\s+{_UNITW}"
_POST = r"(?:\s+(?:notice|leave(?: with wages)?|service|imprisonment|break|breaks|interval|holidays?|rest|grace period|cooling[- ]off period|of (?:rest|leave)))?"
TIME_RE = re.compile(rf"(?<![\w(./–\-]){_PRE}(?:{_PH}(?:\s*(?:–|-|to|or|and)\s*{_PH})?|{_PLAIN})(?:(?<=\x02)\s+{_UNITW})?{_POST}(?![\w\x01])", re.I)
_SKIP_AFTER = re.compile(r"^\s*(?:['’]?\s*(?:wages|pay|salary|average|basic|earnings)\b|of (?:age|wages|pay)\b|old\b|of (?:his|her) age"
                         r"|or above\b|and above\b|of age\b|or more of age)", re.I)
_SKIP_BEFORE = re.compile(r"(?:\bages?\b|\baged\b|\bsuperannuation\b|\bretirement\b|\bborn\b|\bbirth\b)[^.;]{0,30}$"
                          r"|(?:child(?:ren)?|infant|baby|son|daughter|person|adult|adolescent|youth|member|worker|employee|he|she)\b[^.;]{0,40}\b(?:below|under|till|until(?: \w+ completes?)?|has completed|who completes|completes?|completed|aged|over|attains?)\s*\W?$", re.I)
_RATE_AFTER = re.compile(r"^\s*(?:a|per|for each|for every|of each)\s+(?:completed\s+)?(?:year|season)\b", re.I)
_RED_HARD = re.compile(r"\b(?:within|notice|limitation|appeal\w*|imprison\w*|jail|prison|deadline|delay\w*|expir\w*|laps\w*|barred"
                       r"|wait\w*|prior|in advance|before|after|report\w*|fil(?:e|ed|ing)|apply|applied|application|intimat\w*|submit\w*"
                       r"|claim\w*|preceding|count back|ago|lays?|laid|not later|no later|at least|not less than|minimum)\b", re.I)
_GREEN = re.compile(r"\b(?:leave|holidays?|breaks?|rest|benefits?|entitle\w*|pension|maternity|nursing|crèche|creche|allowance"
                    r"|grant\w*|extend\w*|extension|valid\w*|in force|term|tenure|office|carr(?:y|ied) forward|accumulat\w*"
                    r"|reinstat\w*|grace|subsistence|sickness|miscarriage|tubectomy|confinement|adopt\w*|commissioning|paternity)\b", re.I)

def _time_cls(left, after, phrase):
    p = phrase.lower()
    if re.search(r"\b(?:notice|imprisonment|interval|cooling)", p): return "tlr"
    if re.search(r"\b(?:leave|holidays?|breaks?|rest|grace period)\b", p): return "tlg"
    if re.match(r"\s*(?:within|not later than|no later than|at least|not less than|a minimum|minimum|beyond)\b", p): return "tlr"
    clause = re.split(r"[.;!?]\s|•", left)[-1][-110:]
    if _RED_HARD.search(clause[-40:]): return "tlr"
    if re.search(r"constitut\w*[^.;]{0,60}\bfor\s*$", clause, re.I): return "tlg"      # a body constituted for N years: its term
    if _GREEN.search(clause) or re.search(r"\b(?:leave|holidays?|benefits?|pension|maternity)\b", re.split(r"[.;]", after)[0][:50], re.I): return "tlg"
    return "tlr"

def bold_time(h):
    if not TIME_ON: return h
    store = []
    def keep(m): store.append(m.group(0)); return f"\x01{len(store) - 1}\x02"
    s = re.sub(r'<b class="n">(?:[^<]|<span class="wb"> </span>)*</b>', keep, h)
    inner = lambda k: re.sub(r"<[^>]+>", "", store[k])
    def plain(x): return re.sub(r"<[^>]+>", " ", re.sub(r"\x01(\d+)\x02", lambda m: inner(int(m.group(1))), x))
    out, last = [], 0
    for m in TIME_RE.finditer(s):
        st, en = m.start(), m.end(); txt = m.group(0)
        if s.rfind("<", 0, st) > s.rfind(">", 0, st): continue           # inside a tag
        # every placeholder in the match must be a time phrase (with any unit written after it)
        ks = [int(k) for k in re.findall(r"\x01(\d+)\x02", txt)]
        if ks:
            core = re.sub(rf"^{_PRE}", "", plain(txt), flags=re.I)
            core = re.sub(rf"{_POST}\s*$", "", core, flags=re.I)
            if not _CORE.match(core): continue
        left = plain(s[max(0, st - 600):st]); after = plain(s[en:en + 200])
        if _SKIP_AFTER.match(after) or _SKIP_BEFORE.search(left[-60:]) or _RATE_AFTER.match(after): continue
        if re.search(r"\byears?\b", plain(txt), re.I) and (re.search(r"\b(?:has |have )?completed\s*$|\bchild(?:ren)? (?:of|aged|between)(?: \d+ ?(?:to|and|–|-) ?)?\s*$", left[-40:], re.I)) \
           and not re.match(r"\s*(?:of\s+(?:continuous\s+)?service|service|in\b|of practice|of standing)", after, re.I): continue   # an age, not a period
        if re.match(r"\s*\d{4}\s", plain(txt)): continue
        # open bold run? (strong/b without a class, other than b.n which is a placeholder now)
        opens = re.findall(r"<(/?)(strong|b)\b[^>]*>", s[:st])
        depth = 0
        for c, _ in opens: depth += -1 if c else 1
        cls = _time_cls(re.sub(r"\s+", " ", left), after, plain(txt))
        tag = "span" if depth > 0 else "strong"
        out.append(s[last:st]); out.append(f'<{tag} class="{cls}">{txt}</{tag}>'); last = en
    out.append(s[last:])
    r = "".join(out)
    return re.sub(r"\x01(\d+)\x02", lambda m: store[int(m.group(1))], r)

def letter_boxes(h):
    """1.15.6 (Anand, 15-11-2026): a sub-list whose items start '**a** · text' (lettered items, e.g. the wages
    add-back items a to i) shows as green boxes with a letter badge; an item saying 'Never counted' is a red box."""
    def ul(m):
        items = re.findall(r"<li>(.*?)</li>", m.group(1), flags=re.S)
        if len(items) < 2 or not all(re.match(r"\s*<strong>[a-z](?:, [a-z])*</strong> · ", x) for x in items): return m.group(0)
        out = []
        for x in items:
            mm = re.match(r"\s*<strong>([^<]+)</strong> · (.*)", x, flags=re.S)
            cls = ' class="no"' if re.match(r"never counted", mm.group(2).strip(), flags=re.I) else ""
            out.append(f'<li{cls}><b class="lb">{mm.group(1)}</b><span>{mm.group(2).strip()}</span></li>')
        return '<ul class="lbox">' + "".join(out) + "</ul>"
    return re.sub(r"<ul>\s*((?:<li>(?:(?!</?ul).)*?</li>\s*)+)</ul>", ul, h, flags=re.S)

BOXMAX = 170
OWNLAB = re.compile(r"\s*<strong>(?:([A-Z])\.|\(([a-z]{1,4})\)|([ivx]{1,4})\.)\s+(?![A-Z]\.)(?=\S)(.*)", re.S)
def own_label(x):
    """1.25.1 OWN LABEL RULE (Anand, 26-11-2026: "Why have serial numbers in 1, 2, 3 etc and have A, B, C also?", on
    Day 11 'Four parts of today's notes'). A numbered list whose every item opens with its own label inside the bold
    lead ('**A. Recording**', '**(a) Speech**', '**ii. ...**') shows that label in the round badge, and the label is
    taken out of the bold text, so an item never carries two serials. Returns (badge, rest) or None."""
    m = OWNLAB.match(x)
    if not m: return None
    return (m.group(1) or m.group(2) or m.group(3)), "<strong>" + m.group(4)

def clause_boxes(h):
    """1.15.21 CLAUSE-BOX RULE (Anand, 16-11-2026): "bring back the original 15 points and have them in their own small
    compact colored boxes. Apply this throughout the app". A numbered list inside a headed box (details.grp) whose every
    item is one short point (no sub-list other than its own split sentences, at most BOXMAX characters of text) shows each item as its own
    compact coloured box (the 1.15.20 lead-in box style: number badge, colours cycling blue, teal, violet, amber).
    An item written '**a** · text' shows its clause letter in the badge instead of a number (statutory clause lists
    such as Sec. 18(2)(a) to (o), one clause per item, never merged)."""
    def one(m):
        lis = _top_lis(m.group(2))
        if len(lis) < 2: return m.group(0)
        for x in lis:
            if re.search(r"<(?:ol|table|details|div|span class=\"lsx|ul(?! class=\"mpt\"))", re.sub(r'<ul class="mpt">.*?</ul>', "", x, flags=re.S)) or x.count("<ul") > 1: return m.group(0)
            if len(re.sub(r"<[^>]+>", "", x).strip()) > BOXMAX: return m.group(0)
        out = []
        own = [own_label(x.strip()) for x in lis]
        if not all(own): own = None
        for k, x in enumerate(lis):
            x = x.strip(); badge = str(k + 1)
            if own: badge, x = own[k]
            mm = re.match(r"<strong>([a-z]{1,2})</strong> · (.*)", x, flags=re.S)
            if mm: badge, x = mm.group(1), mm.group(2)
            out.append(f'<span class="lsi"><b class="lsn">{badge}</b><span>{x}</span></span>')
        return m.group(1) + '<div class="lsx cbx">' + "".join(out) + "</div>"
    return re.sub(r'(<details class="grp"><summary>.*?</summary><div class="grp-b">)\s*<ol>((?:(?!</?ol\b).)*?)</ol>(?=\s*</div></details>)', one, h, flags=re.S)

def letter_ol(h):
    """1.18.12 LETTERED LIST RULE (Anand, 19-11-2026): "Instead of numbers, can this be made alphabetical numbered as
    given in the section numbers? Do it only for this section" (Day 7, Sec. 2(y), 'The eleven items that wages do not
    include'). A numbered list that stays a plain list (e.g. it holds {ls} sub-boxes, so clause_boxes() leaves it) and
    whose every item is written '**a** · text' shows the clause letter in the round badge instead of 1, 2, 3."""
    def one(m):
        lis = _top_lis(m.group(1))
        own = [own_label(x) for x in lis]
        if len(lis) >= 2 and all(own):  # 1.25.1 OWN LABEL RULE for a list that stays a plain list
            return "<ol>" + "".join(f'<li data-l="{b}">{r}</li>\n' for b, r in own) + "</ol>"
        if len(lis) < 2 or not all(re.match(r"\s*<strong>[a-z]{1,2}</strong> · ", x) for x in lis): return m.group(0)
        return "<ol>" + "".join(re.sub(r"^\s*<strong>([a-z]{1,2})</strong> · ", r'<li data-l="\1">', x, count=1) + "</li>\n" for x in lis) + "</ol>"
    return re.sub(r"<ol>((?:(?!</?ol\b).)*?)</ol>", one, h, flags=re.S)

LS = re.compile(r"\{ls\}(.*?)\{/ls\}", re.S)
def lead_lists(text):
    """1.15.20 LEAD-IN LIST RULE (Anand, 16-11-2026): an enumeration inside a sentence is written as a lead-in that
    ends with "the following:" plus {ls}item|item|item{/ls}; the items show below the lead-in as numbered, compact,
    coloured boxes. The block also ends the sentence, so the text after {/ls} starts the next sub-point."""
    found = []
    def one(m):
        items = [x.strip() for x in m.group(1).split("|") if x.strip()]
        assert len(items) >= 2, "{ls} needs at least 2 items: " + m.group(1)[:60]
        found.append(items); return f"LSTK{chr(65 + len(found) - 1)}X."
    return LS.sub(one, text), found
def ls_item(k, x):
    """1.20.2 EXPLAINED BOX RULE (Anand, 22-11-2026: "If an explanation of a topic can be shown inside a collapsible
    card, build it like that. I dont want to scroll down to see what it is. Also make it in order"). An item written
    'Name:: explanation' is a fold box: the numbered name is the summary (closed, chevron at the right) and the
    explanation opens inside the same box, its sentences and semicolon parts as bullets. A plain item stays a plain box."""
    name, sep, expl = x.partition("::")
    if not sep or not expl.strip():
        return f'<span class="lsi"><b class="lsn">{k + 1}</b><span>{inline(x)}</span></span>'
    ps = split_points(expl.strip())
    b = '<ul class="mpt">' + "".join(f"<li>{inline(cap(p))}</li>" for p in ps) + "</ul>" if len(ps) > 1 else f"<p>{inline(cap(expl.strip()))}</p>"
    return f'<details class="lsi lsd"><summary><b class="lsn">{k + 1}</b><span>{inline(name.strip())}</span></summary><div class="lsd-b">{b}</div></details>'
def lead_lists_html(html, found):
    for i, items in enumerate(found):
        tag = "div" if any("::" in x for x in items) else "span"
        box = f'<{tag} class="lsx{" lsxd" if tag == "div" else ""}">' + "".join(ls_item(k, x) for k, x in enumerate(items)) + f"</{tag}>"
        html = re.sub(rf"LSTK{chr(65 + i)}X\.?", lambda _: box, html)
    return html

def body(text):
    blocks = {}
    def put(html):
        k = f"BLOCK{len(blocks)}X"; blocks[k] = html; return f"\n\n{k}\n\n"
    def gfx(m):
        raw = re.sub(r"\[\[([^|\]]+)\|([^\]]+)\]\]", lambda f: "[[" + f.group(1) + "¦" + f.group(2) + "]]", m.group(3))
        lines = [l for l in raw.split("\n") if l.strip()]
        title = ""
        if lines and lines[0].startswith("# "):
            title = f'<summary class="g-title"><span class="sh">{inline(lines[0][2:])}</span></summary>'; lines = lines[1:]
        tag = "details" if title else "figure"  # Anand, 14-11-2026: a titled graphic folds like a card
        return put(f'<{tag} class="gfx gfx-{m.group(1)}{" titled" if title else ""}">{title}<div class="gfx-b">{GRAPHICS[m.group(1)](m.group(2) or "", lines)}</div></{tag}>')
    text = GRE.sub(gfx, text)
    text, lsf = lead_lists(text)
    text = re.sub(r"\{eq\}(.*?)\{/eq\}", lambda m: put('<div class="eq">' + md(m.group(1)).replace("<p>", "").replace("</p>", "") + "</div>"), text, flags=re.S)
    text = re.sub(r"\{pm\}(.*?)\{/\}(.*?)\{/pm\}", lambda m: put(f'<div class="pm"><div class="p">{md(m.group(1))}</div><div class="m">{md(m.group(2))}</div></div>'), text, flags=re.S)
    text = re.sub(r"\{rawtraps\}(.*?)\{/rawtraps\}", lambda m: put(fold_traps(highlight(m.group(1)))), text, flags=re.S)
    if "{traps}" in text:
        t = "".join(f'<div class="trap"><p><b>{i+1}. {a}</b></p><p class="w">✗ Wrong belief: {w}</p><p class="r">✓ Rule: {r}</p></div>' for i, (a, w, r) in enumerate(TRAPS12))
        text = text.replace("{traps}", put(fold_traps(highlight(t))))
    text = re.sub(r"(^### .*?)\s*\{p=\d+\}", r"\1", text, flags=re.M)
    text = re.sub(r"(^(?:\d+\.|-) .*\n)\n(?=1\. )", r"\1\n<!-- -->\n\n", text, flags=re.M)
    html = md(text)
    for k, v in blocks.items():
        html = html.replace(f"<p>{k}</p>", v)
    html = lead_lists_html(html, lsf)
    h = sub_cards(group_headed(html))
    h = letter_ol(clause_boxes(letter_boxes(bold_time(bold_neg(bold_refs(h))))))
    return h if META else neg_lis(neg_cards(fold_old(h)))


def _match_close(html, start, tag):
    """index just after the closing tag that matches the opening tag at html[start]."""
    depth = 0
    for x in re.finditer(rf"<(/?){tag}\b[^>]*>", html[start:]):
        depth += -1 if x.group(1) else 1
        if depth == 0: return start + x.end()
    return len(html)

def _top_lis(inner):
    out, i = [], 0
    while True:
        j = inner.find("<li>", i)
        if j < 0: break
        k = _match_close(inner, j, "li"); out.append(inner[j + 4:k - 5]); i = k
    return out

LEAD = re.compile(r"^\s*<strong>(.+?)</strong>\s*((?:\([^()]*\))?)\s*:?\s*", re.S)
def sub_cards(html):
    """Anand, 14-11-2026: a numbered point that opens with a bold label becomes its own small card
    (label as its heading, the rest as its body). A point related to the one before it joins that card
    as a separate point inside it: '**+ Label**: text' (with its own lead) or '**+** text' (no lead).
    '**Card heading | Label**: text' gives the card its own heading and keeps the label as the first point's lead.
    Other unlabelled neighbours stay as a numbered list.
    Lists inside a headed box (section.grp), graphics and traps are left alone."""
    out, pos = [], 0
    for m in re.finditer(r"<(section|figure|details|div)\b[^>]*>|<ol>", html):
        if m.start() < pos: continue
        if m.group(0) != "<ol>":
            end = _match_close(html, m.start(), m.group(1)); out.append(html[pos:end]); pos = end; continue
        end = _match_close(html, m.start(), "ol")
        lis = _top_lis(html[m.start() + 4:end - 5])
        if not any(LEAD.match(li) or (not META and is_old(li)) for li in lis):
            out.append(html[pos:end]); pos = end; continue
        out.append(html[pos:m.start()]); plain = []; card = None
        def flush():
            if plain: out.append("<ol>" + "".join(f"<li>{x}</li>" for x in plain) + "</ol>"); plain.clear()
        def close():
            nonlocal card
            if not card: return
            head, pts = card
            if len(pts) == 1 and not pts[0][0]:
                r = pts[0][1]
                body = r if r.startswith("<ul") or not r else f"<p>{r}</p>"
            else:
                body = '<ol class="scl">' + "".join(
                    f"<li>{f'<strong>{ld}</strong>' + ('' if r.startswith('<ul') else ': ') if ld else ''}{r}</li>" for ld, r in pts) + "</ol>"
            out.append(f'<details class="sc"><summary><span class="sh">{head}</span></summary><div class="sc-b">{body}</div></details>')
            card = None
        for li in lis:
            lm = LEAD.match(li)
            if not lm and not META and is_old(li):  # Anand, 14-11-2026: an old-law line is its own foldable card
                close(); flush(); out.append(old_card(li)); continue
            if not lm:
                close(); plain.append(li); continue
            lab = lm.group(1).strip().rstrip(":").strip(); rest = li[lm.end():].strip()
            if not rest:  # Anand, 17-11-2026 (EMPTY CARD RULE): a wholly bold point is text, never a card head with no body
                t = lab[1:].strip() if lab.startswith("+") else lab
                if lab.startswith("+") and card: card[1].append(("", t)); continue
                close(); plain.append(f"<strong>{t}</strong>"); continue
            if re.fullmatch(r"(?:\+\s*)?Old (?:law|Act)", lab): lab = lab.replace("Old Act", "Old law")
            rest = re.sub(r"^,\s*", "", rest)  # Anand, 19-11-2026 (STRAY COMMA RULE): "**X**, also called Y: ..." never opens the body with a comma
            if rest and not rest.startswith("<"): rest = cap(rest)
            x = f' <span class="sc-x">{lm.group(2)}</span>' if lm.group(2) else ""
            eq = re.match(r'((?:<ul class="mpt"><li>)?)=', rest)
            if eq:  # Anand, 30-11-2026 (EQUALS LEAD RULE): "**X** = Y" never opens a point with a bare "="; the point repeats the term: "X = Y"
                ld0 = lab[1:].strip() if lab.startswith("+") else lab
                term = ld0.split(" | ", 1)[1] if " | " in ld0 else ld0
                rest = f"{eq.group(1)}{term} {rest[len(eq.group(1)):]}"
                if lab.startswith("+") and card: card[1].append(("", rest)); continue
                if " | " in lab: lab = lab.split(" | ", 1)[0]
            if lab.startswith("+") and card:
                ld = lab[1:].strip(); card[1].append((ld + x if ld else "", rest)); continue
            assert not lab.startswith("+"), "a '+' point needs a labelled point before it: " + lab[:60]
            close(); flush()
            if " | " in lab:
                h, ld = lab.split(" | ", 1); card = (h, [(ld + x, rest)])
            else:
                card = (lab + x, [("", rest)])
        close(); flush(); pos = end
    out.append(html[pos:])
    return "".join(out)

OLD_START = re.compile(r"^(?:Old\b(?! age| ratio| partners?\b| profit)|The old\b|Under the old\b|Earlier (?:Act|law)\b|Formerly\b|Before the Code\b)", re.I)
OLD_LAWWORD = re.compile(r"\b(?:Act|law|Sec|Secs|CLRA|Code|Rules?|Schedule|section)\b|\b(?:19[2-9]\d|200\d)\b|\"")
NEG = re.compile(r"\b(?:not|never|no|nor|neither|none|cannot|nothing|nobody)\b|n't\b", re.I)
NEG_COND = re.compile(r"^\s*(?:<[^>]+>\s*)*(?:If|When|Where|Unless|Whether)\b", re.I)
NEG_SKIP = re.compile(r"\b(?:UPSC|asked|past papers?|not yet)\b", re.I)
NEG_ABBR = re.compile(r"(?:\bSecs?|\brr?|\bArts?|\bNo|\bCh|\bparas?|\bvs?|\bi\.e|\be\.g|\bRs|\bSch|\bQ)\.$")
NEG_LOG = []
def _sentences(inner):
    parts = re.split(r'(?<=[.!?])\s+(?=(?:<[^>]+>)*["\u201c\u2018(A-Z])', inner)
    out = []
    for p in parts:
        if out and NEG_ABBR.search(_plain(out[-1])): out[-1] += " " + p
        else: out.append(p)
    return out
def _is_neg(sent):
    t = _plain(sent)
    return bool(NEG.search(t)) and not NEG_COND.match(sent) and not NEG_SKIP.search(t)
def neg_cards(html):
    """Anand, 15-11-2026: a lone point at card level that says what is NOT so (an exclusion, a "never",
    a "may not") sits in its own red-edged box, apart from the green-edged points around it. In a
    paragraph that mixes facts, only the NOT sentences move into the red box; the rest stays as text."""
    out, pos, depth, skip = [], 0, 0, 0
    VOID = {"br", "img", "hr", "input", "meta", "link", "wbr", "source"}
    for m in re.finditer(r"<(/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?(/?)>", html):
        if m.start() < skip: continue
        tag = m.group(2).lower()
        if tag in VOID or m.group(3): continue
        if m.group(1): depth -= 1; continue
        if depth == 0 and tag == "p" and m.group(0) == "<p>":
            end = _match_close(html, m.start(), "p")
            inner = html[m.end():end - len("</p>")]
            sents = _sentences(inner)
            if any(_is_neg(x) for x in sents):
                out.append(html[pos:m.start()])
                run_neg, buf = None, []
                def flush():
                    if not buf: return
                    j = " ".join(buf)
                    out.append(f'<div class="negc"><div class="negc-b">{j}</div></div>' if run_neg else f"<p>{j}</p>")
                    if run_neg: NEG_LOG.append(_plain(j))
                for x in sents:
                    n = _is_neg(x)
                    if n != run_neg: flush(); buf = []; run_neg = n
                    buf.append(x)
                flush()
                pos = skip = end
                continue
        depth += 1
    out.append(html[pos:])
    return "".join(out)

# 1.15.33 RED EXCLUSION RULE (Anand, 16-11-2026): "exclusions are only inside red box … throughout the app and for future builds".
# A bullet whose own text is an exclusion ("are left out", "is excluded", "does not include/cover/apply") gets class neg-li and
# shows as a red box. Nested lists and folds inside it are ignored when testing; Old-law bullets and bullets already on the red side
# of a {pm} box are left alone (the CSS keeps those plain).
EXCL = re.compile(r"\b(?:exclud(?:e|es|ed|ing)|left out|kept out|leaves? out|outside (?:the )?(?:scope|ambit|definition|purview)|"
                  r"(?:does|do|did|shall|will|is|are)\s+not\s+(?:include|cover|apply|extend)|not (?:included|covered|apply|applicable))\b", re.I)
NEG_LI_SKIP = re.compile(r"\bfirst day\b|\bcount(?:ing|ed)\b|=|\bmore than that\b|\bincludes\b.*\bexcludes\b", re.I)
NEG_LI_LOG = []
def neg_lis(html):
    out, pos = [], 0
    for m in re.finditer(r"<li(\s[^>]*)?>", html):
        if m.start() < pos: continue
        attrs = m.group(1) or ""
        if "old-li" in attrs or "neg-li" in attrs: continue
        end = _match_close(html, m.start(), "li")
        inner = html[m.end():end - len("</li>")]
        own = re.sub(r"<(ul|ol|details|div|table)\b.*?</\1>", " ", inner, flags=re.S)
        t = _plain(own)
        sents = [x for x in _sentences(own) if _plain(x)]
        if t and sents and all(EXCL.search(_plain(x)) or _is_neg(x) for x in sents) and EXCL.search(t) \
                and not NEG_COND.match(own) and not NEG_SKIP.search(t) and not NEG_LI_SKIP.search(t) and not is_old(own):
            cls = re.search(r'class="([^"]*)"', attrs)
            na = attrs.replace(cls.group(0), f'class="{cls.group(1)} neg-li"') if cls else attrs + ' class="neg-li"'
            out.append(html[pos:m.start()]); out.append(f"<li{na}>"); pos = m.end()
            NEG_LI_LOG.append(t)
    out.append(html[pos:])
    return "".join(out)

def _plain(h): return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", h)).strip()
def is_old(h):
    """True when a point or line states the position under the repealed law (Anand, 14-11-2026: such lines fold)."""
    t = _plain(h).lstrip("+ ").strip()
    return bool(OLD_START.match(t)) and bool(OLD_LAWWORD.search(t[:110]))
def _strip_old_prefix(h):
    h = re.sub(r"^\s*<strong>\s*\+?\s*Old (?:law|Act)\s*:?\s*</strong>\s*:?\s*", "", h)
    h = re.sub(r"^\s*Old (?:law|Act)\s*:\s*", "", h)
    if h and not h.startswith("<"): h = cap(h)
    return h
def old_card(h):
    b = _strip_old_prefix(h.strip())
    body = b if b.startswith("<ul") else f"<p>{b}</p>"
    return f'<details class="sc old"><summary><span class="sh">Old law</span></summary><div class="sc-b">{body}</div></details>'
META = False  # set by notes(): summary cards (overview, §0, maps, coverage) keep their lists flat
def fold_old(html):
    """Every old-law point, bullet or paragraph left in the notes folds under an "Old law" heading.
    The outer item is tried first; an item already inside an old-law card is left alone."""
    out, pos = [], 0
    pat = re.compile(r'<details class="sc[^"]*"><summary><span class="sh">(.*?)</span>|<li>|<p>', re.S)
    while True:
        m = pat.search(html, pos)
        if not m: out.append(html[pos:]); break
        if m.group(0).startswith("<details"):
            if is_old(m.group(1)) or "sc old" in m.group(0):
                end = _match_close(html, m.start(), "details"); out.append(html[pos:end]); pos = end; continue
            out.append(html[pos:m.end()]); pos = m.end(); continue
        tag = "li" if m.group(0) == "<li>" else "p"
        end = _match_close(html, m.start(), tag)
        inner = html[m.end():end - len(tag) - 3]
        test = re.sub(r'^\s*<ul class="mpt"><li>', "", inner)
        if is_old(test) and not re.match(r"\s*<strong>(?!\s*\+?\s*Old)", inner):
            out.append(html[pos:m.start()])
            card = old_card(inner)
            out.append(f'<li class="old-li">{card}</li>' if tag == "li" else card)
            pos = end; continue
        out.append(html[pos:m.end()]); pos = m.end()
    return "".join(out)

def fold_traps(h):
    """Anand, 14-11-2026: each trap folds under its name, so he can test himself before he opens it."""
    return re.sub(r'<div class="trap"><p><b>(.*?)</b></p>(.*?)</div>', r'<details class="trap"><summary><b>\1</b></summary>\2</details>', h, flags=re.S)

def group_headed(html):
    """A sub-heading and the list, table or graphic it introduces go into ONE coloured box, so they read as one unit."""
    out, pos = [], 0
    for m in re.finditer(r"(?:<h3>(.*?)</h3>|<p><strong>((?:(?!</p>).)*?)</strong></p>)\s*", html, flags=re.S):
        if m.start() < pos: continue
        rest = html[m.end():]
        t = re.match(r"<(ol|ul|table|figure|details|div)\b", rest)
        if not t and m.group(1):  # a ### heading over paragraphs and graphics: the box runs to the next ### heading
            nx = rest.find("<h3>"); end = len(rest) if nx < 0 else nx
            if not rest[:end].strip(): continue
            out.append(html[pos:m.start()])
            out.append(f'<details class="grp"><summary><span class="sh">{m.group(1)}</span></summary><div class="grp-b">{rest[:end]}</div></details>')
            pos = m.end() + end; continue
        if not t: continue
        tag = t.group(1); depth = 0; end = None
        for x in re.finditer(rf"<(/?){tag}\b[^>]*>", rest):
            depth += -1 if x.group(1) else 1
            if depth == 0: end = x.end(); break
        if end is None: continue
        out.append(html[pos:m.start()])
        out.append(f'<details class="grp"><summary><span class="sh">{m.group(1) or m.group(2)}</span></summary><div class="grp-b">{rest[:end]}</div></details>')  # Anand, 14-11-2026: headed boxes fold
        pos = m.end() + end
    out.append(html[pos:])
    return "".join(out)

def notes(path):
    raw = open(path, encoding="utf-8").read()
    secs = []
    for chunk in re.split(r"^## ", raw, flags=re.M)[1:]:
        head, _, rest = chunk.partition("\n")
        attrs = dict(re.findall(r"\{(\w+)=([^}]*)\}", head))
        title = re.sub(r"\s*\{[^}]*\}", "", head).strip()
        badge, name = "", title
        m = re.match(r"((?:Card \d+)|(?:(?:Secs?|Arts?|rr?|paras?|Sch|Ch)\. [^·]+?)|(?:(?:AS|Ind AS|SA|W|C) ?\d+[^·]*?)|(?:Federations)) · (.*)", title)
        if attrs.get("b"): badge, name = attrs["b"], title
        elif m: badge, name = m.group(1).strip(), m.group(2)
        else:
            m = re.match(r"(§\w+) (.*)", title)
            if m: badge, name = m.group(1), m.group(2)
        global META
        META = badge.startswith("§0") or bool(re.match(r"(?:Overview|Coverage|What UPSC|Map of|Chapter map|Numbers to learn|Block \d+ revision)", name, re.I))
        secs.append(dict(id=attrs.get("id", ""), badge=badge, name=name, tag=attrs.get("tag", ""), page=attrs.get("p", ""),
                         h=attrs.get("h", ""), c=attrs.get("c", "teal"), div=bool(attrs.get("div")), html="" if attrs.get("div") else (f'<div class="scope"><b>Applies to</b><span>{inline(attrs["s"])}</span></div>' if attrs.get("s") else "") + body(rest)))
        if attrs.get("o"): secs[-1]["orig"] = [x for x in attrs["o"].split(",") if x]
    return secs

def questions_md(path):
    flash, sets, cur_set, q = [], {}, None, None
    def close():
        nonlocal q
        if q:
            q["q"] = " ".join(q.pop("_stem")).strip()
            if q.get("_q2"): q["q2"] = " ".join(q.pop("_q2"))
            else: q.pop("_q2", None)
            if q.get("_m"):
                rows = q.pop("_m"); h1, h2 = rows[0]
                q["m"] = {"h1": h1, "h2": h2, "l1": [r[0] for r in rows[1:]], "l2": [r[1] for r in rows[1:]], "c": q.pop("_c")}
                q.pop("o", None)
            else: q.pop("_m", None)
            if not q.get("st"): q.pop("st", None)
            if not q.get("t", {}).get("r"): q.pop("t", None)
            for k in ("q", "q2", "x"):
                if k in q: q[k] = frac_only(q[k])
            if "o" in q: q["o"] = [frac_only(o) for o in q["o"]]
            assert "a" in q, q
            sets[cur_set]["q"].append(q); q = None
    mode = None
    for line in open(path, encoding="utf-8").read().splitlines():
        if line.startswith("=== "):
            close()
            hdr = line[4:]
            if hdr == "FLASH": mode = "flash"; continue
            k, name, d = [x.strip() for x in hdr[4:].split("|")]
            cur_set, mode = k, "set"; sets[k] = {"name": name, "d": d, "q": []}; continue
        if mode == "flash":
            if line.strip():
                a, b, r = [x.strip() for x in line.split("||")]
                flash.append({"q": a, "a": highlight(b), "r": r})
            continue
        if line.startswith("PASSAGE: "):
            sets[cur_set].setdefault("p", []).append(line[9:]); continue
        if line.startswith("--- "):
            close(); lab, ref = [x.strip() for x in line[4:].split("|")]
            q = {"s": lab, "r": ref, "_stem": [], "_q2": [], "st": [], "o": [], "_m": [], "t": {"h": [], "r": []}}; continue
        if q is None or not line.strip(): continue
        if re.match(r"^\([A-D]\) ", line): q["o"].append(line[4:].strip())
        elif line.startswith("ANS: "): q["a"] = "ABCD".index(line[5:].strip())
        elif line.startswith("WHY: "): q["x"] = highlight(line[5:].strip())
        elif line.startswith("M: "): q["_m"].append([x.strip() for x in line[3:].split("||")])
        elif line.startswith("CODE: "): q["_c"] = [[int(n) for n in c.split()] for c in line[6:].split(";")]
        elif line.startswith("SI: "): q.setdefault("si", []).append(line[4:].strip())
        elif line.startswith("SII: "): q.setdefault("si", []).append(line[5:].strip())
        elif line.startswith("? "): q["_q2"].append(line[2:].strip())
        elif re.match(r"^\d+\. ", line) and not q["o"]: q["st"].append(re.sub(r"^\d+\. ", "", line).strip())
        else: q["_stem"].append(line.strip())
    close()
    return {"flash": flash, "sets": sets}

FLS = re.compile(r"\{ls( ord)?\}(.*?)\{/ls\}", re.S)
def ls_key(x):
    return re.sub(r"[^0-9a-z]+", " ", re.sub(r"<[^>]+>|\*\*", "", x).casefold()).strip()
def flash_ls(a):
    """1.17.8 ALPHABETICAL FLASHCARD LIST RULE (Anand, 18-11-2026: "Please make it a feature throughout the flashcards
    that the lists are in alphabetical order"). A list in a flashcard answer is written {ls}item|item|item{/ls}; the
    build sorts the items A to Z (case and punctuation ignored), starts each with a capital and shows them as numbered,
    compact coloured boxes, one item per line. {ls ord}...{/ls} keeps the written order (only for a true sequence:
    steps, a chronology, a priority order). Text before or after the list stays as written."""
    def one(m):
        items = [x.strip() for x in m.group(2).split("|") if x.strip()]
        assert len(items) >= 2, "flashcard {ls} needs at least 2 items: " + m.group(2)[:60]
        if not m.group(1): items.sort(key=ls_key)
        items = [re.sub(r"^((?:<[^>]+>)*)([a-z])", lambda c: c.group(1) + c.group(2).upper(), x) for x in items]
        return '<span class="lsx fal">' + "".join(f'<span class="lsi"><b class="lsn">{k + 1}</b><span>{x}</span></span>' for k, x in enumerate(items)) + "</span>"
    return FLS.sub(one, a)

def questions_json(path):
    d = json.load(open(path, encoding="utf-8"))
    for f in d["flash"]: f["a"] = flash_ls(highlight(frac_only(f["a"])))
    for s in d["sets"].values():
        for q in s["q"] + s.get("nokey", []):
            if q.get("x"): q["x"] = highlight(frac_only(q["x"]))
            for k in ("q", "q2"):
                if q.get(k): q[k] = frac_only(q[k])
            for k in ("o", "st", "si"):
                if q.get(k): q[k] = [frac_only(v) for v in q[k]]
    return d

# 1.15.15 (Anand, 15-11-2026): CHAPTER CHIPS. The first concept card of each Chapter of a Labour Code carries a chip
# "Chapter III · Payment of Wages (Secs. 15–25)". Chapter tables are from the India Code arrangement of sections.
CODE_CHAPTERS = {
 "SS": [("I","Preliminary",1,3),("II","Social Security Organisations",4,13),("III","Employees' Provident Fund",14,23),
        ("IV","Employees' State Insurance Corporation",24,52),("V","Gratuity",53,58),("VI","Maternity Benefit",59,72),
        ("VII","Employees' Compensation",73,99),("VIII","Social Security and Cess for Building and Other Construction Workers",100,108),
        ("IX","Social Security for Unorganised, Gig and Platform Workers",109,114),("X","Finance and Accounts",115,121),
        ("XI","Authorities, Assessment, Compliance and Recovery",122,132),("XII","Offences and Penalties",133,138),
        ("XIII","Employment Information and Monitoring",139,140),("XIV","Miscellaneous",141,164)],
 "IR": [("I","Preliminary",1,2),("II","Bi-partite Forums",3,4),("III","Trade Unions",5,27),("IV","Standing Orders",28,39),
        ("V","Notice of Change",40,41),("VI","Voluntary Reference of Disputes to Arbitration",42,42),
        ("VII","Mechanism for Resolution of Industrial Disputes",43,61),("VIII","Strikes and Lock-outs",62,64),
        ("IX","Lay-off, Retrenchment and Closure",65,76),("X","Special Provisions on Lay-off, Retrenchment and Closure in Certain Establishments",77,82),
        ("XI","Worker Re-skilling Fund",83,83),("XII","Unfair Labour Practices",84,84),("XIII","Offences and Penalties",85,89),("XIV","Miscellaneous",90,104)],
 "W":  [("I","Preliminary",1,4),("II","Minimum Wages",5,14),("III","Payment of Wages",15,25),("IV","Payment of Bonus",26,41),
        ("V","Advisory Board",42,42),("VI","Payment of Dues, Claims and Audit",43,50),("VII","Inspector-cum-Facilitator",51,51),
        ("VIII","Offences and Penalties",52,56),("IX","Miscellaneous",57,69)],
 "OSH":[("I","Preliminary",1,2),("II","Registration",3,5),("III","Duties of Employer and Employees",6,15),("IV","Occupational Safety and Health",16,22),
        ("V","Health, Safety and Working Conditions",23,23),("VI","Welfare Provisions",24,24),("VII","Hours of Work and Annual Leave with Wages",25,32),
        ("VIII","Maintenance of Registers, Records and Returns",33,33),("IX","Inspector-cum-Facilitators and Other Authority",34,42),
        ("X","Employment of Women",43,44),("XI","Contract Labour, Inter-State Migrant Workers, etc.",45,93),("XII","Offences and Penalties",94,114),
        ("XIII","Social Security Fund",115,115),("XIV","Miscellaneous",116,143)],
}
CODE_NAME = {"SS":"Code on Social Security, 2020","IR":"Industrial Relations Code, 2020","W":"Code on Wages, 2019","OSH":"OSH Code, 2020"}
CHAP_PAL = ["blue", "orange", "green", "violet", "red", "teal", "pink", "amber", "indigo"]
DAY_CODE = {}   # CA app: no Labour Code days (chapter chips off)
def chapter_chips(day, notes):
    code = DAY_CODE.get(int(day))
    if not code: return
    chap_of = lambda x: next((c for c in CODE_CHAPTERS[code] if c[2] <= x <= c[3]), None)
    cards = []
    for n in notes:
        if n.get("div") or not n.get("id"): continue
        badge = re.sub(r"<[^>]+>", "", n.get("badge", ""))
        m = re.match(r"Secs?\.\s*([^;·]*)", badge)
        if not m: continue
        toks = re.findall(r"(?<![\d(])(\d+)(?:\([^)]*\))*(?:\s*[–-]\s*(\d+))?", m.group(1))
        if not toks: continue
        if len(toks) == 1 and toks[0][1]:            # one range, e.g. "Secs. 115–164": every chapter it spans
            lo, hi = int(toks[0][0]), int(toks[0][1])
            own = [c for c in CODE_CHAPTERS[code] if c[3] >= lo and c[2] <= hi]
            rest = []
        else:                                         # a list: the chapter of the first section starts here
            own = [chap_of(int(toks[0][0]))]
            rest = [chap_of(int(t[0])) for t in toks[1:]] + [chap_of(int(t[1])) for t in toks if t[1]]
        cards.append((n, [c for c in own if c], [c for c in rest if c]))
    starts = {c[0] for _, own, _ in cards for c in own}
    seen = set()
    for n, own, rest in cards:
        chs = []
        for c in own + [c for c in rest if c[0] not in starts]:
            if c[0] not in seen and c not in chs: chs.append(c)
        chs.sort(key=lambda c: c[2])
        if not chs: continue
        for c in chs: seen.add(c[0])
        a0, a1 = chs[0][2], chs[-1][3]
        rng = f"Sec. {a0}" if a0 == a1 else f"Secs. {a0}–{a1}"
        if len(chs) == 1: n["chap"] = f"Chapter {chs[0][0]} · {chs[0][1]} ({rng})"
        else:
            nm = (" and " if len(chs) == 2 else " to ").join([chs[0][0], chs[-1][0]])
            n["chap"] = f"Chapters {nm} · " + "; ".join(c[1] for c in chs) + f" ({rng})"
    # CHAPTER COLOUR RULE (Anand, 17-11-2026: "all the chapter heading having same colour is making it difficult to
    # differentiate"): each chapter gets its own colour, in turn from CHAP_PAL, so the eye sees where a chapter ends.
    # Every section card from a chapter chip up to the next chip takes that colour (chip, badge and card together);
    # cards without a section badge (overview, maps, time limits, traps) keep their own colour.
    secids = {id(n) for n, _, _ in cards}; k = -1
    for n in notes:
        if n.get("chap"): k += 1
        if k >= 0 and id(n) in secids: n["c"] = CHAP_PAL[k % len(CHAP_PAL)]

if __name__ == "__main__":
    day, npath, qpath, title, meta = sys.argv[1:6]
    TIME_ON = int(day) not in TIME_OFF_DAYS and bool(re.search(r"\bP[235]\b", title))
    data = questions_json(qpath) if qpath.endswith(".json") else questions_md(qpath)
    data.update(day=int(day), title=title, meta=meta, notes=notes(npath))
    chapter_chips(day, data["notes"])
    if any(n.get("orig") for n in data["notes"]): data["origdir"] = "img/d%02d/" % int(day)
    print(json.dumps(data, ensure_ascii=False))
