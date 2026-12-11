// Bounded, intentionally limited static image-reference helpers.
// These functions are serialized into the opaque preview frame; keep them self-contained.
export function rewriteCssImages(css,mapUrl,warn=()=>{}){
 let out='',i=0;const n=css.length;
 function quoted(start){const quote=css[start];let j=start+1;for(;j<n;j++){if(css[j]==='\\'){j++;continue}if(css[j]===quote)return j+1}return n}
 while(i<n){
  if(css.startsWith('/*',i)){const end=css.indexOf('*/',i+2),j=end<0?n:end+2;out+=css.slice(i,j);i=j;continue}
  if(css[i]==='"'||css[i]==="'"){const j=quoted(i);out+=css.slice(i,j);i=j;continue}
  if(css.slice(i,i+4).toLowerCase()==='url('&&(i===0||!/[A-Za-z0-9_\\-]/.test(css[i-1]))){
   let j=i+4;while(j<n&&/\s/.test(css[j]))j++;let raw='',end;
   if(css[j]==='"'||css[j]==="'"){const q=j,k=quoted(j);if(css[k-1]!==css[q]||k<=q+1){out+=css.slice(i);break}raw=css.slice(q+1,k-1);j=k;while(j<n&&/\s/.test(css[j]))j++;end=css[j]===')'?j+1:-1}
   else{const k=css.indexOf(')',j);end=k<0?-1:k+1;raw=k<0?'':css.slice(j,k).trim()}
   if(end<0){warn('Unsupported CSS url() syntax');out+=css.slice(i);break}
   // Leave already embedded data/blob values alone. The existing CSP still controls their use.
   if(/^(?:data:|blob:)/i.test(raw)){out+=css.slice(i,end)}
   else if(!raw||raw.includes('\\')||/["'()\r\n]/.test(raw)){warn('Unsupported CSS image URL: '+raw.slice(0,120));out+='url("data:,")'}
   else{const mapped=mapUrl(raw);out+='url("'+(mapped||'data:,')+'")'}
   i=end;continue;
  }
  out+=css[i++];
 }
 return out;
}
export function rewriteSrcset(input,mapUrl){
 // Local files only, no commas or spaces in paths; support ordinary width/density descriptors.
 if(typeof input!=='string'||!input.trim()||input.length>16000)return null;
 const parts=input.split(',');if(parts.length>32)return null;
 const result=[],seen=new Set();let kind=null;
 for(const part of parts){
  const match=part.trim().match(/^([^\s,]+)(?:\s+([1-9]\d*w|(?:\d+(?:\.\d+)?|\.\d+)x))?$/);
  if(!match)return null;
  const descriptor=match[2]||'1x',type=descriptor.endsWith('w')?'w':'x',value=Number(descriptor.slice(0,-1));
  if(!Number.isFinite(value)||value<=0||value>100000||kind&&kind!==type||seen.has(value))return null;
  kind=type;seen.add(value);
  const mapped=mapUrl(match[1]);if(!mapped)return null;result.push(mapped+' '+descriptor);
 }
 return result.join(', ');
}
