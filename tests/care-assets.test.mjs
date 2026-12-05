import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {services} from '../lib/care.mjs';
const root=new URL('../public/images/care/',import.meta.url);
test('local illustrations retained and WebP asset variants validated when present',()=>{
 const ids=['family',...services.map(x=>x.id)];
 let files=0;
 for(const id of ids){
  assert.ok(existsSync(new URL(id+'.svg',root)),'Missing fallback '+id);
  const sizes=id==='family'?[640,1200]:[480,960];
  const paths=sizes.map(w=>new URL(id+'-'+w+'.webp',root));
  const present=paths.map(p=>existsSync(p));
  assert.equal(present[0],present[1],'Missing responsive variant '+id);
  for(let i=0;i<paths.length;i++)if(present[i]){
   const data=readFileSync(paths[i]);
   assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
   assert.ok(data.length<=(i===0?50_000:150_000),'Image exceeds byte budget '+id);
   files++;
  }
 }
 assert.ok(files===0||files===12,'Upload all six photo pairs together');
});
