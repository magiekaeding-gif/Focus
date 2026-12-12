/**
 * alert.js: things that happen when a timer ends, and keeping the screen on while one runs.
 * Browsers only allow sound after a tap, so unlockAudio() is called on the first touch anywhere.
 */
let ctx=null,wake=null;

export function unlockAudio(){
  try{
    ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
    if(ctx.state==='suspended')ctx.resume();
  }catch{}
}
// A soft bell: two sine tones that fade out.
export function ding(){
  try{
    unlockAudio();if(!ctx)return;
    const t=ctx.currentTime,master=ctx.createGain();
    master.gain.setValueAtTime(.001,t);
    master.gain.linearRampToValueAtTime(.22,t+.008);
    master.gain.exponentialRampToValueAtTime(.001,t+1.9);
    master.connect(ctx.destination);
    [[520,1,1.9],[1040,.28,1.2]].forEach(([f,g,len])=>{
      const o=ctx.createOscillator(),gn=ctx.createGain();
      o.type='sine';o.frequency.value=f;gn.gain.value=g;
      o.connect(gn);gn.connect(master);o.start(t);o.stop(t+len);
    });
  }catch{}
}
// Browsers only allow vibration after the user has tapped the page at least once.
export const buzz=(p=[200,100,200,100,400])=>{try{if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;navigator.vibrate?.(p)}catch{}};

// Screen Wake Lock: the phone does not dim or lock while a timer runs (the lock is released when the page is hidden).
export async function keepAwake(on){
  try{
    if(on){
      if(wake||!navigator.wakeLock)return;
      wake=await navigator.wakeLock.request('screen');
      wake.addEventListener('release',()=>{wake=null});
    }else if(wake){await wake.release();wake=null}
  }catch{wake=null}
}
