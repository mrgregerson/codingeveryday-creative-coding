// Deliberately narrow SVG image profile, not a general SVG sanitizer.
// Reject rather than rewrite. Accepted bytes can be exported unchanged.
export const SVG_LIMIT=250000;
const NS='http://www.w3.org/2000/svg';
const allowed=new Set(['svg','g','rect','circle','ellipse','line','polyline','polygon','path','title','desc','defs','linearGradient','radialGradient','stop']);
const attrs=new Set(['id','width','height','viewBox','preserveAspectRatio','x','y','x1','x2','y1','y2','cx','cy','r','rx','ry','fx','fy','fr','d','points','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-miterlimit','stroke-dasharray','stroke-dashoffset','fill-rule','clip-rule','opacity','fill-opacity','stroke-opacity','transform','gradientTransform','gradientUnits','spreadMethod','offset','stop-color','stop-opacity']);
const number=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
function dimension(s){if(typeof s!=='string'||!number.test(s))throw Error('SVG requires explicit numeric width and height.');const n=Number(s);if(!Number.isFinite(n)||n<1||n>4096)throw Error('SVG dimensions must be 1–4096 CSS pixels.');return n}
function paint(s){return /^(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]{1,30}|(?:rgb|rgba|hsl|hsla)\([0-9.,% +\-]+\)|url\(#[A-Za-z_][\w.-]{0,79}\))$/.test(s)}
function fail(message){throw Error('Unsupported SVG image: '+message)}
export function validateSvgBytes(bytes){
 if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>SVG_LIMIT)fail('size exceeds 250 KB or empty');
 let xml;try{xml=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{fail('UTF-8 required')}
 if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(xml)||xml.includes('&'))fail('entities and control characters are not supported');
 xml=xml.replace(/^\s*<\?xml\s+version=(?:"1\.0"|'1\.0')(?:\s+encoding=(?:"UTF-8"|'UTF-8'))?\s*\?>/i,'');
 const stack=[],ids=new Set();let root=null,count=0,closed=false,i=0;
 while(i<xml.length){
  if(xml[i]!=='<'){const end=xml.indexOf('<',i),j=end<0?xml.length:end,body=xml.slice(i,j);if(body.trim()&&!['title','desc'].includes(stack.at(-1)))fail('unexpected text');i=j;continue}
  if(xml.startsWith('<!--',i)){const j=xml.indexOf('-->',i+4);if(j<0||xml.slice(i+4,j).includes('--'))fail('invalid comment');i=j+3;continue}
  const end=xml.indexOf('>',i+1);if(end<0)fail('unclosed tag');
  const token=xml.slice(i+1,end);i=end+1;
  const close=token.match(/^\/([A-Za-z][A-Za-z0-9]*)\s*$/);
  if(close){if(stack.pop()!==close[1])fail('mismatched closing tag');if(!stack.length)closed=true;continue}
  const match=token.match(/^([A-Za-z][A-Za-z0-9]*)(?=\s|\/?$)/);
  if(!match||!allowed.has(match[1])||closed)fail('element or markup not allowed');
  const tag=match[1],self=/\/\s*$/.test(token),rest=token.slice(tag.length,self?token.lastIndexOf('/'):undefined),values=Object.create(null);let pos=0;
  const re=/\s+([A-Za-z][A-Za-z0-9-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;
  while(pos<rest.length){if(!rest.slice(pos).trim())break;re.lastIndex=pos;const a=re.exec(rest);if(!a)fail('malformed or namespaced attribute');pos=re.lastIndex;const key=a[1],value=a[2]??a[3];
   if(Object.hasOwn(values,key)||value.length>50000||/[<>&\x00-\x1f\\]/.test(value))fail('invalid attribute');
   if(key==='xmlns'){if(root||tag!=='svg'||value!==NS)fail('namespace')}
   else if(!attrs.has(key))fail('attribute '+key+' not allowed');
   else if(key==='id'){if(!/^[A-Za-z_][\w.-]{0,79}$/.test(value)||ids.has(value))fail('invalid or duplicate id');ids.add(value)}
   else if(['fill','stroke','stop-color'].includes(key)){if(!paint(value))fail('unsupported paint')}
   else if(key==='d'){if(!/^[MmZzLlHhVvCcSsQqTtAa0-9eE+.,\s-]+$/.test(value))fail('invalid path data')}
   else if(['transform','gradientTransform'].includes(key)){if(!/^(?:\s*(?:matrix|translate|scale|rotate|skewX|skewY)\([0-9eE+.,\s-]+\)\s*)+$/.test(value))fail('invalid transform')}
   else if(!/^[A-Za-z0-9eE+.,% \-]+$/.test(value))fail('unsupported attribute value');
   values[key]=value;
  }
  if(!root){if(tag!=='svg'||values.xmlns!==NS)fail('SVG root and namespace required');const width=dimension(values.width),height=dimension(values.height);if(width*height>12000000)fail('pixel budget');if(values.viewBox){const v=values.viewBox.trim().split(/[\s,]+/).map(Number);if(v.length!==4||v.some(x=>!Number.isFinite(x))||v[2]<=0||v[3]<=0)fail('viewBox')}root={width,height}}
  else if(tag==='svg'||!stack.length||['title','desc'].includes(stack.at(-1)))fail('unexpected nested element');
  if(++count>2000||stack.length>=32)fail('complexity limit');
  if(!self)stack.push(tag);else if(!stack.length)closed=true;
 }
 if(!root||stack.length||!closed)fail('incomplete SVG');
 return root;
}
