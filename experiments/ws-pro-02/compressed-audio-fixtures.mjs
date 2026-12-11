// Generate original test-tone fixtures with the runner's FFmpeg, not an application dependency.
import {writeFile} from 'node:fs/promises';import {execFileSync} from 'node:child_process';import {wav} from './wav-fixture.mjs';
await writeFile('compressed-input.wav',wav);
for(const [file,args] of [['tone.mp3',['-c:a','libmp3lame','-b:a','32k','-ar','22050']],['tone.ogg',['-c:a','libvorbis','-ar','22050','-q:a','3']],['tone.opus',['-c:a','libopus','-b:a','32k','-ar','48000']]]){
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i','compressed-input.wav',...args,file],{stdio:'inherit'});
}
