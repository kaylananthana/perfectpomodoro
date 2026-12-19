import { useCallback, useEffect, useRef, useState } from 'react';
import { read, save } from './storage';
export type Mode = 'focus' | 'short' | 'long';
export interface Settings { focus: number; short: number; long: number; sessions: number; autoStart: boolean; notifications: boolean }
export const defaults: Settings = { focus:25, short:5, long:5, sessions:4, autoStart:false, notifications:false };
export const PREP_SECONDS = 5 * 60;
export const remainingAt = (deadline: number, now: number) => Math.max(0, Math.ceil((deadline-now)/1000));
export function nextSession(mode: Mode, count: number, sessions: number): {mode: Mode; count: number} { const next=count+(mode==='focus'?1:0); return {mode: mode==='focus' ? (next%sessions===0?'long':'short') : 'focus',count:next}; }
export function useTimer(settings: Settings, onComplete: (mode: Mode)=>void, onTick:(seconds:number)=>void) {
 const [mode,setMode]=useState<Mode>('focus'); const [remaining,setRemaining]=useState(PREP_SECONDS); const [preparing,setPreparing]=useState(true); const [running,setRunning]=useState(false); const [count,setCount]=useState(()=>read('moments-count',0));
 const [cycleCount,setCycleCount]=useState(0);
 const previousDurations=useRef({focus:settings.focus,short:settings.short,long:settings.long});
 const deadline=useRef<number|null>(null); const lastTick=useRef(-1); const complete=useRef(onComplete); complete.current=onComplete; const tick=useRef(onTick); tick.current=onTick;
 const advance=useCallback((completed:boolean)=>{ if(preparing){const startAt=completed&&deadline.current!==null?deadline.current:Date.now();setPreparing(false);setRemaining(remainingAt(startAt+settings.focus*60000,Date.now()));deadline.current=completed||running?startAt+settings.focus*60000:null;setRunning(completed||running);lastTick.current=-1;return;} if(completed) complete.current(mode); const next=nextSession(mode,cycleCount,settings.sessions); const total=count+(mode==='focus'?1:0); setCount(total); save('moments-count',total); setCycleCount(mode==='long'?0:next.count); setMode(next.mode); const needsPrep=next.mode==='focus'&&mode==='long'; setPreparing(needsPrep); const duration=needsPrep?PREP_SECONDS:settings[next.mode]*60; setRemaining(duration); deadline.current=completed&&settings.autoStart?Date.now()+duration*1000:null; setRunning(completed&&settings.autoStart); lastTick.current=-1; },[mode,count,cycleCount,settings,preparing,running]);
 useEffect(()=> { if(!running)return; const update=()=>{ if(deadline.current===null)return; const left=remainingAt(deadline.current,Date.now()); setRemaining(left); if(left>0&&left<=10&&left!==lastTick.current){lastTick.current=left;tick.current(left);} if(left===0){advance(true);} }; const id=window.setInterval(update,100); document.addEventListener('visibilitychange',update); return()=>{clearInterval(id);document.removeEventListener('visibilitychange',update);}; },[running,advance]);
 const toggle=useCallback(()=>{ if(running){setRemaining(remainingAt(deadline.current!,Date.now()));deadline.current=null;}else deadline.current=Date.now()+remaining*1000;setRunning(!running); },[running,remaining]);
 const reset=useCallback(()=>{deadline.current=null;setRunning(false);setRemaining(preparing?PREP_SECONDS:settings[mode]*60);lastTick.current=-1;},[settings,mode,preparing]);
 const select=useCallback((value:Mode)=>{deadline.current=null;setRunning(false);setMode(value);const needsPrep=value==='focus'&&preparing;setPreparing(needsPrep);setRemaining(needsPrep?PREP_SECONDS:settings[value]*60);lastTick.current=-1;},[settings,preparing]);
 useEffect(()=>{if(previousDurations.current[mode]!==settings[mode]){deadline.current=null;setRunning(false);setRemaining(preparing?PREP_SECONDS:settings[mode]*60);lastTick.current=-1;}previousDurations.current={focus:settings.focus,short:settings.short,long:settings.long};},[settings.focus,settings.short,settings.long,mode]);
 useEffect(()=>{ document.title=`${Math.floor(remaining/60).toString().padStart(2,'0')}:${(remaining%60).toString().padStart(2,'0')} · ${preparing?'Prep':mode==='focus'?'Focus':'Break'} — perfectpomodoro`;},[remaining,mode,preparing]);
 const progress=Math.min(1,Math.max(0,1-remaining/(preparing?PREP_SECONDS:settings[mode]*60)));
 return {mode,preparing,remaining,running,count,toggle,reset,select,skip:()=>advance(false),progress,hatchProgress:preparing?0:mode==='focus'?progress:1};
}
