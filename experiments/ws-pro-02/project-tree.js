// Project tree is independent of Monaco and of the browser storage layer.
export const languageFor=path=>({py:import.meta.env?.MODE==='python'?'python':'plaintext',html:'html',htm:'html',css:'css',js:'javascript',mjs:'javascript',ts:'typescript',json:'json',md:'markdown',txt:'plaintext',svg:'xml'}[path.split('.').pop().toLowerCase()]||'plaintext');
export function validatePath(path){
 if(typeof path!=='string'||!path||path.length>240||path!==path.trim())throw Error('Enter a relative project path (maximum 240 characters).');
 const parts=path.split('/');
 if(parts.length>12||parts.some(p=>!p||p.length>80||p==='.'||p==='..'||! /^[A-Za-z0-9_][A-Za-z0-9_. -]*$/.test(p)||p.endsWith('.')||p.endsWith(' ')||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p)||['__proto__','constructor','prototype'].includes(p.toLowerCase())))throw Error('Invalid project path. Use letters, numbers, spaces, hyphens or underscores; no absolute paths or dot segments.');
 return path;
}
const parent=p=>p.includes('/')?p.slice(0,p.lastIndexOf('/')):'';
export class ProjectTree{
 #entries=new Map();#next=1;
 constructor(paths=[]){for(const p of paths)this.create(p,'file')}
 static restore(entries){const t=new ProjectTree();if(!Array.isArray(entries))throw Error('Invalid project entries.');const ids=new Set();let max=0;const rows=entries.map(n=>{if(!n||!['file','folder'].includes(n.kind)||typeof n.id!=='string'||!/^entry-[1-9][0-9]{0,8}$/.test(n.id)||ids.has(n.id))throw Error('Invalid or duplicate entry identity.');ids.add(n.id);max=Math.max(max,Number(n.id.slice(6)));return {id:n.id,path:n.path,kind:n.kind}});t.#validateGraph(rows);t.#entries=new Map(rows.map(n=>[n.path,n]));t.#next=max+1;return t}
 entries(){return [...this.#entries.values()].map(x=>({...x}))}
 get(path){const n=this.#entries.get(path);return n?{...n}:null}
 children(folder=''){return this.entries().filter(n=>parent(n.path)===folder).sort((a,b)=>Number(b.kind==='folder')-Number(a.kind==='folder')||a.path.localeCompare(b.path))}
 #validateGraph(entries){
  if(entries.length>200)throw Error('Project limit: 200 files and folders.');
  const seen=new Set(),map=new Map(entries.map(n=>[n.path,n]));
  for(const n of entries){validatePath(n.path);const key=n.path.toLowerCase();if(seen.has(key))throw Error('A file or folder already uses that name.');seen.add(key);const p=parent(n.path);if(p&&map.get(p)?.kind!=='folder')throw Error('Parent folder does not exist.');}
 }
 create(path,kind){validatePath(path);if(!['file','folder'].includes(kind))throw Error('Invalid entry type.');
  if(this.#next>999999999)throw Error('Entry identity limit reached.');const n={id:'entry-'+this.#next,path,kind};this.#validateGraph([...this.#entries.values(),n]);this.#entries.set(path,n);this.#next++;return {...n}}
 rename(from,to){const node=this.#entries.get(from);if(!node)throw Error('Entry not found.');validatePath(to);
  if(from===to)return [];
  if(to.toLowerCase().startsWith(from.toLowerCase()+'/'))throw Error('Cannot move a folder into itself.');
  const affected=this.entries().filter(n=>n.path===from||n.path.startsWith(from+'/'));
  const moves=affected.map(n=>({from:n.path,to:to+n.path.slice(from.length),id:n.id,kind:n.kind}));
  const replacements=new Map(moves.map(m=>[m.from,m.to]));
  const next=this.entries().map(n=>({...n,path:replacements.get(n.path)||n.path}));this.#validateGraph(next);
  this.#entries=new Map(next.map(n=>[n.path,n]));return moves;
 }
 remove(path){if(!this.#entries.has(path))throw Error('Entry not found.');const removed=this.entries().filter(n=>n.path===path||n.path.startsWith(path+'/'));for(const n of removed)this.#entries.delete(n.path);return removed}
}
