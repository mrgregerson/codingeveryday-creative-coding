// Small, read-only inspector protocol. No HTML insertion or arbitrary evaluation.
export const INSPECT_STYLES=['display','position','box-sizing','width','height','color','background-color','font-family','font-size','font-weight','line-height','text-align','flex-direction','justify-content','align-items','gap','grid-template-columns','overflow','opacity','visibility','border-radius'];
export const BOX_SIDES=['top','right','bottom','left'];
export function collectElement(element,styles,sides){
 const cs=getComputedStyle(element),rect=element.getBoundingClientRect();
 const clipped=(value,max=160)=>String(value??'').slice(0,max);
 const props={};for(const name of styles)props[name]=clipped(cs.getPropertyValue(name));
 const box={};for(const group of ['margin','border','padding'])box[group]=sides.map(side=>clipped(cs.getPropertyValue(group+'-'+side+(group==='border'?'-width':'')),40));
 const num=v=>Math.max(0,Math.min(100000,Number(v)||0));
 const w=num(rect.width),h=num(rect.height);
 // offset/client dimensions are layout-space; bounding rect can include transforms.
 const layoutWidth=typeof element.clientWidth==='number'?num(element.clientWidth):w;
 const layoutHeight=typeof element.clientHeight==='number'?num(element.clientHeight):h;
 const contentWidth=Math.max(0,layoutWidth-box.padding.reduce((n,v,i)=>n+(i%2?(parseFloat(v)||0):0),0));
 const contentHeight=Math.max(0,layoutHeight-box.padding.reduce((n,v,i)=>n+(i%2?0:(parseFloat(v)||0)),0));
 const attrs={};for(const k of ['id','class','role','alt','title','type','aria-label'])if(element.hasAttribute(k))attrs[k]=clipped(element.getAttribute(k));
 const parents=[];for(let p=element.parentElement;p&&parents.length<8;p=p.parentElement)parents.unshift(clipped(p.localName+(p.id?'#'+p.id:''),80));
 return {tag:clipped(element.localName,40),attrs,parents,styles:props,box,rect:{width:w,height:h},content:{width:contentWidth,height:contentHeight},children:Math.min(10000,element.childElementCount)};
}
export function normalizeInspection(raw){
 if(!raw||typeof raw!=='object'||typeof raw.tag!=='string'||!/^[a-zA-Z][a-zA-Z0-9:-]{0,39}$/.test(raw.tag))return null;
 const clip=(v,max=160)=>typeof v==='string'?v.slice(0,max):'';
 const sizes=v=>v&&Number.isFinite(v.width)&&Number.isFinite(v.height)&&v.width>=0&&v.height>=0&&v.width<=100000&&v.height<=100000?{width:v.width,height:v.height}:null;
 const rect=sizes(raw.rect),content=sizes(raw.content);if(!rect||!content)return null;
 const attrs={},styles={},box={};
 for(const k of ['id','class','role','alt','title','type','aria-label'])if(typeof raw.attrs?.[k]==='string')attrs[k]=clip(raw.attrs[k]);
 for(const k of INSPECT_STYLES)styles[k]=clip(raw.styles?.[k]);
 for(const k of ['margin','border','padding']){const v=raw.box?.[k];if(!Array.isArray(v)||v.length!==4||v.some(s=>typeof s!=='string'))return null;box[k]=v.map(s=>clip(s,40))}
 return {tag:raw.tag,attrs,parents:Array.isArray(raw.parents)?raw.parents.slice(0,8).map(s=>clip(s,80)):[],styles,box,rect,content,children:Number.isInteger(raw.children)?Math.max(0,Math.min(10000,raw.children)):0};
}
