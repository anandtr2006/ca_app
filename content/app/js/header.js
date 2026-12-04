/* 1.18.2 RETURNING HEADER RULE: only the user's own scrolling (touch or wheel) counts; jumps made by the app
   (open a card, Next question, Read: links) never bring the header in. Off during a running retention paper. */
(function(){const hd=document.querySelector("header.top"),R=document.documentElement;if(!hd)return;
  let fix=false,show=false,last=scrollY,acc=0,userT=0;
  const touch=()=>{userT=Date.now()+1500};
  addEventListener("touchmove",touch,{passive:true});addEventListener("wheel",touch,{passive:true});
  addEventListener("touchend",()=>{if(Date.now()<userT)userT=Date.now()+1500},{passive:true});
  const hgt=()=>fix?(parseFloat(R.style.getPropertyValue("--hdH"))||hd.offsetHeight):hd.offsetHeight;
  function setShow(on){if(on===show)return;show=on;R.classList.toggle("hd-show",on)}
  function setFix(on){if(on===fix)return;fix=on;
    if(on){R.style.setProperty("--hdH",hd.offsetHeight+"px");R.classList.add("hd-fix");requestAnimationFrame(()=>requestAnimationFrame(()=>{if(fix)R.classList.add("hd-anim")}))}
    else{R.classList.remove("hd-fix","hd-anim","hd-show");show=false}}
  addEventListener("scroll",()=>{const y=scrollY,d=y-last;last=y;
    if(R.classList.contains("paper-on")){setFix(false);acc=0;return}
    const h=hgt();
    if(!fix){if(y>h)setFix(true);acc=0;return}
    if(y<=1||(y<=h&&!show)){setFix(false);acc=0;return}
    if(Date.now()>userT||Math.abs(d)>450){if(d>0||Math.abs(d)>450)setShow(false);acc=0;return}
    if(d<0){acc=acc<0?acc+d:d;if(acc<=-80)setShow(true)}
    else if(d>0){acc=acc>0?acc+d:d;if(acc>=24)setShow(false)}},{passive:true});
  addEventListener("hashchange",()=>{setShow(false);acc=0});
})();
