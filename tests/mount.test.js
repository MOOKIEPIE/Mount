import test from 'node:test';
import assert from 'node:assert/strict';
import {features} from '../app/features.js';
import {destination,launch} from '../app/links.js';
import {ReplayBuffer,webm} from '../app/webm.js';

test('all web tools send their exact HTTPS URL to the desktop bridge',async()=>{
  const hits=[];
  const host={__TAURI__:{core:{invoke:(cmd,payload)=>hits.push([cmd,payload])}}};
  for(const f of features.filter(f=>f.kind==='search')){
    const url=destination(f.id);
    assert.equal(new URL(url).protocol,'https:');
    await launch(url,host);
    assert.deepEqual(hits.at(-1),['open_url',{url}]);
  }
  assert.equal(hits.length,83);
  assert.equal(destination('youtube'),'https://www.youtube.com/');
  assert.equal(destination('help-center'),'https://github.com/MOOKIEPIE/Mount#readme');
  assert.equal(new URL(destination('web-search','A & B/#')).searchParams.get('q'),'A & B/#');
  assert.throws(()=>destination('unknown'));
  for(const url of ['file:///C:/Documents','javascript:alert(1)','http://localhost','https://user@localhost','C:\\Documents']){
    await assert.rejects(launch(url,host));
  }
  assert.equal(hits.length,83);
});
test('replay keeps the most recent 30 seconds and releases all bytes on reset',async()=>{
  const r=new ReplayBuffer();
  for(let i=0;i<864;i++)r.push({key:i%24===0,ms:Math.round(i*1000/24),data:new Uint8Array(10)});
  const frames=r.snapshot();
  assert.equal(frames.length,720);assert.equal(frames[0].ms,6000);
  assert.ok(frames[0].key);assert.equal(r.duration,30000);
  const blob=webm(frames,320,180);
  assert.equal(blob.type,'video/webm');
  assert.equal(Buffer.from(await blob.slice(0,4).arrayBuffer()).toString('hex'),'1a45dfa3');
  r.reset();assert.equal(r.bytes,0);assert.throws(()=>r.snapshot());
});
test('byte cap evicts complete groups and discards oversized frames',()=>{
  const r=new ReplayBuffer(50);
  for(let i=0;i<100;i++){
    r.push({key:i%3===0,ms:i*40,data:new Uint8Array(10)});
    assert.ok(r.bytes<=50);
    assert.ok(r.snapshot()[0].key);
  }
  r.push({key:true,ms:4200,data:new Uint8Array(100)});
  assert.equal(r.bytes,0);
});
