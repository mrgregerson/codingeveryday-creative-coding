import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import HtmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import CssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import JsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import TsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
self.MonacoEnvironment={getWorker(_,label){return new (label==='html'?HtmlWorker:label==='css'?CssWorker:label==='json'?JsonWorker:label==='javascript'||label==='typescript'?TsWorker:EditorWorker)()}};
export {monaco};
export const sourceEditorOptions=Object.freeze({automaticLayout:true,occurrencesHighlight:'off',minimap:{enabled:false},tabSize:2,lineNumbers:'on',wordWrap:'on',wrappingIndent:'same'});
