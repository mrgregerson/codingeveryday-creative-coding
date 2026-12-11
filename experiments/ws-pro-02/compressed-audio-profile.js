// Conservative compressed-audio pilot; no transcoding, chained streams or arbitrary containers.
const fail=m=>{throw Error('Unsupported compressed audio: '+m)};
const tag=(a,i,s)=>i>=0&&i+s.length<=a.length&&[...s].every((c,j)=>a[i+j]===c.charCodeAt(0));
export const COMPRESSED_DURATION_LIMIT=60;
export function validateMp3(a){
 if(!(a instanceof Uint8Array)||a.length<24||a.length>1000000)fail('MP3 size');
 let i=0,end=a.length,frames=0,samples=0,rate=0,channels=0;
 if(tag(a,0,'ID3')){if(![3,4].includes(a[3])||a[4]===255||a[5]!==0||a.subarray(6,10).some(b=>b>127))fail('unsupported ID3 header');i=10+a.subarray(6,10).reduce((n,b)=>n*128+b,0);if(i>=end)fail('truncated ID3')}
 if(tag(a,end-128,'TAG'))end-=128;
 const rates=[44100,48000,32000],bitrates1=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320],bitrates2=[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
 while(i<end){
  if(++frames>12000||i+4>end||a[i]!==255||(a[i+1]&224)!==224)fail('MP3 frame sync or bounds');
  const version=(a[i+1]>>3)&3,layer=(a[i+1]>>1)&3,br=a[i+2]>>4,sr=(a[i+2]>>2)&3,pad=(a[i+2]>>1)&1,ch=(a[i+3]>>6)===3?1:2;
  if(version===1||layer!==1||!br||br===15||sr===3)fail('only MPEG Layer III with explicit bitrate');
  const hz=rates[sr]/(version===3?1:version===2?2:4),kbps=(version===3?bitrates1:bitrates2)[br],count=version===3?1152:576,len=Math.floor((version===3?144000:72000)*kbps/hz)+pad;
  if(len<24||i+len>end||rate&&rate!==hz||channels&&channels!==ch)fail('inconsistent MP3 frames');
  rate=hz;channels=ch;samples+=count;i+=len;if(samples/rate>COMPRESSED_DURATION_LIMIT+0.2)fail('MP3 duration limit');
 }
 if(frames<2||!rate)fail('missing MP3 frames');
 return {duration:samples/rate,channels,sampleRate:rate,codec:'MP3'};
}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let v=i<<24;for(let j=0;j<8;j++)v=(v<<1)^((v&0x80000000)?0x04c11db7:0);return v>>>0});
export function validateOgg(a){
 if(!(a instanceof Uint8Array)||a.length<64||a.length>1000000)fail('Ogg size');
 const v=new DataView(a.buffer,a.byteOffset,a.byteLength);let i=0,pages=0,serial=null,seq=0,lastGranule=0,codec='',rate=0,channels=0,preSkip=0,eos=false,continuation=false;
 while(i<a.length){
  if(++pages>4096||eos||i+27>a.length||!tag(a,i,'OggS')||a[i+4]!==0)fail('Ogg page header');
  const flags=a[i+5],n=a[i+26],start=i+27+n;
  if(flags&~7||!n||start>a.length)fail('Ogg segment table');
  let size=0;for(let j=i+27;j<start;j++)size+=a[j];const end=start+size;if(end>a.length)fail('Ogg page bounds');
  const s=v.getUint32(i+14,true),q=v.getUint32(i+18,true),expected=v.getUint32(i+22,true);let crc=0;
  for(let j=i;j<end;j++){const b=j>=i+22&&j<i+26?0:a[j];crc=((crc<<8)^crcTable[((crc>>>24)^b)&255])>>>0}if(crc!==expected)fail('Ogg page checksum');
  if(pages===1){
   if(flags!==2||q!==0||a[i+27]===255)fail('Ogg beginning of stream');
   serial=s;const packet=a.subarray(start,start+a[i+27]);
   if(tag(packet,0,'OpusHead')&&packet.length===19&&packet[8]===1&&packet[18]===0){codec='Opus';channels=packet[9];rate=48000;preSkip=new DataView(packet.buffer,packet.byteOffset,packet.byteLength).getUint16(10,true)}
   else if(packet.length===30&&packet[0]===1&&tag(packet,1,'vorbis')){const p=new DataView(packet.buffer,packet.byteOffset,packet.byteLength);if(p.getUint32(7,true)!==0||!(packet[29]&1))fail('Vorbis identification');codec='Vorbis';channels=packet[11];rate=p.getUint32(12,true)}
   else fail('only single-stream Opus or Vorbis audio');
   if(![1,2].includes(channels)||rate<8000||rate>48000)fail('Ogg channels or sample rate');
  }else if(s!==serial||q!==seq||flags&2||Boolean(flags&1)!==continuation)fail('chained/multiplexed or inconsistent Ogg stream');
  const lo=v.getUint32(i+6,true),hi=v.getUint32(i+10,true);
  if(lo!==0xffffffff||hi!==0xffffffff){const granule=hi*4294967296+lo;if(!Number.isSafeInteger(granule)||granule<lastGranule||granule>rate*(COMPRESSED_DURATION_LIMIT+1)+preSkip)fail('Ogg granule or duration');lastGranule=granule}
  continuation=a[start-1]===255;eos=Boolean(flags&4);seq++;i=end;
 }
 if(!eos||continuation||pages<2||lastGranule<=preSkip)fail('incomplete Ogg stream');
 const duration=(lastGranule-preSkip)/rate;if(duration>COMPRESSED_DURATION_LIMIT)fail('Ogg duration limit');
 return {duration,channels,sampleRate:rate,codec};
}
