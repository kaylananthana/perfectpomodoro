import { expect,it,vi } from 'vitest';
it('unlocks a suspended Web Audio context on the first interaction and reuses it',async()=>{
 const resume=vi.fn(async()=>{context.state='running';});
 const context={state:'suspended',resume};
 const constructor=vi.fn(function(){return context;});
 vi.stubGlobal('AudioContext',constructor);
 const {unlockAudio}=await import('./audio');
 await unlockAudio();expect(constructor).toHaveBeenCalledTimes(1);expect(resume).toHaveBeenCalledTimes(1);expect(context.state).toBe('running');
 await unlockAudio();expect(constructor).toHaveBeenCalledTimes(1);expect(resume).toHaveBeenCalledTimes(1);
 vi.unstubAllGlobals();
});
