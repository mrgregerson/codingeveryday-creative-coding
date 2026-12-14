/* CodingEveryday Studio: cumulative TypeScript Canvas teaching checkpoints. */
(() => {
const html=`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>My Endless Runner</title>
</head>
<body>
  <h1>My Endless Runner</h1>
  <canvas id="screen" width="600" height="240" aria-label="Endless runner game"></canvas>
  <div class="controls">
    <button id="start">Start / restart</button>
    <button id="jump">Jump</button>
  </div>
  <p id="status" role="status">Ready.</p>
  <p id="score">Score: 0</p>
</body>
</html>`;
const css=`* { box-sizing: border-box; }
body { font: 16px system-ui, sans-serif; margin: 0; padding: 14px; color: #163a3b; background: #f5f8f5; }
h1 { font-size: 22px; margin: 0 0 10px; }
canvas { display: block; width: 100%; height: auto; border: 2px solid #31595b; border-radius: 8px; }
.controls { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
button { font: inherit; min-height: 44px; padding: 8px 14px; border-radius: 6px; background: white; border: 1px solid #31595b; }
p { margin: 8px 0; }`;
const first=`const canvas = document.getElementById("screen") as HTMLCanvasElement;
const ctx = canvas.getContext("2d")!;
const GROUND: number = 195;
const PLAYER_X: number = 70;
const PLAYER_W: number = 30;
const PLAYER_H: number = 32;
let y: number = GROUND - PLAYER_H;

function draw(): void {
  // Draw the sky and ground.
  ctx.fillStyle = "lightblue";
  ctx.fillRect(0, 0, 600, 240);
  ctx.fillStyle = "seagreen";
  ctx.fillRect(0, GROUND, 600, 45);
  // TODO: draw the player here.
}

draw();`;
const player=`  ctx.fillStyle = "royalblue";
  ctx.fillRect(PLAYER_X, y, PLAYER_W, PLAYER_H);`;
const one=first.replace('  // TODO: draw the player here.',player);
const two=one.replace('function draw(): void {',`const OBSTACLE_W: number = 26;
const OBSTACLE_H: number = 28;
const BASE_SPEED: number = 180;
let speed: number = BASE_SPEED;
let ox: number = 600;
let running: boolean = false;
let last: number | null = null;
let frame: number = 0;

function draw(): void {`).replace(player,player+`
  ctx.fillStyle = "saddlebrown";
  ctx.fillRect(ox, GROUND - OBSTACLE_H, OBSTACLE_W, OBSTACLE_H);`).replace('\ndraw();',`
function update(dt: number): void {
  ox -= speed * dt;
  if (ox + OBSTACLE_W < 0) ox = 600;
}

function loop(now: number): void {
  if (!running) return;
  const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.035);
  last = now;
  update(dt);
  draw();
  if (running) frame = requestAnimationFrame(loop);
}

function start(): void {
  cancelAnimationFrame(frame);
  ox = 600;
  y = GROUND - PLAYER_H;
  speed = BASE_SPEED;
  running = true;
  last = null;
  document.getElementById("status")!.textContent = "Running.";
  frame = requestAnimationFrame(loop);
}

document.getElementById("start")!.addEventListener("click", start);
draw();`);
const three=two.replace('let speed: number = BASE_SPEED;',`const GRAVITY: number = 1250;
const JUMP: number = 520;
let vy: number = 0;
let speed: number = BASE_SPEED;`).replace('function update(dt: number): void {',`function jump(): void {
  if (running && y === GROUND - PLAYER_H && vy === 0) vy = -JUMP;
}

function update(dt: number): void {
  vy += GRAVITY * dt;
  y += vy * dt;
  if (y >= GROUND - PLAYER_H && vy >= 0) {
    y = GROUND - PLAYER_H;
    vy = 0;
  }`).replace('  y = GROUND - PLAYER_H;\n  speed', '  y = GROUND - PLAYER_H;\n  vy = 0;\n  speed').replace('\ndraw();',`
document.getElementById("jump")!.addEventListener("click", jump);
window.addEventListener("keydown", (event: KeyboardEvent) => {
  if ((event.code === "Space" || event.code === "ArrowUp") && !event.repeat && !(event.target instanceof HTMLButtonElement)) {
    event.preventDefault();
    jump();
  }
});
draw();`);
const four=three.replace('let running: boolean = false;',`let score: number = 0;
let counted: boolean = false;
let running: boolean = false;`).replace('function update(dt: number): void {',`function overlaps(): boolean {
  return PLAYER_X < ox + OBSTACLE_W && PLAYER_X + PLAYER_W > ox &&
         y < GROUND && y + PLAYER_H > GROUND - OBSTACLE_H;
}

function update(dt: number): void {`).replace('  if (ox + OBSTACLE_W < 0) ox = 600;',`  if (overlaps()) {
    running = false;
    document.getElementById("status")!.textContent = "Game over. Restart to try again.";
    return;
  }
  if (!counted && ox + OBSTACLE_W <= PLAYER_X) {
    counted = true;
    score += 1;
    document.getElementById("score")!.textContent = "Score: " + score;
  }
  if (ox + OBSTACLE_W < 0) {
    ox = 600;
    counted = false;
  }`).replace('  speed = BASE_SPEED;\n  running',`  speed = BASE_SPEED;
  score = 0;
  counted = false;
  document.getElementById("score")!.textContent = "Score: 0";
  running`);
const five=four.replace('const BASE_SPEED: number = 180;',`const BASE_SPEED: number = 180;
const MAX_SPEED: number = 300;`).replace('    score += 1;',`    score += 1;
    speed = Math.min(MAX_SPEED, BASE_SPEED + score * 10);`).replace('"Score: " + score;', '"Score: " + score + " | Speed: " + speed;').replace('"Score: 0";', '"Score: 0 | Speed: " + speed;');
window.LESSONS=[
{title:'Draw the world',goal:'Create the player with position, size and color. Connect TypeScript variables to a visible result.',tasks:['Find the TODO comment in draw().','Set ctx.fillStyle to a named color, such as "royalblue". Open Color choices for ideas.','Call ctx.fillRect using PLAYER_X, y, PLAYER_W and PLAYER_H.','Run the code. Try a different player color and predict the result.'],hint:player,test:'A rectangle appears on the ground. Change its color; only its appearance should change.',start:first,finish:one},
{title:'Make the world move',goal:'Keep your existing drawing. Build an animation loop and move the obstacle while the runner stays fixed.',tasks:['Add obstacle dimensions, speed, position and animation state above draw().','Add a new obstacle rectangle inside draw(), after your player rectangle. Keep your own player color.','Create update(dt) to move left and wrap. Add loop(now) using requestAnimationFrame.','Create start(), reset state and connect the Start button. Compare the checkpoint if needed.'],hint:'ox -= speed * dt;\nif (ox + OBSTACLE_W < 0) ox = 600;\n// Convert milliseconds to seconds in loop().',test:'Start the game. The obstacle travels left and wraps. Restart resets position; the player stays still.',start:one,finish:two},
{title:'Jump and gravity',goal:'Transfer Blocks and Game Studio velocity rules to seconds-based web physics.',tasks:['Declare GRAVITY, JUMP and vy above draw().','Add jump() with a grounded check.','At the start of update(dt), apply gravity and move. Land only at ground level or below while vy >= 0.','Reset vy in start(). Bind the Jump button and Space/Up.'],hint:'vy += GRAVITY * dt;\ny += vy * dt;\nif (y >= GROUND - PLAYER_H && vy >= 0) {\n  y = GROUND - PLAYER_H;\n  vy = 0;\n}',test:'Start and jump. The player lands again. A midair second press must not launch another jump.',start:two,finish:three},
{title:'Collision and score',goal:'Use overlap, game state and a one-point-per-obstacle rule.',tasks:['Declare score and counted.','Create overlaps() before update().','After obstacle movement, stop the game on overlap; otherwise count a clean pass once.','Reset counted at wrap and reset score/counting in start().'],hint:'if (overlaps()) {\n  running = false;\n  return;\n}\nif (!counted && ox + OBSTACLE_W <= PLAYER_X) {\n  counted = true;\n  score += 1;\n}',test:'Intentionally collide and check that the game stops. Restart, jump cleanly and verify one point.',start:three,finish:four},
{title:'Make it your own',goal:'Make a purposeful game design change and prepare an independent website.',tasks:['Add MAX_SPEED = 300 near BASE_SPEED.','After score increases, update speed using Math.min.','Show speed in score text. Keep your earlier changes or try an original title and palette in HTML and CSS.','Test a collision, restart and clean pass. Record one design choice. Save your source and export your game.'],hint:'speed = Math.min(MAX_SPEED, BASE_SPEED + score * 10);',test:'Each clean pass increases speed by 10 up to 300. Restart returns to the starting speed. The exported HTML works without the editor.',start:four,finish:five}
].map((l,i)=>({...l,id:i+1,starter:{'index.html':html,'style.css':css,'main.ts':l.start},complete:{'index.html':html,'style.css':css,'main.ts':l.finish}}));
// Project descriptor: the editor reads this metadata; runtimes and modules can be added independently.
window.STUDIO_PROJECT = {
  id: 'endless-runner-canvas',
  title: 'Build your own Endless Runner',
  runtime: 'canvas-typescript',
  entry: 'main.ts',
  html: 'index.html',
  css: 'style.css',
  files: ['index.html', 'style.css', 'main.ts'],
  lessons: window.LESSONS
};
})();
