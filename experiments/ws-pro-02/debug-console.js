// Explain common runtime diagnostics without rewriting learner code.
export const LOG_LIMIT=120;
export function normalizeLocation(location,files){
 if(!location||typeof location.path!=='string'||!Object.hasOwn(files,location.path)||typeof files[location.path]!=='string')return null;
 const line=location.line,column=location.column;
 if(!Number.isInteger(line)||line<1||line>files[location.path].split('\n').length||!Number.isInteger(column)||column<1||column>250001)return null;
 return {path:location.path,line,column};
}
export function explainDiagnostic(kind,message){
 const m=String(message);
 if(/ReferenceError|is not defined/i.test(m))return 'A name was used before it was defined, or its spelling or capitalization differs. Check the declaration and the line that uses it.';
 if(/Cannot read (properties|property) of (null|undefined)|null is not an object/i.test(m))return 'The code tried to read a value that does not exist yet. Check that the element ID or selector matches and that the value is available before using it.';
 if(/is not a function/i.test(m))return 'The code tried to call something that is not a function. Check the name, spelling and type of the value.';
 if(/SyntaxError|Unexpected token|Unexpected end of input/i.test(m))return 'JavaScript could not read the code. Look for missing or extra brackets, quotes, commas or parentheses, including on the preceding line.';
 if(/Missing or unsupported local page|Missing or unsupported (stylesheet|script|local image|local audio|local video)|Unsupported or missing local srcset/i.test(m))return 'Check the relative path, file extension and capitalization. Paths start from the page or stylesheet that contains the reference. External resources may be intentionally blocked in this preview.';
 if(/No ready signal/i.test(m))return 'The preview did not report that it finished starting. Stop it, check the code for long-running loops or startup errors, and run again.';
 if(kind==='network')return 'The isolated preview blocks some network requests and browser features. Use local project files; a published website can behave differently.';
 if(/Unhandled|rejection/i.test(m))return 'An asynchronous operation failed. Check its error message and handle the rejected promise with catch or try/catch.';
 if(kind==='error')return 'The program reported an error. Read the original message and check the relevant code before running again.';
 if(kind==='warn')return 'The preview reported a warning. The website may still run, but this item may need attention.';
 return '';
}
export function filterLogs(rows,level='all',query=''){
 const q=String(query).toLowerCase().trim();
 return rows.filter(r=>(level==='all'||r.kind===level||(level==='issues'&&['warn','error','network'].includes(r.kind)))&&(!q||[r.message,r.kind,r.location?.path||'',r.page||''].some(v=>String(v).toLowerCase().includes(q))));
}
