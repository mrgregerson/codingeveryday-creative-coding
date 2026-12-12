import {test} from 'node:test';
import assert from 'node:assert/strict';
import {constructionCheckpoint} from './construction-checkpoints.js';
import {LEARN_SAMPLES,buildLearnProject,buildCompletedLearnProject} from './learn-samples.js';
import {learningSteps} from './learning-progress.js';
const source=p=>Object.fromEntries(p.entries.filter(n=>typeof n.text==='string').map(n=>[n.path,n.text]));
test('Construction checkpoints use stable activity IDs and unique literal source anchors in sequence',()=>{
 const id='stringart',lesson=LEARN_SAMPLES.find(s=>s.id===id),keys=learningSteps(id),original=source(buildLearnProject(id)),files={...original};
 assert.equal(keys.length,5);
 for(const [i,key] of keys.entries()){
  const c=constructionCheckpoint(id,false,key);
  assert.ok(c);assert.equal(c.file,lesson.steps[i].file);assert.ok(['observe','replace','choice'].includes(c.kind));assert.ok(c.note.length>12);
  assert.equal(files[c.file].split(c.before).length,2,key+' unique anchor');
  if(c.kind==='observe')assert.equal(c.after,undefined);
  else{assert.ok(c.after&&c.after!==c.before);files[c.file]=files[c.file].replace(c.before,c.after)}
 }
 assert.deepEqual(files,source(buildCompletedLearnProject(id)),'Reference edits reconstruct completed example exactly');
 assert.deepEqual(source(buildLearnProject(id)),original,'Starter remains independent');
});
test('Optional checkpoints are read-only examples and existing modules remain compatible',()=>{
 for(const s of LEARN_SAMPLES.filter(s=>s.id!=='stringart'))for(const key of learningSteps(s.id))assert.equal(constructionCheckpoint(s.id,false,key),null);
 assert.equal(constructionCheckpoint('stringart',true,'trace-line'),null);
 assert.equal(constructionCheckpoint('stringart',false,'unknown'),null);
 assert.equal(constructionCheckpoint('unknown',false,'trace-line'),null);
 const c=constructionCheckpoint('stringart',false,'build-loop');c.before='changed';assert.notEqual(constructionCheckpoint('stringart',false,'build-loop').before,'changed');
});
