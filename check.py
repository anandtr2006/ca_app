"""Smoke test of assets/index.html at phone width. usage: python3 check.py [day ...]  -> prints one line per day; exit 1 on any error."""
import sys, json
from playwright.sync_api import sync_playwright
u = 'file://' + __file__.rsplit('/', 1)[0] + '/assets/index.html'
ok = True
MJS = """(sel)=>{let n=0,ex=[];for(const li of document.querySelectorAll(sel)){const r=li.getBoundingClientRect();if(!r.width)continue;
 const b=getComputedStyle(li,'::before');if(b.content==='none'||b.content==='normal'||b.position!=='absolute'||b.display==='none')continue;
 const cs=getComputedStyle(li),bl=parseFloat(cs.borderLeftWidth)||0,pl=parseFloat(cs.paddingLeft)||0,ml=parseFloat(b.left),w=parseFloat(b.width)+(parseFloat(b.paddingLeft)||0)+(parseFloat(b.paddingRight)||0);
 if(isNaN(ml)||isNaN(w)||w<1)continue;const tw=document.createTreeWalker(li,NodeFilter.SHOW_TEXT,{acceptNode:t=>t.textContent.trim()?1:3});const t=tw.nextNode();let tx=bl+pl;
 if(t){const g=document.createRange();g.selectNodeContents(t);const q=g.getClientRects()[0];if(q)tx=Math.min(tx,q.left-r.left)}
 if(tx-(bl+ml+w)<3){n++;if(ex.length<3)ex.push(li.textContent.trim().slice(0,50))}}return {n,ex}}"""
# CLIPPED BRANCH RULE (1.18.3): a tree spine stops at the last leaf's tick; a timeline line stops at the last dot (nothing hangs below the last item)
BJS = """(root)=>{const R=document.querySelector(root);let n=0,t=0,ex=[];
 for(const br of R.querySelectorAll('.tr-br')){const lf=br.lastElementChild;if(!lf||!lf.getBoundingClientRect().height)continue;t++;
  const r=lf.getBoundingClientRect(),a=getComputedStyle(lf,'::after'),k=getComputedStyle(lf,'::before'),bt=parseFloat(getComputedStyle(lf).borderTopWidth)||0;
  const end=(a.bottom==="auto"?r.top+bt+parseFloat(a.top)+parseFloat(a.height):r.bottom-bt-parseFloat(a.bottom)),tick=r.top+bt+(parseFloat(k.top)||0)+3;
  if(getComputedStyle(br).borderLeftColor!=='rgba(0, 0, 0, 0)'||Math.abs(end-tick)>1.5){n++;if(ex.length<3)ex.push(lf.textContent.trim().slice(0,40))}}
 for(const g of R.querySelectorAll('.g-tl')){const ev=g.lastElementChild;if(!ev||!ev.getBoundingClientRect().height)continue;t++;
  const a=getComputedStyle(ev,'::after'),d=getComputedStyle(ev,'::before'),end=parseFloat(a.height),dot=parseFloat(d.top)+parseFloat(d.height);
  if(getComputedStyle(g).borderLeftColor!=='rgba(0, 0, 0, 0)'||!(end<=dot)){n++;if(ex.length<3)ex.push(ev.textContent.trim().slice(0,40))}}
 return {n,t,ex}}"""
nb = [0, 0]
# MARKER CLEAR RULE (1.16.6): a list number circle or bullet must end at least 3px before its item's text (light and night, every day and every Extra)
with sync_playwright() as p:
    import os; b = p.chromium.launch(**({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {})); pg = b.new_page(viewport={'width': 390, 'height': 800}, device_scale_factor=2)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); bad = []; pg.on('requestfailed', lambda r: bad.append(r.url[-50:]))
    pg.goto(u); pg.evaluate("()=>localStorage.clear()")
    keys = pg.evaluate("()=>[...document.querySelectorAll('#daySel option')].map(o=>o.value)")
    for d in (sys.argv[1:] or keys):
        pg.evaluate(f"()=>localStorage.setItem('ca-app-v1',JSON.stringify({{day:'{d}'}}))")
        pg.goto(u + '#notes'); pg.reload(); pg.wait_for_timeout(250)
        pg.evaluate("()=>{document.querySelectorAll('#v-notes details').forEach(d=>d.open=true);document.querySelectorAll('#v-notes img.ni').forEach(i=>i.loading='eager')}"); pg.wait_for_timeout(900)
        r = pg.evaluate("""()=>{const im=[...document.querySelectorAll('#v-notes img.ni:not([data-src])')];const W=document.documentElement.clientWidth;
          const over=[...document.querySelectorAll('#v-notes .body *')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.right>W+2&&!e.closest('.scroll')}).length;
          return {cards:document.querySelectorAll('#v-notes details').length,imgs:im.length,imgok:im.filter(i=>i.complete&&i.naturalWidth>0).length,over}}""")
        mk = pg.evaluate(MJS, '#v-notes li')
        bj = pg.evaluate(BJS, '#v-notes'); nb[1] += bj['t']
        if bj['n']: ok = False; nb[0] += bj['n']; print('  day', d, 'branch hangs below its last item:', bj['n'], bj['ex'], '  <-- CHECK')
        if mk['n']: print('  day', d, 'list markers touching text:', mk['n'], mk['ex'])
        pg.goto(u + '#test'); pg.reload(); pg.wait_for_timeout(200)
        sets = pg.eval_on_selector_all('#v-test .set[data-s]', 'e=>e.map(x=>x.dataset.s)'); tot = 0
        for s in sets:
            pg.click(f'#v-test .set[data-s="{s}"]'); pg.wait_for_timeout(100)
            n = len(pg.query_selector_all('#v-test .q button.opt[data-o="0"]')); tot += n
            four = pg.evaluate("()=>[...document.querySelectorAll('#v-test .q')].every(q=>q.querySelectorAll('button.opt').length===4||q.closest('.nokey'))")
            if not four: ok = False; print('  set', s, 'has a question without four options')
            if n: pg.click('#v-test button.opt[data-q="0"][data-o="0"]'); pg.wait_for_timeout(60)
            pg.click('#back'); pg.wait_for_timeout(60)
        good = mk['n'] == 0 and r['imgok'] == r['imgs'] and r['over'] == 0 and not errs and not bad and r['cards'] > 5 and tot > 40
        ok = ok and good
        print(f"day {d}: cards {r['cards']}, pictures {r['imgok']}/{r['imgs']}, overflowing {r['over']}, sets {len(sets)}, questions {tot}, js errors {len(errs)}, failed loads {len(bad)}", '' if good else '  <-- CHECK')
    import json as _j
    for x in [e['id'] for e in _j.load(open(__file__.rsplit('/', 1)[0] + '/build_data/extras.json', encoding='utf-8'))]:
        pg.goto(u + '#x-' + x); pg.reload(); pg.wait_for_timeout(250)
        pg.evaluate("()=>document.querySelectorAll('#v-extra details').forEach(d=>d.open=true)"); pg.wait_for_timeout(250)
        mk = pg.evaluate(MJS, '#v-extra li')
        bj = pg.evaluate(BJS, '#v-extra'); nb[1] += bj['t']
        if bj['n']: ok = False; nb[0] += bj['n']; print('  extra', x, 'branch hangs below its last item:', bj['n'], bj['ex'], '  <-- CHECK')
        if mk['n']: ok = False; print('  extra', x, 'list markers touching text:', mk['n'], mk['ex'], '  <-- CHECK')
    print('list markers clear of text: ' + ('yes' if ok else 'NO'))
    print(f'branches clipped at the last item: {nb[1] - nb[0]}/{nb[1]} trees and timelines')
    b.close()
if errs: print(errs[:3])
sys.exit(0 if ok else 1)
