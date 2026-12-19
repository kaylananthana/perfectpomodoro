import type { Mode } from './useTimer';

export interface SessionQuote { text: string; emphasis: string }

// Original reflections, not quotations attributed to a speaker or author.
export const focusQuotes: SessionQuote[] = [
  { text: 'Notice what you reach for ', emphasis: 'when something starts to matter.' },
  { text: 'What would you work on ', emphasis: 'if nobody could applaud it?' },
  { text: 'Before you call yourself lazy, ', emphasis: 'ask what you’re afraid this work will reveal.' },
  { text: 'You can spend years preparing ', emphasis: 'to be seen trying.' },
  { text: 'Whose approval is still ', emphasis: 'choosing your priorities?' },
  { text: 'If success requires a life you resent, ', emphasis: 'reconsider the definition.' },
  { text: 'Every distraction offers relief. ', emphasis: 'Notice what it asks you to postpone.' },
  { text: 'You may be waiting for confidence ', emphasis: 'that only experience can give you.' },
  { text: 'What are you keeping yourself busy ', emphasis: 'enough to avoid?' },
  { text: 'An unfinished attempt can teach you ', emphasis: 'what a perfect plan cannot.' },
  { text: 'Being good at something ', emphasis: 'doesn’t obligate you to build your life around it.' },
  { text: 'When did the life you wanted ', emphasis: 'become a list you had to finish?' },
  { text: 'You can disappoint an expectation ', emphasis: 'without betraying yourself.' },
  { text: 'Pay attention to the promises ', emphasis: 'you quietly stopped making to yourself.' },
  { text: 'What would change if this work ', emphasis: 'didn’t have to prove your worth?' },
  { text: 'Some goals survive for years ', emphasis: 'because we never ask whether we still want them.' },
];

export const breakQuotes: SessionQuote[] = [
  { text: 'When the room gets quiet, ', emphasis: 'what do you hurry to fill it with?' },
  { text: 'Who taught you to feel guilty ', emphasis: 'when nothing is being produced?' },
  { text: 'You’re allowed to enjoy a moment ', emphasis: 'you cannot turn into progress.' },
  { text: 'If someone you loved lived at your pace, ', emphasis: 'what would you ask them to change?' },
  { text: 'Listen to how you speak to yourself ', emphasis: 'when you fall behind.' },
  { text: 'What part of your life keeps receiving ', emphasis: 'only what’s left of you?' },
  { text: 'The task can wait five minutes. ', emphasis: 'Notice why that feels difficult.' },
  { text: 'What would enough look like ', emphasis: 'if you got to decide?' },
];

export function getSessionQuote(mode: Mode, completedFocusSessions: number): SessionQuote {
  const bank = mode === 'focus' ? focusQuotes : breakQuotes;
  const index = mode === 'focus' ? completedFocusSessions : completedFocusSessions - 1;
  return bank[Math.max(0, index) % bank.length];
}
