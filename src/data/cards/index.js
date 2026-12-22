import core from './core.js';
import camp from './camp.js';
import story from './story.js';
import sortie from './sortie.js';
import horde from './horde.js';
import encounters from './encounters.js';
export { ENCOUNTER_INTROS } from './encounters.js';

export const ALL_CARDS = [...core, ...camp, ...story, ...sortie, ...horde, ...encounters];
export const CARDS = Object.fromEntries(ALL_CARDS.map((c) => [c.id, c]));
