import type { CharacterState } from '..';

export default function Hatchling({ progress = 0, small = false, state }: { progress?: number; small?: boolean; state: CharacterState }) {
  const p = Math.min(1, Math.max(0, progress));
  const reveal = Math.max(0, (p - .7) / .3);
  const lift = reveal * 100;
  const description = p === 0 ? 'A cozy unhatched egg' : p < .4 ? 'The egg is beginning to crack' : p < .7 ? 'More cracks are appearing' : p < 1 ? 'A little chick is peeking out' : 'A newly hatched chick';
  return <svg viewBox="0 0 400 330" role="img" aria-label={description} data-state={state} data-kind="egg" className={small ? 'mascot-small doodle' : 'mascot doodle'}>
    <g stroke="#59432f" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M105 289q70-7 99-2t89-1m-172 9 40-2m70 2 39-2" fill="none" strokeWidth="1.4" opacity=".5"/>
      <g opacity={reveal} transform={`translate(0 ${18 * (1 - reveal)})`}>
        <path d="M142 217q-12-53 11-83 19-25 49-23 33-1 48 25 20 34 7 81Z" fill="#dfc77e"/>
        <path d="M187 112q-14-22-5-23 11-1 17 19 4-25 13-18 6 5-3 22" fill="#dfc77e"/>
        {state === 'break' ? <path d="M165 161q8 7 16-1m40-1q8 7 16-1" fill="none"/> : <g fill="#494335" stroke="none"><ellipse cx="174" cy="160" rx="4" ry="5"/><ellipse cx="229" cy="158" rx="4" ry="5"/></g>}
        <path d="m192 176 18-1-8 12Z" fill="#d9a15b"/>
        <path d="m153 178 4-5m3 6 3-5m75 0 3-5m3 6 3-5" fill="none" stroke="#c18f78" strokeWidth="1.2"/>
        <path d="M146 207q-22-23-24-8-1 13 21 23m111-16q23-24 27-9 2 13-24 25" fill="#dfc77e"/>
      </g>
      <path d="m126 202 18 9 15-13 19 14 20-12 19 13 18-14 20 12 19-9c7 37-9 80-70 82-58 1-83-34-78-82Z" fill="#f6f0d7"/>
      <path d="m147 241 8 7m-3-15 10 10m72 16 9-6" fill="none" stroke="#b5ac94" strokeWidth="1.4"/>
      <g opacity={Math.max(0, 1 - reveal * 1.3)} transform={`translate(${-lift * .2} ${-lift}) rotate(${-reveal * 14} 200 180)`}>
        <path d="M126 202c-1-39 24-105 61-114 38-12 77 49 87 114l-19 9-20-12-18 14-19-13-20 12-19-14-15 13Z" fill="#f6f0d7"/>
        <g fill="#d9d0b7" stroke="none"><ellipse cx="170" cy="146" rx="6" ry="8" transform="rotate(20 170 146)"/><ellipse cx="231" cy="174" rx="8" ry="5"/><circle cx="214" cy="123" r="4"/></g>
        <path d="m191 91-3 7m-4-1-2 7" stroke="#b5ac94" strokeWidth="1.2"/>
        {p > .15 && <path d="m197 128-7 17 14 10-10 20 8 25" fill="none" opacity={Math.min(1, p * 3)}/>}
        {p > .4 && <path d="m196 163-23 4-8-15m36 30 22-8 12 10m-74 13 7-14" fill="none" strokeWidth="2"/>}
      </g>
      {p <= .15 && <g>
        <path d="M126 202c-1-39 24-105 61-114 38-12 77 49 87 114 7 37-9 80-70 82-58 1-83-34-78-82Z" fill="#f6f0d7"/>
        <g fill="#d9d0b7" stroke="none"><ellipse cx="170" cy="146" rx="6" ry="8" transform="rotate(20 170 146)"/><ellipse cx="231" cy="174" rx="8" ry="5"/><circle cx="214" cy="123" r="4"/></g>
        <path d="m191 91-3 7m-4-1-2 7m-35 144 8 7m-3-15 10 10" fill="none" stroke="#b5ac94" strokeWidth="1.3"/>
      </g>}
      {p > .9 && <g fill="none" strokeWidth="1.5"><path d="m95 147 5-11m-13 6-7-4m224 19 12-5m-14-3 2-12"/></g>}

      {!small && <text x="200" y="318" textAnchor="middle" stroke="none" fill="#83765d" fontFamily="'Patrick Hand', cursive" fontSize="18">{p === 0 ? 'something good is growing.' : p < .7 ? 'give it time.' : p < 1 ? 'almost ready to meet you.' : 'look what your focus grew.'}</text>}
    </g>
  </svg>;
}
