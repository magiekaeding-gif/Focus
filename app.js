/**
 * app.js: the whole user interface and the timer logic of Focus.
 *
 * The app is always in one of three modes (S.mode):
 *   clock : shows the time of day, nothing is running
 *   task  : one task is active; it has a countdown, or no timer at all (S.noTimer)
 *   break : a countdown for a break; the task you left is remembered in S.returnState
 *
 * The countdown is based on a fixed end time (S.endAt), not on counting ticks, so it never drifts and keeps the
 * right time even if the browser slows the page down in the background or the app is closed for a while.
 * Everything is saved in localStorage after every change (store.js validates it when loading).
 *
 * Files: lib.js (helpers), store.js (saved state), alert.js (sound, vibration, screen on), icons.js (dotted icons).
 */
import {COLORS,colorHex,esc,uid,hms,clockStr,parseTimeInput,fmtDuration,fmtSpan,dayKey,dayLabel} from './lib.js';
import {load,save} from './store.js';
import {unlockAudio,ding,buzz,keepAwake} from './alert.js';
import {ic} from './icons.js';

const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const el=Object.fromEntries(['titleText','taskDot','infoText','timeDisplay','prog','sessionWrap','sessionDisplay','buttonRow','btnTasks','btnSettings','count','popup','popupBox','toast','tList','tSum'].map(id=>[id,document.getElementById(id)]));

let S=load(localStorage);
let lastSave=0,awakeOn=false,histOpen=false;
const persist=()=>{save(localStorage,S);lastSave=Date.now()};

/* ---------- time ---------- */

// Seconds left on the running countdown (from the fixed end time), or the frozen value when nothing runs.
const remainingNow=()=>S.running&&S.endAt?Math.max(0,Math.ceil((S.endAt-Date.now())/1000)):S.remaining;
const todaySecs=()=>Math.floor(S.days[dayKey()]||0);

// Adds the time worked since the last call to the active task and to today's total.
function bank(t=Date.now()){
  if(S.bankAt==null)return;
  const dt=Math.max(0,(t-S.bankAt)/1000);S.bankAt=t;
  if(S.mode==='task'&&S.active&&(S.running||S.noTimer)&&dt>0){
    S.active.spent=(S.active.spent||0)+dt;
    const k=dayKey(t);S.days[k]=(S.days[k]||0)+dt;
  }
}
// Start a countdown of `sec` seconds from now.
function runFor(sec){S.remaining=sec;S.running=true;S.endAt=Date.now()+sec*1000}
const stopRun=()=>{S.remaining=remainingNow();S.running=false;S.endAt=null};

/* ---------- mode changes ---------- */

function goClock(){
  bank();
  Object.assign(S,{mode:'clock',active:null,remaining:0,total:0,running:false,noTimer:false,endAt:null,bankAt:null,sessionStart:null,returnState:null});
  persist();applyUI();
}
function startTask(task){
  S.upcoming=S.upcoming.filter(t=>t.id!==task.id);S.paused=S.paused.filter(t=>t.id!==task.id);
  const now=Date.now();
  S.mode='task';S.active={...task,spent:task.spent||0};S.returnState=null;
  S.noTimer=!task.duration;S.total=task.duration*60;S.bankAt=now;
  if(S.noTimer){S.remaining=0;S.running=false;S.endAt=null;S.sessionStart=null}
  else{runFor(S.total);S.sessionStart=now}
  closeAllPages();hidePopup();persist();applyUI();
}
// Put the active task into the paused list with the time it has left.
function pauseActive(){
  bank();stopRun();
  const t={...S.active,duration:S.noTimer?0:Math.ceil(S.remaining/60)};
  S.paused=[t,...S.paused.filter(x=>x.id!==t.id)];
}
function completeActive(){
  bank();
  const t=S.active,done={...t,doneAt:Date.now(),duration:t.planned??t.duration};
  S.completed=[done,...S.completed].slice(0,300);
  return done;
}
function finishTask(){
  const done=completeActive();
  goClock();
  toast(`${done.title} completed. ${fmtSpan(done.spent)} focused.`);
}
function goBreak(){
  bank();
  S.returnState=S.mode==='task'&&S.active
    ?{mode:'task',active:S.active,remaining:remainingNow(),total:S.total,running:S.running,noTimer:S.noTimer}
    :{mode:'clock',active:null,remaining:0,total:0,running:false,noTimer:false};
  S.mode='break';S.active=null;S.noTimer=false;S.total=S.settings.breakMin*60;S.sessionStart=null;S.bankAt=null;
  runFor(S.total);closeAllPages();hidePopup();persist();applyUI();
}
function returnFromBreak(){
  const rs=S.returnState;hidePopup();
  if(rs&&rs.mode==='task'&&rs.active){
    S.mode='task';S.active=rs.active;S.noTimer=rs.noTimer;S.total=rs.total;S.returnState=null;S.bankAt=Date.now();
    if(rs.running&&rs.remaining>0){runFor(rs.remaining)}else{S.running=false;S.endAt=null;S.remaining=rs.remaining}
    S.sessionStart=S.running?Date.now():null;
    persist();applyUI();
  }else goClock();
}
function addFive(){
  const rem=S.noTimer?0:remainingNow();
  if(S.noTimer){S.noTimer=false;S.total=0;S.sessionStart=Date.now();S.bankAt=Date.now()}
  S.total+=300;runFor(rem+300);hidePopup();persist();applyUI();
}
function addBreakFive(){S.total+=300;runFor(remainingNow()+300);hidePopup();persist();applyUI()}

// Tap a task in the list. If something else is running, ask what to do with it first.
function trySwitch(task){
  if(S.mode==='break')return toast('You are on a break.');
  if(S.mode==='task'&&S.active){
    if(S.active.id===task.id){closeAllPages();return}
    showPopup(`<h2 class="d">Switch task?</h2><p>${esc(S.active.title)} is running. What should happen to it?</p>
      <div class="acts"><button class="k s on p" data-a="pause"><b>Pause it</b></button><button class="k s" data-a="done">Complete it</button></div>`,null,
      a=>{if(a==='pause'){pauseActive();startTask(task)}else if(a==='done'){completeActive();startTask(task)}});
    return;
  }
  startTask(task);
}

// The countdown reached zero.
function onTimerEnd(){
  if(S.settings.sound)ding();
  if(S.settings.vibrate)buzz();
  if(S.mode==='break'){
    showPopup(`<h2 class="d">Break over</h2><p>Ready to continue?</p>
      <div class="acts"><button class="k s on p" data-a="back"><b>${S.returnState?.active?'Back to task':'Done'}</b></button><button class="k s" data-a="more">+5 min</button></div>`,null,
      a=>{if(a==='back')returnFromBreak();else addBreakFive()});
  }else if(S.mode==='task'&&S.active){
    showPopup(`<h2 class="d">Time is up</h2><p>${esc(S.active.title)}</p>
      <div class="acts"><button class="k s on p" data-a="done"><b>Complete</b></button><button class="k s" data-a="more">+5 min</button><button class="k s" data-a="pause">Pause task</button></div>`,null,
      a=>{if(a==='done')finishTask();else if(a==='more')addFive();else{pauseActive();goClock()}});
  }
}

/* ---------- main screen ---------- */

const editable=(node,on)=>{
  node.contentEditable=on?(CSS.supports('-webkit-user-modify','read-write-plaintext-only')?'plaintext-only':'true'):'false';
  if(!on)node.removeAttribute('tabindex');else node.tabIndex=0;
};
// Fill the main screen from the state (called after every mode change).
function applyUI(){
  const task=S.mode==='task'&&S.active;
  document.body.classList.toggle('mode-task',!!task);document.body.classList.toggle('mode-break',S.mode==='break');
  el.titleText.textContent=S.mode==='break'?'Break':task?S.active.title:'Clock';
  el.infoText.textContent=task?S.active.info:S.mode==='break'?'Step away from the screen.':'';
  editable(el.titleText,!!task);editable(el.infoText,!!task);
  el.taskDot.style.display=task&&S.active.color!=='grey'?'block':'none';
  if(task)el.taskDot.style.background=colorHex(S.active.color);
  renderButtons();paint();updateCount();
  el.btnTasks.setAttribute('aria-disabled',S.mode==='break'?'true':'false');
}
// Redraw the changing parts (called several times a second).
function paint(){
  const clockLike=S.mode==='clock'||(S.mode==='task'&&S.noTimer);
  el.timeDisplay.textContent=clockLike?clockStr():hms(remainingNow());
  const showProg=!clockLike&&S.total>0;
  el.prog.hidden=!showProg;
  if(showProg)el.prog.style.setProperty('--b',Math.min(100,remainingNow()/S.total*100)+'%');
  const sess=S.mode==='task'&&!S.noTimer&&S.sessionStart;
  el.sessionWrap.hidden=!sess;
  if(sess)el.sessionDisplay.textContent=hms((Date.now()-S.sessionStart)/1000);
  if(S.mode==='clock'){
    const s=todaySecs(),txt=s>=60?`Today ${fmtSpan(s)} focused`:'';
    if(el.infoText.textContent!==txt)el.infoText.textContent=txt;
  }
}
const updateCount=()=>{const n=S.paused.length+S.upcoming.length;el.count.textContent=n?String(n):''};

// Title and note of the running task can be edited right on the main screen.
function saveInline(){
  if(!(S.mode==='task'&&S.active))return;
  S.active.title=(el.titleText.textContent.trim()||'Untitled task').slice(0,80);
  S.active.info=el.infoText.textContent.trim().slice(0,300);
  el.titleText.textContent=S.active.title;persist();
}
[el.titleText,el.infoText].forEach(n=>{
  n.addEventListener('blur',saveInline);
  n.addEventListener('keydown',e=>{if(e.key==='Enter'&&n===el.titleText){e.preventDefault();n.blur()}});
  n.addEventListener('focus',()=>{if(n.isContentEditable){const r=document.createRange();r.selectNodeContents(n);const s=getSelection();s.removeAllRanges();s.addRange(r)}});
});

/* ---------- buttons (tap, or hold for 3 seconds) ---------- */

// 24 dots around a button; they light up one after another while it is held.
function ring(){
  let s='<svg class="ring" viewBox="0 0 68 68" aria-hidden="true">';
  for(let i=0;i<24;i++){const a=i/24*2*Math.PI-Math.PI/2;s+=`<circle class="rd" style="--i:${i}" cx="${(34+27*Math.cos(a)).toFixed(1)}" cy="${(34+27*Math.sin(a)).toFixed(1)}" r="1.7"/>`}
  return s+'</svg>';
}
let holdT=null,holdB=null;
function startHold(b,cb){
  cancelHold();holdB=b;b.classList.add('holding');
  holdT=setTimeout(()=>{b.classList.remove('holding');holdB=holdT=null;buzz(15);cb()},3000);
}
function cancelHold(){clearTimeout(holdT);holdT=null;holdB?.classList.remove('holding');holdB=null}
function wireHold(b,cb){
  b.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();startHold(b,cb)});
  // released too early: remind the user what to do instead of printing "hold" under every button
  ['pointerup','keyup'].forEach(ev=>b.addEventListener(ev,()=>{if(holdT)toast('Hold the button for 3 seconds.')}));
  ['pointerup','pointerleave','pointercancel','keyup','blur'].forEach(ev=>b.addEventListener(ev,cancelHold));
  b.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();startHold(b,cb)}});
  b.addEventListener('contextmenu',e=>e.preventDefault());
}
function button(hold,label,icon,action,txt){
  const w=document.createElement('div');w.className='bw';
  const b=document.createElement('button');b.className='k hb'+(hold?' hold':'');
  b.setAttribute('aria-label',hold?`${label}, hold for 3 seconds`:label);
  b.innerHTML=(hold?ring():'')+(txt?`<span class="d">${txt}</span>`:ic(icon,'i o',28));
  if(hold)wireHold(b,action);else b.addEventListener('click',action);
  const cap=document.createElement('span');cap.className='l';cap.textContent=label;
  w.append(b,cap);return w;
}
function renderButtons(){
  cancelHold();el.buttonRow.innerHTML='';
  const row=S.mode==='clock'?[button(false,'Break','pause',goBreak)]
    :S.mode==='task'?[button(false,'Break','pause',goBreak),button(true,'+5 min',null,addFive,'+5'),button(true,'Complete','check',finishTask)]
    :[button(true,'+5 min',null,addBreakFive,'+5'),button(true,'End break','check',returnFromBreak)];
  el.buttonRow.append(...row);
}

/* ---------- dialogs and messages ---------- */

let popupX=null;
// html: dialog content; onX: called when the dialog is dismissed; onAct(action): called for buttons with data-a.
function showPopup(html,onX,onAct){
  el.popupBox.innerHTML=`<button class="z sm x" id="px" aria-label="Close">${ic('x','i o',22)}</button>`+html;
  popupX=onX||null;el.popup.hidden=false;
  $('#px').onclick=dismissPopup;
  $$('[data-a]',el.popupBox).forEach(b=>b.onclick=()=>{hidePopup();onAct?.(b.dataset.a)});
  (el.popupBox.querySelector('.p')||el.popupBox.querySelector('input')||$('#px')).focus();
}
function hidePopup(){el.popup.hidden=true;popupX=null}
function dismissPopup(){const f=popupX;hidePopup();f?.()}
el.popup.addEventListener('click',e=>{if(e.target===el.popup)dismissPopup()});

let tt;
function toast(msg,act){
  el.toast.innerHTML=`<span>${esc(msg)}</span>`+(act?`<button class="r" id="tAct"><b>${esc(act.label)}</b></button>`:'');
  el.toast.hidden=false;
  if(act)$('#tAct').onclick=()=>{act.fn();el.toast.hidden=true};
  clearTimeout(tt);tt=setTimeout(()=>el.toast.hidden=true,act?5000:3000);
}

/* ---------- pages (Android back button closes them) ---------- */

const stack=[];
const setTb=()=>document.documentElement.style.setProperty('--tb',stack.length?'24px':'calc(var(--dock) + 12px)');
function openPage(id){
  if(stack.includes(id))return;
  if(id==='tasks'&&S.mode==='break')return toast('You are on a break.');
  stack.push(id);const p=$('#pg-'+id);p.style.zIndex=20+stack.length;p.hidden=false;history.pushState({p:id},'');setTb();
  if(id==='tasks')renderTasks();if(id==='settings')syncSettings();
}
const closePage=()=>{if(stack.length)history.back()};
function closeAllPages(){stack.splice(0).forEach(id=>{$('#pg-'+id).hidden=true});setTb()}
addEventListener('popstate',()=>{const id=stack.pop();if(id)$('#pg-'+id).hidden=true;setTb()});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!el.popup.hidden)dismissPopup();else closePage()}});

/* ---------- tasks page: paused, upcoming and history ---------- */

function row(t,sub,kind){
  const mk=t.color==='grey'?'':`style="background:${colorHex(t.color)}"`;
  const side=kind==='hist'
    ?`<button class="z" data-restore="${esc(t.id)}" aria-label="Add ${esc(t.title)} to upcoming again">${ic('plus','i o',22)}</button>`
    :`<button class="z" data-edit="${esc(t.id)}" aria-label="Edit ${esc(t.title)}">${ic('edit','i o',22)}</button>`;
  const dot=t.color==='grey'?'<i class="mk" style="border:2px dotted #777"></i>':`<i class="mk" ${mk}></i>`;
  const main=kind==='hist'
    ?`<div class="tmain">${dot}<span class="tx"><b>${esc(t.title)}</b><small>${esc(sub)}</small></span></div>`
    :`<button class="tmain" data-start="${esc(t.id)}" aria-label="Start ${esc(t.title)}">${dot}<span class="tx"><b>${esc(t.title)}</b><small>${esc(sub)}</small></span></button>`;
  return `<div class="k trow">${main}${side}</div>`;
}
const dur=t=>t.duration?fmtSpan(t.duration*60):'no timer';
function renderTasks(){
  const s=todaySecs();
  el.tSum.textContent=s>=60?`Today ${fmtSpan(s)} focused`:'Nothing focused yet today';
  let h='';
  if(S.paused.length)h+=`<p class="l">Paused</p>`+S.paused.map(t=>row(t,(t.info?t.info+' · ':'')+(t.duration?dur(t)+' left':'no timer'),'p')).join('');
  h+=`<p class="l">Upcoming</p>`+(S.upcoming.length?S.upcoming.map(t=>row(t,(t.info?t.info+' · ':'')+dur(t),'u')).join(''):'<p class="empty">No tasks yet. Tap + New to add one.</p>');
  if(S.completed.length){
    h+=`<div class="sec"><button id="histBtn" aria-expanded="${histOpen}"><span>History (${S.completed.length})</span>${ic('chevron','i o',18)}</button>${histOpen?'<button id="histClear">Clear</button>':''}</div>`;
    if(histOpen){
      const groups=new Map();
      S.completed.forEach(t=>{const k=dayKey(t.doneAt||0);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t)});
      for(const [k,list] of groups){
        const total=list.reduce((a,t)=>a+(t.spent||0),0);
        h+=`<p class="l">${esc(dayLabel(k))} · ${esc(fmtSpan(total))}</p>`+list.map(t=>row(t,(t.spent?fmtSpan(t.spent):'no time recorded'),'hist')).join('');
      }
    }
  }
  el.tList.innerHTML=h;
}
el.tList.addEventListener('click',e=>{
  const find=(id)=>S.paused.find(t=>t.id===id)||S.upcoming.find(t=>t.id===id);
  const st=e.target.closest('[data-start]'),ed=e.target.closest('[data-edit]'),rs=e.target.closest('[data-restore]');
  if(st){const t=find(st.dataset.start);if(t)trySwitch(t)}
  else if(ed){const t=find(ed.dataset.edit);if(t)openForm(t)}
  else if(rs){
    const t=S.completed.find(x=>x.id===rs.dataset.restore);
    if(t){S.upcoming.push({id:uid(),title:t.title,info:t.info,duration:t.planned??t.duration,planned:t.planned??t.duration,color:t.color,spent:0});persist();updateCount();renderTasks();toast(`${t.title} added to upcoming.`)}
  }else if(e.target.closest('#histBtn')){histOpen=!histOpen;renderTasks()}
  else if(e.target.closest('#histClear')){
    const old=S.completed;S.completed=[];persist();renderTasks();
    toast('History cleared.',{label:'Undo',fn:()=>{S.completed=old;persist();renderTasks()}});
  }
});

// New / edit task dialog. `task` is null for a new task.
function openForm(task){
  const d=task||{title:'',info:'',duration:0,color:'grey'};
  showPopup(`<h2 class="d">${task?'Edit task':'New task'}</h2>
    <input class="k in" id="fT" placeholder="Title" maxlength="80" autocomplete="off" aria-label="Title" value="${esc(d.title)}">
    <textarea class="k in" id="fN" rows="2" maxlength="300" placeholder="Note (optional)" aria-label="Note">${esc(d.info)}</textarea>
    <input class="k in" id="fD" placeholder="Minutes, or 1:30. Empty = no timer" maxlength="8" inputmode="text" autocomplete="off" aria-label="Duration" value="${esc(fmtDuration(d.duration))}">
    <div class="chips"><span class="l">Quick</span>${[25,45,60,90].map(m=>`<button class="k c sm" data-q="${m}">${m}</button>`).join('')}</div>
    <div class="chips" id="fC"><span class="l">Color</span>${COLORS.map(c=>`<button class="sw" data-c="${c.id}" aria-label="${c.label}" aria-pressed="${c.id===d.color}"><i style="background:${c.hex}"></i></button>`).join('')}</div>
    <div class="acts"><button class="k s on p" id="fSave"><b>${task?'Save':'Add task'}</b></button>${task?'<button class="k s" id="fDel">Delete</button>':''}</div>`);
  let color=d.color;
  $$('[data-q]',el.popupBox).forEach(b=>b.onclick=()=>{$('#fD').value=fmtDuration(+b.dataset.q)});
  $$('[data-c]',el.popupBox).forEach(b=>b.onclick=()=>{color=b.dataset.c;$$('[data-c]',el.popupBox).forEach(x=>x.setAttribute('aria-pressed',x===b))});
  $('#fSave').onclick=()=>{
    const mins=parseTimeInput($('#fD').value);
    const v={title:$('#fT').value.trim()||'Untitled task',info:$('#fN').value.trim(),duration:mins,planned:mins,color};
    if(task){const t=S.paused.find(x=>x.id===task.id)||S.upcoming.find(x=>x.id===task.id);if(t)Object.assign(t,v)}
    else S.upcoming.push({id:uid(),spent:0,...v});
    persist();hidePopup();updateCount();renderTasks();
  };
  if(task)$('#fDel').onclick=()=>{
    const inP=S.paused.some(x=>x.id===task.id),from=inP?S.paused:S.upcoming,i=from.findIndex(x=>x.id===task.id),[gone]=from.splice(i,1);
    persist();hidePopup();updateCount();renderTasks();
    toast('Task deleted.',{label:'Undo',fn:()=>{from.splice(i,0,gone);persist();updateCount();renderTasks()}});
  };
}
$('#tNew').onclick=()=>openForm(null);

/* ---------- settings ---------- */

function syncSettings(){
  $$('#pg-settings .seg').forEach(s=>{
    const k=s.dataset.k,cur=typeof S.settings[k]==='boolean'?(S.settings[k]?'on':'off'):String(S.settings[k]);
    $$('.c',s).forEach(b=>b.classList.toggle('on',b.dataset.v===cur));
  });
}
$$('#pg-settings .seg').forEach(s=>s.addEventListener('click',e=>{
  const b=e.target.closest('.c');if(!b)return;
  const k=s.dataset.k,v=b.dataset.v;
  S.settings[k]=k==='breakMin'?+v:v==='on';
  persist();syncSettings();
  if(k==='sound'&&S.settings.sound)ding();
  if(k==='vibrate'&&S.settings.vibrate)buzz(80);
}));

/* ---------- start-up ---------- */

$$('[data-ic]').forEach(e=>e.innerHTML=ic(e.dataset.ic,'i o',+e.dataset.sz||28));
el.btnTasks.onclick=()=>openPage('tasks');
el.btnSettings.onclick=()=>openPage('settings');
$('#tBack').onclick=$('#sBack').onclick=closePage;
addEventListener('pointerdown',unlockAudio,{once:true,passive:true});
addEventListener('keydown',unlockAudio,{once:true});
// keep the layout clear of the dock, whatever its height
new ResizeObserver(()=>document.documentElement.style.setProperty('--dock',$('#dock').offsetHeight+'px')).observe($('#dock'));

// A countdown keeps its fixed end time while the app is closed. Count the time that passed, and if it ran out, say so.
let ended=false;
{
  const t=Date.now();
  if(S.mode==='task'&&S.noTimer)S.bankAt=t;                      // no timer: time away is not counted
  else if(S.running&&S.endAt)bank(Math.min(t,S.endAt));          // timer: it kept running
  if(S.running&&S.endAt&&S.endAt<=t){S.running=false;S.endAt=null;S.remaining=0;ended=true}
  if(S.mode==='task'&&!S.noTimer&&!S.running&&S.remaining>0)runFor(S.remaining);   // safety: a paused countdown with time left resumes
  S.bankAt=S.mode==='task'&&(S.running||S.noTimer)?t:null;
  persist();
}
applyUI();
if((ended||(!S.running&&S.remaining===0))&&(S.mode==='break'||(S.mode==='task'&&!S.noTimer)))setTimeout(onTimerEnd,100);

function tick(){
  bank();
  if(S.running){
    S.remaining=remainingNow();
    if(S.remaining<=0){S.running=false;S.endAt=null;S.remaining=0;persist();paint();onTimerEnd();return}
  }
  paint();
  if(Date.now()-lastSave>=1000)persist();
  const want=S.settings.wake&&S.mode!=='clock';
  if(want!==awakeOn){awakeOn=want;keepAwake(want)}
}
setInterval(tick,250);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();if(awakeOn){keepAwake(false).then(()=>keepAwake(true))}}});
if('serviceWorker' in navigator){
  const had=!!navigator.serviceWorker.controller;
  addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
  // a new version took over: offer a reload instead of waiting for the next launch
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)toast('Update ready.',{label:'Reload',fn:()=>location.reload()})});
}
