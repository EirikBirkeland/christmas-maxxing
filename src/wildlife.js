import { woodland } from './redDeer.js'
import { mischief } from './spell.js'
import { hearthCat } from './hearthCat.js'
const cat = hearthCat()
const deer = woodland()
export function wildlife(t, footstep) {
  cat(t)
  deer(t, mischief.value, footstep)
}
