// Bounded static reference checks. No DOM insertion, execution or network requests.
// This is a conservative scanner for ordinary authored HTML/CSS, not a full validator.
import {resolveLocal,resolvePage} from './preview-runtime.js';
import {rewriteSrcset} from './image-references.js';
export const PROJECT_ISSUE_LIMIT=200;
function htmlTags(source){
 const tags=[];let i=0,raw='',rawStart=0;
 while(i<source.length&&tags.length<20000){
  if(raw){const re=new RegExp('</'+raw+'\\s*>','ig');re.lastIndex=i;const m=re.exec(source);if(!m)break;if(raw==='style')tags.push({tag:'inline-css',attrs:{},offset:rawStart,css:source.slice(rawStart,m.index)});i=m.index+m[0].length;raw='';continue}
  const start=source.indexOf('<',i);if(start<0)break;
  if(source.startsWith('<!--',start)){const end=source.indexOf('-->',start+4);i=end<0?source.length:end+3;continue}
  const m=/^<([a-z][a-z0-9:-]*)(?=[\s/>])/i.exec(source.slice(start,start+100));if(!m){i=start+1;continue}
  const tag=m[1].toLowerCase(),attrs=Object.create(null);let p=start+m[0].length,closed=false;
  while(p<source.length){
   while(/\s/.test(source[p]||'')&&p<source.length)p++;
   if(source[p]==='>'||source.slice(p,p+2)==='/>'){p+=source[p]==='>'?1:2;closed=true;break}
   const at=p,a=/^[^\s=<>/"']+/.exec(source.slice(p,p+300));if(!a){p++;continue}const name=a[0].toLowerCase();p+=a[0].length;while(p<source.length&&/\s/.test(source[p]))p++;let value='',offset=at;
   if(source[p]==='='){p++;while(p<source.length&&/\s/.test(source[p]))p++;const quote=source[p];if(quote==='"'||quote==="'"){offset=++p;const end=source.indexOf(quote,p);if(end<0){p=source.length;break}value=source.slice(p,end);p=end+1}else{offset=p;while(p<source.length&&!/[\s>]/.test(source[p]))p++;value=source.slice(offset,p)}}
   if(!Object.hasOwn(attrs,name))attrs[name]={value,offset};
  }
  if(!closed)break;tags.push({tag,attrs,offset:start});i=p;if(['script','style','textarea','title','xmp','iframe','noscript'].includes(tag)){raw=tag;rawStart=p}
 }
 return tags;
}
function cssUrls(source){
 const rows=[];let i=0;
 while(i<source.length&&rows.length<20000){
  if(source.startsWith('/*',i)){const end=source.indexOf('*/',i+2);i=end<0?source.length:end+2;continue}
  if(source[i]==='"'||source[i]==="'"){const q=source[i++];while(i<source.length){if(source[i]==='\\'){i+=2;continue}if(source[i++]===q)break}continue}
  if(source.slice(i,i+4).toLowerCase()==='url('&&(i===0||!/[a-z0-9_-]/i.test(source[i-1]))){
   let p=i+4;while(p<source.length&&/\s/.test(source[p]))p++;const q=source[p];let start=p,end;
   if(q==='"'||q==="'"){start=++p;while(p<source.length&&source[p]!==q){if(source[p]==='\\')p++;p++}end=p;p++;while(p<source.length&&/\s/.test(source[p]))p++}else{while(p<source.length&&source[p]!==')')p++;end=p}
   if(source[p]===')'){const value=source.slice(start,end).trim();if(value)rows.push({value,offset:start});i=p+1;continue}
  }
  i++;
 }
 return rows;
}
const external=v=>/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(v);
const mediaType={image:'image/',audio:'audio/',video:'video/'};
export function diagnoseProject(files,assets={}){
 const issues=[],index=new Map(),all=Object.assign(Object.create(null),files,assets);let truncated=false,scanned=0;const included=[],folded=Object.create(null);for(const p of Object.keys(all))folded[p.toLowerCase()]=p;
 const add=(path,offset,code,message,level='warning')=>{if(issues.length>=PROJECT_ISSUE_LIMIT){truncated=true;return}const source=files[path]||'',before=source.slice(0,offset),line=before.split('\n').length,column=offset-before.lastIndexOf('\n');issues.push({path,line,column,code,message,level})};
 function check(path,a,kind){
  if(!a)return;const value=a.value.trim();if(!value||value.includes('&')||value.includes('\\'))return;
  if(external(value)){if(!/^(?:data:|blob:|mailto:|tel:)/i.test(value))add(path,a.offset,'external-reference','External '+kind+' reference is not available in the isolated preview: '+value.slice(0,160),'info');return}
  if(kind==='page'){
   const route=resolvePage(value,files,path);
   if(!route){const raw=value.split('#')[0],match=resolveLocal((raw.endsWith('/')?raw+'index.html':raw).toLowerCase(),folded,path.toLowerCase());if(match&&/\.html?$/i.test(folded[match]))add(path,a.offset,'path-case','Check path capitalization: '+value.slice(0,160)+'; project file is '+folded[match]);else add(path,a.offset,'missing-page','Missing or unsupported page: '+value.slice(0,160));return}
   if(route.fragment&&!index.get(route.path)?.ids.has(route.fragment))add(path,a.offset,'missing-fragment','Anchor #'+route.fragment+' was not found in the static HTML of '+route.path+' (it may be created by JavaScript).');
   return;
  }
  if(kind==='css-image'&&value.startsWith('#'))return;
  const resolved=resolveLocal(value,all,path);
  if(!resolved){const match=resolveLocal(value.toLowerCase(),folded,path.toLowerCase());if(match)add(path,a.offset,'path-case','Check path capitalization: '+value.slice(0,160)+'; project file is '+folded[match]);else add(path,a.offset,'missing-'+kind,'Missing or unsupported '+kind+' reference: '+value.slice(0,160));return}
  if(kind==='stylesheet'&&!/\.css$/i.test(resolved)||kind==='script'&&!/\.js$/i.test(resolved)||mediaType[kind]&&!assets[resolved]?.mime?.startsWith(mediaType[kind])||kind==='css-image'&&!assets[resolved]?.mime?.startsWith('image/'))add(path,a.offset,'wrong-type','Reference is not a supported '+kind+' file: '+value.slice(0,160));
 }
 for(const [path,source] of Object.entries(files)){if(typeof source!=='string'||source.length>250000){truncated=true;continue}scanned+=source.length;if(scanned>1500000){truncated=true;break}included.push([path,source]);if(/\.html?$/i.test(path)){const tags=htmlTags(source),ids=new Set();for(const {attrs} of tags)if(attrs.id?.value){const id=attrs.id.value;if(ids.has(id))add(path,attrs.id.offset,'duplicate-id','Duplicate HTML ID: '+id.slice(0,160));ids.add(id)}index.set(path,{tags,ids})}}
 if(!Object.hasOwn(files,'index.html'))add('',0,'missing-entry','Create index.html at the project root before running.','error');
 for(const [path,{tags}] of index){
  for(const {tag,attrs:a,offset,css} of tags){
   if(tag==='inline-css')for(const url of cssUrls(css))check(path,{value:url.value,offset:offset+url.offset},'css-image');
   if(['a','area'].includes(tag))check(path,a.href,'page');
   if(tag==='link'&&a.rel?.value.toLowerCase()==='stylesheet')check(path,a.href,'stylesheet');
   if(tag==='script'&&a.src){if(a.type?.value==='module')add(path,a.src.offset,'unsupported-module','Module scripts are not supported in this preview.','info');else check(path,a.src,'script')}
   if(tag==='img'){check(path,a.src,'image');if(!Object.hasOwn(a,'alt'))add(path,a.src?.offset??offset,'missing-alt','Image has no alt attribute; add a text alternative or alt="" for decoration.','info')}
   if(tag==='audio'||tag==='video'){check(path,a.src,tag);if(tag==='video')check(path,a.poster,'image')}
   // Source is context-dependent; verify existence, not inferred parent type.
   if(tag==='source'&&a.src){const v=a.src.value.trim();if(v&&!external(v)&&!v.includes('&')&&!resolveLocal(v,all,path))add(path,a.src.offset,'missing-source','Missing or unsupported media source: '+v.slice(0,160))}
   if(['img','source'].includes(tag)&&a.srcset){const result=rewriteSrcset(a.srcset.value,v=>{check(path,{value:v,offset:a.srcset.offset},'image');return 'blob:diagnostic'});if(!result)add(path,a.srcset.offset,'unsupported-srcset','Check srcset syntax and width or density descriptors.')}
   if(a.style)for(const url of cssUrls(a.style.value))check(path,{value:url.value,offset:a.style.offset+url.offset},'css-image');
  }
 }
 for(const [path,source] of included)if(/\.css$/i.test(path))for(const a of cssUrls(source))check(path,a,'css-image');
 return {issues,truncated,htmlFiles:index.size};
}
