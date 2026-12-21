// Rebuild the self-hosted, single-threaded Godot runtime for the static Site.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {locations,homes,shops,caps,lanterns} from '../dist/locations.js';
const root = fileURLToPath(new URL('..', import.meta.url));
process.chdir(root);
const exe=process.env.GODOT || 'godot';
mkdirSync('.build',{recursive:true});
mkdirSync('dist/runtime',{recursive:true});
function run(...args) {
  const result=spawnSync(exe,['--headless','--path','godot','--log-file',path.resolve('.build/engine.log'),...args],{encoding:'utf8',maxBuffer:16e6});
  const msg=[result.stdout,result.stderr].join('\n').replace(/\x1b\[[\d;]*m/g,'');
  // This offline build does not use TLS, and some sandboxed Windows hosts
  // do not expose the optional system trust store to the editor.
  const errors=msg.split('\n').filter(line=>line.includes('ERROR:') && !line.includes('Failed to read the root certificate store.'));
  if(result.error) throw result.error;
  if(result.status!==0 || errors.length || /Parse Error/.test(msg)){
    console.error(msg.split("\n").filter(l=>!l.includes("% ]")).join("\n").slice(-4600));throw Error('Godot failed '+args.join(' '));
  }
  console.log(msg.split('\n').filter(v=>/Godot Engine|ENVY/.test(v)).join('\n'));
}
writeFileSync('godot/layout.json',JSON.stringify({locations,homes,shops,caps,lanterns},null,2)+'\n');
if (!process.argv.includes('--quick') || !existsSync('godot/.godot/imported')) run('--import');
if (!process.argv.includes('--quick') || !existsSync('godot/valley.scn'))run('--script','res://bake.gd');
run('--quit-after','3');
run('--export-release','Web',path.resolve('.build/envy.html'));
// Adapt the preloader and the single-threaded frame callback. Compressed assets stay below
// the host's per-file limit, independent of server Content-Encoding support.
const js=readFileSync('.build/envy.js','utf8');
const marker='return fetch(file).then(function (response) {';
if (js.split(marker).length!==2) throw Error('Review the Godot preloader for this template version');
const hook = `return (async () => {
      if(!/\\.(wasm|pck)$/.test(file))return fetch(file);
      const source=await fetch(file+'.bin');
      if(!source.ok)return source;
      const stream=source.body.pipeThrough(new DecompressionStream('gzip'));
      return new Response(stream,{headers:{'Content-Type':file.endsWith('.wasm')?'application/wasm':'application/octet-stream'}});
    })().then(function (response) {`;
const tick='if(globalThis.requestAnimationFrame){requestAnimationFrame(func)}';
if(js.split(tick).length!==2)throw Error('Review the Godot frame callback for this template version');
const runner='if(globalThis.EnvyBridge?.frame){globalThis.EnvyBridge.frame(func)}else '+tick;
const sizes={};
for (const ext of ['wasm','pck']) {
  const file = 'envy.'+ext;
  const bin = readFileSync('.build/'+file);
  const zipped = gzipSync(bin,{level:8});
  if(zipped.length>24*1024**2) throw Error('Payload too large: '+file);
  writeFileSync('dist/runtime/'+file+'.bin',zipped);
  sizes['runtime/'+file]=bin.length;
  console.log(file,bin.length,'->',zipped.length);
}
for (const name of ['envy.audio.worklet.js','envy.audio.position.worklet.js'])copyFileSync('.build/'+name,'dist/runtime/'+name);
writeFileSync('dist/runtime/envy.js',js.replace(marker,hook).replace(tick,runner));
writeFileSync('dist/runtime/sizes.js','export default '+JSON.stringify(sizes)+';\n');
