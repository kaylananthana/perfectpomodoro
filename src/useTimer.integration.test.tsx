// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { defaults, PREP_SECONDS, useTimer } from './useTimer';

let root: Root, container: HTMLDivElement, timer: ReturnType<typeof useTimer>;
const completed = vi.fn(), tick = vi.fn();
function Harness({ auto = false, sessions = 4, focus = 25 }: { auto?: boolean; sessions?: number; focus?: number }) { timer = useTimer({ ...defaults, focus, sessions, autoStart: auto }, completed, tick); return null; }
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(1000000); vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); localStorage.clear(); container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
async function jump(seconds: number) { await act(async () => { vi.setSystemTime(Date.now() + seconds * 1000); vi.advanceTimersByTime(100); }); }

it('starts with five-minute prep, automatically enters focus, and does not count prep as a session', async () => {
  await act(async () => root.render(<Harness />));
  expect(timer.preparing).toBe(true); expect(timer.remaining).toBe(PREP_SECONDS);
  await act(async () => timer.toggle()); await jump(300);
  expect(timer.preparing).toBe(false); expect(timer.running).toBe(true); expect(timer.remaining).toBe(1500);
  expect(timer.count).toBe(0); expect(completed).not.toHaveBeenCalled(); expect(timer.hatchProgress).toBe(0);
  await jump(750); expect(timer.hatchProgress).toBeCloseTo(.5);
  await jump(750); expect(timer.mode).toBe('short'); expect(timer.count).toBe(1); expect(timer.hatchProgress).toBe(1); expect(completed).toHaveBeenCalledWith('focus');
});
it('accounts for background time crossing the prep deadline', async () => {
  await act(async () => root.render(<Harness />)); await act(async () => timer.toggle()); await jump(420);
  expect(timer.preparing).toBe(false); expect(timer.remaining).toBe(1380); expect(timer.running).toBe(true);
});
it('supports pausing, skipping prep without counting it, and resetting to a fresh egg', async () => {
  await act(async () => root.render(<Harness />)); await act(async () => timer.toggle()); await jump(60);
  await act(async () => timer.toggle()); expect(timer.running).toBe(false); expect(timer.remaining).toBe(240);
  await act(async () => timer.skip()); expect(timer.preparing).toBe(false); expect(timer.remaining).toBe(1500); expect(timer.count).toBe(0);
  await act(async () => timer.reset()); expect(timer.preparing).toBe(false); expect(timer.remaining).toBe(1500); expect(timer.hatchProgress).toBe(0);
});
it.each([1, 2, 3, 4])('runs prep once across a %i-focus cycle, including resets and pauses', async sessions => {
  localStorage.setItem('moments-count', '17');
  await act(async () => root.render(<Harness auto sessions={sessions} />));
  expect(timer.preparing).toBe(true);
  await act(async () => timer.toggle()); await jump(300);
  for(let i=0;i<sessions;i++) {
    expect(timer.preparing).toBe(false); expect(timer.remaining).toBe(1500);
    await act(async () => timer.toggle()); await act(async () => timer.reset());
    expect(timer.preparing).toBe(false); expect(timer.remaining).toBe(1500);
    await act(async () => timer.toggle()); await jump(1500);
    expect(timer.mode).toBe(i===sessions-1?'long':'short');
    await jump(300);
    expect(timer.mode).toBe('focus');
    expect(timer.preparing).toBe(i===sessions-1);
    expect(timer.remaining).toBe(i===sessions-1?300:1500);
  }
  expect(timer.count).toBe(17+sessions);
});
it('skipping prep or changing durations cannot introduce prep again within the cycle', async () => {
  await act(async () => root.render(<Harness />)); await act(async () => timer.skip());
  await act(async () => root.render(<Harness sessions={3} focus={30} />));
  expect(timer.preparing).toBe(false);
  await act(async () => timer.skip()); await act(async () => timer.skip());
  expect(timer.mode).toBe('focus'); expect(timer.preparing).toBe(false); expect(timer.remaining).toBe(1800);
});
