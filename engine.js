// The rules: what's next, what's in today's workout, your own numbers, coach tips, backups. No screen code in here.
import {MOVES,WORKOUTS,GENTLE} from './program.js';
const pad=n=>String(n).padStart(2,'0');
export const isoDay=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const addDays=(iso,n)=>{const[y,m,d]=iso.split('-').map(Number);return isoDay(new Date(y,m-1,d+n,12))};
const daysBetween=(a,b)=>Math.round((Date.parse(b+'T12:00Z')-Date.parse(a+'T12:00Z'))/864e5);
export const fresh=()=>({v:1,start:null,easyUntil:null,kit:{kbs:[],pair:false,dbs:[],rings:false,bar:false,band:false},edits:{},notes:{},backs:{},nope:{},log:[],live:null});
// ---- which workout is next ----
const inOrder=log=>log.map((x,i)=>[x,i]).sort((a,b)=>a[0].d<b[0].d?-1:a[0].d>b[0].d?1:a[1]-b[1]).map(x=>x[0]);
const after=(list,last)=>list[(list.indexOf(last)+1)%list.length];
export function nextUp(s){
  const L=inOrder(s.log),last=set=>L.filter(x=>set.includes(x.w)).pop(),T=['A','B','C'],H=['H1','H2'],t=last(T),h=last(H),any=last([...T,...H]);
  return{train:after(T,t?.w),hip:after(H,h?.w),first:any&&T.includes(any.w)?'hip':'train'};
}
export const isEasy=(s,day)=>!!s.easyUntil&&day<s.easyUntil;
export const easyDay=(s,day)=>daysBetween(s.start||day,day)+1;
export function hurtRun(s,day){let n=0;while(s.backs[addDays(day,-n)]=='hurt')n++;return n}
// ---- today's workout ----
const pick=(own,want)=>{const under=own.filter(x=>x<=want);return under.length?Math.max(...under):Math.min(...own)};
function weight(w,kit){
  if(!w)return null;
  if(w.kb&&kit.kbs.length)return{kg:pick(kit.kbs,w.kb)};
  if((w.db||w.kb)&&kit.dbs.length)return{lb:pick(kit.dbs,w.db||20)};
  return null;
}
function can(id,w,kit){
  const m=MOVES[id];
  if(m.need&&!m.need.some(n=>kit[n]))return false;
  if(m.load&&!weight(w,kit))return false;
  if(m.pair&&!(kit.kbs.length?kit.pair:kit.dbs.length))return false;
  return true;
}
export const plan=w=>w=='G'?GENTLE:Object.hasOwn(WORKOUTS,w)?WORKOUTS[w]:undefined;
export function session(w,s,back,day){
  const soft=back=='stiff'||isEasy(s,day),code=back=='hurt'?'G':w,out=[],seen=new Set();
  for(const b of plan(code).blocks)for(const i of b.items){
    let id=i.m,load=i.w;
    if(soft&&i.stiff){if(i.stiff=='drop')continue;if(i.stiff=='light')load=null;else id=i.stiff}
    for(let n=0;id&&!can(id,load,s.kit)&&n<4;n++)id=MOVES[id].alt||null;
    if(!id||!can(id,load,s.kit)||(!i.test&&seen.has(id)))continue;
    if(!i.test)seen.add(id);
    const key=`${b.key||code}:${id}${i.test?':'+i.test:''}`,e=(!i.test&&s.edits[key])||{},wt=e.kg?{kg:e.kg}:e.lb?{lb:e.lb}:weight(load,s.kit);
    out.push({key,m:id,g:b.g,rounds:!!b.rounds,rest:i.rest||b.rest||0,s:e.s||i.s||1,r:i.r&&(e.r||i.r),t:i.t&&(e.t||i.t),unit:i.unit,side:!!i.side,ask:!!i.e,test:i.test,
      wt:load===null&&!e.kg&&!e.lb?null:wt,base:{s:i.s||1,r:i.r,t:i.t,wt:weight(load,s.kit)},edited:Object.keys(e).length>0});
  }
  return out;
}
export const span=t=>t>=60&&t%60==0?`${t/60} minute${t==60?'':'s'}`:`${t} seconds`;
export function dose(x){
  if(x.test)return 'Rate it 1 to 5';
  const one=x.t?span(x.t):`${x.r}${x.unit?' '+x.unit:''}`,bare=x.r&&!x.unit&&!x.side&&!(x.s>1);
  return(x.s>1?`${x.s} ${x.rounds?'rounds':'sets'} of ${one}`:one)+(bare?' reps':x.side&&!x.unit?' each side':x.side?', each side':'');
}
export const weightText=w=>!w?'':w.kg?`${w.kg} kg`:`${w.lb} lb`;
// ---- your own numbers ----
const RANGE={s:[1,10],r:[1,100],t:[5,900],kg:[1,100],lb:[1,200]};
function clean(p){const o={};for(const k in RANGE){const n=Math.round(Number(p?.[k]));if(p?.[k]!=null&&Number.isFinite(n))o[k]=Math.min(RANGE[k][1],Math.max(RANGE[k][0],n))}return o}
export function setEdit(s,key,patch){
  const e={...s.edits[key],...clean(patch)};if(patch.kg)delete e.lb;if(patch.lb)delete e.kg;
  return{...s,edits:Object.keys(e).length?{...s.edits,[key]:e}:s.edits};
}
export function clearEdit(s,key){const edits={...s.edits};delete edits[key];return{...s,edits}}
// ---- coach: two good sessions in a row earns one small step ----
const same=(a,b)=>a.r===b.r&&a.t===b.t&&a.s===b.s&&a.kg===b.kg&&a.lb===b.lb;
const good=(x,log)=>x.e!=null&&x.e<=1&&x.done>=x.s&&log.back=='good';
export function coach(s,day){
  if(isEasy(s,day)||['stiff','hurt'].includes(s.backs[day]))return[];
  const runs={};for(const l of inOrder(s.log))for(const x of l.items||[])(runs[x.k]??=[]).push([x,l]);
  const tips=[];
  for(const key in runs){
    const two=runs[key].slice(-2);if(two.length<2||!two.every(([x,l])=>good(x,l))||!same(two[0][0],two[1][0]))continue;
    const[last,log]=two[1],w=WORKOUTS[log.w]&&log.w;if(!w)continue;
    const now=session(w,s,'good',day).find(x=>x.key==key);if(!now||!same({...now,...now.wt},last))continue;
    const id=key+'@'+log.id;if(s.nope[id])continue;
    const n=MOVES[now.m].n,up=(own,v)=>own.filter(x=>x>v).sort((a,b)=>a-b)[0];let patch=null,to='';
    if(now.wt?.kg&&up(s.kit.kbs,now.wt.kg))to=`${(patch={kg:up(s.kit.kbs,now.wt.kg)}).kg} kg`;
    else if(now.wt?.lb&&up(s.kit.dbs,now.wt.lb))to=`${(patch={lb:up(s.kit.dbs,now.wt.lb)}).lb} lb`;
    else if(now.r&&now.r+2<=now.base.r+6)to=`${(patch={r:now.r+2}).r} reps`;
    if(patch)tips.push({id,key,patch,move:now.m,text:`${n}: go up to ${to}.`});
  }
  return tips;
}
export const applyTip=(s,t)=>setEdit({...s,nope:{...s.nope,[t.id]:1}},t.key,t.patch);
// ---- backups ----
export const backup=(s,day=isoDay())=>JSON.stringify({app:'bad-back-club',v:1,saved:day,state:{...s,live:null}});
const obj=x=>x&&typeof x=='object'&&!Array.isArray(x);
const num=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi?x:undefined;
const item=x=>({k:String(x.k),m:String(x.m),s:num(x.s,1,50)??1,done:num(x.done,0,50)??1,r:num(x.r,1,999),t:num(x.t,1,9999),kg:num(x.kg,1,999),lb:num(x.lb,1,999),e:num(x.e,0,3),side:x.side?true:undefined,rounds:x.rounds?true:undefined,unit:typeof x.unit=='string'?x.unit:undefined});
export function tidy(t){
  const f=fresh();if(!obj(t)||!Array.isArray(t.log)||!t.log.every(l=>obj(l)&&/^\d{4}-\d\d-\d\d$/.test(l.d)&&typeof l.w=='string'))throw new Error('That isn’t a Bad Back Club backup.');
  const nums=a=>Array.isArray(a)?[...new Set(a.filter(n=>Number.isInteger(n)&&n>0&&n<=200))].sort((a,b)=>a-b):[],kit=obj(t.kit)?t.kit:{},iso=x=>/^\d{4}-\d\d-\d\d$/.test(x)?x:null;
  f.start=iso(t.start);f.easyUntil=iso(t.easyUntil);
  f.kit={kbs:nums(kit.kbs),dbs:nums(kit.dbs),pair:!!kit.pair,rings:!!kit.rings,bar:!!kit.bar,band:!!kit.band};
  f.log=t.log.map(l=>({id:String(l.id||l.d+l.w),d:l.d,w:l.w,back:['good','stiff','hurt'].includes(l.back)?l.back:'good',min:Number.isFinite(l.min)?l.min:undefined,items:Array.isArray(l.items)?l.items.filter(obj).map(item):[],test:obj(l.test)?l.test:undefined,note:typeof l.note=='string'?l.note:undefined})).map(l=>JSON.parse(JSON.stringify(l)));
  if(obj(t.edits))for(const k in t.edits){const e=clean(t.edits[k]);if(Object.keys(e).length)f.edits[k]=e}
  if(obj(t.notes))for(const k in t.notes)if(typeof t.notes[k]=='string')f.notes[k]=t.notes[k];
  if(obj(t.backs))for(const k in t.backs)if(iso(k)&&['good','stiff','hurt'].includes(t.backs[k]))f.backs[k]=t.backs[k];
  if(obj(t.nope))for(const k in t.nope)f.nope[k]=1;
  const v=t.live,o=x=>obj(x)?x:{};
  if(obj(v)&&plan(v.w)&&iso(v.d))f.live={w:v.w,back:['good','stiff','hurt'].includes(v.back)?v.back:'good',d:v.d,t0:Number(v.t0)||Date.now(),done:o(v.done),sets:o(v.sets),e:o(v.e),test:o(v.test),cur:v.cur??null,note:String(v.note??'')};
  return f;
}
export function restore(text){
  let b;try{b=JSON.parse(text)}catch{throw new Error('That isn’t a Bad Back Club backup.')}
  if(!obj(b)||b.app!='bad-back-club')throw new Error('That isn’t a Bad Back Club backup.');
  if(!(b.v<=1))throw new Error('That backup is from a newer version. Reload the app and try again.');
  return{...tidy(b.state),live:null};
}
