// Original deterministic one-second 440 Hz test tone, quiet amplitude.
export function makeWav({rate=8000,channels=1,seconds=1}={}){
 const frames=Math.round(rate*seconds),data=frames*channels*2,a=new Uint8Array(44+data),v=new DataView(a.buffer),tag=(at,s)=>a.set(new TextEncoder().encode(s),at);
 tag(0,'RIFF');v.setUint32(4,a.length-8,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,rate,true);v.setUint32(28,rate*channels*2,true);v.setUint16(32,channels*2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,data,true);
 for(let i=0;i<frames;i++)for(let j=0;j<channels;j++)v.setInt16(44+(i*channels+j)*2,Math.round(600*Math.sin(i*440*2*Math.PI/rate)),true);
 return a;
}
export const wav=makeWav();
