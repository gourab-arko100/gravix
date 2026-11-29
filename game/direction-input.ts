import type {Direction} from './rules';

/** One input for the next physics tick. Newer intent replaces older intent. */
export function directionInput(){
 let pending:Direction|undefined;
 return {
  set(direction:Direction){pending=direction},
  take(){const direction=pending;pending=undefined;return direction},
  clear(){pending=undefined}
 };
}
