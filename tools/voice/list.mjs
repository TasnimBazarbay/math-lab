// Writes voice/list.js, the list of all recordings with their length in seconds: node tools/voice/list.mjs
// It also tells which texts have no recording yet and which recordings are not used any more.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url), dir = new URL('voice/', root);
const texts = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('texts.mjs', import.meta.url))], { maxBuffer: 1e8 })), used = new Set(texts.map((t) => t.name));
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.mp3')).sort();
const lines = files.map((f) => `  ['${f.slice(0, -4)}', ${(fs.statSync(new URL(f, dir)).size / 6000).toFixed(1)}],`); // 48 kbit a second is 6000 bytes
fs.writeFileSync(new URL('list.js', dir), `// Made by tools/voice/list.mjs: the name of a recording and its length in seconds.\nexport const RECORDED = new Map([\n${lines.join('\n')}\n]);\n`);
const have = new Set(files.map((f) => f.slice(0, -4))), missing = texts.filter((t) => !have.has(t.name)), old = files.filter((f) => !used.has(f.slice(0, -4)));
console.log(`${files.length} recordings, texts without a recording: ${missing.length}, recordings without a text: ${old.length}`);
missing.slice(0, 10).forEach((t) => console.log(`  no recording: ${t.from}: ${t.text}`));
old.forEach((f) => console.log(`  not used: voice/${f}`));
