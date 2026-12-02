// Starter: a working single-word checker. Expand using the lesson guide.
const words = ["cat", "dog", "sun", "map", "pen"];
const $ = id => document.getElementById(id);
let index=0, score=0;
$("prompt").textContent="Type: "+words[index];
$("stats").textContent="Correct: 0";
$("target").style.left="50%";$("target").style.top="55%";
if($("timing"))$("timing").disabled=true;
$("practice").addEventListener("submit",e=>{
  e.preventDefault();
  if($("word").value.toLowerCase()===words[index]){
    score=1;$("stats").textContent="Correct: "+score;$("feedback").textContent="Correct! Now expand the starter.";
    // TODO: advance to next word and update the target position.
  }else $("feedback").textContent="Try again.";
});
$("restart").addEventListener("click",()=>{score=0;index=0;$("word").value="";$("stats").textContent="Correct: 0";$("feedback").textContent="Take your time.";$("word").focus();});
// TODO: add a motion loop, expiration rule, untimed option and round completion.
