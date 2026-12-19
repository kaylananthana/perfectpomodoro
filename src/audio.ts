let context: AudioContext | undefined;
let volume = .55; let muted = false;
export function setAlertVolume(value:number, mute:boolean){volume=value;muted=mute;}
export async function unlockAudio(){ context ??= new AudioContext(); if(context.state==='suspended') await context.resume(); }
function tone(freq:number,start:number,length:number,gain:number){if(!context||muted)return;const osc=context.createOscillator(),env=context.createGain();osc.type='sine';osc.frequency.value=freq;env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(gain*volume,start+.015);env.gain.exponentialRampToValueAtTime(.0001,start+length);osc.connect(env);env.connect(context.destination);osc.start(start);osc.stop(start+length);}
export function countdown(seconds:number){if(!context||context.state!=='running')return;tone(seconds<=3?740:580,context.currentTime,.12,seconds<=3?.18:.09);}
export function chime(){if(!context)return;[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,context!.currentTime+i*.14,1,.18));}
