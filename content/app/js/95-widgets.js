/* Web search for selected text: a chip above the tab bar (the native menu also gets a "Web search" item) */
(function(){const b=document.getElementById("wsearch");let sel="";
  document.addEventListener("selectionchange",()=>{const t=String(getSelection()).replace(/\s+/g," ").trim();
    if(t.length>1){sel=t.slice(0,300);b.querySelector("span").textContent="“"+sel+"”";b.classList.add("on")}else b.classList.remove("on")});
  b.addEventListener("pointerdown",e=>e.preventDefault());
  b.addEventListener("click",()=>{if(!sel)return;const u="https://www.google.com/search?q="+encodeURIComponent(sel);b.classList.remove("on");getSelection().removeAllRanges();location.href=u});
})();

/* Picture viewer: tap a notes picture to enlarge; + and − change the size; Back or Close returns */
(function(){const z=document.getElementById("zoom"),zb=document.getElementById("zbar"),im=z.querySelector("img");let w=100,y=0;
  const set=()=>{im.style.width=w+"vw"};
  const close=()=>{if(!z.classList.contains("on"))return;z.classList.remove("on");zb.classList.remove("on");document.body.style.overflow="";scrollTo(0,y)};
  document.addEventListener("click",e=>{const t=e.target.closest("img.ni");if(!t)return;y=scrollY;im.src=t.src;const pw=+t.dataset.pw||262;w=Math.max(130,Math.min(320,Math.round(pw/262*128)));set();
    z.classList.add("on");zb.classList.add("on");document.body.style.overflow="hidden";z.scrollTo(0,0);history.pushState({z:1},"")});
  document.getElementById("zin").onclick=()=>{w=Math.min(480,Math.round(w*1.25));set()};
  document.getElementById("zout").onclick=()=>{w=Math.max(96,Math.round(w/1.25));set()};
  document.getElementById("zx").onclick=()=>history.back();
  window.addEventListener("popstate",close);
})();
/* 1.15.18 DARK PICKER: in-app sheet for every <select> (native popup is white on Android). select has pointer-events:none,
   so a tap lands on its parent; the capture listener finds the select under the finger and opens #pk instead. */
(()=>{const pk=document.createElement("div");pk.id="pk";pk.hidden=true;pk.setAttribute("role","dialog");pk.setAttribute("aria-modal","true");
  pk.innerHTML='<div class="pks"><div class="pkh"><span class="pkt"></span><button type="button" class="pkx">Close</button></div><div class="pkl" role="listbox"></div></div>';
  document.body.appendChild(pk);let cur=null;
  const hide=()=>{if(pk.hidden)return false;pk.hidden=true;document.documentElement.classList.remove("pk-open");cur=null;return true};
  const close=()=>{if(hide()&&history.state&&history.state.pk)history.back()};
  window.addEventListener("popstate",hide);
  function open(sel){cur=sel;pk.querySelector(".pkt").textContent=sel.getAttribute("aria-label")||"Choose";
    const l=pk.querySelector(".pkl");l.innerHTML=[...sel.options].map((o,i)=>`<button type="button" class="pko${i===sel.selectedIndex?" on":""}" role="option" aria-selected="${i===sel.selectedIndex}" data-i="${i}"><span>${o.textContent}</span><i></i></button>`).join("");
    pk.hidden=false;document.documentElement.classList.add("pk-open");history.pushState({pk:1},"");
    const on=l.querySelector(".pko.on");if(on)l.scrollTop=Math.max(0,on.offsetTop-l.clientHeight/2+on.offsetHeight/2)}
  pk.addEventListener("click",e=>{const o=e.target.closest(".pko");if(o&&cur){const s=cur,i=+o.dataset.i;close();if(i!==s.selectedIndex){s.selectedIndex=i;s.dispatchEvent(new Event("change",{bubbles:true}))}return}
    if(e.target===pk||e.target.closest(".pkx"))close()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
  document.addEventListener("click",e=>{if(!pk.hidden)return;const x=e.clientX,y=e.clientY;
    for(const s of document.querySelectorAll("select")){if(!s.offsetParent||s.disabled)continue;const r=s.getBoundingClientRect();
      if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom){e.preventDefault();e.stopPropagation();open(s);return}}},true);
  document.addEventListener("keydown",e=>{const s=e.target;if(s&&s.tagName==="SELECT"&&(e.key==="Enter"||e.key===" ")){e.preventDefault();open(s)}});
})();

/* 1.15.32 FOLDED MENU */
(function(){const H=document.documentElement,F=document.getElementById("navFab"),N=document.querySelector("nav.tabs");
  const fold=()=>{if(!H.classList.contains("nav-open"))return;H.classList.remove("nav-open");F.setAttribute("aria-expanded","false")};
  F.addEventListener("click",e=>{e.stopPropagation();if(H.classList.contains("nav-open")){fold();return}H.classList.add("nav-open");F.setAttribute("aria-expanded","true")});
  N.addEventListener("click",e=>{if(e.target.closest("a"))setTimeout(fold,120)});
  document.addEventListener("click",e=>{if(!e.target.closest("nav.tabs,#navFab"))fold()},true);
  addEventListener("scroll",fold,{passive:true});addEventListener("hashchange",fold)})();
