{
const DOM=[
 {n:"People",w:33,c:"var(--p)",cd:"var(--pd)"},
 {n:"Process",w:41,c:"var(--r)",cd:"var(--rd)"},
 {n:"Business Environment",w:26,c:"var(--b)",cd:"var(--bd)"}];
const TASKS=[
 ["1.1",0,"Develop a common vision"],["1.2",0,"Manage conflicts"],["1.3",0,"Lead the project team"],["1.4",0,"Engage stakeholders"],["1.5",0,"Align stakeholder expectations"],["1.6",0,"Manage stakeholder expectations"],["1.7",0,"Help ensure knowledge transfer"],["1.8",0,"Plan and manage communication"],
 ["2.1",1,"Develop an integrated PM plan and plan delivery"],["2.2",1,"Develop and manage project scope"],["2.3",1,"Help ensure value-based delivery"],["2.4",1,"Plan and manage resources"],["2.5",1,"Plan and manage procurement"],["2.6",1,"Plan and manage finance"],["2.7",1,"Plan and optimize quality"],["2.8",1,"Plan and manage schedule"],["2.9",1,"Evaluate project status"],["2.10",1,"Manage project closure"],
 ["3.1",2,"Define and establish project governance"],["3.2",2,"Plan and manage project compliance"],["3.3",2,"Manage and control changes"],["3.4",2,"Remove impediments and manage issues"],["3.5",2,"Plan and manage risk"],["3.6",2,"Continuous improvement"],["3.7",2,"Support organizational change"],["3.8",2,"Evaluate external business environment changes"]
].map(([id,d,n])=>({id,d,n}));
/* ---------- data ---------- */
const Q=(window.PMP_CORE||[]).map((x,i)=>({...x,id:"q"+i})).concat(window.PMP_EXTRA||[]).concat(window.PMP_AGILE||[]).flatMap(x=>{const w=(window.PMP_REWRITE||{})[x.id];return w?[{...x,...w},{...x,id:x.id+"d",learn:true}]:[x]}).map(x=>{const H=(window.PMP_HARD||{})[x.id];if(!H||x.learn)return x;let k=0;const o=x.o.map((t,i)=>x.a.includes(i)?t:(H.w[k++]??t));return {...x,o,e:H.e||x.e,hard:1}}).map(x=>{const v=(window.PMP_ALT||{})[x.id];if(!v||x.hard)return x;const o=[...x.o];for(const k in v)if(!x.a.includes(+k))o[k]=v[k];return {...x,o}});
const EXQ=Q.filter(q=>!q.learn);
const AG=Q.filter(q=>q.ag);
const AGT=[["mf","Mindset, values and principles"],["lc","Life cycles and tailoring"],["fw","Frameworks: Scrum, XP, Kanban, scaling"],["pl","Planning, backlog and estimating"],["tm","Team, roles and servant leadership"],["mt","Metrics, flow and quality"],["st","Stakeholders and communication"]];
const ALL=Q,BYID=Object.fromEntries(ALL.map(q=>[q.id,q]));
const CASES=window.PMP_CASES||{};
const domOf=q=>TASKS.find(t=>t.id===q.t).d;

/* ---------- track settings (edit cutoffs here) ---------- */
const PHASES=[
 {n:"Kickoff",c:3,cut:0,learn:true},
 {n:"Planning",c:4,cut:70},
 {n:"Executing",c:4,cut:75},
 {n:"Monitoring & Controlling",c:5,cut:85},
 {n:"Exam rehearsal",c:7,cut:90,noEasy:true}];
const LESSONS=5,PER=5;
const MIX=[[2,2,1],[2,2,1],[1,2,2],[2,2,1],[1,2,2]]; /* per lesson: People, Process, Business → 8/10/7 per circle (32/40/28%) */
const AG_CIRCLES=7,AG_CUT=75;
const EX_N=180,EX_SEC=60,EX_MIN=240,BRK_MIN=10;

/* ---------- state ---------- */
const KEY="pmpquest-v2",DAY=864e5,INT=[0,1,3,7,16,35],HMAX=5,HREG=20*60e3,GOAL=50;
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const addDays=(s,n)=>{const [y,m,d]=s.split("-").map(Number);const t=new Date(y,m-1,d+n);return t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0")};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const L="ABCDEFGH";
const fresh=()=>({goal:0,examDate:"",dev:"",out:[],rout:[],qs:null,sync:null,ep:0,sids:[],t:0,xp:0,streak:0,last:"",hearts:HMAX,hts:0,cards:{},dd:"",dxp:0,tr:{ph:0,ci:0,li:0,ok:0,n:0,hist:[]},ag:{ci:0,li:0,ok:0,n:0,hist:[]},exam:null,exams:[]});
let S=fresh();
try{const s=JSON.parse(localStorage.getItem(KEY)||"null");if(s)S={...S,...s}}catch(e){}
/* drop progress on questions that are no longer in the bank (e.g. the replaced agile set) */
for(const k in S.cards)if(!BYID[k])delete S.cards[k];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
/* ---------- shared stats (Supabase): difficulty + percentile bands ---------- */
const SB_URL="https://irticjsraashoznewtua.supabase.co",SB_KEY=window.PMP_SB_KEY||"";
if(!S.dev){try{S.dev=crypto.randomUUID()}catch(e){S.dev="10000000-1000-4000-8000-"+String(Date.now()).padStart(12,"0").slice(-12)}save()}
const rpc=async(fn,args)=>{if(!SB_KEY)throw new Error("off");const h={"Content-Type":"application/json",apikey:SB_KEY};if(SB_KEY.startsWith("eyJ"))h.Authorization="Bearer "+SB_KEY;
  const r=await fetch(SB_URL+"/rest/v1/rpc/"+fn,{method:"POST",headers:h,body:JSON.stringify(args||{})});if(!r.ok)throw new Error(r.status);return r.json()};
let flushing=false;
async function flush(){if(flushing||!SB_KEY)return;flushing=true;
  try{while(S.out.length){const b=S.out.slice(0,50);await rpc("log_answers",{p_device:S.dev,p_items:b});S.out.splice(0,b.length);save()}
      while(S.rout&&S.rout.length){const r=S.rout[0];await rpc(r.fn,r.args);S.rout.shift();save()}}catch(e){}flushing=false}
const queue=(fn,args)=>{S.rout=S.rout||[];S.rout.push({fn,args});save();flush()};
/* progress sync across devices (6-character code) */
const CODE_AB="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode=()=>{const r=new Uint32Array(6);try{crypto.getRandomValues(r)}catch(e){for(let i=0;i<6;i++)r[i]=Math.random()*1e9}return Array.from(r,x=>CODE_AB[x%CODE_AB.length]).join("")};
const touch=()=>{S.t=Date.now()};
const clone=x=>x===undefined?x:JSON.parse(JSON.stringify(x));
const syncPayload=()=>{const {out,rout,qs,sync,...rest}=S;return clone(rest)};
/* key-order independent text, because the database reorders object keys */
const canon=x=>Array.isArray(x)?"["+x.map(canon).join()+"]":x&&typeof x==="object"?"{"+Object.keys(x).sort().map(k=>k+":"+canon(x[k])).join()+"}":JSON.stringify(x??null);
const same=(a,b)=>canon(a)===canon(b);
const sig=d=>{const {t,sids,hearts,hts,...r}={...fresh(),...d};for(const k of ["out","rout","qs","sync","dev"])delete r[k];return canon(r)};
/* Merge this device (l) with the server (r). b = the last version both had in common, or null if unknown.
   Counters add what each side gained since b. A side that went backwards never removes answers. */
function mergeProgress(l,r,b){
  l={...fresh(),...l};r={...fresh(),...r};
  const le=l.ep||0,re=r.ep||0;
  if(le!==re)return clone(le>re?l:r); /* "Reset all progress" wins on every device */
  const newer=(l.t||0)>=(r.t||0)?l:r,B=b&&(b.ep||0)===le?{...fresh(),...b}:null;
  const add=(x,y,z)=>B?x+Math.max(0,y-(z||0)):Math.max(x,y);
  const pick=(...ks)=>{const g=o=>ks.map(k=>o[k]);const w=B&&same(g(l),g(B))?r:B&&same(g(r),g(B))?l:newer;return Object.fromEntries(ks.map(k=>[k,w[k]]))};
  const grow=(x,y,z)=>B?[...x,...y.slice((z||[]).length)]:x.length>=y.length?x:y;
  const m={...r,...l,...pick("goal","examDate"),...pick("hearts","hts"),t:Math.max(l.t||0,r.t||0)};
  m.cards={};
  for(const k of new Set([...Object.keys(l.cards),...Object.keys(r.cards)])){
    const x=l.cards[k],y=r.cards[k];if(!x||!y){m.cards[k]=x||y;continue}
    const z=(B&&B.cards[k])||{n:0,ok:0},gx=B?x.n>z.n:x.n>y.n,gy=B?y.n>z.n:y.n>x.n;
    let w=gx&&!gy?x:gy&&!gx?y:(x.u||0)!==(y.u||0)?((x.u||0)>(y.u||0)?x:y):x.box<=y.box?x:y;
    if(!gx&&!gy)w=x;
    m.cards[k]={...w,n:add(x.n,y.n,z.n),ok:add(x.ok,y.ok,z.ok)};
  }
  m.xp=add(l.xp,r.xp,B&&B.xp);
  m.dd=l.dd>r.dd?l.dd:r.dd;
  const day=o=>o&&o.dd===m.dd?o.dxp:0;m.dxp=add(day(l),day(r),day(B));
  /* streak: join the two runs of days if they touch */
  const [hi,lo]=l.last>=r.last?[l,r]:[r,l];m.last=hi.last;m.streak=hi.streak;
  if(lo.last&&hi.last){const a=addDays(hi.last,1-hi.streak),c=addDays(lo.last,1-lo.streak);
    if(lo.last>=addDays(a,-1)&&c<a)m.streak=Math.round((Date.parse(hi.last)-Date.parse(c))/DAY)+1}
  for(const k of ["tr","ag"]){
    const x=l[k],y=r[k],z=B&&B[k],pos=o=>[o.ph,o.ci,o.hist.length,o.li];let w;
    if(z&&same(x,z))w=y;else if(z&&same(y,z))w=x;
    else{const a=pos(x),c=pos(y),i=a.findIndex((v,n)=>v!==c[n]);w=i<0||a[i]>c[i]?x:y;
      if(z&&(i<0||i===3)&&z.ph===x.ph&&z.ci===x.ci&&z.hist.length===x.hist.length)
        w={...w,li:Math.min(LESSONS-1,add(x.li,y.li,z.li)),ok:add(x.ok,y.ok,z.ok),n:add(x.n,y.n,z.n)}}
    /* a stale copy never moves the path backwards */
    if(w===y&&z&&!same(y,z)){const a=pos(x),c=pos(y),i=a.findIndex((v,n)=>v!==c[n]);if(i>=0&&a[i]>c[i])w=x}
    m[k]={...w,hist:grow(x.hist,y.hist,z&&z.hist)};
  }
  m.exams=grow(l.exams,r.exams,B&&B.exams);
  /* mock exam in progress: finished beats unfinished; then the later exam; then the one with more answers */
  const x=l.exam,y=r.exam,z=B&&B.exam,cnt=e=>Object.keys(e.ans).length;
  if(B&&same(x,z))m.exam=y;else if(B&&same(y,z))m.exam=x;
  else if(!x||!y){const e=x||y;m.exam=e&&z&&e.start===z.start?null:B?e:newer.exam}
  else m.exam=x.start!==y.start?(x.start>y.start?x:y):cnt(y)>cnt(x)?y:x;
  return m;
}
/* S.sync: code, at (last sync), v (server version), base (last common copy), pend (sent, answer not received yet) */
function takeRemote(data,v){
  const y=S.sync,live=view==="exam"?S.exam:undefined;
  if(y.pend){if((data.sids||[]).includes(y.pend.id))y.base=y.pend.data;y.pend=null}
  const m=mergeProgress(syncPayload(),data,y.base||null),before=sig(S);
  if(live)m.exam=live; /* never swap an exam that is on screen */
  S={...fresh(),...m,dev:S.dev,out:S.out,rout:S.rout,qs:S.qs,sync:y,sids:data.sids||[]};
  y.base=clone(data);y.v=v;save();return sig(S)!==before;
}
let syncRun=null,syncAgain=false,casOff=false;
/* Returns {ok, changed}. Only one sync runs at a time; a call during a sync triggers one more round. */
function syncNow(){
  if(!SB_KEY||!S.sync||!S.sync.code)return Promise.resolve({ok:false,changed:false});
  if(syncRun){syncAgain=true;return syncRun}
  syncRun=(async()=>{let changed=false,ok=false;
    try{do{syncAgain=false;const r=await syncOnce();ok=r.ok;changed=r.changed||changed}while(syncAgain&&ok)}catch(e){ok=false}
    syncRun=null;return {ok,changed}})();
  return syncRun;
}
async function syncOnce(){
  const code=S.sync.code,mine=()=>S.sync&&S.sync.code===code;let changed=false,load=true;
  const dirty=()=>!S.sync.base||sig(S)!==sig(S.sync.base);
  if(S.sync.v&&!S.sync.pend&&!casOff&&dirty())load=false; /* usual case: one request */
  for(let i=0;i<6;i++){
    if(load){const r=await rpc("load_progress",{p_code:code});if(!mine())return {ok:false,changed};
      if(r&&r.data){if(r.updated_at!==S.sync.v||S.sync.pend||!S.sync.base)changed=takeRemote(r.data,r.updated_at)||changed}
      else{S.sync.v=null;S.sync.base=null;S.sync.pend=null}
      if(!dirty()){S.sync.at=Date.now();save();return {ok:true,changed}}}
    const id=newCode()+newCode(),data=syncPayload();data.t=Math.max(Date.now(),data.t||0);data.sids=[...(S.sids||[]),id].slice(-30);
    S.sync.pend={id,data};save();
    let r=null;
    if(!casOff)try{r=await rpc("sync_progress",{p_code:code,p_data:data,p_version:S.sync.v||null})}catch(e){if(e.message==="404")casOff=true;else throw e}
    if(casOff){ /* supabase-setup-3.sql not installed yet */
      if(!load){S.sync.pend=null;load=true;continue}
      const t=await rpc("save_progress",{p_code:code,p_data:data});if(!t)throw new Error("save");r={ok:true,updated_at:t}}
    if(!mine())return {ok:false,changed};
    if(!r)throw new Error("save");
    if(r.ok){S.sync.base=data;S.sync.v=r.updated_at;S.sync.pend=null;S.sids=data.sids;S.sync.at=Date.now();save();return {ok:true,changed}}
    changed=takeRemote(r.data,r.updated_at)||changed;
    if(!dirty()){S.sync.at=Date.now();save();return {ok:true,changed}}
    load=false;
  }
  return {ok:false,changed};
}
const pushSync=()=>syncNow();
const pullSync=()=>syncNow().then(r=>{if(r.changed&&(view==="home"||view==="agile"||view==="review"||view==="stats")&&!goalOpen)go(view);return r});
async function loadStats(force){if(!SB_KEY)return;if(!force&&S.qs&&Date.now()-S.qs.ts<6*3600e3)return;
  try{const rows=await rpc("question_stats");const d={};for(const x of rows)d[x.qid]=[x.n,x.p];S.qs={ts:Date.now(),d};save()}catch(e){}}
const CALC=/€|\b(CPI|SPI|EAC|ETC|TCPI|PERT|EMV|BAC|IRR|NPV|ROI)\b|payback|story points|velocity of \d|\d+ (days|points)/;
const prior=q=>q.learn?.8:(q.g||q.c||q.a.length>1||CALC.test(q.q))?.4:.6;
const diffP=q=>{const s=S.qs&&S.qs.d[q.id],m=10,p0=prior(q);return s?(s[0]*s[1]+m*p0)/(s[0]+m):p0};
const level=q=>{const p=diffP(q);return p>.75?"Easy":p<.45?"Hard":"Medium"};
const LV={Easy:"var(--ok)",Medium:"var(--b)",Hard:"var(--bad)"};
const regen=()=>{if(S.hearts>=HMAX)return;const n=Math.floor((Date.now()-S.hts)/HREG);if(n>0){S.hearts=Math.min(HMAX,S.hearts+n);S.hts+=n*HREG;save()}};
const card=id=>S.cards[id]||{box:0,due:"",ok:0,n:0};
const mastery=qs=>qs.length?qs.reduce((s,q)=>s+Math.min(card(q.id).box,4)/4,0)/qs.length:0;
const dueList=()=>ALL.filter(q=>{const c=S.cards[q.id];return c&&c.n&&c.due<=today()});
const addXp=n=>{if(S.dd!==today()){S.dd=today();S.dxp=0}S.xp+=n;S.dxp+=n};
const grade=(q,ok)=>{S.out.push({q:q.id,ok});if(S.out.length>3000)S.out=S.out.slice(-3000);const c=card(q.id);c.n++;if(ok){c.ok++;c.box=Math.min(c.box+1,5)}else c.box=0;c.due=addDays(today(),INT[c.box]);c.u=Date.now();S.cards[q.id]=c};
const bumpStreak=()=>{const t=today();if(S.last===t)return;S.streak=S.last===addDays(t,-1)?S.streak+1:1;S.last=t};
const weakFirst=qs=>shuffle(qs).map(q=>{const c=card(q.id);return [q,(c.n?c.box+1:0)+Math.random()*1.5]}).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
const trackDone=()=>S.tr.ph>=PHASES.length;
/* if circle counts changed, move users who are past the new end of a phase */
if(S.tr.li>=LESSONS)S.tr.li=LESSONS-1;
while(S.tr.ph<PHASES.length&&S.tr.ci>=PHASES[S.tr.ph].c){S.tr.ph++;S.tr.ci=0;S.tr.li=0;S.tr.ok=0;S.tr.n=0}
const agDone=()=>S.ag.ci>=AG_CIRCLES;

const app=document.getElementById("app"),top=document.getElementById("top"),tabs=document.getElementById("tabs");
let view="home",run=null,timerId=null,quitArmed=false;

function stats(){regen();document.getElementById("sStreak").textContent=(S.last===today()||S.last===addDays(today(),-1))?S.streak:0;document.getElementById("sXp").textContent=S.xp;document.getElementById("sHearts").textContent=S.hearts;const d=dueList().length,dot=document.getElementById("dueDot");dot.hidden=!d;dot.textContent=d;for(const b of tabs.querySelectorAll(".tab"))b.classList.toggle("on",b.dataset.v===view)}
function chrome(on){top.hidden=!on;tabs.hidden=!on}
const goalXp=()=>S.goal||GOAL;
const daysTo=d=>{if(!d)return null;const [y,m,dd]=d.split("-").map(Number),t=new Date(),a=new Date(t.getFullYear(),t.getMonth(),t.getDate());return Math.round((new Date(y,m-1,dd)-a)/DAY)};
const lessonsLeft=()=>{const T=S.tr;if(T.ph>=PHASES.length)return 0;let n=(PHASES[T.ph].c-T.ci)*LESSONS-T.li;for(let p=T.ph+1;p<PHASES.length;p++)n+=PHASES[p].c*LESSONS;return n};
const XP_PER_LESSON=40; /* about 5 questions × 10 XP × 70% right + 5 XP for finishing */
function planFor(days){const L=lessonsLeft(),avail=Math.max(1,days-7),per=L?Math.ceil(L/avail):0,xp=L?Math.max(50,Math.ceil(per*XP_PER_LESSON/10)*10):100;return {L,avail,per,xp}}
let goalOpen=false;
const goalBar=()=>{const dxp=S.dd===today()?S.dxp:0,G=goalXp(),dl=daysTo(S.examDate);
  return `<div class="goal"><strong>Daily goal</strong><div class="bar"><i style="width:${Math.min(100,dxp/G*100)}%"></i></div><small>${dxp}/${G} XP</small><button class="gedit" id="gEdit" aria-label="Set your exam date and daily goal">✎</button></div>
  ${dl!==null?`<p class="gnote">${dl>0?dl+" days to your exam":dl===0?"Exam day: good luck!":"Exam date passed: set a new one with ✎"}</p>`:""}
  ${goalOpen?goalForm():""}`};
function goalForm(){const dl=daysTo(S.examDate),d=dl&&dl>0?dl:60,p=planFor(d);
  return `<div class="panel gform"><h3>Plan your daily goal</h3><label for="gDays">In how many days is your exam?</label>
  <div class="codein"><input id="gDays" type="number" min="1" max="730" inputmode="numeric" value="${d}"><span class="small" id="gDate"></span></div>
  <p id="gPlan" class="small" style="font-size:14px;margin:10px 0">${planText(d,p)}</p>
  <div class="repb"><button class="btn ghost" id="gCancel">Cancel</button><button class="btn" id="gSave">Set goal: ${p.xp} XP/day</button></div>
  ${S.goal?`<p style="text-align:center;margin:8px 0 0"><button class="xmin" id="gReset">Back to the default (50 XP, no exam date)</button></p>`:""}</div>`}
function planText(d,p){if(!p.L)return `You finished the path. Keep ${p.xp} XP a day with review, Agile practice and mock exams.`;
  return d<=7?`Only ${d} days left: focus on full mock exams and your Reviewing list. To finish the path you would need ${p.per} lessons a day.`
  :`You have <strong>${p.L} lessons</strong> left on the path. Finishing them in ${p.avail} days leaves your last week free for 2 full mock exams and review: about <strong>${p.per} lesson${p.per>1?"s":""} a day</strong>, which is about <strong>${p.xp} XP a day</strong>.`}
app.addEventListener("click",e=>{const id=e.target&&e.target.id;
  if(id==="gEdit"){goalOpen=!goalOpen;go(view)}
  else if(id==="gCancel"){goalOpen=false;go(view)}
  else if(id==="gReset"){S.goal=0;S.examDate="";touch();save();pushSync();goalOpen=false;go(view)}
  else if(id==="gSave"){const d=Math.max(1,Math.min(730,parseInt(document.getElementById("gDays").value)||60));S.goal=planFor(d).xp;S.examDate=addDays(today(),d);touch();save();pushSync();goalOpen=false;go(view)}});
app.addEventListener("input",e=>{if(e.target&&e.target.id==="gDays"){const d=Math.max(1,Math.min(730,parseInt(e.target.value)||0));if(!d)return;const p=planFor(d),[y,m,dd]=addDays(today(),d).split("-");
  document.getElementById("gPlan").innerHTML=planText(d,p);document.getElementById("gSave").textContent=`Set goal: ${p.xp} XP/day`;document.getElementById("gDate").textContent=`Exam on ${dd}/${m}/${y}`}});
const zig=[0,52,78,52,0,-52,-78,-52];
const PC=["#2f7de1","#8b5cf6","#ff6a4d","#e0a100","#2bb673"],PCD=["#1d5fb3","#6d3fd6","#d4482d","#b07e00","#1e8f58"];

/* ---------- PATH (phase track) ---------- */
function home(){
  const T=S.tr;let k=0,h=goalBar();
  h+=`<div class="track">`;
  PHASES.forEach((p,pi)=>{
    const st=pi<T.ph?"done":pi===T.ph?"cur":"lock";
    h+=`<div class="pban ${st}" style="--pc:${PC[pi]}"><div><small>Phase ${pi+1} of ${PHASES.length}</small><h2>${p.n}</h2><p>${p.c} circles of ${LESSONS} lessons</p></div><span>${st==="done"?"✓ Passed":st==="cur"?"Circle "+(T.ci+1)+"/"+p.c:"🔒"}</span></div>`;
    for(let ci=0;ci<p.c;ci++){
      const done=pi<T.ph||(pi===T.ph&&ci<T.ci),cur=pi===T.ph&&ci===T.ci,col=done?"var(--ok)":cur?PC[pi]:"var(--line)",sh=done?"var(--okd)":cur?PCD[pi]:"var(--line)";
      const hs=T.hist.filter(x=>x.ph===pi&&x.ci===ci),pass=hs.find(x=>x.pass),last=hs[hs.length-1],deg=cur?Math.round(T.li/LESSONS*360):done?360:0;
      const sub=done?(pass?pass.pct+"% ✓":"✓"):cur?`Lesson ${T.li+1} of ${LESSONS}${T.n?" · "+Math.round(T.ok/T.n*100)+"%":""}${last&&!last.pass?" · retry":""}`:"";
      h+=`<button class="node${cur?" next":""}" ${cur?"":"disabled"} style="transform:translateX(${zig[k++%8]}px)" aria-label="${esc(p.n)} circle ${pi+1}.${ci+1}"><div class="ring" style="background:conic-gradient(${cur?PC[pi]:col} ${deg}deg,var(--line) 0)"><div class="disc" style="background:${col};--sh:${sh};color:${done||cur?"#fff":"var(--mut)"}">${pi+1}.${ci+1}</div></div>${sub?`<span>${sub}</span>`:""}</button>`;
    }
  });
  h+=`<div class="pban ${trackDone()?"done":"lock"} fin"><div><h2>🏆 Maturity achieved</h2><p>${trackDone()?"You completed every phase. Keep sharp with review and mock exams.":"The finish line: pass every circle of the five phases."}</p></div></div></div>`;
  h+=`<p class="note">${EXQ.length} scenario questions and ${Q.length-EXQ.length} concept checks across the 26 ECO tasks, including ${AG.length} agile questions. Progress is saved in this browser and is separate from PMP Quest v1.</p><p class="disclaim">Independent study tool. Not affiliated with or endorsed by PMI. PMP and PMBOK are registered marks of the Project Management Institute, Inc.</p>`;
  app.innerHTML=h;
  const n=app.querySelector(".node.next");if(n){n.onclick=startTrackLesson;if(!goalOpen)setTimeout(()=>n.scrollIntoView({block:"center"}),60)}
}
function startTrackLesson(){
  regen();if(S.hearts<1)return noHearts();
  const p=PHASES[S.tr.ph],mix=MIX[S.tr.li],pool=(p.learn?Q:EXQ).filter(q=>!p.noEasy||level(q)!=="Easy"),list=[];
  mix.forEach((k,d)=>list.push(...weakFirst(pool.filter(q=>domOf(q)===d)).slice(0,k)));
  begin("track",shuffle(list),{title:`${p.n} ${S.tr.ci+1}.${S.tr.li+1}`});
}

/* ---------- AGILE (practice area, not a second track) ---------- */
function agile(){
  app.innerHTML=goalBar()+`<div class="hero" style="padding-top:22px"><h1>Agile Domain</h1><p>${AG.length} practice questions</p></div>
  <button class="btn" id="mix" style="background:var(--ag);box-shadow:0 4px 0 var(--agd)">Start mixed agile lesson</button>
  <div class="panel"><div class="row"><div class="lab"><span>Agile mastery</span><span>${Math.round(mastery(AG)*100)}%</span></div><div class="hb"><i style="width:${mastery(AG)*100}%;background:var(--ag)"></i></div></div>
  ${AGT.map(([k,n])=>{const qs=AG.filter(q=>q.k===k);return `<div class="tplay"><span class="nm">${esc(n)} <span class="small">(${qs.length})</span></span><span class="pc">${Math.round(mastery(qs)*100)}%</span><button class="pb" data-k="${k}" aria-label="Practice ${esc(n)}" style="background:var(--ag);box-shadow:0 3px 0 var(--agd)">${PLAY}</button></div>`}).join("")}</div>`;
  document.getElementById("mix").onclick=()=>startTopic(AG,"Agile mix");
  app.querySelectorAll(".pb[data-k]").forEach(b=>b.onclick=()=>startTopic(AG.filter(q=>q.k===b.dataset.k),AGT.find(x=>x[0]===b.dataset.k)[1]));
}
function startTopic(qs,title){regen();if(S.hearts<1)return noHearts();begin("topic",weakFirst(qs).slice(0,PER),{title,back:view})}
const PLAY=`<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>`;

/* ---------- lesson player ---------- */
function begin(mode,list,extra){run={mode,list,i:0,right:0,first:0,firstOk:0,sel:[],checked:false,again:[],wrong:[],start:Date.now(),...extra};view="play";chrome(false);play()}
function tagOf(q){const t=TASKS.find(x=>x.id===q.t),d=DOM[t.d];return `<div class="tags"><span class="tag" style="background:${d.c}">${d.n} · ${t.id} ${esc(t.n)}${q.ag?" · Agile":""}${q.learn?" · Concept check":""}</span> <span class="tag" style="background:${LV[level(q)]}">${level(q)}</span></div>`}
const caseChart=q=>`${q.c&&CASES[q.c]?`<details class="case" open><summary>${esc(CASES[q.c].title)}</summary><p>${esc(CASES[q.c].text)}</p></details>`:""}${q.g&&window.PMPChart?`<figure class="chart" style="margin-inline:0">${window.PMPChart(q.g)}</figure>`:""}`;
function play(){
  const q=run.list[run.i];
  if(!run.order||run.order.q!==q.id)run.order={q:q.id,ix:shuffle(q.o.map((_,i)=>i))};
  const multi=q.a.length>1,pct=run.i/run.list.length*100;
  app.innerHTML=`<div class="lesson"><div class="lbar"><button class="x" id="quit" aria-label="Quit">×</button><div class="prog"><i style="width:${pct}%"></i></div><span class="st" style="color:var(--bad)"><svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>${S.hearts}</span></div>
  ${tagOf(q)}${caseChart(q)}<p class="stem">${esc(q.q)}</p><p class="pick">${multi?"Choose "+q.a.length+" answers":"Choose one answer"}</p>
  <div class="opts">${run.order.ix.map((oi,k)=>`<button class="opt" data-o="${oi}"><b>${L[k]}</b><span>${esc(q.o[oi])}</span></button>`).join("")}</div>
  <div class="foot" id="foot"><button class="btn" id="chk" disabled>Check</button></div></div>`;
  run.sel=[];run.checked=false;
  document.getElementById("quit").onclick=()=>{const m=run.mode;run=null;go(m==="agile"?"agile":"home")};
  app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{if(run.checked)return;const o=+b.dataset.o;
    if(multi){run.sel=run.sel.includes(o)?run.sel.filter(x=>x!==o):[...run.sel,o].slice(-q.a.length)}else run.sel=[o];
    app.querySelectorAll(".opt").forEach(x=>x.classList.toggle("sel",run.sel.includes(+x.dataset.o)));
    document.getElementById("chk").disabled=run.sel.length!==q.a.length});
  document.getElementById("chk").onclick=check;
}
function check(){
  const q=run.list[run.i],ok=run.sel.length===q.a.length&&q.a.every(a=>run.sel.includes(a)),firstTry=!run.again.includes(q.id);
  run.checked=true;
  if(firstTry){grade(q,ok);run.first++;if(ok)run.firstOk++}
  if(ok){run.right++;addXp(run.mode==="review"?5:10);if(run.mode==="review"&&S.hearts<HMAX){S.hearts++;if(S.hearts>=HMAX)S.hts=0}}
  else{S.hearts=Math.max(0,S.hearts-1);if(!S.hts||S.hearts===HMAX-1)S.hts=Date.now();if(firstTry){run.again.push(q.id);run.list.push(q)}}
  save();
  app.querySelectorAll(".opt").forEach(b=>{const o=+b.dataset.o;b.disabled=true;if(q.a.includes(o))b.classList.add("right");else if(run.sel.includes(o))b.classList.add("wrong")});
  const right=run.order.ix.map((oi,k)=>q.a.includes(oi)?L[k]:null).filter(Boolean).join(" and ");
  document.getElementById("foot").innerHTML=`<div class="fb ${ok?"ok":"bad"}"><h3>${ok?"Correct!":"Correct answer: "+right}</h3><p>${esc(q.e)}</p><div class="ref">${esc(q.r)}${SB_KEY?`<span id="repw"> · <button class="replink" id="rep">⚑ Report this question</button></span>`:""}</div><div id="repbox"></div><button class="btn ${ok?"ok":"bad"}" id="nx">Continue</button></div>`;
  const rb=document.getElementById("rep");if(rb)rb.onclick=()=>reportForm(q);
  const s=app.querySelector(".lbar .st");if(s)s.lastChild.textContent=S.hearts;
  document.getElementById("nx").onclick=()=>{if(!ok&&S.hearts<1&&run.mode!=="review"){run=null;return noHearts()}next()};
  document.getElementById("nx").focus();
}
function reportForm(q){
  const box=document.getElementById("repbox");if(!box)return;const rs=[["wrong_key","The marked answer is wrong"],["ambiguous","More than one answer fits"],["typo","Typo or unclear English"],["other","Something else"]];
  box.innerHTML=`<div class="repf"><p><strong>What is wrong with this question?</strong></p>${rs.map(([k,l],i)=>`<label><input type="radio" name="rr" value="${k}" ${i?"":"checked"}> ${l}</label>`).join("")}<textarea id="rn" maxlength="500" rows="2" placeholder="Optional: tell us more"></textarea><div class="repb"><button class="btn ghost" id="rc">Cancel</button><button class="btn" id="rs">Send report</button></div></div>`;
  document.getElementById("rc").onclick=()=>{box.innerHTML=""};
  document.getElementById("rs").onclick=()=>{const r=box.querySelector("input[name=rr]:checked").value,n=document.getElementById("rn").value.slice(0,500);
    queue("report_question",{p_device:S.dev,p_qid:q.id,p_reason:r,p_note:n});box.innerHTML=`<p class="small" style="font-weight:800">Thanks! The report was sent to the question authors.</p>`;const b=document.getElementById("repw");if(b)b.remove()};
}
function next(){run.i++;if(run.i>=run.list.length)return finish();play()}

function finish(){
  const r=run;run=null;chrome(true);view="done";
  addXp(5);bumpStreak();
  let circle=null,back=r.mode==="agile"?"agile":"home";
  if(r.mode==="track"||r.mode==="agile"){
    const T=r.mode==="track"?S.tr:S.ag;T.ok+=r.firstOk;T.n+=r.first;T.li++;
    if(T.li>=LESSONS){
      const pct=Math.round(T.ok/T.n*100),cut=r.mode==="track"?PHASES[T.ph].cut:AG_CUT,pass=pct>=cut;
      circle={pct,cut,pass,name:r.mode==="track"?`${PHASES[T.ph].n} · circle ${T.ci+1}`:`Agile · circle ${T.ci+1}`};
      T.hist.push({ph:T.ph,ci:T.ci,pct,pass,d:today()});
      T.li=0;T.ok=0;T.n=0;
      if(pass){T.ci++;if(r.mode==="track"&&T.ci>=PHASES[T.ph].c){T.ph++;T.ci=0;circle.phaseDone=PHASES[T.ph-1].n}}
      if(pass)addXp(30);
    }
  }
  touch();save();stats();flush();pushSync();
  const acc=r.first?Math.round(r.firstOk/r.first*100):0;
  app.innerHTML=circle?`<div class="hero"><h1>${circle.pass?(circle.phaseDone?(trackDone()?"Maturity achieved!":circle.phaseDone+" passed!"):"Circle passed!"):"Circle not passed"}</h1><p>${esc(circle.name)}</p><div class="big" style="color:${circle.pass?"var(--ok)":"var(--bad)"}">${circle.pct}%</div><p>${circle.pass?"Score on first attempts. On to the next circle!":"Not enough yet to move on. The circle starts again with new questions, and your mistakes are waiting in Review."}</p></div><button class="btn" id="cont">Continue</button>`
  :`<div class="hero"><h1>${r.mode==="review"?"Review done!":"Lesson complete!"}</h1><p>${esc(r.title||"")}</p></div>
  <div class="chips"><div class="chip"><strong>${acc}%</strong><small>first try</small></div><div class="chip"><strong>${S.streak}</strong><small>day streak</small></div><div class="chip"><strong>${S.dxp}</strong><small>XP today</small></div></div>
  <button class="btn" id="cont">Continue</button>`;
  document.getElementById("cont").onclick=()=>go(r.mode==="review"?"review":r.mode==="topic"?(r.back||"stats"):back);
}
function noHearts(){
  view="none";chrome(true);stats();
  const m=Math.ceil((HREG-(Date.now()-S.hts)%HREG)/60e3);
  app.innerHTML=`<div class="hero"><h1>Out of hearts</h1><p>One heart comes back every 20 minutes (next in ~${m} min). Or earn hearts by answering review questions correctly.</p></div><button class="btn" id="rv">Practice review</button><p></p><button class="btn ghost" id="hm">Back to path</button>`;
  document.getElementById("rv").onclick=()=>{if(Object.keys(S.cards).length)startReview();else go("home")};
  document.getElementById("hm").onclick=()=>go("home");
}

/* ---------- REVIEW ---------- */
function startReview(){
  regen();let list=shuffle(dueList()).slice(0,10);
  if(!list.length)list=ALL.filter(q=>card(q.id).n).sort((a,b)=>card(a.id).ok/card(a.id).n-card(b.id).ok/card(b.id).n).slice(0,8);
  if(!list.length)return;begin("review",shuffle(list),{title:"Mistakes come back in spaced review."});
}
function review(){
  const d=dueList(),seen=ALL.filter(q=>card(q.id).n),miss=ALL.filter(q=>{const c=card(q.id);return c.n&&c.box===0});
  const lab=q=>q.t+(q.ag?" · Agile":"");
  app.innerHTML=`<div class="hero"><h1>Reviewing</h1><p>Every question you miss comes back here. Each correct answer pushes it further out: 1, 3, 7, 16, 35 days. In review, every correct answer gives back 1 heart.</p><div class="big" style="color:var(--r)">${d.length}</div><p>${d.length===1?"question due today":"questions due today"}</p></div>
  ${seen.length?`<button class="btn" id="go">${d.length?"Start review":miss.length?"Practice questions you got wrong":"Practice weakest questions"}</button>`:`<div class="panel"><p>Complete a lesson to start filling your review queue.</p></div>`}
  ${miss.length?`<div class="panel"><h3>Questions you got wrong (${miss.length})</h3>${miss.slice(0,60).map(q=>`<div class="wrongq"><p><strong>${lab(q)}</strong> · ${esc(q.q)}</p><p class="ans">${esc(q.a.map(i=>q.o[i]).join(" + "))}</p><p class="small">${esc(q.e)}</p></div>`).join("")}${miss.length>60?`<p class="small">Showing the first 60.</p>`:""}</div>`:""}`;
  const g=document.getElementById("go");if(g)g.onclick=()=>{if(miss.length&&!d.length){begin("review",shuffle(miss).slice(0,10),{title:"Questions you got wrong"})}else startReview()};
}

/* ---------- MOCK EXAM (full, with 2 breaks, flags, section review) ---------- */
const exLeft=()=>{const E=S.exam;return Math.max(0,E.left-(E.t0?Date.now()-E.t0:0))};
const pauseClock=()=>{const E=S.exam;if(E&&E.t0){E.left=exLeft();E.t0=0;save()}};
const runClock=()=>{const E=S.exam;if(E&&!E.t0){E.t0=Date.now();save()}};
const fmt=ms=>{const m=Math.floor(ms/60e3),s=Math.floor(ms%60e3/1e3);return Math.floor(m/60)+":"+String(m%60).padStart(2,"0")+":"+String(s).padStart(2,"0")};
function mock(){
  const E=S.exam,last=S.exams.slice(-5).reverse();
  app.innerHTML=`<div class="hero"><h1>Full mock exam</h1><p>Exam conditions: ${EX_N} questions, ${EX_MIN} minutes, three sections of ${EX_SEC} with an optional ${BRK_MIN}-minute break after sections 1 and 2. You can flag questions and move freely within a section, but not back to a finished section.</p></div>
  ${E?`<div class="panel"><h3>Exam in progress</h3><p>Section ${E.sec+1} of 3 · ${Object.keys(E.ans).length}/${EX_N} answered · ${fmt(exLeft())} left</p></div><button class="btn" id="res">Resume exam</button><p></p><button class="btn ghost" id="ab">Abandon this exam</button>`
  :`<button class="btn" id="go">Start full mock exam</button>`}
  <div class="panel"><h3>How questions are drawn</h3><p>Scenario questions only (agile scenarios included), in proportion to the 2026 ECO: People 33% (59), Process 41% (74), Business Environment 26% (47). Concept checks are not included.</p></div>
  ${last.length?`<div class="panel"><h3>Recent results</h3>${last.map(x=>`<div class="task"><span>${x.d} · ${x.band}</span><span>${x.pct}%</span></div>`).join("")}</div>`:""}`;
  const g=document.getElementById("go");if(g)g.onclick=startExam;
  const rs=document.getElementById("res");if(rs)rs.onclick=()=>{S.exam.onBreak?breakView():examPlay()};
  const ab=document.getElementById("ab");if(ab){let armed=false;ab.onclick=()=>{if(!armed){armed=true;ab.textContent="Tap again to abandon";return}S.exam=null;save();mock()}}
}
function startExam(){
  const k=[59,74,47],ids=[];
  DOM.forEach((d,di)=>ids.push(...weakFirst(EXQ.filter(q=>domOf(q)===di)).slice(0,k[di]).map(q=>q.id)));
  const sh=shuffle(ids);
  S.exam={ids:sh,ord:Object.fromEntries(sh.map(id=>[id,shuffle(BYID[id].o.map((_,i)=>i))])),ans:{},flag:{},i:0,sec:0,left:EX_MIN*60e3,t0:0,onBreak:0,start:Date.now()};
  save();examPlay();
}
function examPlay(){
  const E=S.exam;if(!E)return go("mock");
  view="exam";chrome(false);runClock();
  E.tm=E.tm||{};E.q0=Date.now();
  const q=BYID[E.ids[E.i]],multi=q.a.length>1,sel=E.ans[E.i]||[],lo=E.sec*EX_SEC,hi=lo+EX_SEC-1;
  app.innerHTML=`<div class="lesson"><div class="lbar"><button class="x" id="quit" aria-label="Pause exam">×</button><div class="prog"><i style="width:${(E.i-lo)/EX_SEC*100}%"></i></div><span class="timer" id="tm"></span></div>
  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px"><span class="small"><strong>Section ${E.sec+1}/3</strong> · Question ${E.i+1} of ${EX_N}</span><button class="btn ghost flag ${E.flag[E.i]?"on":""}" id="fl" style="width:auto;min-height:38px;padding:0 14px;font-size:14px">${E.flag[E.i]?"★ Flagged":"☆ Flag"}</button></div>
  ${caseChart(q)}<p class="stem" style="margin-top:12px">${esc(q.q)}</p><p class="pick">${multi?"Choose "+q.a.length+" answers":"Choose one answer"}</p>
  <div class="opts">${E.ord[q.id].map((oi,k)=>`<button class="opt ${sel.includes(oi)?"sel":""}" data-o="${oi}"><b>${L[k]}</b><span>${esc(q.o[oi])}</span></button>`).join("")}</div>
  <div class="foot"><div class="exnav"><button class="btn ghost" id="pv" ${E.i<=lo?"disabled":""}>Previous</button><button class="btn ghost" id="rv">Review</button><button class="btn" id="nx">${E.i>=hi?"End section":"Next"}</button></div></div></div>`;
  app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{const o=+b.dataset.o;let s=E.ans[E.i]||[];
    if(multi){s=s.includes(o)?s.filter(x=>x!==o):[...s,o].slice(-q.a.length)}else s=[o];
    E.ans[E.i]=s;save();app.querySelectorAll(".opt").forEach(x=>x.classList.toggle("sel",s.includes(+x.dataset.o)))});
  document.getElementById("fl").onclick=()=>{leaveQ();E.flag[E.i]=!E.flag[E.i];if(!E.flag[E.i])delete E.flag[E.i];save();examPlay()};
  document.getElementById("pv").onclick=()=>{leaveQ();E.i--;save();examPlay()};
  document.getElementById("nx").onclick=()=>{leaveQ();if(E.i>=hi)return sectionReview();E.i++;save();examPlay()};
  document.getElementById("rv").onclick=()=>{leaveQ();sectionReview()};
  document.getElementById("quit").onclick=()=>{leaveQ();pauseClock();stopTimer();go("mock")};
  startTimer();
}
function leaveQ(){const E=S.exam;if(E&&E.q0){E.tm[E.i]=(E.tm[E.i]||0)+Math.min(Date.now()-E.q0,30*60e3);E.q0=0;save()}}
function sectionReview(){
  const E=S.exam,lo=E.sec*EX_SEC,idx=Array.from({length:EX_SEC},(_,k)=>lo+k),un=idx.filter(i=>!(E.ans[i]||[]).length).length,fl=idx.filter(i=>E.flag[i]).length;
  view="exam";chrome(false);
  app.innerHTML=`<div class="lesson"><div class="lbar"><button class="x" id="back" aria-label="Back to question">←</button><div style="flex:1;font-weight:900">Section ${E.sec+1} review</div><span class="timer" id="tm"></span></div>
  <p class="small" style="margin-top:14px">${EX_SEC-un} answered · ${un} unanswered · ${fl} flagged. Tap a number to go back to it.</p>
  <div class="legend"><span>■ answered</span><span>□ unanswered</span><span style="color:var(--bd)">● flagged</span></div>
  <div class="qgrid">${idx.map(i=>`<button class="qg ${(E.ans[i]||[]).length?"ans":""} ${E.flag[i]?"fl":""} ${i===E.i?"cur":""}" data-i="${i}">${i+1}</button>`).join("")}</div>
  <div class="foot"><button class="btn" id="end">${E.sec<2?"End section "+(E.sec+1):"Submit exam"}</button><p class="small" style="text-align:center">${un?"Unanswered questions count as wrong. ":""}After this you cannot return to section ${E.sec+1}.</p></div></div>`;
  app.querySelectorAll(".qg").forEach(b=>b.onclick=()=>{E.i=+b.dataset.i;save();examPlay()});
  document.getElementById("back").onclick=examPlay;
  const end=document.getElementById("end");let armed=false;
  end.onclick=()=>{if(!armed){armed=true;end.textContent="Tap again to confirm";return}
    if(E.sec>=2)return examFinish();
    E.sec++;E.i=E.sec*EX_SEC;pauseClock();E.onBreak=1;E.brkEnd=Date.now()+BRK_MIN*60e3;save();breakView()};
  startTimer();
}
function breakView(){
  const E=S.exam;view="exam";chrome(false);stopTimer();
  app.innerHTML=`<div class="hero"><h1>Optional break</h1><p>Section ${E.sec} is closed. The exam clock is paused while you rest.</p><div class="big" id="bk" style="color:var(--r)"></div><p>Exam time left when you return: ${fmt(E.left)}</p></div><button class="btn" id="go">Start section ${E.sec+1}</button>`;
  const tickB=()=>{const l=Math.max(0,E.brkEnd-Date.now()),el=document.getElementById("bk");if(el)el.textContent=Math.floor(l/60e3)+":"+String(Math.floor(l%60e3/1e3)).padStart(2,"0");if(!l)endBreak()};
  const endBreak=()=>{clearInterval(timerId);timerId=null;E.onBreak=0;save();examPlay()};
  tickB();timerId=setInterval(tickB,1000);
  document.getElementById("go").onclick=endBreak;
}
function startTimer(){stopTimer();const t=()=>{if(!S.exam||S.exam.onBreak)return;const l=exLeft(),el=document.getElementById("tm");if(el){el.textContent=fmt(l);el.style.color=l<5*60e3?"var(--bad)":""}if(!l)examFinish()};t();timerId=setInterval(t,1000)}
function stopTimer(){clearInterval(timerId);timerId=null}
function examFinish(){
  const E=S.exam;stopTimer();if(!E)return;
  let right=0;const wrong=[],byD=[0,0,0].map(()=>({n:0,ok:0}));
  E.ids.forEach((id,i)=>{const q=BYID[id],s=E.ans[i]||[],ok=s.length===q.a.length&&q.a.every(a=>s.includes(a));grade(q,ok);const d=byD[domOf(q)];d.n++;if(ok){right++;d.ok++}else wrong.push({q,s})});
  const pct=Math.round(right/E.ids.length*100),band=pct>=80?"Above Target":pct>=70?"Target":pct>=60?"Below Target":"Needs Improvement";
  const mins=Math.round((EX_MIN*60e3-exLeft())/60e3);
  const byT={};E.ids.forEach((id,i)=>{const q=BYID[id],s=E.ans[i]||[],ok=s.length===q.a.length&&q.a.every(a=>s.includes(a));const x=byT[q.t]=byT[q.t]||{n:0,w:0};x.n++;if(!ok)x.w++});
  const worst=Object.entries(byT).filter(([,x])=>x.w).sort((a,b)=>b[1].w-a[1].w||b[1].w/b[1].n-a[1].w/a[1].n).slice(0,5);
  const tm=E.tm||{},secAvg=[0,1,2].map(s=>{let t=0,n=0;for(let i=s*EX_SEC;i<(s+1)*EX_SEC;i++)if(tm[i]){t+=tm[i];n++}return n?Math.max(1,Math.round(t/n/1e3)):0}),allT=Object.values(tm),avg=allT.length?Math.max(1,Math.round(allT.reduce((x,y)=>x+y,0)/allT.length/1e3)):0,TGT=Math.round(EX_MIN*60/EX_N);
  S.exams.push({d:today(),pct,band,avg});S.exam=null;addXp(right*3);bumpStreak();touch();save();queue("log_exam",{p_device:S.dev,p_pct:pct,p_minutes:mins});pushSync();
  view="done";chrome(true);stats();
  app.innerHTML=`<div class="hero"><h1>${band}</h1><div class="big" style="color:${pct>=70?"var(--ok)":pct>=60?"var(--b)":"var(--bad)"}">${pct}%</div><p>${right} of ${E.ids.length} correct · ${mins} min of exam time</p></div>
  <div class="rows">${DOM.map((d,di)=>`<div class="row"><div class="lab"><span>${d.n}</span><span>${byD[di].ok}/${byD[di].n} · ${byD[di].n?Math.round(byD[di].ok/byD[di].n*100):0}%</span></div><div class="hb"><i style="width:${byD[di].n?byD[di].ok/byD[di].n*100:0}%;background:${d.c}"></i></div></div>`).join("")}</div>
  ${worst.length?`<div class="panel"><h3>Where you lost the most points</h3>${worst.map(([t,x])=>{const tk=TASKS.find(k=>k.id===t);return `<div class="tplay"><span class="nm">${t} ${esc(tk.n)}</span><span class="pc" style="width:auto">${x.w} of ${x.n} wrong</span><button class="pb" data-t="${t}" aria-label="Practice ${t}">${PLAY}</button></div>`}).join("")}</div>`:""}
  <div class="panel"><h3>Your pace</h3><div class="chips" style="margin:6px 0 8px">${secAvg.map((s,i)=>`<div class="chip"><strong style="color:${s>TGT?"var(--bad)":"var(--okd)"}">${s?s+" s":"—"}</strong><small>Section ${i+1}</small></div>`).join("")}</div><p class="small">Average ${avg} s per question. The real exam allows about ${TGT} s per question (${EX_MIN} min for ${EX_N}).${avg>TGT?" You were slower than exam pace: practice reading the last line of the question first.":" You are within exam pace."}</p></div>
  <p class="small">Bands are an unofficial estimate in the style of PMI's report (Above Target, Target, Below Target, Needs Improvement). PMI does not publish a passing score.</p>
  ${wrong.length?`<div class="panel"><h3>To review (${wrong.length})</h3>${wrong.map(x=>`<div class="wrongq"><p><strong>${x.q.t}</strong> · ${esc(x.q.q)}</p><p class="ans">${esc(x.q.a.map(i=>x.q.o[i]).join(" + "))}</p><p class="small">${esc(x.q.e)}</p></div>`).join("")}</div>`:""}
  <button class="btn" id="cont">Back to mock</button>`;
  document.getElementById("cont").onclick=()=>go("mock");
  app.querySelectorAll(".pb[data-t]").forEach(b=>b.onclick=()=>{const t=TASKS.find(x=>x.id===b.dataset.t);view="mock";startTopic(Q.filter(q=>q.t===t.id),`${t.id} ${t.n}`)});
}

/* ---------- PROGRESS (with play per topic) ---------- */
function statsView(){
  const seen=Object.values(S.cards),tot=seen.reduce((s,c)=>s+c.n,0),ok=seen.reduce((s,c)=>s+c.ok,0);
  const row=(qs,label,attr)=>`<div class="tplay"><span class="nm">${label}</span><span class="pc">${Math.round(mastery(qs)*100)}%</span><button class="pb" ${attr} aria-label="Practice">${PLAY}</button></div>`;
  app.innerHTML=`<div class="hero"><h1>Your progress</h1></div>${miniBar()}<div id="xpanel"></div>
  <div class="chips"><div class="chip"><strong>${tot?Math.round(ok/tot*100):0}%</strong><small>correct</small></div><div class="chip"><strong>${seen.filter(c=>c.box>=4).length}/${ALL.length}</strong><small>mastered</small></div><div class="chip"><strong>${S.xp}</strong><small>total XP</small></div></div>
  ${DOM.map((d,di)=>{const ts=TASKS.filter(t=>t.d===di),dq=Q.filter(q=>domOf(q)===di);return `<div class="panel"><div class="row"><div class="lab"><span>${d.n} · ${d.w}%</span><span>${Math.round(mastery(dq)*100)}%</span></div><div class="hb"><i style="width:${mastery(dq)*100}%;background:${d.c}"></i></div></div>
   ${ts.map(t=>row(Q.filter(q=>q.t===t.id),`${t.id} ${esc(t.n)}`,`data-t="${t.id}"`)).join("")}</div>`}).join("")}
  <p class="small">Answers are sent anonymously (a random ID, no name or e-mail) to calculate question difficulty and percentile bands. Tap ▶ for a ${PER}-question lesson on that topic. Mastery: 0% if never seen or missed last time, 100% after 4 spaced correct answers in a row.</p>
  <button class="btn ghost" id="rst">Reset all v2 progress</button>`;
  app.querySelectorAll(".pb[data-t]").forEach(b=>b.onclick=()=>{const t=TASKS.find(x=>x.id===b.dataset.t);startTopic(Q.filter(q=>q.t===t.id),`${t.id} ${t.n}`)});
  app.querySelectorAll(".pb[data-k]").forEach(b=>b.onclick=()=>startTopic(AG.filter(q=>q.k===b.dataset.k),AGT.find(x=>x[0]===b.dataset.k)[1]));
  const b=document.getElementById("rst");let armed=false;
  b.onclick=()=>{if(!armed){armed=true;b.textContent="Tap again to confirm";return}S={...fresh(),ep:Math.max(Date.now(),(S.ep||0)+1),sids:S.sids||[],dev:S.dev,qs:S.qs,sync:S.sync};touch();pushSync();save();go("stats")};
  openX(xopen,true);
}

function syncCard(msg){
  const el=document.getElementById("xbody");if(!el||xopen!=="sync")return;
  if(!SB_KEY){el.innerHTML=`<p class="small">Available in the online (GitHub) version.</p>`;return}
  const c=S.sync&&S.sync.code;
  el.innerHTML=`${c?`<p>Your sync code</p><div class="code">${c}</div><p class="small">Enter this code on your phone or another computer to continue where you left off. Keep it private: anyone with the code can see and change this progress.${S.sync.at?" Last synced "+new Date(S.sync.at).toLocaleString()+".":""}</p><div class="repb"><button class="btn ghost" id="sstop">Stop syncing here</button><button class="btn" id="snow">Sync now</button></div>`
   :`<p class="small">Create a code to keep the same progress on your phone and computer. No account needed.</p><button class="btn" id="smk">Create my sync code</button><div class="codein"><input id="sin" maxlength="6" placeholder="Have a code? e.g. K7PX3Q" autocomplete="off" autocapitalize="characters"><button class="btn ghost" id="sld">Use code</button></div>`}${msg?`<p class="small" style="font-weight:800;color:var(--r)">${esc(msg)}</p>`:""}`;
  const on=(id,f)=>{const b=document.getElementById(id);if(b)b.onclick=f};
  on("smk",async()=>{let code=newCode();try{while((await rpc("load_progress",{p_code:code}))?.data)code=newCode()}catch(e){}S.sync={code};touch();save();await pushSync();syncCard(S.sync.at?"Code created. Use it on your other devices.":"Code created, but the server could not be reached. It will sync later.")});
  on("snow",async()=>{const r=await syncNow();if(view==="stats"){go("stats");if(!r.ok)syncCard("Could not reach the server. Your progress is safe here and will sync later.")}});
  let armed=false;on("sstop",()=>{const b=document.getElementById("sstop");if(!armed){armed=true;b.textContent="Tap again to stop";return}S.sync=null;save();syncCard("This device no longer syncs. Your progress stays here.")});
  let armL=false;on("sld",async()=>{const v=(document.getElementById("sin").value||"").toUpperCase().trim();if(!/^[A-HJ-NP-Z2-9]{6}$/.test(v))return syncCard("A code has 6 letters and numbers.");
    if(!armL&&Object.keys(S.cards).length){armL=true;document.getElementById("sld").textContent="Replace this device's progress?";return}
    try{const r=await rpc("load_progress",{p_code:v});if(!r||!r.data)return syncCard("Code not found. Check the letters and try again.");
      S={...fresh(),...r.data,out:S.out,rout:S.rout,qs:S.qs,sync:{code:v,at:Date.now(),v:r.updated_at,base:clone(r.data)}};save();go("stats")}catch(e){syncCard("Could not reach the server. Try again.")}});
}
/* compact "Compare" and "Keep your progress" buttons with one expandable panel */
let xopen=null;
const myAnswers=()=>Object.values(S.cards).reduce((s,c)=>s+c.n,0);
const INFO={cmp:"See how you rank against other students: you are told if you are ahead of 25%, 50%, 75% or 90% of users. It uses your last 100 answers, with harder questions counting more. You need at least 50 answers, and the group needs 20 active users. Answers are anonymous.",
  sync:"Keep the same progress on your phone and computer. Create a 6-character code here and enter it on the other device. No account or e-mail needed. Keep the code private: anyone with it can see and change your progress."};
function miniBar(){const ok=myAnswers()>=50,c=S.sync&&S.sync.code;
  return `<div class="minibar"><div class="mpill ${xopen==="cmp"?"on":""}"><button class="ml" data-x="cmp">${ok?"Compare to others":"How to compare"}</button><button class="mi" data-x="cmpi" aria-label="About comparing">i</button></div>
  <div class="mpill ${xopen==="sync"?"on":""}"><button class="ml" data-x="sync">${c?"Synced ✓":"Keep your progress"}</button><button class="mi" data-x="synci" aria-label="About keeping your progress">i</button></div></div>`}
function openX(k,keep){
  if(!keep)xopen=xopen===k?null:k;
  const bar=app.querySelector(".minibar");if(bar)bar.outerHTML=miniBar();
  app.querySelectorAll(".minibar [data-x]").forEach(b=>b.onclick=()=>openX(b.dataset.x));
  const p=document.getElementById("xpanel");if(!p)return;
  if(!xopen){p.innerHTML="";return}
  const title={cmp:"How you compare",cmpi:"About comparing",sync:"Keep your progress",synci:"About keeping your progress"}[xopen];
  p.innerHTML=`<div class="panel xp"><div class="xh"><h3>${title}</h3><button class="xmin" id="xmin">Hide ▲</button></div><div id="xbody"></div></div>`;
  document.getElementById("xmin").onclick=()=>openX(xopen);
  const body=document.getElementById("xbody");
  if(xopen==="cmpi"||xopen==="synci"){body.innerHTML=`<p class="small" style="font-size:14px">${INFO[xopen.slice(0,-1)]}</p>`;return}
  if(xopen==="cmp"){const n=myAnswers();if(n<50){body.innerHTML=`<p>Answer <strong>${50-n} more questions</strong> to unlock the comparison.</p><div class="hb" style="margin:6px 0 4px"><i style="width:${n/50*100}%;background:var(--r)"></i></div><p class="small">${n} of 50 answered</p>`;return}showBand();return}
  syncCard();
}
async function showBand(){
  const el=document.getElementById("xbody");if(!el||xopen!=="cmp")return;const put=t=>{const e=document.getElementById("xbody");if(e&&xopen==="cmp")e.innerHTML=t};put(`<p class="small">Checking…</p>`);
  if(!SB_KEY)return put(`<p class="small">Comparison with other users is available in the online (GitHub) version.</p>`);
  await flush();
  try{const r=await rpc("my_band",{p_device:S.dev});
    if(r.band===null||r.band===undefined)put(r.mine_n<50?`<p>Answer ${50-r.mine_n} more questions to see where you stand.</p><p class="small">${r.users} active users so far.</p>`:`<p>Not enough active users yet to compare (${r.users}). Check back soon.</p>`);
    else if(r.band>0)put(`<div class="big" style="font-size:44px;color:var(--ok)">Top ${100-r.band}%</div><p><strong>You are ahead of ${r.band}% of users.</strong></p><p class="small">Based on your last 100 answers, weighted by difficulty, compared with ${r.users} active users.</p>`);
    else put(`<p>Keep going: your score is still building up. Focus on your weakest topics below.</p><p class="small">Based on your last 100 answers, weighted by difficulty.</p>`);
  }catch(e){put(`<p class="small">Could not reach the statistics server. Your progress is safe in this browser.</p>`)}
}
function go(v){view=v;chrome(true);stopTimer();stats();window.scrollTo(0,0);({home,agile,review,mock,stats:statsView})[v]()}
tabs.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{if(view==="play"||view==="exam")return;go(b.dataset.v)});
document.addEventListener("keydown",e=>{if(view!=="play"||!run||/^(TEXTAREA|INPUT)$/.test(e.target.tagName))return;const k=e.key.toUpperCase(),i=L.indexOf(k);const bs=app.querySelectorAll(".opt");
  if(i>=0&&i<bs.length&&k.length===1)bs[i].click();else if(e.key==="Enter"){const b=document.getElementById("nx")||document.getElementById("chk");if(b&&!b.disabled&&document.activeElement!==b){e.preventDefault();b.click()}}});
go("home");flush();loadStats().then(()=>{if(view==="home")home()});
pullSync();
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){flush();pushSync()}else pullSync()});
window.addEventListener("online",()=>{flush();pullSync()});
}
