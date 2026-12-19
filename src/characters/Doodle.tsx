import type { Character, CharacterState } from './index';

/** Original pen drawings: deliberately uneven contours, flat paper fills, and pencil hatching. */
export default function Doodle({ character, state, small = false }: {
  character: Character; state: CharacterState; small?: boolean;
}) {
  const cat = character.kind === 'cat', bird = character.kind === 'bird';
  const rest = state === 'break', work = state === 'focusing', yay = state === 'celebrating';
  const paper = '#f6f0d7', ink = '#59432f', wash = bird ? '#a7b6ad' : cat ? '#cfbf9f' : '#917553';
  return <svg viewBox="0 0 400 330" role="img" aria-label={`${character.name} ${state}`} data-state={state} data-kind={character.kind} className={small ? 'mascot-small doodle' : 'mascot doodle'}>
    <g stroke={ink} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      {!small && <g fill="none" strokeWidth="1.5" opacity=".55">
        <path d="M96 292q40-4 80-1t67-1l54 2M112 298l38-1m76 2 46-2"/>
        <path d="m80 173-12-7m15-6-5-12m236 25 12-8m-17-3 3-13"/>
      </g>}
      {bird ? <>
        <path d="m173 277-4 14-13 3m13-3 9 4m51-18 4 15-9 4m9-4 13 1" fill="none"/>
        <path d="M182 94q-18-24-8-25 11-1 20 21-1-31 11-26 7 5 2 28" fill={wash}/>
        <path d="M138 137c-16 26-27 60-19 97 6 29 33 48 75 49 46 3 84-15 91-49 7-39-4-77-24-102-16-23-39-35-67-30-24 1-44 15-56 35Z" fill={wash}/>
        <path d="M151 197q-16 31 6 57 19 18 45 14 40 0 48-32 8-27-19-40" fill={paper} stroke="none"/>
        <path d="M127 191q20 3 28 22-16 12-26 6m146-27q-20 0-28 24 13 10 24 3" fill={wash}/>
        <path d="m185 166 24 2-12 15Z" fill="#dfc083"/>
        <path d="m135 240 6 6m-3-14 10 10m112-10-6 7" strokeWidth="1.3"/>
      </> : <>
        <path d={cat ? 'M250 260q48 12 40-26-5-16-18-7 14-1 11 10-2 11-25 7' : 'M246 258q39 6 40-16 1-12-8-12-11 0-7 12-5 6-22 3'} fill={wash}/>
        <path d="M165 209q-17 16-15 43l-4 24q-2 11 18 12l16-3q12 7 27 1 16 5 36 0 14-6 6-16l-1-27q-1-23-21-34" fill={paper}/>
        {cat && <>
          <path d="M164 218q34 9 63-2 17 10 20 37l-18 4-3-16 2 28q-31 7-63-1l4-26-5 15-17-5q0-20 17-34Z" fill="#b39586"/>
          <path d="m185 223 13 16 14-17m-45 17 2 17m58-17 1 17" fill="none" strokeWidth="1.5"/>
          {work && <path d="m179 225-9 37m51-39 10 37" fill="none" strokeWidth="4" stroke="#776550"/>}
        </>}
        <path d="m162 276 10 2m-3-8 1 7m56-1 10 2m-6-8 1 7" fill="none" strokeWidth="1.5"/>
        {cat ? <>
          <path d="M131 139 130 81q3-7 12 0l37 27q23-8 44-2l35-31q9-5 9 5l-1 57q17 26 10 51-9 37-72 39-58 1-77-26-19-25 4-62Z" fill={paper}/>
          <path d="m139 116-1-24 26 21m73-2 21-22-1 26" fill={wash} strokeWidth="1.5"/>
          <path d="m186 109 3 16m11-18 0 14m12-12-2 13" fill="none" stroke={character.patch}/>
          <path d="m135 174-29-6m30 14-32 4m156-13 29-7m-28 16 29 3" fill="none" strokeWidth="1.7"/>
          <path d="m194 176 12 0-6 7Z" fill={ink}/>
          <path d="M200 183v7m-13-1q7 7 13 0 7 6 13-1" fill="none" strokeWidth="2"/>
        </> : <>
          <path d="M141 116c-26-16-41 9-42 36-3 29 2 49 15 49 19-2 25-29 32-53m108-34c25-15 43 11 43 40 1 31-5 49-18 46-18-2-24-29-30-51" fill={wash}/>
          <path d="M145 114c12-24 29-32 53-31 29 0 47 16 54 39 8 22 13 39 6 59-8 25-34 38-69 37-38 0-76-12-78-37-2-15 14-27 26-36Z" fill={paper}/>
          <path d="M226 91q26 13 29 43-7 13-19 9-16-5-10-52" fill={wash} stroke="none"/>
          <path d="M108 142q-6 17-4 32m8-24-4 29m179-34 4 25m-9-13 4 23" fill="none" strokeWidth="1.2"/>
          <path d="M130 173q10-7 18-1 2 7-7 10-11 1-11-9Z" fill={ink}/>
          <path d="M143 184q8 13 22 10" fill="none" strokeWidth="2"/>
          <path d="m170 103 9-3m-7 8 7-2" fill="none" strokeWidth="1.2"/>
        </>}
      </>}
      {rest || yay ? <path d={rest ? 'M168 157q9 8 19-1m27 0q8 6 17-1' : 'M167 157q10-15 20 0m26-1q9-14 19 0'} fill="none" strokeWidth="2.3"/> : <g>
        <path d="M164 145q-2-18 13-20 20-2 20 21 1 24-16 23-20 0-17-24Z" fill={paper} strokeWidth="1.8"/>
        <path d="M201 144q1-21 17-20 17 1 17 23-1 22-17 20-19 1-17-23Z" fill={paper} strokeWidth="1.8"/>
        <path d="m196 143 6-1m-47 1-15-4" fill="none" strokeWidth="1.4"/>
        <ellipse cx="181" cy="156" rx="2.2" ry="4.4" fill={ink} stroke="none"/>
        <ellipse cx="215" cy="155" rx="2" ry="4" fill={ink} stroke="none"/>
      </g>}
      <g fill="none" stroke="#ba8b7b" strokeWidth="1.2"><path d="m146 176 3-5m3 6 3-5m92 4 3-5m3 6 3-5"/></g>
      {work ? <>
        <path d="m140 242 57 7 61-11-6 42-55 8-55-8Z" fill="#c3c6ac"/>
        <path d="m197 249 0 39m-46-34 30 5m-27 5 26 4m32-11 29-6m-29 16 25-6" fill="none" strokeWidth="1.3"/>
        <path d="M153 237q-16-5-20 6-3 9 10 12l10-3m93-17q15-8 19 3 4 10-8 14l-10-2" fill={paper}/>
        {!small && <g fill={ink} stroke="none" fontFamily="'Patrick Hand', cursive" fontSize="20"><text x="284" y="98" transform="rotate(8 284 98)">one thing</text><text x="294" y="120" transform="rotate(8 294 120)">at a time.</text></g>}
      </> : rest ? <>
        <path d="M171 247h43l-3 26q-17 11-34 0Z" fill="#e4dbc4"/>
        <path d="M214 250q24-4 17 12-4 8-17 3m-30-32q-7-7 0-14m15 15q-6-8 1-13" fill="none" strokeWidth="2"/>
        {!bird && <path d="M164 243q-17-2-14 10l19 7m53-19q16-4 16 9l-21 9" fill={paper}/>}
        <g fontFamily="'Patrick Hand', cursive" fill={ink} stroke="none"><text x="288" y="132" fontSize="23" transform="rotate(10 288 132)">z</text><text x="308" y="110" fontSize="31">z</text></g>
      </> : yay ? <>
        <path d="M155 233q-26-6-33-30m121 30q25-5 35-34" fill="none" strokeWidth="10" stroke={paper}/>
        <path d="M155 233q-26-6-33-30m121 30q25-5 35-34" fill="none" strokeWidth="2.5"/>
        <g fill="none" strokeWidth="2"><path d="m91 102 4-11m-15 16-10-3m238 41 11-6m-17-5 1-12M130 77l-5-10m135 7 6-10"/></g>
        <path d="m194 196 13-1q-4 13-10 8Z" fill="#dfa398" strokeWidth="1.5"/>
        {!small && <text x="280" y="91" fill={ink} stroke="none" fontFamily="'Patrick Hand', cursive" fontSize="28" transform="rotate(9 280 91)">hooray!</text>}
      </> : <>
        {!bird && <path d="M164 233q-7 13 5 20m62-22q8 13-4 21" fill="none" strokeWidth="2.5"/>}
        {!small && <g fill={ink} stroke="none" fontFamily="'Patrick Hand', cursive" fontSize="23"><text x="284" y="109" transform="rotate(8 284 109)">hi, you.</text><path d="M288 117q-5 17-17 20l8-1m-8 1 4-7" fill="none" stroke={ink} strokeWidth="1.5"/></g>}
      </>}

    </g>
  </svg>;
}
