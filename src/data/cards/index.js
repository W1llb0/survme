import core from './core.js';
import camp from './camp.js';
import story from './story.js';
import sortie from './sortie.js';

export const ALL_CARDS = [...core, ...camp, ...story, ...sortie];
export const CARDS = Object.fromEntries(ALL_CARDS.map((c) => [c.id, c]));
