// Bounded container preflight, not a complete media decoder or security boundary.
// Full browser metadata and frame decoding are required before import.
export const VIDEO_DURATION_LIMIT=15,VIDEO_WIDTH_LIMIT=1280,VIDEO_HEIGHT_LIMIT=720;
const fail=m=>{throw Error('Unsupported video: '+m)};
const ascii=(a,i,n)=>String.fromCharCode(...a.subarray(i,i+n));
export function validateVideo(bytes,mime){
 if(!(bytes instanceof Uint8Array)||bytes.length<24||bytes.length>1000000)fail('file size');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(mime==='video/mp4'){
  let i=0,n=0,ftyp=false,moov=false,mdat=false;
  while(i<bytes.length){
   if(++n>128||i+8>bytes.length)fail('MP4 box bounds');
   const size=v.getUint32(i),type=ascii(bytes,i+4,4);
   if(size<8||i+size>bytes.length)fail('MP4 box size');
   if(type==='ftyp'){if(i!==0||size<16||size%4)fail('MP4 file type');const brands=[];for(let j=i+8;j<i+size;j+=4)if(j!==i+12)brands.push(ascii(bytes,j,4));if(!brands.some(b=>['isom','iso2','mp41','mp42','avc1'].includes(b)))fail('MP4 brand');ftyp=true}
   else if(type==='moov'){if(moov||size<16)fail('MP4 movie box');moov=true}
   else if(type==='mdat'){if(size<=8)fail('MP4 media data');mdat=true}
   else if(!['free','skip','wide','pdin'].includes(type))fail('MP4 top-level box '+type);
   i+=size;
  }
  if(!ftyp||!moov||!mdat)fail('MP4 movie/data missing');
 }else if(mime==='video/webm'){
  // Parse EBML header fields; require a WebM document and a bounded Segment.
  function vint(at,id=false){if(at>=bytes.length||!bytes[at])fail('EBML integer');let len=1,mask=128;while(!(bytes[at]&mask)){len++;mask>>=1}if(len>(id?4:8)||at+len>bytes.length)fail('EBML integer bounds');let value=id?bytes[at]:bytes[at]& (mask-1),unknown=!id&&value===mask-1;for(let j=1;j<len;j++){value=value*256+bytes[at+j];unknown=unknown&&bytes[at+j]===255}if(!unknown&&!Number.isSafeInteger(value))fail('EBML integer range');return {value,len,unknown}}
  if(v.getUint32(0)!==0x1a45dfa3)fail('EBML header');
  const h=vint(4),end=4+h.len+h.value;if(h.unknown||end>bytes.length||h.value>4096)fail('EBML header size');let i=4+h.len,doc=false,count=0;
  while(i<end){if(++count>64)fail('EBML header fields');const id=vint(i,true);i+=id.len;const sz=vint(i);i+=sz.len;if(sz.unknown||i+sz.value>end)fail('EBML field bounds');if(id.value===0x4282){if(doc||ascii(bytes,i,sz.value)!=='webm')fail('WebM document type');doc=true}i+=sz.value}
  if(!doc||end+5>bytes.length||v.getUint32(end)!==0x18538067)fail('WebM segment');
  const seg=vint(end+4);if(!seg.unknown&&end+4+seg.len+seg.value!==bytes.length)fail('WebM segment bounds');
 }else fail('container type');
 return {mime};
}
export function validateVideoMetadata(duration,width,height){
 if(!Number.isFinite(duration)||duration<=0||duration>VIDEO_DURATION_LIMIT||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>VIDEO_WIDTH_LIMIT||height>VIDEO_HEIGHT_LIMIT)fail('duration or dimensions (15 seconds, 1280 × 720 maximum)');
 return {duration,width,height};
}
