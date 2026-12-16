/* Built-in media catalog: selecting a library item creates a project-owned file. */
(function(root){
'use strict';
const $=id=>document.getElementById(id);
function setup({current,add,remove,status}){
 const dialog=$('web-asset-dialog'),grid=$('web-asset-grid'),search=$('web-asset-search'),category=$('web-asset-category'),message=$('web-asset-status'),count=$('web-asset-count'),list=$('project-assets');
 let entries,loading,request,epoch=0;
 const stem=e=>e.projectPath.split('/').pop().slice(0,-4);
 const library=new URL('./web-asset-library/',location.href);
 const credits='Artwork from Kenney (CC0 1.0): https://kenney.nl/assets';
 function show(t){message.textContent=t;}
 function cancel(){grid.removeAttribute('aria-busy');epoch++;request?.abort();request=undefined;}
 function close(){cancel();if(dialog.open)dialog.close();}
 function render(){
  const selected=current(),filtered=STUDIO_WEB_ASSETS.filter(entries||[],search.value,category.value);
  count.textContent=entries&&!filtered.length?'No matches. Try another name or category.':entries?filtered.length+' of '+entries.length+' images':'';
  const refs=STUDIO_WEB_ASSETS.references({...selected,...Object.fromEntries((entries||[]).map(e=>[e.projectPath,true]))});
  grid.replaceChildren(...filtered.map(e=>{
    const b=document.createElement('button');b.type='button';b.disabled=!!request||Object.hasOwn(selected,e.projectPath);
    b.setAttribute('aria-label','Add '+e.name);const img=document.createElement('img');img.src=new URL(e.path,library).href;img.alt='';img.loading='lazy';img.decoding='async';
    const name=document.createElement('span');name.textContent=refs[e.projectPath];
    b.title=e.name+' · '+e.width+' × '+e.height;
    b.dataset.asset=e.projectPath;
    b.append(img,name);
    if(Object.hasOwn(selected,e.projectPath)){
      b.className='in-project';b.setAttribute('aria-label',e.name+' in project');
      const mark=document.createElement('small');mark.textContent='✓';mark.title='In project';b.append(mark);
    }
    b.onclick=()=>choose(e);return b;
  }));
 }
 async function choose(e){
  if(request)return;const token=epoch,controller=new AbortController(),owner=current();request=controller;show('Adding '+stem(e)+'…');grid.setAttribute('aria-busy','true');
  try{
   const r=await fetch(new URL(e.path,library),{signal:controller.signal});if(!r.ok)throw Error('Image unavailable.');
   const bytes=await r.arrayBuffer();if(bytes.byteLength!==e.bytes||bytes.byteLength>1000000)throw Error('Unexpected image size.');
   const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Unable to read image.'));reader.readAsDataURL(new Blob([bytes],{type:'image/png'}));});
   if(token!==epoch||controller.signal.aborted||!dialog.open||owner!==current())return;
   add(e.projectPath,data);
   show('Added '+STUDIO_WEB_ASSETS.references(current())[e.projectPath]+'. Select its thumbnail under Assets for examples.');
   renderProject();
  }catch(e){if(token===epoch&&!controller.signal.aborted)show(e.message);}
  finally{if(request===controller){request=undefined;
     grid.removeAttribute('aria-busy');
     if(dialog.open){
       const active=document.activeElement?.dataset.asset;
       const offset=grid.scrollTop;
       render();grid.scrollTop=offset;
       if(active){
         const cards=Array.from(grid.children),i=cards.findIndex(b=>b.dataset.asset===active);
         const target=cards.slice(i).find(b=>!b.disabled)||cards.slice(0,i).reverse().find(b=>!b.disabled);
         (target||search).focus({preventScroll:true});
       }
     }}}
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
  const refs=STUDIO_WEB_ASSETS.references(data);
  list.replaceChildren(...items.map(([path,uri])=>{
   const row=document.createElement('div');row.className='web-project-asset';
   const b=document.createElement('button');b.type='button';b.className='web-asset-path';const ref=refs[path];
   b.title='Show code for '+ref;b.setAttribute('aria-label',b.title);b.setAttribute('aria-haspopup','dialog');
   const img=document.createElement('img');img.src=uri;img.alt='';img.loading='lazy';
   const label=document.createElement('span');label.textContent=ref;b.append(img,label);
   b.onclick=()=>usage(path,uri,ref);
   const del=document.createElement('button');del.type='button';del.textContent='×';del.setAttribute('aria-label','Remove '+ref);del.onclick=()=>{if(confirm('Remove '+ref+'? Any code using it may need updating.')){remove(path);renderProject();}};
   row.append(b,del);return row;
  }));
 }
 function usage(path,uri,ref){
  $('web-asset-usage-title').textContent=ref;
  $('web-asset-file').textContent=path;
  $('web-asset-short').textContent=ref;
  $('web-asset-copy-status').textContent='';
  $('web-asset-location').open=false;
  $('web-asset-usage-preview').alt=ref;$('web-asset-usage-preview').src=uri;
  $('web-asset-html-example').textContent='<img src="'+ref+'" alt="Describe the image">';
  $('web-asset-css-example').textContent='background-image: url("'+ref+'");';
  $('web-asset-js-example').textContent='const image = new Image();\nimage.src = assetURL("'+ref+'");';
  $('web-asset-phaser-example').textContent='// In create(), wait for the texture before using it\nthis.textures.once("addtexture-example", () => {\n  this.add.image(100, 100, "example");\n});\nthis.textures.addBase64("example", assetURL("'+ref+'"));';
  $('web-asset-usage').showModal();
 }
 $('browse-web-assets').onclick=open;$('close-web-asset-dialog').onclick=close;dialog.addEventListener('cancel',cancel);
 search.oninput=category.onchange=()=>{render();grid.scrollTop=0;};
 $('close-web-asset-usage').onclick=()=>$('web-asset-usage').close();
 for(const btn of document.querySelectorAll('[data-copy-asset]'))btn.onclick=async()=>{const code=$(btn.dataset.copyAsset).textContent;try{await navigator.clipboard.writeText(code);$('web-asset-copy-status').textContent='Copied.';}catch{$('web-asset-copy-status').textContent='Select and copy the example text manually.';}};
 return {renderProject,close,credits};
}
root.STUDIO_WEB_PICKER={setup};
})(globalThis);
