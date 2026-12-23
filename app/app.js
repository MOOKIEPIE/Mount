import { categories, features } from './features.js';
import { icon, tile } from './icons.js';
import { destination, launch } from './links.js';

const $ = id => document.getElementById(id);
const catalog = new Map(features.map(f=>[f.id,f]));
const featured = ['zip','reaction','aim','image-resizer','edpi','cps','clip','crosshair','frames','teams','todo','word-counter'];
const defaults = {theme:'dark',favorites:['calculator','notes','pomodoro','json-format','percentage'],recent:[],notes:'',todos:[],layout:'grid',motion:false};
const storage = 'mount.workspace.v1';
const pageSize=12;
let page='Overview', filter='All', offset=0, results=[], dispose, pending=0;
function clean(data){
  const valid = (items,fallback)=>Array.isArray(items)?[...new Set(items.filter(id=>catalog.has(id)))]:[...fallback];
  return {
    favorites:valid(data.favorites,defaults.favorites), recent:valid(data.recent,[]).slice(0,24),
    theme:data.theme==='light'?'light':'dark', layout:data.layout==='list'?'list':'grid', motion:!!data.motion,
    notes:typeof data.notes==='string'?data.notes:'',
    todos:Array.isArray(data.todos)?data.todos.filter(t=>typeof t?.text==='string').map(t=>({text:t.text,done:!!t.done})):[]
  };
}
let state;
try{state=clean(JSON.parse(localStorage.getItem(storage)||'{}'))}catch{state=clean({})}
function saveState(){
  try{localStorage.setItem(storage,JSON.stringify(state))}
  catch{toast('Unable to save. Export a backup in Settings.','error')}
}
function toast(message,type='success'){
  const box=document.createElement('div');
  box.className='toast '+type;box.textContent=message;
  $('toasts').append(box);
  setTimeout(()=>box.remove(),4500);
}
function downloadBlob(blob,name){
  const url=URL.createObjectURL(blob), link=document.createElement('a');
  link.href=url;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}
async function openExternal(url){
  try{await launch(url)}
  catch{
    const field=document.createElement('input');
    field.readOnly=true;field.value=url;
    field.setAttribute('aria-label','Web address');
    const message=document.createElement('p');
    message.textContent='Could not start your browser. Copy the address below to open it manually.';
    const fallback=document.createElement('div');
    fallback.className='result-box';fallback.append(message,field);
    if(dialog.open){
      $('modalBody').querySelector('.linkFallback')?.remove();
      fallback.classList.add('linkFallback');
      $('modalBody').append(fallback);
    }else{
      $('title').textContent='Open in your browser';$('category').textContent='Web shortcut';
      $('modalIcon').innerHTML=icon('globe',28);$('modalBody').replaceChildren(fallback);
      dialog.showModal();
    }
    field.select();
  }
}
function nav(name,n=''){
  return `<button class="nav" data-page="${name}">${icon(name)}${name}<small>${n}</small></button>`;
}
$('workspace').innerHTML=['Overview','All tools','Favorites','Recent'].map(n=>nav(n)).join('');
$('categories').innerHTML=categories.map(({name})=>nav(name,features.filter(f=>f.category===name).length)).join('');
$('bottom').innerHTML=nav('Settings','v1.1');
$('close').innerHTML=icon('close');
$('lens').innerHTML=icon('search');
$('menu').innerHTML=icon('list');
$('heroButton').innerHTML=icon('video',18)+'Open replay';
$('seeFav').innerHTML+=' '+icon('next',16);
$('layout').innerHTML=`<button data-layout="grid" aria-label="Grid view">${icon('Overview',17)}</button><button data-layout="list" aria-label="List view">${icon('list',18)}</button>`;
$('about').textContent=`${features.length} tools across ${categories.length} categories. Web shortcuts open in your default browser.`;
function theme(){
  document.body.classList.toggle('light',state.theme==='light');
  document.body.classList.toggle('quiet',state.motion);
  $('theme').innerHTML=icon(state.theme==='light'?'moon':'sun');
  $('motion').checked=state.motion;
}
function quick(){
  $('pinned').hidden=!state.favorites.length;
  $('quick').innerHTML=state.favorites.slice(0,5).map(id=>{
    const f=catalog.get(id);
    return `<button class="quick" data-open="${id}" title="${f.kind==='search'?destination(id):f.title}">${tile(f)}<span>${f.title}</span>${f.kind==='search'?icon('out',14):''}</button>`;
  }).join('');
}
const rank = f=>featured.includes(f.id)?featured.indexOf(f.id):f.kind==='search'?100:50;
function selectTools(q){
  let list=features.slice();
  if(q){
    const terms=q.toLowerCase().split(/\s+/);
    list=list.filter(f=>{
      const hay=[f.title,f.desc,f.category,f.id,f.kind==='search'?destination(f.id):'',f.id==='clip'?'clip 30s medal recording gameplay':''].join(' ').toLowerCase();
      return terms.every(term=>hay.includes(term));
    }).sort((a,b)=>Number(b.title.toLowerCase().startsWith(q))-Number(a.title.toLowerCase().startsWith(q)));
  }else if(page==='Favorites'||page==='Recent'){
    list=state[page.toLowerCase()].map(id=>catalog.get(id));
  }else if(page==='Overview'||page==='All tools'){
    list.sort((a,b)=>rank(a)-rank(b));
  }else list=list.filter(f=>f.category===page);
  if(filter!=='All')list=list.filter(f=>(f.kind==='search')===(filter==='Web'));
  if($('sort').value==='az')list.sort((a,b)=>a.title.localeCompare(b.title));
  if($('sort').value==='new')list.sort((a,b)=>features.indexOf(a)-features.indexOf(b));
  return list;
}
function card(f,i){
  const web=f.kind==='search',fav=state.favorites.includes(f.id);
  const site=web?new URL(destination(f.id)).hostname.replace(/^www\./,''):'';
  const tag=web?site:f.category;
  return `<article class="card" style="--delay:${i*18}ms">
    <button data-open="${f.id}" class="launch" title="${web?destination(f.id):f.title}">
      ${tile(f)}<span class="copy"><strong>${f.title}${web?icon('out',15):''}</strong><span class="summary">${f.desc}</span></span>
      <span class="tag">${web?icon('globe',14):icon(f.category,15)}${tag}</span>
    </button>
    <button class="star" aria-pressed="${fav}" data-fav="${f.id}" aria-label="Favorite ${f.title}" title="${fav?'Remove from':'Add to'} favorites">${icon('Favorites',18)}</button>
  </article>`;
}
function render(){
  const q=$('search').value.trim().toLowerCase();
  const home=!q&&page==='Overview', settings=!q&&page==='Settings';
  $('heading').textContent=q?'Search':page;
  $('dashboard').hidden=!home;$('catalog').hidden=settings;$('settings').hidden=!settings;
  document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',!q&&b.dataset.page===page));
  if(settings)return;
  if(home)quick();
  $('label').textContent=q?'Results':home?'Explore tools':page==='Recent'?'Recently used':page;
  document.querySelectorAll('[data-filter],[data-layout]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===filter||b.dataset.layout===state.layout));
  results=selectTools(q);
  if(offset>=results.length)offset=Math.max(0,(Math.ceil(results.length/pageSize)-1)*pageSize);
  $('count').textContent=results.length;
  $('grid').className=state.layout;
  $('grid').innerHTML=results.slice(offset,offset+pageSize).map(card).join('')||
    `<div class="empty">${q||filter!=='All'?'No matching tools.':page==='Recent'?'Open a tool to see it here.':'Star a tool to pin it to Quick access.'}<button data-page="All tools">Browse all tools</button></div>`;
  $('pages').innerHTML=results.length<=pageSize?'':`<button data-step="-1" ${!offset?'disabled':''}>Previous</button>${1+offset/pageSize} / ${Math.ceil(results.length/pageSize)}<button data-step="1" ${offset+pageSize>=results.length?'disabled':''}>Next</button>`;
}
function go(name){
  page=name;$('search').value='';$('sort').value='default';filter='All';offset=0;
  menu(false);render();window.scrollTo(0,0);
}
function menu(open){$('sidebar').classList.toggle('show',open);$('scrim').hidden=!open}
const dialog=$('modalBackdrop');
function close(){
  ++pending;
  dispose?.();dispose=null;
  dialog.close();
  document.body.append($('toasts'));
  $('modalBody').replaceChildren();
  if(page==='Recent')render();
}
async function openTool(id){
  const f=catalog.get(id);
  if(!f)return;
  state.recent=[id,...state.recent.filter(x=>x!==id)].slice(0,24);saveState();
  if(f.kind==='search'&&!['web-search','quick-answers'].includes(id)){
    if(page==='Recent')render();
    return openExternal(destination(id));
  }
  const ticket=++pending;
  $('title').textContent=f.title;$('category').textContent=f.category;$('modalIcon').innerHTML=tile(f);
  const root=document.createElement('div');
  $('modalBody').replaceChildren(root);
  dialog.append($('toasts'));dialog.showModal();
  try{
    const mod=await (f.kind==='game'?import('./gaming.js'):import('./tools.js'));
    if(ticket!==pending)return;
    dispose=mod.mountTool(f,{root,state,saveState,toast,downloadBlob,openExternal,icon});
    root.querySelector('input:not([type=checkbox]):not([type=file]):not([type=color]),textarea')?.focus({preventScroll:true});
  }catch(err){root.textContent='Unable to load this tool. '+err.message;console.error(err)}
}
dialog.oncancel=e=>{e.preventDefault();close()};
dialog.onclick=e=>{if(e.target===dialog)close()};
$('close').onclick=close;
$('menu').onclick=()=>menu(true);$('scrim').onclick=()=>menu(false);
$('search').oninput=()=>{offset=0;filter='All';$('sort').value='default';render();window.scrollTo(0,0)};
$('search').onkeydown=e=>{
  if(e.key==='Enter'&&results.length)openTool(results[0].id);
  if(e.key==='Escape'){e.preventDefault();$('search').value='';$('search').oninput();$('search').blur()}
};
$('sort').onchange=()=>{offset=0;render()};
document.addEventListener('keydown',e=>{
  if(dialog.open)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('search').focus();$('search').select()}
  if(e.key==='Escape')menu(false);
});
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  const d=button.dataset;
  if(d.page)go(d.page);
  if(d.open)openTool(d.open);
  if(d.filter){filter=d.filter;offset=0;render()}
  if(d.step){offset+=Number(d.step)*pageSize;render();$('catalog').scrollIntoView({block:'start'})}
  if(d.layout){state.layout=d.layout;saveState();render()}
  if(d.fav){
    const add=!state.favorites.includes(d.fav);
    state.favorites=add?[...state.favorites,d.fav]:state.favorites.filter(id=>id!==d.fav);
    saveState();
    if(page==='Favorites')render();
    else{quick();button.setAttribute('aria-pressed',add);button.title=(add?'Remove from':'Add to')+' favorites'}
    toast(add?'Added to favorites':'Removed from favorites');
  }
});
$('theme').onclick=$('mode').onclick=()=>{state.theme=state.theme==='dark'?'light':'dark';saveState();theme()};
$('motion').onchange=e=>{state.motion=e.target.checked;saveState();theme()};
$('export').onclick=()=>downloadBlob(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),'mount-backup.json');
$('import').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    if(file.size>10000000)throw Error();
    const data=JSON.parse(await file.text());
    if(!Array.isArray(data.favorites)||!Array.isArray(data.todos)||typeof data.notes!=='string')throw Error();
    if(!confirm('Replace this workspace with the selected backup?'))return;
    state=clean(data);saveState();theme();render();toast('Backup imported');
  }catch{toast('Choose a valid Mount backup under 10 MB.','error')}
};
$('reset').onclick=()=>{if(confirm('Permanently clear your notes, tasks, favorites and settings?')){state=clean({});saveState();theme();go('Overview')}};
theme();render();

// Avoid repeatedly trimming and restoring memory during quick task switches.
// Capture needs a steady frame cadence even when the game has focus.
if(window.__TAURI__){
  let timer,low=false;
  function memoryMode(next){
    if(next===low)return;
    low=next;
    window.__TAURI__.core.invoke('memory_mode',{low}).catch(()=>{});
  }
  function schedule(){
    clearTimeout(timer);
    if(!$('recording').hidden||(!document.hidden&&document.hasFocus()))memoryMode(false);
    else timer=setTimeout(()=>memoryMode(true),5000);
  }
  window.addEventListener('focus',schedule);
  window.addEventListener('blur',schedule);
  document.addEventListener('visibilitychange',schedule);
  new MutationObserver(schedule).observe($('recording'),{attributes:true,attributeFilter:['hidden']});
  schedule();
}
