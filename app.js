// The screens. Rules live in engine.js, moves and workouts in program.js.
import * as E from './engine.js';
import {MOVES,KB,DB,KBCOLOR,WORKOUTS} from './program.js';
const $=s=>document.querySelector(s),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=()=>E.isoDay(),nice=(iso,o={weekday:'long',month:'long',day:'numeric'})=>{const[y,m,d]=iso.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-US',o)};
const top=()=>scrollTo({top:0,behavior:still?'auto':'smooth'});
// ---- keeping things on this phone ----
const KEY='bad-back-club';let kept=true,view='setup',ask=false;
function load(){let raw=null;try{raw=localStorage.getItem(KEY)}catch{kept=false}
  if(!raw)return E.fresh();
  try{return E.tidy(JSON.parse(raw))}catch{try{localStorage.setItem(KEY+'-broken',raw)}catch{}return E.fresh()}}
let S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));kept=true}catch{kept=false}}
save();
const notKept=()=>kept?'':'<div class="card warn"><h3>This phone isn’t saving your log</h3><p>Private browsing or a full phone can cause that. You can still work out, but it won’t be here tomorrow.</p></div>';
// ---- pictures ----
const color=wt=>wt?.kg?KBCOLOR[wt.kg]||(wt.kg<10?KBCOLOR[8]:KBCOLOR[24]):'#8fb3cb',dot=wt=>wt?.kg?`<i class="dot" style="background:${color(wt)}"></i>`:'';
const pic=(m,wt)=>`<img class="fig" src="moves/t-${m}.webp" width="264" height="198" alt="" loading="lazy">`+(MOVES[m].bell?`<i class="tint" style="--c:${color(wt)};--m:url(moves/t-${m}-k.webp)"></i>`:'');
const N=14,CW=640,CH=480,off=document.createElement('canvas');off.width=CW;off.height=CH;let live=null,raf=0;
function cell(k){const g=live.el.getContext('2d'),a=[k%4*CW,(k>>2)*CH,CW,CH,0,0,CW,CH];g.clearRect(0,0,CW,CH);g.drawImage(live.img,...a);
  if(live.mask){const o=off.getContext('2d');o.globalCompositeOperation='source-over';o.clearRect(0,0,CW,CH);o.drawImage(live.mask,...a);o.globalCompositeOperation='source-in';o.fillStyle=live.color;o.fillRect(0,0,CW,CH);g.globalCompositeOperation='multiply';g.drawImage(off,0,0);g.globalCompositeOperation='source-over'}
  live.k=k}
function loop(ms){raf=0;if(!live||!live.el.isConnected)return;
  if(live.ok&&live.el.getClientRects().length){const p=(ms-live.t0)%3600/3600,x=Math.min(1,Math.max(0,(p<.5?p*2:2-p*2)*1.6-.3)),k=Math.round((.5-.5*Math.cos(x*Math.PI))*(N-1));if(k!=live.k)cell(k)}
  raf=requestAnimationFrame(loop)}
const img=u=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=u});
function show(el,m,wt){const me=live={el,m,k:-1,t0:performance.now(),color:color(wt)};el.width=CW;el.height=CH;
  Promise.all([img(`moves/${m}.webp`),MOVES[m].bell?img(`moves/${m}-k.webp`):null]).then(([a,b])=>{me.img=a;me.mask=b;me.ok=1;if(live==me){cell(still?N-1:0);if(!still&&!raf)raf=requestAnimationFrame(loop)}},()=>{if(el.isConnected)el.replaceWith(Object.assign(document.createElement('p'),{className:'cue',textContent:"The picture didn't load. Check your connection."}))})}
async function fetchAll(urls){for(const u of urls)try{await fetch(u)}catch{return}}
// ---- moving between screens ----
function go(v){view=v;document.querySelectorAll('.view').forEach(e=>e.hidden=e.id!='v-'+v);$('#nav').hidden=v=='setup';
  document.querySelectorAll('nav button').forEach(b=>b.dataset.v==v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  scrollTo(0,0);ask=false;({setup,today,work,log,more})[v]();awake(v=='work'&&!!S.live)}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(b.dataset.v));
let lock=null;async function awake(on){try{if(on&&!lock){lock=await navigator.wakeLock.request('screen');lock.onrelease=()=>lock=null}else if(!on&&lock)await lock.release()}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'){tick();awake(view=='work'&&!!S.live);if(view=='today')today()}});
// ---- home screen ----
const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Mac/.test(ua)&&navigator.maxTouchPoints>1),home=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;let prompt2=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt2=e;if(view=='today')today();if(view=='more')more()});
const iosHow='Tap the Share button (the square with the arrow), then “Add to Home Screen.”';
const homeCard=()=>home?'':ios?`<div class="card"><h3>Put it on your home screen</h3><p>${iosHow} Safari can erase your log if you skip this. Set up again from the new icon, or bring this log over with a backup in Settings.</p></div>`:prompt2?'<div class="card"><h3>Put it on your home screen</h3><p>It opens like an app and works without a signal.</p><button class="big" data-x="install">Add it</button></div>':'';
async function install(){if(!prompt2)return;prompt2.prompt();await prompt2.userChoice;prompt2=null;go(view)}
// ---- equipment ----
const GEAR=[['rings','Rings or suspension straps'],['bar','A pull-up bar'],['band','A long, strong band']];
function gear(el){const k=S.kit,chips=(list,on,lab,id)=>`<div class="seg wrap" data-set="${id}">${list.map(o=>`<button type="button" aria-pressed="${on.includes(o)}" data-o="${o}">${lab(o)}</button>`).join('')}</div>`;
  el.innerHTML=`<h3>Tap the kettlebells you have</h3>${chips(KB,k.kbs,o=>`<span class="dot" style="background:${KBCOLOR[o]}"></span>${o} kg<span class="soft small">${Math.round(o*2.2046)} lb</span>`,'kbs')}
  ${k.kbs.length?`<label class="check"><input type="checkbox" data-g="pair" ${k.pair?'checked':''}><span>I have two that match</span></label>`:''}
  <div class="block"><h3>And pairs of dumbbells</h3>${chips(DB,k.dbs,o=>o+' lb','dbs')}</div>
  <div class="block"><h3>Anything else?</h3>${GEAR.map(([id,n])=>`<label class="check"><input type="checkbox" data-g="${id}" ${k[id]?'checked':''}><span>${n}</span></label>`).join('')}<p class="soft small" style="margin-top:6px">Got none of this? That’s fine. Moves you can’t do get swapped or left out.</p></div>`;
  el.onclick=e=>{const b=e.target.closest('[data-o]');if(!b)return;const id=b.parentElement.dataset.set,n=+b.dataset.o,a=S.kit[id];S.kit={...S.kit,[id]:(a.includes(n)?a.filter(x=>x!=n):[...a,n]).sort((x,y)=>x-y)};save();gear(el);el.querySelector(`[data-set=${id}] [data-o="${n}"]`).focus()};
  el.onchange=e=>{const g=e.target.dataset.g;if(g){S.kit={...S.kit,[g]:e.target.checked};save()}}}
function setup(){show($('#f-setup'),'bird');const tell=ios&&!home&&!S.start&&!sessionStorage.here;$('#first').hidden=!tell;$('#form').hidden=tell;$('#firsthow').textContent=iosHow;gear($('#gear'))}
$('#here').onclick=()=>{try{sessionStorage.here=1}catch{}$('#first').hidden=true;$('#form').hidden=false};
$('#ok').onchange=e=>$('#start').disabled=!e.target.checked;
$('#start').onclick=()=>{S={...S,start:S.start||day(),easyUntil:E.addDays(day(),14)};save();navigator.storage?.persist?.().catch(()=>{});go('today')};
// ---- today ----
const BK=[['good','Good','No pain. A little morning stiffness is fine.'],['stiff','Stiff or sore','It’s talking to you and hasn’t loosened up.'],['hurt','Hurting','Sharp pain, a spasm, or it goes down your leg.']],bk=b=>BK.find(x=>x[0]==b)?.[1].toLowerCase()||'good';
const started=()=>S.live&&(Object.keys(S.live.done).length||Object.keys(S.live.sets).length);
function today(){const b=S.backs[day()]||'',u=E.nextUp(S),easy=E.isEasy(S,day());
  const card=w=>`<button class="opt ${w==first?'':'alt'}" data-w="${w}"><span class="pic">${pic(E.plan(w).pic,{kg:16})}</span><span><b>${E.plan(w).n}</b>About ${E.plan(w).min} minutes</span></button>`;
  const first=u[u.first],other=u.first=='train'?u.hip:u.train;
  $('#v-today').innerHTML=notKept()+(started()?`<div class="card"><h3>${E.plan(S.live.w).n} is half done</h3><p>From ${S.live.d==day()?'today':nice(S.live.d)}.</p><button class="big" data-x="resume">Keep going</button><button class="plain" data-x="drop">Drop it</button></div>`:'')
  +`<h1 style="margin-top:${started()?24:0}px">How’s your back today?</h1><div class="backs">${BK.map(x=>`<button data-b="${x[0]}" aria-pressed="${b==x[0]}"><b>${x[1]}</b><span class="soft">${x[2]}</span></button>`).join('')}</div>
  <div id="plan" aria-live="polite" style="margin-top:22px">${!b?'':b=='hurt'?`<h2>No training today</h2><p class="cue">Three gentle moves, then rest.${E.hurtRun(S,day())>1?'':' If tomorrow’s the same, book a doctor or physio.'}</p>${E.hurtRun(S,day())>1?'<div class="card warn"><h3>That’s two days in a row</h3><p>Stop training and book a doctor or physio.</p></div>':''}<p class="cue">Numbness, weakness or bladder trouble means go now.</p>${card('G').replace('opt alt','opt')}`
   :`<h2>Up next</h2>${easy?`<p class="cue">Easy start, day ${E.easyDay(S,day())}. The riskier moves stay out until ${nice(S.easyUntil,{month:'long',day:'numeric'})}.</p>`:b=='stiff'?'<p class="cue">The riskier moves come out today, and nothing goes up in weight.</p>':''}${card(first)}<h3 style="margin-top:20px">Or if it fits better</h3>${card(other)}<button class="plain" data-x="pick">Pick a different one</button><div id="others" hidden>${['A','B','C','H1','H2'].filter(w=>w!=first&&w!=other).map(card).join('')}</div>`}</div>${homeCard()}`}
$('#v-today').onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=b.dataset.x;
  if(b.dataset.b){S.backs={...S.backs,[day()]:b.dataset.b};save();today();$('#plan').scrollIntoView({block:'nearest',behavior:still?'auto':'smooth'})}
  else if(b.dataset.w){if(started()&&!confirm(`Start over? ${E.plan(S.live.w).n} is half done.`))return;begin(b.dataset.w)}
  else if(x=='resume')go('work');else if(x=='drop'){S.live=null;save();today()}else if(x=='pick'){$('#others').hidden=false;b.hidden=true}else if(x=='install')install()};
function begin(w){const back=S.backs[day()]||'good';T=null;S.live={w,back,d:day(),t0:Date.now(),done:{},sets:{},e:{},test:{},cur:null,note:''};save();go('work');fetchAll(items().flatMap(x=>[`moves/${x.m}.webp`,...(MOVES[x.m].bell?[`moves/${x.m}-k.webp`]:[])]))}
// ---- the workout ----
const items=()=>S.live?E.session(S.live.w,S,S.live.back,S.live.d):[];
const left=(L,x)=>!S.live.done[x.key];
function current(L){const c=L.find(x=>x.key==S.live.cur);return c||L.find(x=>left(L,x))}
function next(L){ask=false;const i=L.findIndex(x=>x.key==S.live.cur),y=L.find((x,j)=>j>i&&left(L,x))||L.find(x=>left(L,x));S.live.cur=y?y.key:'end';save();work();top()}
function finishMove(x,L){if(x.ask&&S.live.e[x.key]==null&&!ask){ask=true;S.live.sets[x.key]=x.s;save();work();return}S.live.done[x.key]=1;if(x.s>1)S.live.sets[x.key]=x.s;next(L)}
const EFF=['Easy','Solid','Hard','All out'];
function work(){const hero=$('#hero');
  if(!S.live){hero.innerHTML=`<div class="pad"><h1>No workout yet</h1><p class="cue">Pick one on the Today screen.</p><div class="act"><button class="big" data-a="today">Go to Today</button></div></div>`;$('#list').innerHTML='';return}
  const L=items(),c=L.filter(x=>!left(L,x)).length,x=S.live.cur=='end'?null:current(L);if(x)S.live.cur=x.key;
  const head=`<div class="top"><h1>${E.plan(S.live.w).n}</h1><span>${c} of ${L.length} done</span></div><div class="bar"><i style="width:${c/L.length*100}%"></i></div>`;
  if(!x)hero.innerHTML=`<div class="field">${head}<span class="pic" style="position:relative;display:block;margin-top:16px">${pic('carry',{kg:16})}</span><h2>That’s the session</h2><p class="cue">${c} of ${L.length} moves done. Anything to remember for next time?</p><textarea id="note" aria-label="Notes for this session" placeholder="How it felt, what to change">${esc(S.live.note)}</textarea><div class="act"><button class="big" data-a="save" ${c?'':'disabled'}>Save to my log</button></div></div>`;
  else{const m=MOVES[x.m],mine=S.notes[x.m];
   hero.innerHTML=`<div class="field">${head}<canvas class="fig" id="f-work" role="img" aria-label="${m.n}, animated"></canvas><h2>${x.test?'Check: '+E.plan(S.live.w).test:m.n}</h2>
   <p class="dose"><span>${E.dose(x)}</span>${x.wt?`<span style="display:inline-flex;gap:7px;align-items:center">${dot(x.wt)}${E.weightText(x.wt)}</span>`:''}${x.test?'':`<button class="plain" data-a="edit">${x.edited?'Changed':'Change'}</button>`}</p>
   ${x.rest?`<p class="rest">Rest ${E.span(x.rest)} between ${x.rounds?'rounds':'sets'}</p>`:''}<p class="cue">${x.test?S.live.test.pre&&x.test=='post'?`You gave it a ${S.live.test.pre} before. Try it again.`:'Try it now, then again at the end to see if the work helped.':m.cue}</p>${mine&&!x.test?`<p class="mine small"><b>Your note:</b> ${esc(mine)}</p>`:''}
   <div id="ctl">${controls(x)}</div></div>
   <div class="more"><a class="vid" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${m.v[0]}&t=${m.v[1]}s"><i></i><span><b>Watch the original</b><span class="soft small">${m.v[2]} on YouTube</span></span></a><details><summary>How to do it</summary><div><ol>${m.how.map(h=>`<li>${h}</li>`).join('')}</ol>${m.watch?`<p><b>Watch for:</b> ${m.watch}</p>`:''}<p><b>Make it easier:</b> ${m.easy}</p><label class="lab" for="mine">My note on this move</label><textarea id="mine" data-m="${x.m}" placeholder="Which band, which hole, what helps">${esc(mine)}</textarea></div></details></div>`;
   show($('#f-work'),x.m,x.wt);const y=L.find(t=>left(L,t)&&t!=x);if(y)new Image().src=`moves/${y.m}.webp`}
  let g='';$('#list').innerHTML=L.map(t=>(t.g!=g?`<h3>${g=t.g}</h3>`:'')+`<div class="row ${left(L,t)?'':'done'} ${t==x?'now':''}"><button data-go="${t.key}"><span class="thumb">${pic(t.m,t.wt)}</span><span><b>${t.test?'Check: '+E.plan(S.live.w).test:MOVES[t.m].n}</b><span class="soft small">${E.dose(t)}${t.wt?', '+E.weightText(t.wt):''}</span></span></button><button class="tick" data-t="${t.key}" aria-pressed="${!left(L,t)}" aria-label="${MOVES[t.m].n} done"></button></div>`).join('')+(x&&c?'<button class="line" data-end="1">Finish early</button>':'');
  awake(true)}
function controls(x){
  if(ask)return`<div class="act effort"><p>How hard was that?</p><div class="seg">${EFF.map((t,i)=>`<button data-a="eff" data-i="${i}">${t}</button>`).join('')}</div></div>`;
  if(x.test)return`<div class="act effort"><p>1 is no way, 5 is easy and relaxed</p><div class="seg">${[1,2,3,4,5].map(n=>`<button data-a="rate" data-i="${n}" aria-pressed="${S.live.test[x.test]==n}">${n}</button>`).join('')}</div></div>`;
  if(x.t){const t=timer(x),run=!!t.end,two=x.side?`Side ${t.seg%2+1} of 2`:'',set=x.s>1?`Set ${Math.floor(t.seg/(x.side?2:1))+1} of ${x.s}`:'';
   return`<p class="clock" id="clock" role="timer">${mmss(t)}</p><p class="cue" style="margin-top:0">${[set,two].filter(Boolean).join(', ')}</p><div class="act two"><button class="big" data-a="${run?'pause':'run'}">${run?'Pause':t.left<x.t*1000?'Keep going':t.seg?x.side&&t.seg%2?'Start the other side':'Start the next one':'Start the timer'}</button><button class="plain" data-a="done">Done</button></div>`}
  const n=S.live.sets[x.key]||0;
  return(x.s>1?`<div class="sets" role="group" aria-label="Sets" style="flex-wrap:wrap">${Array.from({length:x.s},(_,i)=>`<button data-a="set" data-i="${i}" aria-pressed="${i<n}" aria-label="Set ${i+1}, ${x.r} reps">${x.r}</button>`).join('')}</div>`:'<div class="act"></div>')+`<button class="big" data-a="done">${x.s>1?'All sets done':'Done'}</button>`}
// ---- hold timer: runs off the clock, so a locked phone doesn't lose time ----
let T=null,ti=0,ac=null;
function timer(x){if(!T||T.key!=x.key||T.t!=x.t)T={key:x.key,t:x.t,seg:0,left:x.t*1000,end:null};return T}
const mmss=t=>{const s=Math.max(0,Math.ceil((t.end?t.end-Date.now():t.left)/1000));return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
function chime(){try{navigator.vibrate?.([200,100,200]);if(!ac)return;for(const[f,d]of[[660,0],[880,.18]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.connect(g);g.connect(ac.destination);const t=ac.currentTime+d;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.35);o.start(t);o.stop(t+.4)}}catch{}}
function tick(){if(!T?.end){clearInterval(ti);return}
  if(Date.now()<T.end){const c=$('#clock');if(c)c.textContent=mmss(T);return}
  clearInterval(ti);chime();const L=items(),x=L.find(i=>i.key==T.key);if(!x){T=null;return}
  T.seg++;T.end=null;T.left=x.t*1000;
  if(T.seg>=x.s*(x.side?2:1)){T=null;if(S.live.cur==x.key)finishMove(x,L);else{S.live.done[x.key]=1;save()}}else if(view=='work'&&S.live.cur==x.key)$('#ctl').innerHTML=controls(x)}
$('#hero').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;if(a=='today')return go('today');if(!S.live)return;
  const L=items(),x=L.find(i=>i.key==S.live.cur),i=+b.dataset.i;
  if(a=='save')return store();if(!x)return;
  if(a=='set'){const n=S.live.sets[x.key]==i+1?i:i+1;S.live.sets[x.key]=n;
   if(n>=x.s)return finishMove(x,L);
   const at=L.indexOf(x),mates=x.rounds&&n?[...L.slice(at+1),...L.slice(0,at)].filter(y=>y.g==x.g&&left(L,y)&&(S.live.sets[y.key]||0)<=n):[];
   if(mates.length){S.live.cur=mates[0].key;save();work();top()}else{save();$('#ctl').innerHTML=controls(x)}}
  if(a=='done')finishMove(x,L);
  if(a=='eff'){S.live.e[x.key]=i;finishMove(x,L)}
  if(a=='rate'){S.live.test[x.test]=i;finishMove(x,L)}
  if(a=='run'){try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}const t=timer(x);t.end=Date.now()+t.left;clearInterval(ti);ti=setInterval(tick,250);$('#ctl').innerHTML=controls(x)}
  if(a=='pause'){T.left=Math.max(0,T.end-Date.now());T.end=null;clearInterval(ti);$('#ctl').innerHTML=controls(x)}
  if(a=='edit')edit(x)};
$('#hero').oninput=e=>{if(e.target.id=='note')S.live.note=e.target.value;else if(e.target.id=='mine'){const t=e.target.value.trim(),n={...S.notes};if(t)n[e.target.dataset.m]=t;else delete n[e.target.dataset.m];S.notes=n}else return;save()};
$('#list').onclick=e=>{const b=e.target.closest('button');if(!b)return;const L=items(),d=b.dataset;ask=false;
  if(d.end){S.live.cur='end';save();work();top()}
  else if(d.t){if(S.live.done[d.t]){delete S.live.done[d.t];delete S.live.sets[d.t];delete S.live.e[d.t];if(S.live.cur=='end')S.live.cur=d.t}else{S.live.done[d.t]=1;if(S.live.cur==d.t){next(L);return}}save();work()}
  else if(d.go){S.live.cur=d.go;save();work();top()}};
function store(){const l=S.live,L=items(),mins=Math.round((Date.now()-l.t0)/6e4);
  S.log=[...S.log,JSON.parse(JSON.stringify({id:Date.now().toString(36),d:l.d,w:l.w,back:l.back,min:mins>=3&&mins<=180?mins:undefined,test:l.test.pre||l.test.post?l.test:undefined,note:l.note.trim()||undefined,
   items:L.filter(x=>l.done[x.key]&&!x.test).map(x=>({k:x.key,m:x.m,s:x.s,done:x.s>1?l.sets[x.key]??x.s:1,r:x.r,t:x.t,...x.wt,e:l.e[x.key],side:x.side||undefined,unit:x.unit,rounds:x.rounds||undefined}))}))];
  S.live=null;T=null;save();go('log')}
// ---- change sets, reps, time or weight ----
function edit(x){const d=$('#edit'),m=MOVES[x.m],own=[...S.kit.kbs.map(n=>({kg:n})),...S.kit.dbs.map(n=>({lb:n}))],canW=own.length&&(m.load||m.bell||x.wt);
  let v={s:x.s,r:x.r,t:x.t,w:x.wt};
  const bySize=w=>w.kg?w.kg*2.2046:w.lb,W=[...own].sort((a,b)=>bySize(a)-bySize(b)),at=()=>W.findIndex(w=>w.kg===v.w?.kg&&w.lb===v.w?.lb);
  const rows=()=>[['s','Sets',v.s],x.r?['r','Reps',v.r]:['t','Time',v.t>=60?`${Math.floor(v.t/60)}:${String(v.t%60).padStart(2,'0')}`:v.t+' s'],canW?['w','Weight',v.w?E.weightText(v.w):'None']:null].filter(Boolean);
  const draw=()=>{d.innerHTML=`<h2 id="edit-h">${m.n}</h2><p class="cue soft">The plan says ${E.dose({...x,...x.base})}${x.base.wt?', '+E.weightText(x.base.wt):''}. Your numbers stay until you change them again.</p><div style="margin:14px 0 18px">${rows().map(([k,n,t])=>`<div class="step"><span>${n}</span><button type="button" data-k="${k}" data-n="-1" aria-label="Less ${n.toLowerCase()}">−</button><output>${t}</output><button type="button" data-k="${k}" data-n="1" aria-label="More ${n.toLowerCase()}">+</button></div>`).join('')}</div><button class="big" data-e="save">Save</button>${x.edited?'<button class="line" data-e="plan">Go back to the plan</button>':''}<button class="line" data-e="no">Cancel</button>`};
  d.onclick=e=>{if(e.target==d)return d.close();const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,n=+b.dataset.n;
   if(k=='s')v.s=Math.min(10,Math.max(1,v.s+n));else if(k=='r')v.r=Math.min(100,Math.max(1,v.r+n));else if(k=='t')v.t=Math.min(900,Math.max(5,v.t+n*(v.t+(n<0?-1:0)>=60?15:5)));
   else if(k=='w'){const i=at();v.w=W[Math.min(W.length-1,Math.max(0,i<0?0:i+n))]}
   if(k){draw();d.querySelector(`[data-k=${k}][data-n="${n}"]`).focus();return}
   if(b.dataset.e=='save'){const p={},o=x.base,wsame=o.wt?.kg===v.w?.kg&&o.wt?.lb===v.w?.lb;if(v.s!=o.s)p.s=v.s;if(x.r&&v.r!=o.r)p.r=v.r;if(x.t&&v.t!=o.t)p.t=v.t;if(v.w&&!wsame)Object.assign(p,v.w);S=E.setEdit(E.clearEdit(S,x.key),x.key,p);if((S.live.sets[x.key]||0)>v.s)S.live.sets[x.key]=v.s}
   if(b.dataset.e=='plan')S=E.clearEdit(S,x.key);
   if(b.dataset.e){d.close();if(b.dataset.e!='no'){save();work()}}};
  draw();d.showModal()}
// ---- log ----
const heavy=x=>x.kg||x.lb?', '+E.weightText(x):'',didIt=x=>`${E.dose(x)}${heavy(x)}${x.s>1&&x.done<x.s?` (did ${x.done})`:''}${x.e!=null?`, ${EFF[x.e].toLowerCase()}`:''}`;
function log(){const L=[...S.log].reverse(),tips=E.coach(S,day()),mon=day().slice(0,7),n=S.log.filter(x=>x.d.startsWith(mon)&&x.w!='G').length;
  $('#v-log').innerHTML=notKept()+`<h1>My log</h1>${S.log.length?`<p class="cue soft">${n} workout${n==1?'':'s'} in ${nice(day(),{month:'long'})}.</p>`:''}
  ${tips.map((t,i)=>`<div class="card"><h3>Coach</h3><p>${t.text} It felt fine twice in a row, and your back was good both times.</p><div class="two" style="margin-top:12px"><button class="big" style="margin:0" data-tip="${i}">Change it</button><button class="plain" data-nope="${i}">Not yet</button></div></div>`).join('')}
  <div style="margin-top:20px">${L.map(s=>{const p=E.plan(s.w);return`<details class="ses"><summary><span><b>${p?p.n:'Workout'}</b><span class="soft small">${nice(s.d)}</span></span><span class="small" style="text-align:right">${s.items.length} moves, back ${bk(s.back)}${s.min?`<br>${s.min} minutes`:''}</span></summary><div>${s.note?`<p class="q">${esc(s.note)}</p>`:''}${s.test?.pre||s.test?.post?`<p><b>${p?.test||'Check'}:</b> ${esc(s.test.pre||'not rated')} before, ${esc(s.test.post||'not rated')} after</p>`:''}<ul style="margin-top:8px">${s.items.map(x=>`<li>${MOVES[x.m]?.n||'A move'}: ${esc(didIt(x))}</li>`).join('')}</ul><button class="plain" data-del="${esc(s.id)}">Remove this one</button></div></details>`}).join('')||'<p class="cue">Nothing yet. Your first workout will show up here, with your notes.</p>'}</div>`;
  $('#v-log').onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;
   if(d.tip)S=E.applyTip(S,tips[d.tip]);else if(d.nope)S={...S,nope:{...S.nope,[tips[d.nope].id]:1}};else if(d.del){if(!confirm('Remove this workout from your log?'))return;S={...S,log:S.log.filter(x=>x.id!=d.del)}}else return;save();log()}}
// ---- settings ----
function more(){const easy=E.isEasy(S,day()),edits=Object.keys(S.edits).length;
  $('#v-more').innerHTML=`<h1>Settings</h1>${notKept()}<div class="block"><h2 style="font-size:21px">My equipment</h2><div id="gear2" style="margin-top:14px"></div></div>
  <div class="block"><h2 style="font-size:21px">Easy start</h2><p class="cue">${easy?`On until ${nice(S.easyUntil,{month:'long',day:'numeric'})}. The riskier moves stay out.`:'Off. Turn it on any time you’re coming back from a bad spell.'}</p><button class="line" data-x="easy">${easy?'Turn it off':'Turn it on for two weeks'}</button></div>
  <div class="block"><h2 style="font-size:21px">My numbers</h2><p class="cue">${edits?`You’ve changed ${edits} move${edits==1?'':'s'}.`:'Tap “Change” on any move to set your own sets, reps, time or weight.'}</p>${edits?'<button class="line" data-x="unedit">Put them all back to the plan</button>':''}</div>
  <div class="block"><h2 style="font-size:21px">Backup</h2><p class="cue">Your log lives only on this phone. Send yourself a copy now and then.</p>${navigator.share?'<button class="line" data-x="share">Send a backup</button>':''}<button class="line" data-x="copy">Copy a backup</button><button class="line" data-x="paste">Restore a backup</button><p class="msg small" id="msg" aria-live="polite"></p></div>
  ${homeCard()}<div class="block"><h2 style="font-size:21px">About</h2><p class="cue">A workout a friend put together, not medical advice. Stop anything that hurts. Numbness around your groin, new leg weakness, or bladder trouble means see a doctor now.</p><p class="cue soft small">The drawings are original. Each move links to the video it was learned from.</p></div>
  <div class="block"><button class="plain" style="color:var(--red)" data-x="wipe">Erase everything on this phone</button></div>`;
  gear($('#gear2'))}
$('#v-more').addEventListener('click',async e=>{const x=e.target.closest('[data-x]')?.dataset.x;if(!x)return;const say=t=>$('#msg').textContent=t;
  if(x=='easy'){S={...S,easyUntil:E.isEasy(S,day())?null:E.addDays(day(),14)};if(S.easyUntil)S.start=day();save();const y=scrollY;more();scrollTo(0,y)}
  if(x=='unedit'&&confirm('Put every move back to the plan’s numbers?')){S={...S,edits:{}};save();more()}
  if(x=='share')navigator.share({title:'Bad Back Club backup',text:E.backup(S)}).catch(()=>{});
  if(x=='copy')navigator.clipboard.writeText(E.backup(S)).then(()=>say('Copied. Paste it into a note or a text to yourself.'),()=>say('Couldn’t copy on this device.'));
  if(x=='paste'){$('#pasted').value='';$('#pastemsg').textContent='';$('#paste').showModal()}
  if(x=='install')install();
  if(x=='wipe'&&confirm('Erase your log, notes and settings from this phone? This can’t be undone.')){S=E.fresh();save();$('#ok').checked=false;$('#start').disabled=true;go('setup')}});
$('#nopaste').onclick=()=>$('#paste').close();
$('#dopaste').onclick=()=>{let r;try{r=E.restore($('#pasted').value)}catch(e){$('#pastemsg').textContent=e.message;return}
  if((S.log.length||S.live)&&!confirm('Replace everything on this phone with the backup?'))return;S=r;if(!S.start)S.start=day();T=null;save();$('#paste').close();go('log')};
// ---- start ----
go(!S.start?'setup':S.live?.d==day()?'work':'today');
if('serviceWorker'in navigator&&(location.protocol=='https:'||location.hostname=='127.0.0.1')){navigator.serviceWorker.register('sw.js').catch(()=>{});
  const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&view!='work'&&view!='setup'&&!document.querySelector('dialog[open]'))location.reload()})}
addEventListener('load',()=>setTimeout(()=>fetchAll(Object.keys(MOVES).flatMap(m=>[`moves/t-${m}.webp`,...(MOVES[m].bell?[`moves/t-${m}-k.webp`]:[])])),2500));
