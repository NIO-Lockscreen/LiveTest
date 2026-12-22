// Builds index.html: the whole game in one file, with no server, CDN or install needed.
// Run: node build.mjs   (Node 18+, no dependencies)
//
// src/shell.html holds the page (HTML and CSS). Into it go, in this order:
//  1. Three.js 0.170 (src/vendor/three.min.js), wrapped in a function so that its `export{...}` becomes the THREE object.
//  2. The modules listed in MODULES: models copied from Sofiatur (src/models) and the game itself (src/game).
//     Each module is wrapped in its own function, so its own top-level names stay private. Its `export`s are returned
//     and spread into the shared scope, where later modules find them; `import` lines are dropped (they only name
//     what an earlier module exported). Two modules exporting the same name stop the build.
//  3. Sound files (src/sounds) as data: URLs, in the SOUND_FILES object.
import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs';
import {join, basename} from 'node:path';

const ROOT = new URL('.', import.meta.url).pathname;
const src = p => join(ROOT, 'src', p);

const MODULES = [
  // Models from Sofiatur (dist/*.js there), unchanged apart from import/export.
  'models/santa-hat.js', 'models/ride-kit.js', 'models/car-model.js', 'models/girl.js', 'models/boy.js', 'models/cat-model.js', 'models/rides.js', 'models/machines.js',
  'models/spider.js', 'models/duck-runner.js', 'models/duck.js', 'models/bubbles.js', 'models/rainbow-trail.js', 'models/universe.js',
  'models/teeth.js', 'models/music.js', 'models/food.js', 'models/peg.js', 'models/dream.js',
  // The game.
  'game/util.js', 'game/touch.js', 'game/save.js', 'game/season.js', 'game/words.js', 'game/samples.js', 'game/audio.js', 'game/look.js', 'game/batch.js', 'game/props.js', 'game/indoors.js', 'game/tractor.js', 'game/pram.js', 'game/ducklings.js', 'game/kids.js', 'game/actors.js',
  'game/engine.js', 'game/ui.js', 'game/bag.js', 'game/paint-sheets.js', 'game/paint.js', 'game/boombox.js', 'game/score.js', 'game/interact.js', 'game/minigames.js', 'game/games-read.js', 'game/games-write.js', 'game/garage-view.js', 'game/home-house.js', 'game/home.js', 'game/meal.js',
  'game/interiors.js', 'game/places.js', 'game/fx.js', 'game/kiwi-paint.js', 'game/vehicle.js', 'game/ambience.js', 'game/drive.js', 'game/play.js', 'game/main.js',
];

function wrapThree(code) {
  const at = code.lastIndexOf('export{');
  if (at < 0) throw new Error('three: no export{} found');
  const end = code.indexOf('}', at);
  const body = code.slice(at + 7, end);
  const pairs = body.split(',').map(s => s.trim()).filter(Boolean).map(s => {
    const m = s.match(/^([\w$]+)(?:\s+as\s+([\w$]+))?$/);
    if (!m) throw new Error('three: cannot read export ' + s);
    return `${m[2] || m[1]}:${m[1]}`;
  });
  return `const THREE=(function(){${code.slice(0, at)}return{${pairs.join(',')}};})();\n`;
}

const exported = new Map();
function wrapModule(file) {
  let code = readFileSync(src(file), 'utf8');
  const name = '__m_' + file.replace(/[^\w]/g, '_');
  const names = [];
  // import {a, b as c} from './x.js';  ->  nothing (a is in the shared scope); renamed ones get a local alias.
  code = code.replace(/^import\s*\{([^}]*)\}\s*from\s*['"][^'"]+['"];?/gm, (_, list) => {
    const aliases = list.split(',').map(s => s.trim()).filter(Boolean).map(s => s.split(/\s+as\s+/)).filter(p => p.length === 2);
    return aliases.map(([a, b]) => `const ${b}=${a};`).join('');
  });
  if (/^import\s/m.test(code)) throw new Error(file + ': an import this build cannot read');
  code = code.replace(/^export\s+(async\s+function\*?|function\*?|const|let|class)\s+([\w$]+)/gm, (_, kind, id) => { names.push(id); return `${kind} ${id}`; });
  code = code.replace(/^export\s*\{([^}]*)\};?/gm, (_, list) => { for (const s of list.split(',').map(s => s.trim()).filter(Boolean)) names.push(s); return ''; });
  if (/(^|[;}])\s*export\s/m.test(code)) throw new Error(file + ': an export this build cannot read');
  for (const n of names) {
    if (exported.has(n)) throw new Error(`${file}: "${n}" is already exported by ${exported.get(n)}`);
    exported.set(n, file);
  }
  return `// ---- ${file}\nconst ${name}=(function(){\n${code}\nreturn{${names.join(',')}};})();\nconst {${names.join(',')}}=${name};\n`;
}

function sounds() {
  const dir = src('sounds');
  if (!existsSync(dir)) return 'const SOUND_FILES={};\n';
  const out = {};
  for (const f of readdirSync(dir).filter(f => /\.(mp3|ogg|wav)$/.test(f)).sort()) {
    const type = f.endsWith('.mp3') ? 'audio/mpeg' : f.endsWith('.ogg') ? 'audio/ogg' : 'audio/wav';
    out[basename(f).replace(/\.\w+$/, '')] = `data:${type};base64,` + readFileSync(join(dir, f)).toString('base64');
  }
  return `const SOUND_FILES=${JSON.stringify(out)};\n`;
}

const shell = readFileSync(src('shell.html'), 'utf8');
let bundle = '"use strict";\n' + wrapThree(readFileSync(src('vendor/three.min.js'), 'utf8')) + sounds();
for (const f of MODULES) bundle += wrapModule(f);
bundle = bundle.replace(/<\/script/gi, '<\\/script');
if (!shell.includes('/*BUNDLE*/')) throw new Error('shell.html: no /*BUNDLE*/ marker');
const html = shell.replace('/*BUNDLE*/', () => bundle);
writeFileSync(join(ROOT, 'index.html'), html);
console.log(`index.html: ${(html.length / 1024).toFixed(0)} kB, ${MODULES.length} modules, ${exported.size} shared names`);
