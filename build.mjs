import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { build } from 'esbuild';

const read = file => readFileSync(file, 'utf8');
const config = JSON.parse(read('resources.json'));
const audio = JSON.parse(read('audio-map.json'));
const cache = new Map();

// Use local replacements first. Original game sounds stay inside the published packs.
function asset(name) {
  if (typeof name !== 'string') return name;
  if (!/^[a-zA-Z0-9_./-]+$/.test(name) || name.includes('..') || name.startsWith('/'))
    throw new Error('Invalid resource path: ' + name);
  const path = 'assets/' + name;
  if (existsSync(path)) return readFileSync(path).toString('base64');
  if (!Object.hasOwn(audio, name)) throw new Error('Missing resource: ' + path);
  const [pack, offset, length] = audio[name];
  if (!/^[a-f0-9]{20}$/.test(pack)) throw new Error('Invalid pack');
  if (!cache.has(pack)) cache.set(pack, gunzipSync(readFileSync('docs/assets/' + pack + '.bin')));
  return cache.get(pack).toString('base64', offset, offset + length);
}

function resolve(value) {
  if (Array.isArray(value)) return value.map(resolve);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolve(item)]));
  return asset(value);
}

const result = await build({
  entryPoints: ['src/game.js'],
  bundle: true,
  write: false,
  target: 'es2021',
  format: 'iife',
  define: { TEST_BUILD: 'false' },
  minify: true,
});
const resources = Object.entries(config)
  .map(([key, value]) => 'const ' + key + '=' + JSON.stringify(resolve(value)) + ';')
  .join('\n');
const js = result.outputFiles[0].text.replaceAll('</script>', '<\\/script>');
const html = read('index.html')
  .replace('<!-- STYLE -->', () => '<style>' + read('style.css') + '</style>')
  .replace('<!-- GAME -->', () => '<script>' + resources + js + '</script>');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/Water-Seven.html', html + '\n<!-- ' + read('CREDITS.md') + ' -->');
console.log('Open dist/Water-Seven.html');
