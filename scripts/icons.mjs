// Собирает только используемые иконки Lucide в src/ui/icon-set.js (tree-shaking).
import fs from 'node:fs';
import path from 'node:path';
import * as lucide from 'lucide';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const names = new Set();
const walk = (dir) => {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js') && !p.endsWith('icon-set.js')) {
      const src = fs.readFileSync(p, 'utf8');
      for (const m of src.matchAll(/['"`]([A-Z][A-Za-z0-9]*)['"`]/g)) if (lucide[m[1]] && Array.isArray(lucide[m[1]])) names.add(m[1]);
    }
  }
};
walk(path.join(root, 'src'));
const list = [...names].sort();
const out = `// Сгенерировано scripts/icons.mjs — не редактировать вручную.\nimport { ${list.join(', ')} } from 'lucide';\n\nexport const ICONS = { ${list.join(', ')} };\n`;
fs.writeFileSync(path.join(root, 'src/ui/icon-set.js'), out);
console.log(`icons: ${list.length}`);
