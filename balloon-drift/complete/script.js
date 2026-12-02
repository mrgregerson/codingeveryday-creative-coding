// Balloon Drift: the same word array and answer-checking rule as Code Garden.
const MODE = "balloon";
const words = ["cat", "dog", "sun", "map", "pen"];
const $ = id => document.getElementById(id);
const word = $("word"), target = $("target"), prompt = $("prompt"), feedback = $("feedback");
let index = 0, score = 0, misses = 0, health = 3;
let timed = false, paused = false, finished = false, progress = 0, last = null;
const duration = 10000; // milliseconds per target in timed mode
if (MODE === "climb") {
  for (let i=0;i<=words.length;i++) {
    const p=document.createElement("div");p.className="platform";
    p.style.left=(6+i*15)+"%";p.style.top=(88-i*13)+"%";$("scene").append(p);
  }
} else {
  const line=document.createElement("div");line.className="line";line.style.top=MODE==="balloon"?"12%":"88%";$("scene").append(line);
}
function positionTarget() {
  if(MODE === "climb") {target.style.left=(12+score*15)+"%";target.style.top=(79-score*13)+"%";}
  else {target.style.left=(20+(index*37)%60)+"%";target.style.top=(MODE==="balloon"?84-progress*72:16+progress*72)+"%";}
}
function showWord() {
  finished = index >= words.length || (MODE === "meteor" && health === 0);
  $("stats").textContent=`Correct: ${score} / ${words.length}`+(MODE!=="climb"?` · Missed: ${misses}`:"")+(MODE==="meteor"?` · Shield: ${health} / 3`:"");
  prompt.textContent=finished?(MODE==="meteor"&&health===0?"Shield depleted — try again!":MODE==="climb"?"Summit reached!":"Round complete!"):"Type: "+words[index];
  word.disabled=finished||paused;$("check").disabled=finished||paused;
  if($("pause")) {$("pause").disabled=!timed||finished;$("pause").textContent=paused?"Resume":"Pause";}
  target.hidden=finished&&MODE!=="climb";positionTarget();
}
function nextTarget(correct) {
  if(correct) {score++;feedback.textContent="Correct!";}
  else {misses++;if(MODE==="meteor")health--;feedback.textContent="Target missed. Keep practicing.";}
  index++;progress=0;last=null;word.value="";showWord();if(!finished&&!paused)word.focus();
}
$("practice").addEventListener("submit",e=>{e.preventDefault();if(finished||paused)return;
  if(word.value.toLowerCase()===words[index].toLowerCase())nextTarget(true);
  else {feedback.textContent="Try again. Your score is unchanged.";word.select();}
});
function reset() {index=score=misses=0;health=3;progress=0;last=null;paused=false;finished=false;word.value="";feedback.textContent="Take your time.";showWord();word.focus();}
$("restart").addEventListener("click",reset);
if($("timing")) {
  $("timing").addEventListener("click",()=>{timed=!timed;paused=false;progress=0;last=null;$("timing").textContent="Timed mode: "+(timed?"on":"off");$("timing").setAttribute("aria-pressed",String(timed));showWord();if(!finished)word.focus();});
  $("pause").addEventListener("click",()=>{if(finished||!timed)return;paused=!paused;last=null;showWord();if(!paused)word.focus();});
}
function frame(now) {
  if(!finished&&timed&&!paused&&MODE!=="climb"&&!document.hidden) {
    if(last!==null)progress+=Math.max(0,Math.min(now-last,100))/duration;
    if(progress>=1)nextTarget(false);else positionTarget();last=now;
  } else last=null;
  requestAnimationFrame(frame);
}
showWord();requestAnimationFrame(frame);
