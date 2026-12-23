import { replay } from './replay.js';

export function sensitivity(dpi,value,next){
  if(![dpi,value,next].every(n=>Number.isFinite(n)&&n>0))throw Error('Enter positive numbers.');
  return {effective:dpi*value,adjusted:dpi*value/next};
}
export function shuffle(items){
  const array=items.slice();
  for(let i=array.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [array[i],array[j]]=[array[j],array[i]];
  }
  return array;
}
const input=(name,id,value,type='number')=>`<div class="field"><label for="${id}">${name}</label><input type="${type}" id="${id}" value="${value}" min="0" step="any"></div>`;
const button=label=>`<div class="actions"><button id="run" class="action-button">${label}</button></div>`;
function game(id,root){
  const aim=id==='aim',react=id==='reaction';
  const intro=aim?'Click each target as it appears. You have 15 seconds.':react?'Wait for green, then click as quickly as you can.':'Click as many times as you can in 5 seconds.';
  root.innerHTML=`<p>${intro}</p><button class="zone">Start round</button><p class="tool-note" role="status"></p>`;
  const zone=root.querySelector('.zone'),note=root.lastElementChild;
  let stage='ready',count=0,begin,timer,best;
  function finish(text,score){
    clearTimeout(timer);stage='ready';
    zone.className='zone';zone.textContent='Play again';
    if(score!==undefined)best=best===undefined?score:react?Math.min(best,score):Math.max(best,score);
    note.textContent=text+(best===undefined?'':'  ·  Best this session '+best);
  }
  function target(){
    const dot=document.createElement('span');dot.className='dot';
    dot.style.left=Math.random()*(zone.clientWidth-38)+'px';
    dot.style.top=Math.random()*(zone.clientHeight-38)+'px';
    zone.replaceChildren(dot);
  }
  function end(){
    if(aim)finish(count+' targets hit',count);
    else finish(count+' clicks  ·  '+(count/5).toFixed(1)+' CPS',count/5);
  }
  zone.onclick=e=>{
    const now=performance.now();
    if(stage==='ready'){
      count=0;begin=now;note.textContent='';
      if(react){
        stage='waiting';zone.classList.add('wait');zone.textContent='Wait for green…';
        timer=setTimeout(()=>{stage='green';zone.textContent='Click now!';zone.className='zone go';begin=performance.now()},1000+Math.random()*2800);
      }else{
        stage='running';
        if(aim)target();else zone.textContent='Click here';
        timer=setTimeout(end,aim?15000:5000);
      }
    }else if(stage==='waiting')finish('Too early. Wait for green.');
    else if(stage==='green'){
      const elapsed=Math.round(now-begin);
      finish(elapsed+' ms',elapsed);
    }else if(now-begin>=(aim?15000:5000))end();
    else if(aim){
      if(e.target.classList.contains('dot')){note.textContent=++count+(count===1?' hit':' hits');target()}
    }else zone.textContent=++count+(count===1?' click':' clicks');
  };
  return ()=>clearTimeout(timer);
}
let compressing=false;
export function mountTool(f,ctx){
  const {root,toast,downloadBlob}=ctx,id=f.id;
  const $=name=>root.querySelector('#'+name);
  const result=text=>{
    let output=$('output');
    if(!output){output=document.createElement('div');output.className='result-box';output.id='output';output.setAttribute('role','status');output.style.whiteSpace='pre-wrap';root.append(output)}
    output.textContent=text;
  };
  if(id==='clip')return replay(ctx);
  if(['aim','reaction','cps'].includes(id))return game(id,root);
  if(id==='zip'||id==='archive-tools'){
    root.innerHTML=`<p>Pick one or more files, then choose a new ZIP name. Mount streams the files to disk and keeps your originals. Already compressed files may stay the same size.</p>${button('Choose files & compress')}`;
    if(!window.__TAURI__){
      $('run').remove();result('Open Mount for Windows to create ZIP archives.');return;
    }
    $('run').onclick=async()=>{
      if(compressing)return result('A compression job is already running.');
      compressing=true;$('run').disabled=true;result('Waiting for files or compressing…');
      try{
        const out=await window.__TAURI__.core.invoke('compress_files');
        if(!out)return result('Canceled. No archive saved.');
        const [from,to,path]=out;
        const kb=n=>(n/1024).toLocaleString(undefined,{maximumFractionDigits:1})+' KB';
        result(`${kb(from)} → ${kb(to)}\n${path}`);toast('ZIP saved');
      }catch(err){result(String(err));toast('Could not save ZIP. '+String(err),'error')}
      finally{compressing=false;$('run').disabled=false}
    };
  }else if(id==='teams'){
    root.innerHTML=`<div class="field"><label for="players">Players · one per line</label><textarea id="players"></textarea></div>${input('Number of teams','number',2)}${button('Shuffle teams')}`;
    $('run').onclick=()=>{
      const names=shuffle($('players').value.split('\n').map(n=>n.trim()).filter(Boolean)),n=Number($('number').value);
      if(!Number.isInteger(n)||n<2||n>names.length)return result('Choose at least two teams and add at least one player per team.');
      const teams=Array.from({length:n},()=>[]);
      names.forEach((name,i)=>teams[i%n].push(name));
      result(teams.map((t,i)=>'Team '+(i+1)+'  ·  '+t.join(', ')).join('\n'));
    };
  }else if(id==='crosshair'){
    root.innerHTML=`<div class="form-grid">${input('Color','color','#66ffbd','color')}${input('Gap (px)','gap',6)}${input('Thickness (px)','weight',3)}</div><canvas width="128" height="128" id="reticle"></canvas>${button('Export PNG')}`;
    const canvas=$('reticle'),c=canvas.getContext('2d');
    const draw=()=>{
      const gap=Math.min(45,Math.max(0,Math.round(+$('gap').value)));
      const size=Math.min(16,Math.max(1,Math.round(+$('weight').value)));
      c.clearRect(0,0,128,128);c.fillStyle=$('color').value;
      const at=64-Math.floor(size/2);
      for(const pos of [64+gap,48-gap]){c.fillRect(pos,at,16,size);c.fillRect(at,pos,size,16)}
    };
    root.oninput=draw;draw();
    $('run').onclick=()=>canvas.toBlob(blob=>downloadBlob(blob,'Mount-crosshair.png'));
  }else if(id==='frames'){
    root.innerHTML=`<div class="form-grid">${input('Frames per second','fps',144)}${input('Frame time (ms)','ms',6.9444)}</div>`;
    for(const [a,b] of [['fps','ms'],['ms','fps']])$(a).oninput=()=>{$(b).value=+$(a).value>0?+(1000/$(a).value).toFixed(4):''};
  }else if(id==='edpi'){
    root.innerHTML=`<p>Use these values in the same game at the same field of view.</p><div class="form-grid" style="margin-top:16px">${input('Current DPI','dpi',800)}${input('Sensitivity','sens',1.5)}${input('New DPI','next',1600)}</div>`;
    root.oninput=()=>{
      try{
        const {effective,adjusted}=sensitivity(+$('dpi').value,+$('sens').value,+$('next').value);
        result(`${+effective.toFixed(3)} eDPI  ·  Set sensitivity to ${+adjusted.toFixed(5)}`);
      }catch(err){result(err.message)}
    };
    root.oninput();
  }
}
