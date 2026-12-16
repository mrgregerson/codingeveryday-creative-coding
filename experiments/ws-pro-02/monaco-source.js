import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import HtmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import CssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import JsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import TsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import {startWorker} from './resource-registry.js';
const workers=new Map([
 ['html',HtmlWorker],['css',CssWorker],['json',JsonWorker],
 ['javascript',TsWorker],['typescript',TsWorker]
]);
self.MonacoEnvironment={getWorker(_,label){
 const WorkerClass=workers.get(label)??EditorWorker;
 return startWorker(WorkerClass===EditorWorker?'Editor':label.toUpperCase(),WorkerClass);
}};
export {monaco};
export const sourceEditorOptions=Object.freeze({automaticLayout:true,occurrencesHighlight:'off',minimap:{enabled:false},tabSize:2,lineNumbers:'on',wordWrap:'on',wrappingIndent:'same'});
