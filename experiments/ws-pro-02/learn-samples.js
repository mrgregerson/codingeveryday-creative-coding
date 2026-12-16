import './flask-lab/poll-project.js';
// Built-in, original, reusable teaching samples. Opening creates an independent copy.
import {ProjectTree} from './project-tree.js';
import {validateProject} from './project-store.js';
import {encodeImage} from './media-codec.js';
import {lessonMedia} from './learn-media.js';
const enc=new TextEncoder();
const svg=(color,label)=>'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100" viewBox="0 0 160 100"><title>'+label+'</title><rect width="160" height="100" rx="8" fill="'+color+'"/><circle cx="120" cy="25" r="12" fill="gold"/><polygon points="0,90 48,30 90,90 120,50 160,90" fill="seagreen"/></svg>';
const raster=()=>Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAACAAAAAYCAIAAAAUMWhjAAAAyUlEQVR4nGPsOPGagZaAiaamDzULCtirCtiraGUB3Gg0O6hjAZqhyNzBEQfrN5fiVzDhZxsuLmELIKYTbweaZYwEMxqy0YG+3QQdhAYI+ICgwymyANN0MuzDaQEus0i1g5xkisuOO0dbibWAoDMxFUBMx7QDiwVkBDRWt2O3gHjT4SrRTEfjshBpHC47dIUE8KtB8QGpgYPLdGRPICwgyXRdIQH8bofbwUSe6cQrJjkfEG86xBNMDKQ4nyS3QwCjeXUC7UxnYGAAAD8fT12C35spAAAAAElFTkSuQmCC'),c=>c.charCodeAt(0));
function wav(frequency=440){const rate=8000,n=rate,a=new Uint8Array(44+n*2),v=new DataView(a.buffer);const tag=(i,s)=>a.set(enc.encode(s),i);tag(0,'RIFF');v.setUint32(4,a.length-8,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,n*2,true);for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.round(600*Math.sin(i*frequency*2*Math.PI/rate)),true);return a}
const bytes=name=>Uint8Array.from(atob(lessonMedia[name]),c=>c.charCodeAt(0));
const page=(title,body,css='style.css',script='')=>'<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>'+title+'</title>\n<link rel="stylesheet" href="'+css+'">\n</head>\n<body>\n'+body+'\n'+(script?'<script src="'+script+'"></script>\n':'')+'</body>\n</html>\n';
const baseCss='*{box-sizing:border-box}\nbody{margin:0;background:#eef4f8;color:#173349;font:16px/1.6 system-ui,sans-serif}\nheader{padding:20px;background:#244f78;color:white}\nheader a{color:white;margin-right:12px}\nmain{max-width:800px;margin:auto;padding:20px}\n.card{background:white;border:2px solid #b5cbdc;border-radius:10px;padding:16px;margin:12px 0}\nbutton{background:#244f78;color:white;border:0;border-radius:5px;padding:10px 14px;cursor:pointer}\nimg,video{max-width:100%;height:auto}\n:focus-visible{outline:3px solid #bf721d;outline-offset:3px}\n';
const nav=(name,links='')=>'<header><h1>'+name+'</h1><nav>'+links+'</nav></header>';
export const LEARN_SAMPLES=[
 {id:'club',title:'01 · School Club Website',level:'Beginner',description:'Build a multi-page club site and practice files, navigation and editing.',focus:['HTML','CSS','JavaScript','Multi-page navigation'],steps:[
  {title:'Explore the files',file:'index.html',task:'In Explorer, open index.html, style.css and js/club.js. Identify the heading, stylesheet link and script reference.',expect:'You can explain which file controls content, design and interaction.'},
  {title:'Run and navigate',file:'pages/about.html',task:'Press Run, use About and Home, then open pages/about.html and click Preview file. Try Back and Forward.',expect:'The shared stylesheet works on both pages and local navigation stays inside the preview.'},
  {title:'Change the site',file:'style.css',task:'Change the header background color in style.css. Click Run and compare both pages.',expect:'Both pages use the new color.'},
  {title:'Extend the interaction',file:'js/club.js',task:'Change the welcome message in js/club.js, click Run and press Join the club.',expect:'The button updates the message and Console shows a log.'},
  {title:'Keep your work',file:'index.html',task:'Choose File > Save As, then File > Open saved project. Use File > Download project backup.',expect:'The edited files reopen; the original Learn sample is unchanged.'}
 ],build:()=>({files:{'index.html':page('School Club',nav('School Club','<a href="index.html">Home</a><a href="pages/about.html">About</a>')+'<main><section class="card"><h2>Welcome to our club</h2><p id="message">Try something new today.</p><button id="join">Join the club</button></section></main>','style.css','js/club.js'),'pages/about.html':page('About the club',nav('About the club','<a href="../index.html">Home</a>')+'<main><section class="card"><h2>What we do</h2><p>Build, learn and share.</p></section></main>','../style.css'),'style.css':baseCss,'js/club.js':'document.getElementById("join").onclick = () => {\n  document.getElementById("message").textContent = "Welcome, maker!";\n  console.log("Club member joined");\n};\n'}})},
 {id:'gallery',title:'02 · Responsive Maker Gallery',level:'Beginner–intermediate',description:'Create a responsive image gallery and inspect real CSS layout.',focus:['Media queries','Grid','SVG','Images','Inspector'],steps:[
  {title:'View the gallery',file:'index.html',task:'Run the gallery. Compare the original raster and vector illustrations and their text alternatives.',expect:'Three cards and their raster PNG and SVG artwork render.'},
  {title:'Try device sizes',file:'css/gallery.css',task:'In the Viewport menu, select Phone, Tablet and Desktop. Compare the grid columns and responsive picture.',expect:'One, two or three columns appear as the viewport crosses the breakpoints.'},
  {title:'Inspect the box model',file:'css/gallery.css',task:'Turn on Inspect element, select a card and compare padding and border at different widths.',expect:'Computed CSS and box values reflect the running layout.'},
  {title:'Import your own image',file:'index.html',task:'In Explorer, select assets and click Import image. Click Copy path in the asset inspector, replace one image src, and Run.',expect:'Your image appears and the original gallery sample stays reusable.'},
  {title:'Make a design change',file:'css/gallery.css',task:'Adjust a breakpoint or the grid gap, predict the effect, then run and inspect.',expect:'The layout changes at the chosen width.'}
 ],build:()=>({files:{'index.html':page('Maker Gallery',nav('Maker Gallery')+'<main><h2>Explore three maker activities</h2><div class="gallery"><article class="card"><picture><source media="(min-width:900px)" srcset="assets/large.svg"><img src="assets/art.svg" alt="Mountain landscape"></picture><h3>Digital art</h3></article><article class="card"><img src="assets/build.png" alt="Green landscape"><h3>Build a model</h3></article><article class="card"><img src="assets/code.svg" alt="Blue landscape"><h3>Creative coding</h3></article></div></main>','css/gallery.css'),'css/gallery.css':baseCss+'.gallery{display:grid;grid-template-columns:1fr;gap:12px}\n.gallery .card{margin:0;padding:12px}\n@media(min-width:600px){.gallery{grid-template-columns:repeat(2,1fr)}.gallery .card{padding:20px}}\n@media(min-width:900px){.gallery{grid-template-columns:repeat(3,1fr)}}\n'},media:{'assets/art.svg':enc.encode(svg('skyblue','Art landscape')),'assets/build.png':raster(),'assets/code.svg':enc.encode(svg('steelblue','Coding landscape')),'assets/large.svg':enc.encode(svg('plum','Wide-screen landscape'))}})},
 {id:'quiz',title:'03 · Interactive Science Quiz',level:'Intermediate',description:'Use JavaScript variables, events, conditions and console messages.',focus:['JavaScript','Variables','Events','Console','Debugging'],steps:[
  {title:'Predict the answer',file:'index.html',task:'Run the quiz. Try an incorrect answer, then the correct answer.',expect:'The feedback and score update without leaving the page.'},
  {title:'Read the event handler',file:'js/quiz.js',task:'Find the score variable and the conditional. Explain what happens after a click.',expect:'You can trace the condition and score update.'},
  {title:'Use the console',file:'js/quiz.js',task:'Open Console and choose Logs in the Level menu. Answer again; click a reported source location if available.',expect:'The score message appears.'},
  {title:'Change the question',file:'index.html',task:'Write a new question and change the answer choices and matching condition in js/quiz.js.',expect:'The new question works when you Run.'},
  {title:'Test an error',file:'js/quiz.js',task:'Temporarily misspell score in the console.log call, run, read the learning hint and fix it.',expect:'The error disappears after correction and rerunning.'}
 ],build:()=>({files:{'index.html':page('Science Quiz',nav('Science Quiz')+'<main><section class="card"><h2>Which planet is closest to the Sun?</h2><button data-answer="Earth">Earth</button> <button data-answer="Mercury">Mercury</button><p id="feedback">Choose an answer.</p><p>Score: <span id="score">0</span></p><button id="reset">Reset</button></section></main>','style.css','js/quiz.js'),'style.css':baseCss,'js/quiz.js':'let score = 0;\nlet answered = false;\nconst feedback = document.getElementById("feedback");\nconst scoreView = document.getElementById("score");\ndocument.querySelectorAll("[data-answer]").forEach(button => {\n  button.onclick = () => {\n    if (answered) return;\n    if (button.dataset.answer === "Mercury") {\n      score += 1;\n      answered = true;\n      feedback.textContent = "Correct!";\n    } else {\n      feedback.textContent = "Try again.";\n    }\n    scoreView.textContent = score;\n    console.log("Score:", score);\n  };\n});\ndocument.getElementById("reset").onclick = () => {\n  score = 0;\n  answered = false;\n  scoreView.textContent = score;\n  feedback.textContent = "Choose an answer.";\n};\n'}})},
 {id:'exhibit',title:'04 · Multimedia Museum Exhibit',level:'Intermediate',description:'Build an exhibit with vector graphics, audio and a local video.',focus:['SVG','WAV','MP3','Ogg','WebM','Media paths'],steps:[
  {title:'Explore the exhibit',file:'index.html',task:'Run, inspect the SVG illustration and open the media page.',expect:'Both pages and the shared styles work.'},
  {title:'Compare sound formats',file:'pages/media.html',task:'Play the short WAV, MP3, Vorbis and Opus tones. Inspect the assets to compare size and metadata.',expect:'Supported codecs play the same original test tone; unsupported codecs are recorded, not silently ignored.'},
  {title:'Try video',file:'pages/media.html',task:'Play the silent one-second WebM color test clip. Test the Play tone button too.',expect:'Video playback time advances; the JavaScript button plays the WAV tone.'},
  {title:'Import a replacement',file:'pages/media.html',task:'In Explorer, select assets and click Import audio or Import video. Use Copy path in the asset inspector and update the source in pages/media.html.',expect:'The local media inspector and preview play a supported file.'},
  {title:'Export the exhibit',file:'index.html',task:'Choose File > Save As, then Export website ZIP. Choose Import website ZIP and Run the imported copy.',expect:'Media bytes and original relative paths are preserved. MP4 is optional and browser-dependent.'}
 ],build:()=>({files:{'index.html':page('Museum Exhibit',nav('Multimedia Museum Exhibit','<a href="index.html">Home</a><a href="pages/media.html">Media</a>')+'<main><section class="card"><img src="assets/exhibit.svg" alt="Illustrated landscape"><h2>Sound and moving images</h2><p>Compare media formats and make this exhibit your own.</p></section></main>'),'pages/media.html':page('Media Lab',nav('Media Lab','<a href="../index.html">Home</a>')+'<main><h2>Original one-second test tones</h2><section class="card"><p>WAV</p><audio controls src="../assets/tone.wav"></audio><p>MP3</p><audio controls src="../assets/tone.mp3"></audio><p>Ogg Vorbis</p><audio controls src="../assets/tone.ogg"></audio><p>Ogg Opus</p><audio controls src="../assets/tone.opus"></audio><button id="play">Play tone</button></section><section class="card"><h2>Silent WebM color test</h2><video width="320" controls playsinline poster="../assets/exhibit.svg"><source src="../assets/clip.webm" type="video/webm"></video><p>A one-second blue test clip; replace it with your own exhibit video.</p></section></main>','../style.css','../js/media.js'),'style.css':baseCss,'js/media.js':'const tone = new Audio("../assets/tone.wav");\ndocument.getElementById("play").onclick = () => {\n  tone.play().catch(e => console.warn(e.message));\n};\n'},media:{'assets/exhibit.svg':enc.encode(svg('lightblue','Exhibit landscape')),'assets/tone.wav':wav(),'assets/tone.mp3':bytes('tone.mp3'),'assets/tone.ogg':bytes('tone.ogg'),'assets/tone.opus':bytes('tone.opus'),'assets/clip.webm':bytes('clip.webm')}})},
 {id:'debug',title:'05 · Debugging Workshop',level:'Intermediate',description:'Find intentional errors using Problems, Console and Inspector; compare the repaired version.',focus:['Static diagnostics','Runtime errors','Relative paths','Inspector'],steps:[
  {title:'Predict before running',file:'index.html',task:'Open Problems and click Check project. Find the duplicate ID, broken stylesheet and incorrect image capitalization.',expect:'Static checks report the intentional source issues without executing the page.'},
  {title:'Repair HTML',file:'index.html',task:'Change the duplicate ID, fix the stylesheet href and image src, add meaningful alt text, and repair the anchor.',expect:'The corresponding project warnings disappear.'},
  {title:'Repair JavaScript',file:'js/app.js',task:'Run, click the button and use Console learning hints to find the undefined variable. Change scoree to score.',expect:'The button reports a score and no ReferenceError remains.'},
  {title:'Inspect and compare',file:'css/style.css',task:'Use Inspector to check the card padding. At the end, use View completed example to compare the repaired project in a separate tab.',expect:'The repaired sample has valid paths and an interactive button.'}
 ],build:(fixed=false)=>({files:{'index.html':page('Debugging Workshop',nav('Debugging Workshop')+'<main><section class="card" id="challenge"><h2 id="'+(fixed?'intro':'challenge')+'">Repair this project</h2><img src="assets/'+(fixed?'logo.svg':'Logo.svg')+'"'+(fixed?' alt="Workshop landscape"':'')+'><p><a href="#'+(fixed?'intro':'missing')+'">Jump to the challenge</a></p><button id="try">Try the code</button><p id="result">Score: 0</p></section></main>',fixed?'css/style.css':'css/missing.css','js/app.js'),'css/style.css':baseCss,'js/app.js':'let score = 0;\ndocument.getElementById("try").onclick = () => {\n  score += 1;\n  document.getElementById("result").textContent = "Score: " + '+(fixed?'score':'scoree')+';\n  console.log("Score:", score);\n};\n'},media:{'assets/logo.svg':enc.encode(svg('skyblue','Workshop landscape'))}}),hasSolution:true,solutionSteps:[{title:'Compare the HTML',file:'index.html',task:'Compare the IDs, stylesheet href, image src, alt text and anchor with your saved repair.',expect:'The repaired sample has the expected local paths, distinct IDs and valid anchor.'},{title:'Compare JavaScript',file:'js/app.js',task:'Find how score is declared and used. Run and click Try the code twice.',expect:'The displayed score reaches 2 without a ReferenceError.'},{title:'Inspect and explain',file:'css/style.css',task:'Check Problems, then inspect the card and describe how its CSS affects padding and borders.',expect:'The supported static checks are clear and the inspector shows the card styles.'}]},
 {id:'portable',title:'06 · Portable Project Challenge',level:'Intermediate',description:'Organize a mini portfolio, save it locally and move it between projects.',focus:['Folders','Search','Save As','Recovery','JSON','ZIP'],steps:[
  {title:'Create a second page',file:'index.html',task:'In Explorer, click New file and enter pages/contact.html. Click Apply. Add an HTML heading and link it from index.html.',expect:'The contact page opens inside the preview.'},
  {title:'Organize files',file:'css/site.css',task:'In Explorer, select css/site.css, click Rename / move, enter css/portfolio.css and click Apply. Use Search to find old paths and fix the references.',expect:'Problems reports no missing stylesheet after the fix.'},
  {title:'Save and reopen',file:'index.html',task:'Choose File > Save As under a unique name. Choose File > Open saved project to reopen it.',expect:'Your edits and folders remain.'},
  {title:'Try recovery with a disposable copy',file:'index.html',task:'Use File > Download project backup first. Edit the heading, wait for Recovery draft saved, reload, then choose File > Recover drafts and recover as a copy.',expect:'The recovered edit is separate from the last named save.'},
  {title:'Export and import',file:'index.html',task:'Choose File > Download project backup and Export website ZIP. Use Import project JSON and Import website ZIP to open each copy, then Run. Keep the original saved project.',expect:'Source, folders and assets survive; exported files are ordinary website files.'}
 ],build:()=>({files:{'index.html':page('My Portfolio',nav('My Portfolio','<a href="pages/projects.html">Projects</a>')+'<main><section class="card"><h2>About me</h2><img src="assets/logo.svg" alt="Portfolio landscape"><p>Add your own portfolio pages.</p></section></main>','css/site.css'),'pages/projects.html':page('My projects',nav('My projects','<a href="../index.html">Home</a>')+'<main><p>Describe a project you made.</p></main>','../css/site.css'),'css/site.css':baseCss},media:{'assets/logo.svg':enc.encode(svg('lightblue','Portfolio landscape'))},folders:['notes']})},
 {id:'stringart',title:'07 · Parabolic String Art',level:'Beginner–intermediate',description:'Build a line pattern using loops, coordinates, reversed pairing and an interactive slider.',focus:['Loops','Coordinates','SVG','Events','Math and art'],steps:[{"title":"Trace one straight segment","file":"js/pattern.js","task":"Open js/pattern.js. Find addLine, the two axis calls and the loop that runs once. Click Run. Trace x1, y1, x2 and y2 in the line call.","expect":"One green segment joins two dark reference axes."},{"title":"Build the loop","file":"js/pattern.js","task":"In the for loop change i <= 1 to i <= count. Leave const partner = i; unchanged. Click Run and compare the lines.","expect":"Twelve straight, parallel segments appear."},{"title":"Reverse the pairing","file":"js/pattern.js","task":"Replace const partner = i; with const partner = count + 1 - i; exactly. Click Run. Compare the first, middle and last segments.","expect":"Twelve straight segments form the appearance of a curved envelope."},{"title":"Make the pattern interactive","file":"js/pattern.js","task":"Insert slider.addEventListener(\"input\", draw); on its own line immediately before the final draw(); call. Click Run and move Number of segments to 4 and 32.","expect":"The drawing and segment label update immediately; old lines are replaced."},{"title":"Customize, save and compare","file":"style.css","task":"Find the .thread rule in style.css. Change its stroke from #286a57 to a color you choose. Run and check the slider. Mark checked, Save As and download a JSON backup. Use View completed example to compare.","expect":"The new color appears; the slider works and your editable project retains progress."}],build:()=>({files:{'index.html':page('Parabolic String Art',nav('Parabolic String Art')+"<main><section class=\"card\"><h2>Build a curve from straight lines</h2><p>Explore how endpoint pairing changes the pattern.</p><label for=\"density\">Number of segments</label>\n<input id=\"density\" type=\"range\" min=\"4\" max=\"32\" value=\"12\">\n<p id=\"line-count\" role=\"status\">Ready</p><div id=\"pattern\" role=\"img\" aria-label=\"String art on two perpendicular axes\"></div></section></main>",'style.css','js/pattern.js'),'style.css':baseCss+"#pattern{max-width:420px;margin:12px auto;background:#f8fbfd;border:1px solid #b5cbdc}\n#pattern svg{display:block;width:100%;height:auto}\n.axis{stroke:#173349;stroke-width:2}\n.thread{stroke:#286a57;stroke-width:1.4}\n#density{display:block;width:100%;max-width:320px;margin:8px 0}\n",'js/pattern.js':"const ns = \"http://www.w3.org/2000/svg\";\nconst pattern = document.getElementById(\"pattern\");\nconst slider = document.getElementById(\"density\");\nconst lineCount = document.getElementById(\"line-count\");\n\nfunction addLine(svg, x1, y1, x2, y2, kind) {\n  const line = document.createElementNS(ns, \"line\");\n  line.setAttribute(\"x1\", x1);\n  line.setAttribute(\"y1\", y1);\n  line.setAttribute(\"x2\", x2);\n  line.setAttribute(\"y2\", y2);\n  line.setAttribute(\"class\", kind);\n  svg.append(line);\n}\n\nfunction draw() {\n  const count = Number(slider.value);\n  const step = 200 / count;\n  const svg = document.createElementNS(ns, \"svg\");\n  svg.setAttribute(\"viewBox\", \"0 0 240 240\");\n  svg.setAttribute(\"aria-hidden\", \"true\");\n  addLine(svg, 20, 20, 20, 220, \"axis\");\n  addLine(svg, 20, 220, 220, 220, \"axis\");\n\n  for (let i = 1; i <= 1; i += 1) {\n    const partner = i;\n    addLine(svg, 20, 220 - i * step,\n      20 + partner * step, 220, \"thread\");\n  }\n\n  pattern.replaceChildren(svg);\n  lineCount.textContent = svg.querySelectorAll(\".thread\").length + \" segments\";\n}\n\ndraw();\n"}})},
 {id:'flaskpoll',title:'08 · Flask Museum Poll',level:'1-minute Flask intro',description:'Cast a vote in Preview, then change the question in app.py and press Run.',focus:['Python','Flask','GET and POST'],steps:[
   {title:'Cast a vote',file:'app.py',task:'Select Space and vote.',expect:'Space gains one vote.'}
 ],build:()=>({files:{
   'app.py':self.PollProject.source(self.PollProject.base,false),
   'index.html':'<!doctype html><html lang="en"><head><title>Flask Museum Poll</title></head><body><p>This poll uses Python. Open Flask Museum Poll in Web Studio Pro and run app.py. A static website export cannot process votes.</p></body></html>'
 }})}
];
export function buildLearnProject(id,solution=false){
 const lesson=LEARN_SAMPLES.find(s=>s.id===id);if(!lesson||solution&&!lesson.hasSolution)throw Error('Unknown sample project.');
 return assembleLearnProject(lesson,lesson.build(solution),solution?' — Repaired':'');
}
// Format only our original, known Learn templates, after applying completed-example
// substitutions. This is not a general-purpose HTML or CSS formatter.
const sampleContainers=new Set(['html','head','body','header','nav','main','section','div','article','picture','video']);
function readableLearnHtml(source){
 // Keep leaf markup and inline text together; put the structural elements on their
 // own lines. The built-in templates contain no raw-text blocks or preformatted text.
 const parts=source.split(/(<\/?(?:html|head|body|header|nav|main|section|div|article|picture|video)\b[^>]*>)/gi);
 let depth=0;const lines=[];
 const line=s=>{if(s.trim())lines.push('  '.repeat(depth)+s.trim())};
 for(const part of parts){
  if(!part.trim())continue;
  const match=/^<(\/?)([a-z]+)\b[^>]*>$/i.exec(part);
  if(match&&sampleContainers.has(match[2].toLowerCase())){
   if(match[1])depth=Math.max(0,depth-1);
   line(part);
   if(!match[1])depth++;
  }else{
   // The original templates use one-line leaf elements, e.g. a heading, an
   // anchor, an image, a button, or a paragraph containing inline markup.
   for(const item of part.trim().split(/(?<=<\/(?:h[1-6]|p|a|button|audio|title|script)>|<!(?:doctype)[^>]*>|<(?:meta|link|img|source)\b[^>]*>)[ \t\r\n]*(?=<)/i))line(item);
  }
 }
 return lines.join('\n')+'\n';
}
function readableLearnCss(source){
 // All sample styles are static rules with ordinary property/value pairs,
 // not strings containing braces or semicolons. Restrict this to built-ins.
 let depth=0,buffer='',lines=[];
 const emit=s=>{s=s.trim();if(s)lines.push('  '.repeat(depth)+s)};
 for(const ch of source){
  if(ch==='{'){emit(buffer.trim()+' {');buffer='';depth++}
  else if(ch===';'){if(buffer.trim())emit(buffer.trim().replace(/^([\w-]+)\s*:\s*/,'$1: ')+';');buffer=''}
  else if(ch==='}'){if(buffer.trim())emit(buffer.trim().replace(/^([\w-]+)\s*:\s*/,'$1: ')+';');buffer='';depth=Math.max(0,depth-1);emit('}');if(!depth)lines.push('')}
  else buffer+=ch;
 }
 if(buffer.trim())emit(buffer);
 return lines.join('\n').trimEnd()+'\n';
}
function readableLearnSource(path,source){
 if(/\.html?$/i.test(path))return readableLearnHtml(source);
 if(/\.css$/i.test(path))return readableLearnCss(source);
 return source;
}

function assembleLearnProject(lesson,{files,media={},folders=[]},suffix=''){
 const tree=new ProjectTree(),records=new Map();
 function ensure(path){const parts=path.split('/');for(let i=1;i<parts.length;i++){const folder=parts.slice(0,i).join('/');if(!tree.get(folder))tree.create(folder,'folder')}}
 for(const [path,source] of Object.entries(files)){ensure(path);tree.create(path,'file');records.set(path,{text:readableLearnSource(path,source)})}
 for(const [path,data] of Object.entries(media)){ensure(path);tree.create(path,'file');records.set(path,{asset:encodeImage(path,data)})}
 for(const path of folders){ensure(path);if(!tree.get(path))tree.create(path,'folder')}
 const projectName=lesson.title.slice(5)+suffix;
 return validateProject({format:'ced-web-pro',version:3,name:projectName,entries:tree.entries().map(n=>n.kind==='file'?{...n,...records.get(n.path)}:n),workspace:{tabs:['index.html'],active:'index.html',selected:'index.html',expanded:tree.entries().filter(n=>n.kind==='folder').map(n=>n.path),cursor:null}});
}

// One possible completed outcome per lesson; not an answer key for every creative choice.
// File operations and recovery are workflows, not changes that can be baked into a sample.
export function buildCompletedLearnProject(id){
 const lesson=LEARN_SAMPLES.find(s=>s.id===id);if(!lesson)throw Error('Unknown completed example.');
 const d=lesson.build(id==='debug'),f=d.files,m=d.media|| (d.media={});
 switch(id){
 case 'club':
  f['style.css']=f['style.css'].replace('#244f78','#286a57');
  f['js/club.js']=f['js/club.js'].replace('Welcome, maker!','Welcome to our creative community!');
  break;
 case 'gallery':
  m['assets/student-art.svg']=enc.encode(svg('coral','Example replacement landscape'));
  f['index.html']=f['index.html'].replace('src="assets/code.svg" alt="Blue landscape"','src="assets/student-art.svg" alt="Coral landscape"');
  f['css/gallery.css']=f['css/gallery.css'].replace('gap:12px','gap:20px');
  break;
 case 'quiz':
  f['index.html']=f['index.html'].replace('Which planet is closest to the Sun?','Which planet is known as the Red Planet?').replace('data-answer="Mercury">Mercury','data-answer="Mars">Mars');
  f['js/quiz.js']=f['js/quiz.js'].replace('=== "Mercury"','=== "Mars"');
  break;
 case 'exhibit':
  // Generate a second original tone; keep format-comparison assets intact.
  m['assets/replacement.wav']=wav(660);
  f['pages/media.html']=f['pages/media.html'].replace('<button id="play">Play tone</button>','<p>Replacement tone</p><audio controls src="../assets/replacement.wav"></audio><button id="play">Play tone</button>');
  f['js/media.js']=f['js/media.js'].replace('../assets/tone.wav','../assets/replacement.wav');
  break;
 case 'debug':break;
 case 'stringart':
  f['js/pattern.js']=f['js/pattern.js'].replace('i <= 1','i <= count').replace('const partner = i;','const partner = count + 1 - i;').replace('\ndraw();','\nslider.addEventListener("input", draw);\ndraw();');
  f['style.css']=f['style.css'].replace('stroke:#286a57','stroke:#7545a8');
  break;
 case 'portable':
  f['index.html']=f['index.html'].replace('href="pages/projects.html">Projects</a>','href="pages/projects.html">Projects</a><a href="pages/contact.html">Contact</a>').replace('css/site.css','css/portfolio.css');
  f['pages/projects.html']=f['pages/projects.html'].replace('../css/site.css','../css/portfolio.css');
  f['pages/contact.html']=page('Contact',nav('Contact','<a href="../index.html">Home</a>')+'<main><section class="card"><h2>Contact our club</h2><p>Ask a question about a project.</p></section></main>','../css/portfolio.css');
  f['css/portfolio.css']=f['css/site.css'];delete f['css/site.css'];
  break;
 }
 return assembleLearnProject(lesson,d,' — Completed example');
}
