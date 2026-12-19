import './styles/main.css';
import { loadMeta } from './core/meta.js';
import { World } from './scene/world.js';
import { initApp } from './ui/app.js';

loadMeta();
let world;
try {
  world = new World(document.getElementById('world'));
} catch (e) {
  console.warn('WebGL недоступен', e);
  world = new Proxy({}, { get: () => () => {} });
}
initApp(world);
requestAnimationFrame(() => setTimeout(() => document.getElementById('boot')?.classList.add('gone'), 250));

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

if (import.meta.env.DEV) import('./core/engine.js').then((m) => (window.__game = m.game));
