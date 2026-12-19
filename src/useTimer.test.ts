import { describe,it,expect } from 'vitest';
import { remainingAt,nextSession } from './useTimer';
describe('timestamp countdown',()=>{
 it('accounts for a long gap without receiving timer ticks',()=>{const start=1700000000000,deadline=start+25*60000;expect(remainingAt(deadline,start)).toBe(1500);expect(remainingAt(deadline,start+7*60000+1234)).toBe(1079);expect(remainingAt(deadline,start+26*60000)).toBe(0);});
 it('rounds partial seconds up and clamps expired deadlines',()=>{expect(remainingAt(1001,1)).toBe(1);expect(remainingAt(1001,2)).toBe(1);expect(remainingAt(1001,1001)).toBe(0);});
});
describe('session cycle',()=>{it('takes a long break after four focus sessions',()=>{let mode:'focus'|'short'|'long'='focus',count=0;for(let i=1;i<=4;i++){const next=nextSession(mode,count,4);expect(next.mode).toBe(i===4?'long':'short');expect(next.count).toBe(i);const focus=nextSession(next.mode,next.count,4);expect(focus.mode).toBe('focus');mode=focus.mode;count=focus.count;}});it('supports a custom cycle length',()=>{expect(nextSession('focus',1,2)).toEqual({mode:'long',count:2});});});
