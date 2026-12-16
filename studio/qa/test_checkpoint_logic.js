// Logic-only test: the Phaser engine and physical collision are NOT simulated.
// The stub verifies that the teaching code calls the expected Phaser API.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..'),ts=(()=>{try{return require('typescript')}catch{return require(path.join(root,'libs/typescript.js'))}})();
const context=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(path.join(root,'phaser-lessons.js'),'utf8'),context);
const lessons=context.window.STUDIO_PHASER_PROJECT.lessons;
const text=ts.transpileModule(lessons.at(-1).finish,{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
let lastScene,paused=false,restarted=false,random=0;
const events=()=>({on(){},off(){},once(){}});
function node(){return {body:{blocked:{down:true},setSize(w,h){this.w=w;this.h=h;return this},setOffset(x,y){this.ox=x;this.oy=y;return this}},setOrigin(){return this},setCollideWorldBounds(){return this},setGravityY(v){this.gravity=v;return this},setVelocityX(v){this.vx=v;return this},setVelocityY(v){this.vy=v;return this},setAngle(v){this.angle=v;return this},setTint(){return this},clearTint(){return this},setText(t){this.text=t;return this},destroy(){this.destroyed=true}};}
class Scene{constructor(){const keys={};let sprites=[];this.add={rectangle:()=>node(),graphics:()=>({fillStyle(){},fillRect(){},generateTexture(){},destroy(){}}),text:(x,y,t)=>Object.assign(node(),{text:t})};this.textures={exists:()=>false};this.input={...events(),keyboard:{addKey:k=>keys[k]??(keys[k]={isDown:false,just:false})}};this.events=events();this.physics={add:{existing(){},sprite:()=>node(),collider(){},group:()=>({create:(x,y,texture)=>{const o=Object.assign(node(),{x,y,texture});sprites.push(o);return o},getChildren:()=>sprites}),overlap:(p,o,fn)=>{this.hit=fn}},pause:()=>paused=true,resume:()=>paused=false};this.scene={restart:()=>restarted=true};this.time={now:100};}}
const Phaser={Scene,CANVAS:1,Scale:{FIT:1,CENTER_BOTH:1},Input:{Keyboard:{JustDown:k=>{const v=k.just;k.just=false;return v}}},Math:{Between:()=>random},Game:class{constructor(config){lastScene=new config.scene();lastScene.create()}}};
const document={createElement:()=>({getContext:()=>({fillStyle:'#000000'})})};
vm.runInNewContext(text,{Phaser,document});const s=lastScene;
assert.equal(paused,true);assert.equal(s.hasStarted,false);assert.equal(s.score,0);
s.jumpKey.just=true;s.update(100,16);assert.equal(s.hasStarted,true);assert.equal(paused,false);assert.equal(s.score,0);
s.tryJump();assert.equal(s.player.vy,-720);s.player.body.blocked.down=false;s.player.vy=0;s.tryJump();assert.equal(s.player.vy,0);s.player.body.blocked.down=true;
s.downKey.isDown=true;s.update(200,16);assert.equal(s.isSliding,true);assert.equal(s.player.body.h,55);assert.equal(s.player.body.oy,65);s.player.vy=0;s.tryJump();assert.equal(s.player.vy,0);s.downKey.isDown=false;s.update(216,16);assert.equal(s.isSliding,false);assert.equal(s.player.body.h,110);assert.equal(s.player.body.oy,10);
s.spawnObstacle();random=1;s.spawnObstacle();const obstacles=s.obstacles.getChildren();assert.equal(obstacles[0].texture,'hurdle');assert.equal(obstacles[0].y,540);assert.equal(obstacles[1].texture,'bar');assert.equal(obstacles[1].y,435);
s.onTouchStart({x:200,y:200});s.onTouchMove({x:200,y:270,isDown:true});assert.equal(s.isSliding,true);assert.equal(s.touchActive,false);s.tryJump();assert.equal(s.touchSlideUntil,0);assert.equal(s.isSliding,false);assert(s.player.vy<0);
s.update(10000,100000);assert.equal(s.speed,900);assert(s.score>0);s.hit();assert.equal(s.gameIsOver,true);assert.equal(paused,true);const score=s.score;s.update(10016,16);assert.equal(s.score,score);s.restartKey.just=true;s.update(10032,16);assert.equal(restarted,true);
console.log('Final checkpoint logic/API-call tests passed (stub only): start, grounded jump, held-slide guard, offsets, both hazard types, touch slide/jump, cap, score freeze and restart request.');
