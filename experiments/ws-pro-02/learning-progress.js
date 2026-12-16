// Versioned, bounded learning context. No source execution or grading.
export const LEARNING_VERSION=1;
const catalog=Object.freeze({
 attendance:['review-data'],
 visitplan:['build-visit'],
 museum:["read-results","compare-joins","sort-tally"],
 flaskpoll:['vote'],
 club:['explore-files','run-navigate','change-site','extend-interaction','keep-work'],
 gallery:['view-gallery','device-sizes','box-model','import-image','design-change'],
 quiz:['predict-answer','event-handler','console','change-question','test-error'],
 exhibit:['explore-exhibit','sound-formats','try-video','import-replacement','export-exhibit'],
 debug:['predict-errors','repair-html','repair-js','inspect-compare'],
 portable:['second-page','organize-files','save-reopen','recover-copy','export-import'],
 stringart:["trace-line","build-loop","reverse-pairing","slider-event","customize-save"]
});
const repaired=['compare-html','compare-js','inspect-explain'];
export function learningSteps(lesson,solution=false){
 if(!Object.hasOwn(catalog,lesson)||typeof solution!=='boolean'||solution&&lesson!=='debug')throw Error('Unsupported learning module or variant. Keep your original backup.');
 return [...(solution?repaired:catalog[lesson])];
}
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
export function validateLearning(raw,entries){
 if(!plain(raw)||raw.version!==LEARNING_VERSION||typeof raw.lesson!=='string'||typeof raw.solution!=='boolean')throw Error('Unsupported learning progress version. Keep your original backup.');
 const steps=learningSteps(raw.lesson,raw.solution);
 if(!steps.includes(raw.step)||!Array.isArray(raw.checked)||raw.checked.length>steps.length||raw.checked.some(k=>!steps.includes(k))||!plain(raw.targets)||Object.keys(raw.targets).length!==steps.length||Object.keys(raw.targets).some(k=>!steps.includes(k)))throw Error('Invalid learning progress. Keep your original backup.');
 const ids=new Set(entries.filter(n=>n.kind==='file'&&!n.asset).map(n=>n.id));
 const targets={};for(const k of steps){const id=raw.targets[k];if(id!==null&&(typeof id!=='string'||!/^entry-[1-9][0-9]{0,8}$/.test(id)))throw Error('Invalid learning file reference.');targets[k]=ids.has(id)?id:null;}
 return {version:LEARNING_VERSION,lesson:raw.lesson,solution:raw.solution,step:raw.step,checked:steps.filter(k=>raw.checked.includes(k)),targets};
}
export function startLearning(lesson,solution,descriptors,entries){
 const steps=learningSteps(lesson,solution);
 if(steps.length!==descriptors.length)throw Error('Learning activity catalog mismatch.');
 return validateLearning({version:LEARNING_VERSION,lesson,solution,step:steps[0],checked:[],targets:Object.fromEntries(steps.map((k,i)=>[k,entries.find(n=>n.kind==='file'&&!n.asset&&n.path===descriptors[i].file)?.id??null]))},entries);
}
