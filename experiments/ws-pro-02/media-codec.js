// Raster asset codec for the next storage/ZIP integration pass.
// Signature checks are not full image decoding or a security certification.
import {validatePath} from './project-tree.js';
import {validateSvgBytes} from './svg-image-profile.js';
import {validateWav} from './wav-profile.js';
import {validateMp3,validateOgg,COMPRESSED_DURATION_LIMIT} from './compressed-audio-profile.js';
import {validateVideo,validateVideoMetadata} from './video-profile.js';
export const MEDIA_FILE_LIMIT=1_000_000,MEDIA_PROJECT_LIMIT=3_000_000;
const types=Object.freeze({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml'});
export function imageMime(path){
 validatePath(path);const ext=path.split('.').at(-1).toLowerCase();return Object.hasOwn(types,ext)?types[ext]:null;
}
export function mediaMime(path){validatePath(path);return /\.mp4$/i.test(path)?'video/mp4':/\.webm$/i.test(path)?'video/webm':/\.wav$/i.test(path)?'audio/wav':/\.mp3$/i.test(path)?'audio/mpeg':/\.(ogg|oga|opus)$/i.test(path)?'audio/ogg':imageMime(path)}
const starts=(bytes,values,offset=0)=>values.every((v,i)=>bytes[offset+i]===v);
export function sniffImage(bytes){
 if(!(bytes instanceof Uint8Array))return null;
 if(bytes.length>=24&&starts(bytes,[137,80,78,71,13,10,26,10])&&starts(bytes,[73,72,68,82],12))return 'image/png';
 if(bytes.length>=4&&starts(bytes,[255,216,255]))return 'image/jpeg';
 if(bytes.length>=13&&(starts(bytes,[71,73,70,56,55,97])||starts(bytes,[71,73,70,56,57,97])))return 'image/gif';
 if(bytes.length>=16&&starts(bytes,[82,73,70,70])&&starts(bytes,[87,69,66,80],8))return 'image/webp';
 return null;
}
export function encodeImage(path,bytes){
 const mime=mediaMime(path);
 if(!mime||!(bytes instanceof Uint8Array)||bytes.length<1||bytes.length>MEDIA_FILE_LIMIT||(mime.startsWith('image/')&&mime!=='image/svg+xml'&&sniffImage(bytes)!==mime))throw Error('Unsupported, mismatched or oversized image: '+path);
 if(mime==='image/svg+xml')validateSvgBytes(bytes);if(mime==='audio/wav')validateWav(bytes);if(mime==='audio/mpeg')validateMp3(bytes);if(mime==='audio/ogg')validateOgg(bytes);if(mime.startsWith('video/'))validateVideo(bytes,mime);
 let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return {mime,base64:btoa(binary),size:bytes.length};
}
export function decodeImage(path,asset){
 if(!asset||typeof asset.base64!=='string'||asset.base64.length>4*Math.ceil(MEDIA_FILE_LIMIT/3)||!Number.isInteger(asset.size)||asset.size<1||asset.size>MEDIA_FILE_LIMIT)throw Error('Invalid image record: '+path);
 if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(asset.base64))throw Error('Invalid image encoding: '+path);
 const bytes=Uint8Array.from(atob(asset.base64),c=>c.charCodeAt(0)),canonical=encodeImage(path,bytes);
 if(canonical.base64!==asset.base64||canonical.size!==asset.size||canonical.mime!==asset.mime)throw Error('Invalid image metadata: '+path);
 return bytes;
}
export function validateImages(entries){
 let total=0;const seen=new Set();
 for(const {path,asset} of entries){const key=path.toLowerCase();if(seen.has(key))throw Error('Duplicate media path: '+path);seen.add(key);const bytes=decodeImage(path,asset);total+=bytes.length;if(total>MEDIA_PROJECT_LIMIT)throw Error('Project media limit exceeded.')}
 return total;
}

export function relativeImagePath(from,to){const a=from.split('/').slice(0,-1),b=to.split('/');while(a.length&&b.length&&a[0]===b[0]){a.shift();b.shift()}return '../'.repeat(a.length)+b.join('/')}
export async function verifyDecodedImage(path,asset){const bytes=decodeImage(path,asset);
 if(asset.mime.startsWith('video/')){
  const url=URL.createObjectURL(new Blob([bytes],{type:asset.mime})),video=document.createElement('video');let timer;
  try{video.preload='auto';video.muted=true;await new Promise((resolve,reject)=>{video.onloadeddata=resolve;video.onerror=()=>reject(Error('Video frame decode failed: '+path+'. This browser may not support the video codec. Try a short VP8 WebM clip or another browser.'));timer=setTimeout(()=>reject(Error('Video decode timeout: '+path)),8000);video.src=url;video.load()});return validateVideoMetadata(video.duration,video.videoWidth,video.videoHeight)}finally{clearTimeout(timer);video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url)}
 }
 if(asset.mime.startsWith('audio/')){
  const info=asset.mime==='audio/wav'?validateWav(bytes):asset.mime==='audio/mpeg'?validateMp3(bytes):validateOgg(bytes),url=URL.createObjectURL(new Blob([bytes],{type:asset.mime})),audio=document.createElement('audio');let timer;
  try{await new Promise((resolve,reject)=>{audio.preload='metadata';audio.onloadedmetadata=resolve;audio.onerror=()=>reject(Error('Audio metadata decode failed: '+path));timer=setTimeout(()=>reject(Error('Audio metadata timeout: '+path)),5000);audio.src=url;audio.load()});if(!Number.isFinite(audio.duration)||audio.duration<=0||audio.duration>(asset.mime==='audio/wav'?20:COMPRESSED_DURATION_LIMIT)||Math.abs(audio.duration-info.duration)>(asset.mime==='audio/wav'?0.05:0.5))throw Error('Audio duration mismatch or limit: '+path);return {...info,duration:audio.duration}}finally{clearTimeout(timer);audio.pause();audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url)}
 }
 if(asset.mime==='image/svg+xml'){
  const expected=validateSvgBytes(bytes),xml=new DOMParser().parseFromString(new TextDecoder('utf-8',{fatal:true}).decode(bytes),'image/svg+xml');
  if(xml.querySelector('parsererror')||xml.documentElement.namespaceURI!=='http://www.w3.org/2000/svg'||xml.documentElement.localName!=='svg')throw Error('SVG XML parsing failed: '+path);
  const img=new Image();img.src='data:'+asset.mime+';base64,'+asset.base64;
  let timer;try{await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('SVG decode timed out')),5000)})]);if(img.naturalWidth!==Math.round(expected.width)||img.naturalHeight!==Math.round(expected.height))throw Error('SVG intrinsic dimensions do not match: '+path);return {width:img.naturalWidth,height:img.naturalHeight}}finally{clearTimeout(timer);img.removeAttribute('src')}
 }
 const bitmap=await createImageBitmap(new Blob([bytes],{type:asset.mime}));try{if(bitmap.width<1||bitmap.height<1||bitmap.width>4096||bitmap.height>4096||bitmap.width*bitmap.height>12_000_000)throw Error('Image dimensions exceed 4096 px or 12 million pixels: '+path);return {width:bitmap.width,height:bitmap.height}}finally{bitmap.close()}}
export async function verifyProjectImages(project){for(const n of project.entries){if(n.asset)await verifyDecodedImage(n.path,n.asset)}return project}
