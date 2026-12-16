/* Built-in media catalog: selecting a library item creates a project-owned file. */
(function(root){
'use strict';
const $=id=>document.getElementById(id);
function setup({current,add,remove,status}){
 const dialog=$('web-asset-dialog'),grid=$('web-asset-grid'),search=$('web-asset-search'),category=$('web-asset-category'),message=$('web-asset-status'),count=$('web-asset-count'),list=$('project-assets');
 let entries,loading,request,epoch=0;
 const library=new URL('./web-asset-library/',location.href);
 const credits='Artwork from Kenney (CC0 1.0): https://kenney.nl/assets';
 function show(t){message.textContent=t;}
 function cancel(){epoch++;request?.abort();request=undefined;}
 function close(){cancel();if(dialog.open)dialog.close();}
 function render(){
  const selected=current(),filtered=STUDIO_WEB_ASSETS.filter(entries||[],search.value,category.value);
  count.textContent=entries?filtered.length+' of '+entries.length+' images':'';
  grid.replaceChildren(...filtered.map(e=>{
    const b=document.createElement('button');b.type='button';b.disabled=!!request||Object.hasOwn(selected,e.projectPath);
    b.setAttribute('aria-label','Add '+e.name);const img=document.createElement('img');img.src=new URL(e.path,library).href;img.alt='';img.loading='lazy';img.decoding='async';
    const name=document.createElement('span');name.textContent=e.name;
    const detail=document.createElement('small');detail.textContent=Object.hasOwn(selected,e.projectPath)?'In project':e.width+' × '+e.height;
    b.append(img,name,detail);b.onclick=()=>choose(e);return b;
  }));
 }
 async function choose(e){
  if(request)return;const token=epoch,controller=new AbortController(),owner=current();request=controller;show('Adding '+e.name+'…');render();
  try{
   const r=await fetch(new URL(e.path,library),{signal:controller.signal});if(!r.ok)throw Error('Image unavailable.');
   const bytes=await r.arrayBuffer();if(bytes.byteLength!==e.bytes||bytes.byteLength>1000000)throw Error('Unexpected image size.');
   const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Unable to read image.'));reader.readAsDataURL(new Blob([bytes],{type:'image/png'}));});
   if(token!==epoch||controller.signal.aborted||!dialog.open||owner!==current())return;
   add(e.projectPath,data);show('Added '+e.projectPath);renderProject();
  }catch(e){if(token===epoch&&!controller.signal.aborted)show(e.message);}
  finally{if(request===controller){request=undefined;if(dialog.open)render();}}
 }
 async function open(){
  cancel();const token=epoch;search.value='';category.value='';show('Loading image library…');grid.replaceChildren();count.textContent='';dialog.showModal();
  try{
   loading??=fetch(new URL('catalog.json',library)).then(r=>{if(!r.ok)throw Error('Library unavailable.');return r.json();}).then(c=>{
    if(c.version!==1||!Array.isArray(c.entries)||c.entries.some(e=>!/^media\/[a-z0-9_./-]+\.png$/.test(e.path)||e.path.split('/').some(p=>p==='.'||p==='..')||e.projectPath!=='assets/'+e.path.slice(6)))throw Error('Invalid image catalog.');
    return c.entries;
   }).catch(e=>{loading=undefined;throw e;});
   const loaded=await loading;if(token!==epoch||!dialog.open)return;entries=loaded;
   category.replaceChildren(new Option('All categories',''),...[...new Set(entries.map(e=>e.category))].sort().map(c=>new Option(c,c)));show('');render();search.focus();
  }catch(e){if(token===epoch)show(e.message);}
 }
 function renderProject(){
  const data=current(),items=Object.entries(data);$('web-asset-summary').textContent=items.length+' / '+STUDIO_WEB_ASSETS.maxFiles+' images · '+Math.round(items.reduce((s,[,d])=>s+d.length,0)/1024)+' KB encoded';
  list.replaceChildren(...items.map(([path,uri])=>{
   const row=document.createElement('div');row.className='web-project-asset';
   const b=document.createElement('button');b.type='button';b.className='web-asset-path';b.textContent=path;b.title='View usage for '+path;
   b.onclick=()=>usage(path,uri);
   const del=document.createElement('button');del.type='button';del.textContent='×';del.setAttribute('aria-label','Remove '+path);del.onclick=()=>{if(confirm('Remove '+path+'? Any code using it may need updating.')){remove(path);renderProject();}};
   row.append(b,del);return row;
  }));
 }
 function usage(path,uri){
  $('web-asset-usage-title').textContent=path;$('web-asset-usage-preview').src=uri;
  $('web-asset-html-example').textContent='<img src="'+path+'" alt="Describe the image">';
  $('web-asset-css-example').textContent='background-image: url("'+path+'");';
  $('web-asset-js-example').textContent='const image = new Image();\nimage.src = assetURL("'+path+'");';
  $('web-asset-phaser-example').textContent='// In create(), wait for the texture before using it\nthis.textures.once("addtexture-example", () => {\n  this.add.image(100, 100, "example");\n});\nthis.textures.addBase64("example", assetURL("'+path+'"));';
  $('web-asset-usage').showModal();
 }
 $('browse-web-assets').onclick=open;$('close-web-asset-dialog').onclick=close;dialog.addEventListener('cancel',cancel);
 search.oninput=category.onchange=render;
 $('close-web-asset-usage').onclick=()=>$('web-asset-usage').close();
 for(const btn of document.querySelectorAll('[data-copy-asset]'))btn.onclick=async()=>{const code=$(btn.dataset.copyAsset).textContent;try{await navigator.clipboard.writeText(code);$('web-asset-copy-status').textContent='Copied.';}catch{$('web-asset-copy-status').textContent='Select and copy the example text manually.';}};
 return {renderProject,close,credits};
}
root.STUDIO_WEB_PICKER={setup};
})(globalThis);
