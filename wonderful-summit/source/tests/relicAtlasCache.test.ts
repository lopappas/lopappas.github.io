import test from 'node:test';
import assert from 'node:assert/strict';
import {RELIC_ATLAS_URL,RELIC_ATLAS_COLUMNS,RELIC_ATLAS_ROWS,RELIC_ATLAS_CELL_SIZE} from '../src/relicAtlasManifest.ts';
import {readFileSync} from 'node:fs';

// Simulate two documents sharing a dedicated Cache Storage store. Unlike the
// HTTP cache, this test keeps the artwork available even with no-store headers.
test('relic atlas preload is deferred, deduplicated within a document, cached across visits, and replaces old artwork',async()=>{
 const original=new Map<string,PropertyDescriptor|undefined>();
 const replace=(key:string,value:unknown)=>{if(!original.has(key))original.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});};
 const base='https://example.test/wonderful-summit/';
 const url=new URL(RELIC_ATLAS_URL,base).href,old=new URL('./relics/atlas-old.webp',base).href;
 const bytes=readFileSync(new URL('../web/public/'+RELIC_ATLAS_URL.slice(2),import.meta.url));
 const records=new Map<string,Response>([[old,new Response('old')]]),imgURLs:string[]=[],cssValues:string[]=[];
 const cache={match:async(key:string)=>records.get(key)?.clone(),put:async(key:string,response:Response)=>{records.set(key,response.clone());},keys:async()=>[...records.keys()].map(url=>new Request(url)),delete:async(key:string|Request)=>records.delete(typeof key==='string'?key:key.url)};
 let fetches=0,decodes=0;
 let idle:(()=>void)|undefined,idleCalls=0;
 class FakeImage{
  decoding='';fetchPriority='';naturalWidth=RELIC_ATLAS_COLUMNS*RELIC_ATLAS_CELL_SIZE;naturalHeight=RELIC_ATLAS_ROWS*RELIC_ATLAS_CELL_SIZE;
  onload?:()=>void;onerror?:()=>void;
  set src(value:string){imgURLs.push(value);queueMicrotask(()=>this.onload?.());}
  async decode(){decodes++;}
 }
 try{
  replace('document',{baseURI:base,documentElement:{style:{setProperty:(name:string,value:string)=>{assert.equal(name,'--creator-relic-atlas');cssValues.push(value);}}}});
  replace('window',{caches:{open:async(name:string)=>{assert.equal(name,'wonderful-summit-relic-art-v1');return cache;}},requestIdleCallback:(fn:()=>void)=>{idle=fn;idleCalls++;}});
  replace('Image',FakeImage);
  replace('fetch',async (input:string)=>{assert.equal(input,url);fetches++;return new Response(bytes,{headers:{'Content-Type':'image/webp','Cache-Control':'no-store'}});});
  const first=await import('../src/relicAtlas.ts?cold-visit');
  first.scheduleRelicAtlasPreload();first.scheduleRelicAtlasPreload();
  assert.equal(idleCalls,1);assert.equal(fetches,0);assert.ok(idle);idle!();
  const pending=first.preloadRelicAtlas();assert.equal(first.preloadRelicAtlas(),pending);
  await pending;
  assert.equal(fetches,1);assert.equal(decodes,1);assert.deepEqual([...records.keys()],[url]);assert.match(cssValues[0],/blob:/);
  assert.deepEqual(Buffer.from(await records.get(url)!.clone().arrayBuffer()),bytes);
  const second=await import('../src/relicAtlas.ts?warm-visit');
  await second.preloadRelicAtlas();
  assert.equal(fetches,1);assert.equal(decodes,2);assert.match(cssValues[1],/blob:/);
  // In private or storage-limited contexts the same fingerprinted URL is
  // preloaded by the browser, rather than an exception preventing the icon.
  replace('window',{get caches(){throw Error('Storage disabled');}});
  const fallback=await import('../src/relicAtlas.ts?storage-disabled');
  await fallback.preloadRelicAtlas();
  assert.equal(imgURLs.at(-1),url);assert.equal(decodes,3);
  assert.equal(fetches,1);
 }finally{
  for(const url of imgURLs.filter(url=>url.startsWith('blob:')))URL.revokeObjectURL(url);
  for(const [key,descriptor] of original)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);
 }
});
