import Doodle from './Doodle';
import puppy from './puppy';
import cat from './cat';
import bird from './bird';
import egg from './egg';
import Hatchling from './egg/Hatchling';
export const characters=[puppy,cat,bird,egg];
export type Character=typeof characters[number];
export type CharacterState='idle'|'focusing'|'break'|'celebrating';
// Every config resolves an original inline SVG for each of the four states.
export const characterConfigs=characters.map(c=>({...c,states:Object.fromEntries(['idle','focusing','break','celebrating'].map(state=>[state,<Mascot key={state} character={c} state={state as CharacterState}/>]))}));
export function Mascot({character,state,small=false,progress=0}:{character:Character;state:CharacterState;small?:boolean;progress?:number}) {
  if(character.kind==='egg') return <Hatchling state={state} small={small} progress={progress}/>;
  return <Doodle character={character} state={state} small={small}/>;
}
