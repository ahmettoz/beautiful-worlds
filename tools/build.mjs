import fs from 'fs';
let world=fs.readFileSync('src/world.js','utf8');
const chs=fs.readdirSync('src').filter(f=>/^ch.*\.js$/.test(f)).sort().map(f=>f.startsWith('ch0')?fs.readFileSync('src/'+f,'utf8'):`// ===== ${f} =====\n{\n`+fs.readFileSync('src/'+f,'utf8')+'\n}\n').join('\n');
world=world.replace('//__CHAPTERS__',chs);
const tpl=fs.readFileSync('src/page.html','utf8');
const mk=(three,addons)=>tpl.replace('__IMPORTMAP__',JSON.stringify({imports:{three,'three/addons/':addons}})).replace('__WORLD__',world.replace('export const DURATION','const DURATION').replace('export function createWorld','function createWorld'));
fs.writeFileSync('index.html',mk('https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js','https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/'));
fs.writeFileSync('render.html',mk('/node_modules/three/build/three.module.js','/node_modules/three/examples/jsm/'));
