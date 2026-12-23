import { ReplayBuffer,webm } from './webm.js';

let session=null,starting=false,saving=false,notice='',lastPath='',paint=()=>{};
const bridge=window.__TAURI__;
function update(){
  document.getElementById('recording').hidden=!session;
  paint();
}
function stop(s=session){
  if(!s || session!==s)return;
  session=null;
  s.stream.getTracks().forEach(t=>t.stop());
  s.reader?.cancel().catch(()=>{});
  if(s.encoder && s.encoder.state!=='closed')s.encoder.close();
  s.buffer.reset();
  s.unlisten?.();
  if(s.shortcut)bridge.core.invoke('replay_shortcut',{enable:false}).catch(()=>{});
  notice='Replay stopped. Unsaved video was cleared.';
  update();
}
window.addEventListener('pagehide',()=>stop());

async function save(ctx){
  if(saving||!session)return;
  saving=true;
  const s=session;
  try{
    const file=webm(s.buffer.snapshot(),s.width,s.height);
    update();
    if(bridge){
      lastPath=await bridge.core.invoke('save_replay',await file.arrayBuffer());
      ctx.toast('Clip saved in Videos / Mount');
    }else{
      ctx.downloadBlob(file,'Mount-'+Date.now()+'.webm');
      lastPath='Clip sent to downloads.';
    }
  }catch(error){ctx.toast(String(error),'error')}
  finally{saving=false;update()}
}
async function pump(s,track,fail){
  try{
    let lastKey=-Infinity;
    while(session===s){
      const {done,value:frame}=await s.reader.read();
      if(done){stop(s);break}
      try{
        if(session!==s)break;
        if(s.encoder.encodeQueueSize>=2)continue;
        const keyFrame=frame.timestamp-lastKey>=990000;
        if(keyFrame)lastKey=frame.timestamp;
        s.encoder.encode(frame,{keyFrame});
      }finally{frame.close()}
    }
  }catch(err){if(session===s)fail(err)}
  finally{track.stop()}
}
async function start(ctx){
  if(session||starting)return;
  starting=true;notice='Choose a game window or screen.';update();
  let s;
  function fail(err){
    if(s&&session!==s)return;
    stop(s);
    notice=err.name==='NotAllowedError'||err.name==='AbortError'?'Screen sharing was canceled or denied.':
      'Capture unavailable. '+(err.message||err);
    ctx.toast(notice,'error');update();
  }
  try{
    const stream=await navigator.mediaDevices.getDisplayMedia({
      video:{width:{ideal:1280,max:1280},height:{ideal:720,max:720},frameRate:{ideal:24,max:24}},audio:false
    });
    if(!ctx.root.isConnected){stream.getTracks().forEach(t=>t.stop());return}
    session=s={stream,buffer:new ReplayBuffer()};update();
    const track=stream.getVideoTracks()[0];
    track.onended=()=>stop(s);
    const settings=track.getSettings();
    const scale=Math.min(1,1280/(settings.width||1280),720/(settings.height||720));
    s.width=Math.max(2,2*Math.floor(scale*(settings.width||1280)/2));
    s.height=Math.max(2,2*Math.floor(scale*(settings.height||720)/2));
    s.reader=new MediaStreamTrackProcessor({track,maxBufferSize:1}).readable.getReader();
    s.encoder=new VideoEncoder({
      output(chunk){
        if(session!==s)return;
        const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);
        s.buffer.push({ms:Math.round(chunk.timestamp/1000),key:chunk.type==='key',data});
      },error:fail
    });
    s.encoder.configure({codec:'vp8',width:s.width,height:s.height,framerate:24,
      bitrate:2200000,latencyMode:'realtime'});
    notice='Use Save clip here to keep your replay.';
    pump(s,track,fail);
    if(bridge){
      try{
        const unlisten=await bridge.event.listen('save-clip',()=>{if(session===s)save(ctx)});
        if(session!==s){unlisten();return}
        s.unlisten=unlisten;
        await bridge.core.invoke('replay_shortcut',{enable:true});
        if(session!==s){await bridge.core.invoke('replay_shortcut',{enable:false});return}
        s.shortcut=true;
        notice='Press Ctrl + Shift + F8 in game to save a clip.';
      }catch{if(session===s)notice='Shortcut unavailable. Use Save clip here.'}
    }
  }catch(error){fail(error)}
  finally{starting=false;update()}
}
export function replay(ctx){
  const {root}=ctx;
  const supported=!!(navigator.mediaDevices?.getDisplayMedia && window.VideoEncoder && window.MediaStreamTrackProcessor);
  root.innerHTML=`<p>Choose a window or screen to buffer up to 30 seconds of video locally. No audio. Saving keeps replay on.</p>
    <div class="timer-face"><div class="timer-value" id="elapsed"></div><div id="captureState"></div><progress max="30" value="0"></progress></div>
    <div class="tool-actions"><button id="start" class="action-button">Start replay</button><button id="save" class="action-button">Save clip</button><button id="stop" class="secondary-button">Stop & clear</button></div>
    <p id="notice" class="tool-note"></p><p class="tool-note">Closing this panel keeps capture running. Click Replay on in the header to return. Stop clears unsaved video.</p>
    <p id="path" class="tool-note" style="overflow-wrap:anywhere"></p>
    <p class="tool-note">If capture is unavailable, enable “Record what happened” in Windows Settings → Gaming → Captures. Press Win + Alt + G in a supported game to use Game Bar.</p>`;
  const el=id=>root.querySelector('#'+id);
  el('start').onclick=()=>start(ctx);
  el('save').onclick=()=>save(ctx);
  el('stop').onclick=()=>stop();
  let clock;
  function tick(){
    const seconds=(session?.buffer.duration||0)/1000;
    el('elapsed').textContent=seconds.toFixed(1)+' s';
    root.querySelector('progress').value=seconds;
    el('save').disabled=!seconds||saving;
  }
  paint=()=>{
    el('captureState').textContent=session?'Recording  ·  WebM  ·  Up to 720p':'Replay off';
    el('start').hidden=!!session;el('start').disabled=!supported||starting;
    el('save').hidden=el('stop').hidden=!session;
    el('notice').textContent=supported?notice:'This runtime does not support screen capture. Try Game Bar below.';
    el('path').textContent=lastPath;
    clearInterval(clock);tick();
    if(session)clock=setInterval(tick,500);
  };
  update();
  return ()=>{clearInterval(clock);paint=()=>{}};
}
