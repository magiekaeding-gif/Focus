/**
 * store.js: the saved state of the app, with validation.
 * Everything is kept in localStorage under one key. Whatever is loaded is cleaned first, so damaged or
 * outdated data can never break the app.
 */
import {COLORS,uid,dayKey} from './lib.js';

export const KEY='focus-v1';
export const BREAKS=[5,10,15,20,30];

export const defaults=()=>({
  mode:'clock',            // 'clock' | 'task' | 'break'
  upcoming:[],             // tasks waiting to be started
  paused:[],               // tasks that were started and then paused
  completed:[],            // history, newest first
  active:null,             // the task that is running now
  remaining:0,             // seconds left (valid while not running)
  total:0,                 // seconds the current countdown started with (for the progress dots)
  running:false,
  noTimer:false,           // active task without a countdown
  endAt:null,              // wall-clock time (ms) when the countdown ends, while running
  bankAt:null,             // last time worked time was added to the task
  sessionStart:null,       // start of the current work stretch (ms)
  returnState:null,        // what to go back to after a break
  days:{},                 // focused seconds per day: { "2026-12-11": 5400 }
  settings:{breakMin:5,sound:true,vibrate:true,wake:true}
});

const str=(v,n,d='')=>typeof v==='string'?v.slice(0,n):d;
const int=(v,min,max,d=0)=>{const n=Math.round(+v);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):d};

export function cleanTask(t){
  if(!t||typeof t!=='object')return null;
  const o={
    id:str(t.id,40)||uid(),
    title:str(t.title,80)||'Untitled task',
    info:str(t.info,300),
    duration:int(t.duration,0,1439),
    planned:int(t.planned??t.duration,0,1439),
    color:COLORS.some(c=>c.id===t.color)?t.color:'grey',
    spent:int(t.spent,0,1e7)
  };
  if(t.doneAt)o.doneAt=int(t.doneAt,0,8.64e15);
  return o;
}
const tasks=a=>Array.isArray(a)?a.map(cleanTask).filter(Boolean).slice(0,500):[];

export function sanitize(raw){
  const D=defaults();
  if(!raw||typeof raw!=='object')return D;
  D.upcoming=tasks(raw.upcoming);D.paused=tasks(raw.paused);D.completed=tasks(raw.completed).slice(0,300);
  D.active=cleanTask(raw.active);
  D.mode=['clock','task','break'].includes(raw.mode)?raw.mode:'clock';
  if(D.mode==='task'&&!D.active)D.mode='clock';
  D.remaining=int(raw.remaining,0,172800);D.total=int(raw.total,0,172800);
  D.running=!!raw.running&&D.mode!=='clock';D.noTimer=!!raw.noTimer&&D.mode==='task';
  D.endAt=D.running&&Number.isFinite(+raw.endAt)?+raw.endAt:null;
  if(D.running&&D.endAt==null)D.running=false;
  D.bankAt=Number.isFinite(+raw.bankAt)&&raw.bankAt?+raw.bankAt:null;
  D.sessionStart=Number.isFinite(+raw.sessionStart)&&raw.sessionStart?+raw.sessionStart:null;
  const r=raw.returnState;
  D.returnState=r&&typeof r==='object'?{mode:r.mode==='task'?'task':'clock',active:cleanTask(r.active),remaining:int(r.remaining,0,172800),
    total:int(r.total,0,172800),running:!!r.running,noTimer:!!r.noTimer}:null;
  if(D.mode==='break'&&!D.returnState)D.returnState=null;
  if(raw.days&&typeof raw.days==='object'){
    const keep=Object.keys(raw.days).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-60);
    keep.forEach(k=>{const v=+raw.days[k];if(Number.isFinite(v)&&v>0)D.days[k]=Math.min(v,86400)});
  }
  const s=raw.settings||{};
  D.settings={breakMin:BREAKS.includes(+s.breakMin)?+s.breakMin:5,sound:s.sound!==false,vibrate:s.vibrate!==false,wake:s.wake!==false};
  return D;
}
export function load(storage){
  try{return sanitize(JSON.parse(storage.getItem(KEY)))}catch{return defaults()}
}
export function save(storage,S){
  try{storage.setItem(KEY,JSON.stringify(S))}catch{}
}
export {dayKey};
