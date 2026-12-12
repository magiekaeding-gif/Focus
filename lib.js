/**
 * lib.js: small pure helpers (no DOM, no storage), so they can be unit-tested with Node.
 * Run the tests with:  node --test tests/
 */

// Task colors. "grey" is the default (no color tag).
export const COLORS=[
  {id:'grey',hex:'#9a9a9a',label:'Gray'},
  {id:'red',hex:'#ff2e36',label:'Red'},
  {id:'blue',hex:'#4a6bff',label:'Blue'},
  {id:'green',hex:'#7fe08a',label:'Green'},
  {id:'yellow',hex:'#ffd23f',label:'Yellow'}
];
export const colorHex=id=>(COLORS.find(c=>c.id===id)||COLORS[0]).hex;

// Escape text before it goes into innerHTML.
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
export const pad=n=>String(n).padStart(2,'0');

// Seconds -> "HH:MM:SS"
export function hms(sec){
  sec=Math.max(0,Math.floor(sec));
  return `${pad(Math.floor(sec/3600))}:${pad(Math.floor(sec%3600/60))}:${pad(sec%60)}`;
}
// Current time of day -> "HH:MM:SS"
export const clockStr=(d=new Date())=>`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

// Duration input -> minutes. "90" = 90 min, "1:30" = 1 h 30 min, "1:30:00" = the same, blank = 0 (no timer).
export function parseTimeInput(raw){
  const s=String(raw??'').trim();
  if(!s)return 0;
  if(s.includes(':')){const p=s.split(':').map(x=>parseInt(x,10)||0);return Math.min(1439,Math.max(0,p[0]*60+p[1]))}
  return Math.min(1439,Math.max(0,parseInt(s,10)||0));
}
// Minutes -> text for the input field: 45 -> "45", 90 -> "1:30", 0 -> "".
export function fmtDuration(mins){
  if(!mins)return '';
  if(mins<60)return String(mins);
  return `${Math.floor(mins/60)}:${pad(mins%60)}`;
}
// Seconds -> short readable span: "1 h 05 min", "42 min", "under 1 min".
export function fmtSpan(sec){
  const m=Math.floor(Math.max(0,sec)/60);
  if(m<1)return sec>0?'under 1 min':'0 min';
  if(m<60)return `${m} min`;
  return `${Math.floor(m/60)} h ${pad(m%60)} min`;
}
// Local calendar day as "YYYY-MM-DD".
export const dayKey=(t=Date.now())=>{const d=new Date(t);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
// "Today", "Yesterday" or "Mon 8 Dec".
export function dayLabel(key,today=dayKey()){
  if(key===today)return 'Today';
  const [y,m,d]=key.split('-').map(Number),t=new Date(y,m-1,d);
  const [ty,tm,td]=today.split('-').map(Number);
  if(Math.round((new Date(ty,tm-1,td)-t)/864e5)===1)return 'Yesterday';
  return t.toLocaleDateString('en',{weekday:'short',day:'numeric',month:'short'});
}
