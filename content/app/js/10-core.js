const DAYS=/*DAYS_JSON*/{};
const EXTRAS=/*EXTRAS_JSON*/[];
const KEYS=Object.keys(DAYS).sort((a,b)=>+a-+b);
/* Views added in v3.0 register here: VIEWS.name = function that draws section #v-name (route #name) */
const VIEWS={};
const TAGN={HY:"HIGH YIELD",MED:"MEDIUM",CB:"CURVEBALL",RO:"READ ONCE"};
const SETC={card:"teal",pyq:"blue",prac:"violet",hard:"red",curve:"amber",apply:"green"};
const INT=[0,1,3,7,16,35];
const cv=c=>`--c:var(--${c});--cb:var(--${c}-bg)`;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const today=()=>iso(new Date());
const addDays=(s,n)=>{const d=new Date(s+"T00:00:00");d.setDate(d.getDate()+n);return iso(d)};
const dmy=s=>s.split("-").reverse().join("-");
const strip=h=>h.replace(/<[^>]+>/g,"");

/* Storage, settings and backups: 12-store.js */
const touch=()=>{const t=today();if(!S.act.includes(t)){S.act.push(t);S.act=S.act.slice(-120)}};
const D=()=>DAYS[S.day];
const sec=(day,id)=>(DAYS[day]?.notes||[]).find(n=>n.id===id);
/* a flashcard's header also names the day's subject, so the card stands on its own */
const fwhere=(day,id)=>{const t=(DAYS[day]&&DAYS[day].title||"").replace(/^Day\s*\d+\s*·\s*/,"");return where(day,id,1).replace(/^Day (\d+)/,"Day $1"+(t?" · "+t:""))};
const badgeOf=(day,n)=>n.badge||"";
const where=(day,id,plain)=>{const n=sec(day,id);if(!n)return `Day ${day}`;const b=badgeOf(day,n,plain);return `Day ${day} · ${b?b+" · ":""}${n.name}${n.page?" · p. "+n.page:""}`};
const colorOf=(day,id)=>(sec(day,id)||{}).c||"teal";

const link=(day,id)=>sec(day,id)?`<button class="lnk" data-go="${day}|${id}">${where(day,id)} ›</button>`:where(day,id);
