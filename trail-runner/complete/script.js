// Set STAGE to 1=movement, 2=jump, 3=collision + scoring, 4=complete runner.
const STAGE = 4;
const GROUND=195, PLAYER_X=70, PW=30, PH=32, OW=26, OH=28;
const BASE_SPEED=180, GRAVITY=1250, JUMP=520;
const $=id=>document.getElementById(id), canvas=$('screen'), ctx=canvas.getContext('2d');
let y=GROUND-PH, vy=0, ox=600, score=0, speed=BASE_SPEED, running=false, paused=false, last=null, frame=0, scroll=0, counted=false, hit=false;
$('instructions').textContent=['','Watch the obstacle move and wrap around.','Jump using Space, Up or Jump. Try changing gravity.','Turn off Practice to test collision. Score by clearing an obstacle.','Jump over obstacles. A collision ends the game by default; select Practice for forgiving play. Optional increasing speed.'][STAGE];
$('practice').disabled=STAGE<3; $('challenge').disabled=STAGE<4;
function draw(){
 ctx.fillStyle='#e3f3fa';ctx.fillRect(0,0,600,240);
 // Moving background: repeat the hills; slower than the obstacle (parallax).
 for(let i=-1;i<4;i++){let x=i*220-(scroll*.25)%220;ctx.fillStyle='#b9d5c8';ctx.beginPath();ctx.moveTo(x,GROUND);ctx.lineTo(x+110,75);ctx.lineTo(x+220,GROUND);ctx.fill();}
 ctx.fillStyle='#71986c';ctx.fillRect(0,GROUND,600,45);
 ctx.fillStyle='#326caa';ctx.fillRect(PLAYER_X,y,PW,PH);ctx.fillStyle='white';ctx.fillRect(PLAYER_X+7,y+7,5,5);
 ctx.fillStyle=hit?'#734647':'#a05b36';ctx.fillRect(ox,GROUND-OH,OW,OH);
}
function jump(){if(STAGE>=2&&running&&!paused&&y===GROUND-PH&&vy===0)vy=-JUMP;}
function overlaps(){return PLAYER_X<ox+OW && PLAYER_X+PW>ox && y<GROUND && y+PH>GROUND-OH;}
function update(dt){
 if(STAGE>=2){vy+=GRAVITY*dt;y+=vy*dt;if(y>=GROUND-PH){y=GROUND-PH;vy=0;}}
 ox-=speed*dt;scroll+=speed*dt;
 if(STAGE>=3&&overlaps()&&!hit){hit=true;if(!$('practice').checked){running=false;$('status').textContent='Game over. Final score '+score+'. Restart to try again.';sync();return;}else $('status').textContent='Practice: obstacle touched. Try the next jump.';}
 if(STAGE>=3&&!counted&&ox+OW<=PLAYER_X){counted=true;if(!hit){score++;if(STAGE===4&&$('challenge').checked)speed=Math.min(300,BASE_SPEED+score*10);$('status').textContent='Obstacle cleared!';}}
 if(ox+OW<0){ox=600;counted=false;hit=false;}
 $('score').textContent='Score: '+score;$('speed').textContent='Speed: '+speed;
}
function sync(){$('jump').disabled=!running||paused||STAGE<2;$('pause').disabled=!running;$('pause').textContent=paused?'Resume':'Pause';}
function loop(now){if(!running||paused)return;const dt=last===null?0:Math.min((now-last)/1000,.035);last=now;update(dt);draw();if(running&&!paused)frame=requestAnimationFrame(loop);}
function start(){cancelAnimationFrame(frame);y=GROUND-PH;vy=0;ox=600;score=0;speed=BASE_SPEED;scroll=0;counted=false;hit=false;running=true;paused=false;last=null;$('status').textContent='Running.';$('score').textContent='Score: 0';$('speed').textContent='Speed: '+speed;sync();draw();frame=requestAnimationFrame(loop);}
function togglePause(){if(!running)return;paused=!paused;cancelAnimationFrame(frame);last=null;sync();$('status').textContent=paused?'Paused.':'Running.';if(!paused)frame=requestAnimationFrame(loop);}
$('start').onclick=start;$('jump').onclick=jump;$('pause').onclick=togglePause;
window.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='ArrowUp')&&!e.repeat&&!['BUTTON','INPUT'].includes(e.target.tagName)){e.preventDefault();jump();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)togglePause();});draw();
