import {validImage} from './model.js';
const library=new URL('../asset-library/',import.meta.url);
export function filterImages(entries,query,category){
 const terms=String(query).toLowerCase().trim().replace(/[_—-]+/g,' ').split(/\s+/).filter(Boolean);
 return entries.filter(e=>(!category||e.category===category)&&terms.every(t=>(e.name+' '+e.category+' '+e.kind+' '+e.role).toLowerCase().replace(/[_—-]+/g,' ').includes(t)));
}
export function makeImageLibrary(){
 const dialog=document.createElement('dialog');dialog.id='app-image-library';dialog.setAttribute('aria-labelledby','app-image-library-title');
 dialog.innerHTML=`<div class="image-library-title"><h2 id="app-image-library-title">Image Library</h2><button type="button" id="app-image-library-close" aria-label="Close image library">×</button></div>
 <p id="app-image-library-target"></p><p class="image-library-note">Choose a still image for your design. Selected PNGs are stored in your project. Artwork from Kenney (CC0).</p>
 <div class="image-library-controls"><input id="app-image-library-search" type="search" placeholder="Search images…" aria-label="Search images"><select id="app-image-library-category" aria-label="Image category"><option value="">All categories</option></select></div>
 <p id="app-image-library-count" aria-live="polite"></p><p id="app-image-library-status" role="status"></p><div id="app-image-library-grid"></div>`;
 document.body.append(dialog);
 const el=id=>dialog.querySelector('#app-image-library-'+id),search=el('search'),category=el('category'),grid=el('grid'),status=el('status'),count=el('count');
 let entries,catalogPromise,session=0,request,callback;
 function cancel(){session++;request?.abort();request=undefined;callback=undefined;}
 function close(){cancel();if(dialog.open)dialog.close();}
 function render(){
   const result=filterImages(entries||[],search.value,category.value);
   count.textContent=entries?result.length+' of '+entries.length+' images':'';
   grid.replaceChildren(...result.map(entry=>{
     const tile=document.createElement('button');tile.type='button';tile.disabled=!!request;tile.setAttribute('aria-label','Choose '+entry.name);
     const img=document.createElement('img');img.src=new URL(entry.path,library).href;img.alt='';img.loading='lazy';img.decoding='async';
     const name=document.createElement('span');name.textContent=entry.name;
     const size=document.createElement('small');size.textContent=entry.width+' × '+entry.height;
     tile.append(img,name,size);tile.onclick=()=>choose(entry);return tile;
   }));
 }
 async function choose(entry){
   if(request||!callback)return;
   const token=session,controller=new AbortController();request=controller;status.textContent='Loading '+entry.name+'…';render();
   try{
     const response=await fetch(new URL(entry.path,library),{signal:controller.signal});
     if(!response.ok)throw Error('Image unavailable.');
     const bytes=await response.arrayBuffer();
     if(bytes.byteLength!==entry.bytes||bytes.byteLength>1000000)throw Error('Unexpected image size.');
     const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Image could not be read.'));reader.readAsDataURL(new Blob([bytes],{type:'image/png'}));});
     if(token!==session||controller.signal.aborted||!dialog.open)return;
     if(!validImage(data))throw Error('Unsupported image.');
     callback(data,entry.name);close();
   }catch(e){if(token===session&&!controller.signal.aborted)status.textContent=e.message||'Unable to load image.';}
   finally{if(request===controller){request=undefined;if(dialog.open)render();}}
 }
 async function open({targetLabel,preferredCategory,apply}){
   if(dialog.open)close();
   const token=++session;callback=apply;search.value='';el('target').textContent='Choose artwork for: '+targetLabel;status.textContent='Loading image library…';grid.replaceChildren();count.textContent='';dialog.showModal();
   try{
     catalogPromise??=fetch(new URL('catalog.json',library)).then(r=>{if(!r.ok)throw Error('Image library unavailable.');return r.json();}).then(c=>{
       if(c.version!==1||!Array.isArray(c.entries)||c.entries.some(e=>!/^media\/[a-z0-9_./-]+\.png$/.test(e.path)||e.path.split('/').some(p=>p==='..'||p==='.')||!Number.isInteger(e.bytes)||e.bytes>1000000))throw Error('Invalid image catalog.');
       return c.entries;
     }).catch(e=>{catalogPromise=undefined;throw e;});
     const loaded=await catalogPromise;if(token!==session||!dialog.open)return;
     entries=loaded;category.replaceChildren(new Option('All categories',''),...[...new Set(entries.map(e=>e.category))].sort().map(c=>new Option(c,c)));
     category.value=[...category.options].some(o=>o.value===preferredCategory)?preferredCategory:'';
     status.textContent='';render();search.focus();
   }catch(e){if(token===session&&dialog.open)status.textContent=e.message||'Image library unavailable. Close and upload a file instead.';}
 }
 el('close').onclick=close;dialog.addEventListener('cancel',cancel);search.oninput=category.onchange=render;
 return {open,close};
}
