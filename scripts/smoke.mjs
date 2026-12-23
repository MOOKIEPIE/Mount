import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {features} from '../app/features.js';
import {destination} from '../app/links.js';
const server=spawn(process.execPath,['scripts/dev-server.mjs']);
let browser;
try {
  await once(server.stdout,'data');
  browser=await chromium.launch({channel:'msedge'});
  const page=await browser.newPage({viewport:{width:1440,height:950},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
  await page.addInitScript(()=>{
    window.links=[];
    window.__TAURI__={event:{listen:async(name,handler)=>{
      if(name==='save-clip')window.hotkey=handler;
      return ()=>{window.hotkey=null};
    }},core:{invoke:async(cmd,payload)=>{
      if(cmd==='open_url'){
        if(window.blockLaunch)throw Error("No browser configured");
        window.links.push(payload.url);
      }
      if(cmd==='save_replay'){window.clip=payload;return 'Videos/Mount/test.webm'}
      if(cmd==='compress_files')return [4096,1024,'Mount.zip'];
    }}};
  });
  await page.goto('http://127.0.0.1:1420');
  await page.waitForSelector('.card');
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:'overview.png'});
  const client=await page.context().newCDPSession(page);
  await client.send('HeapProfiler.collectGarbage');
  console.log('Overview DOM elements',await page.locator('*').count(),'JS heap',await client.send('Runtime.getHeapUsage'));
  for(const width of [1440,1100,860,390]){
    await page.setViewportSize({width,height:860});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Overflow at '+width);
  }
  await page.setViewportSize({width:1440,height:950});
  const click=selector=>page.locator(selector).first().click({timeout:5000});
  const search=async(id)=>{
    await page.fill('#search',id);
    await click('#grid [data-open="'+id+'"]');
  };
  for(const f of features){
    console.log('Checking',f.id);
    await search(f.id);
    if(f.kind==='search'&&!['web-search','quick-answers'].includes(f.id)){
      assert.equal(await page.evaluate(()=>window.links.at(-1)),destination(f.id));continue;
    }
    await page.waitForFunction(()=>document.querySelector('#modalBody>div')?.childElementCount>0,null,{timeout:4000});
    assert.equal(await page.textContent('#title'),f.title);
    if(f.id==='calculator'){await click('#calculate');assert.equal(await page.textContent('#resultValue'),'48')}
    if(f.id==='notes')await page.fill('#notesInput','Saved workspace');
    if(f.id==='zip'){await click('#run');assert.match(await page.textContent('#output'),/Mount.zip/)}
    if(f.id==='edpi')assert.match(await page.textContent('#output'),/0.75/);
    if(f.id==='frames'){await page.fill('#fps','100');assert.equal(await page.inputValue('#ms'),'10')}
    if(f.id==='teams'){await page.fill('#players','One\nTwo\nThree');await click('#run');assert.match(await page.textContent('#output'),/Team 2/)}
    if(f.id==='reaction'){await click('.zone');await click('.zone');assert.match(await page.textContent('#modalBody'),/Too early/)}
    if(f.id==='aim'){await click('.zone');await click('.dot');assert.match(await page.textContent('#modalBody'),/1 hit/)}
    if(f.id==='cps'){await click('.zone');await click('.zone');assert.match(await page.textContent('#modalBody'),/1 click/)}
    if(f.id==='clip')assert.equal(await page.isVisible('#recording'),false);
    if(f.id==='json-format'){await click('#minifyJson');await click('#formatJson');assert.match(await page.inputValue('#jsonInput'),/\n  "/)}
    if(f.id==='web-search'){await page.fill('#webQuery','a & b');await click('#searchGoogle');assert.equal(new URL(await page.evaluate(()=>window.links.at(-1))).searchParams.get('q'),'a & b')}
    await page.keyboard.press('Escape');
    assert.equal(await page.isVisible('dialog'),false);
  }
  await page.evaluate(()=>{window.blockLaunch=true});
  await search('maps');
  assert.equal(await page.inputValue('[aria-label="Web address"]'),destination('maps'));
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{window.blockLaunch=false});
  // Feed the real Edge encoder a deterministic local canvas instead of a desktop.
  await page.evaluate(()=>{
    const surface=document.createElement('canvas');
    surface.width=320;surface.height=180;
    const ctx=surface.getContext('2d');
    let i=0;
    navigator.mediaDevices.getDisplayMedia=async()=>{
      window.fakeStream=surface.captureStream(24);
      window.paintTimer=setInterval(()=>{ctx.fillStyle='hsl('+(++i%360)+' 60% 50%)';ctx.fillRect(0,0,320,180)},42);
      return window.fakeStream;
    };
  });
  await search('clip');await click('#start');
  await page.waitForSelector('#recording:not([hidden])',{state:'attached',timeout:6000});
  await page.keyboard.press('Escape');
  await click('#recording');
  await click('#save');
  await page.waitForFunction(()=>window.clip?.byteLength>100,null,{timeout:5000});
  await page.evaluate(()=>{window.clip=null;window.hotkey()});
  await page.waitForFunction(()=>window.clip?.byteLength>100,null,{timeout:5000});
  await click('#stop');
  assert.equal(await page.evaluate(()=>window.hotkey),null);
  assert.equal(await page.evaluate(()=>{
    clearInterval(window.paintTimer);
    return window.fakeStream.getVideoTracks()[0].readyState;
  }),'ended');
  assert.ok(await page.evaluate(async()=>{
    const video=document.createElement('video');
    video.muted=true;
    video.src=URL.createObjectURL(new Blob([window.clip],{type:'video/webm'}));
    try {await video.play();return video.videoWidth===320&&video.videoHeight===180}
    finally {video.pause();URL.revokeObjectURL(video.src)}
  }));
  await page.keyboard.press('Escape');
  await click('[data-page="All tools"]');
  assert.equal(await page.locator('.card').count(),12);
  await click('[data-step="1"]');await click('[data-layout=list]');await click('#theme');
  await page.reload();await search('notes');
  assert.equal(await page.inputValue('#notesInput'),'Saved workspace');
  assert.equal(await page.locator('body.light').count(),1);
  assert.deepEqual(errors,[]);
  console.log('All',features.length,'tools checked.');
}finally{await browser?.close();server.kill()}
