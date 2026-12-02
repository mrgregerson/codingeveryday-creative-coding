const objects = [
  {
    "id": "notebook",
    "en": {
      "name": "Notebook",
      "label": "Paper and pencil store handwritten ideas.",
      "prompt": "What clues show how a writer made marks?"
    },
    "es": {
      "name": "Cuaderno",
      "label": "El papel y el lápiz permiten guardar ideas escritas a mano.",
      "prompt": "¿Qué pistas muestran cómo una persona hizo las marcas?"
    },
    "art": "<rect x=\"15\" y=\"10\" width=\"70\" height=\"80\" rx=\"5\" fill=\"#e8c589\" stroke=\"#775839\" stroke-width=\"3\"/><path d=\"M30 12 V88 M39 30 H74 M39 45 H74 M39 60 H74\" stroke=\"#806d59\" stroke-width=\"3\"/>"
  },
  {
    "id": "typewriter",
    "en": {
      "name": "Typewriter",
      "label": "Keys move type onto paper in many mechanical typewriters.",
      "prompt": "How might you correct a mistake on paper?"
    },
    "es": {
      "name": "Máquina de escribir",
      "label": "En muchas máquinas de escribir mecánicas, las teclas permiten imprimir caracteres en el papel.",
      "prompt": "¿Cómo podrías corregir un error en el papel?"
    },
    "art": "<rect x=\"30\" y=\"6\" width=\"40\" height=\"48\" fill=\"#fff\" stroke=\"#626e76\"/><rect x=\"10\" y=\"36\" width=\"80\" height=\"48\" rx=\"8\" fill=\"#496d77\"/><path d=\"M23 53 H77 M23 63 H77 M23 73 H77\" stroke=\"#e8e0ce\" stroke-width=\"4\" stroke-dasharray=\"5 3\"/>"
  },
  {
    "id": "computer",
    "en": {
      "name": "Computer",
      "label": "Digital text can be edited before it is saved or shared.",
      "prompt": "How can you revise text before sharing it?"
    },
    "es": {
      "name": "Computadora",
      "label": "El texto digital se puede editar antes de guardarlo o compartirlo.",
      "prompt": "¿Cómo puedes revisar el texto antes de compartirlo?"
    },
    "art": "<rect x=\"12\" y=\"10\" width=\"76\" height=\"54\" rx=\"6\" fill=\"#536c7f\"/><rect x=\"20\" y=\"18\" width=\"60\" height=\"38\" fill=\"#d6eee8\"/><path d=\"M30 28 H67 M30 38 H59 M50 64 V79 M29 80 H71\" stroke=\"#436d69\" stroke-width=\"4\"/>"
  }
];
const byId = id => objects.find(o => o.id===id);
const el = id => document.getElementById(id);
const art = o => `<svg aria-hidden="true" viewBox="0 0 100 100" class="detail-art">${o.art}</svg>`;
const ui={en:{title:'Ways to record ideas',intro:'Choose an illustrated object to explore. Change language at any time.',home:'Gallery',reset:'Reset visit',prev:'Previous object',next:'Next object',question:'Look closely',back:'Back to gallery',progress:'Objects explored',credit:'Original teaching illustrations; not cataloged artifacts. No personal information is collected.'},es:{title:'Formas de registrar ideas',intro:'Elige un objeto ilustrado para explorarlo. Cambia de idioma en cualquier momento.',home:'Galería',reset:'Reiniciar visita',prev:'Objeto anterior',next:'Objeto siguiente',question:'Observa con atención',back:'Volver a la galería',progress:'Objetos explorados',credit:'Ilustraciones didácticas originales; no son objetos catalogados. No se recopilan datos personales.'}};
let lang='en', selected=null;const visited=new Set();
function render(focus=false){const t=ui[lang];document.documentElement.lang=lang;['title','intro','home','reset','prev','next','question','credit'].forEach(id=>el(id).textContent=t[id]);el('galleryBack').textContent=t.back;el('en').setAttribute('aria-pressed',String(lang==='en'));el('es').setAttribute('aria-pressed',String(lang==='es'));el('progress').textContent=t.progress+': '+visited.size+' / '+objects.length;el('gallery').replaceChildren();objects.forEach((o,i)=>{const b=document.createElement('button');b.className='tile';b.dataset.object=o.id;b.innerHTML=art(o)+`<span>${i+1}. ${o[lang].name}${visited.has(o.id)?' ✓':''}</span>`;b.onclick=()=>openObject(o.id);el('gallery').append(b);});el('gallery').hidden=selected!==null;el('detail').hidden=selected===null;if(selected){const o=byId(selected),i=objects.indexOf(o);el('name').textContent=o[lang].name;el('picture').innerHTML=art(o);el('label').textContent=o[lang].label;el('prompt').textContent=o[lang].prompt;el('prev').disabled=i===0;el('next').disabled=i===objects.length-1;if(focus)el('name').focus();}else if(focus){el('gallery').querySelector('button')?.focus();}}
function openObject(id){if(!byId(id))return;selected=id;/* TODO: record this object in visited */ render(true);}
function goHome(){selected=null;render(true);}
function setLanguage(l){lang=l;render(false);if(selected)el('name').focus();else el(l).focus();}
el('en').onclick=()=>setLanguage('en');el('es').onclick=()=>setLanguage('es');el('home').onclick=goHome;el('galleryBack').onclick=goHome;el('reset').onclick=()=>{visited.clear();selected=null;render(true);};el('prev').onclick=()=>{const i=objects.findIndex(o=>o.id===selected);if(i>0)openObject(objects[i-1].id);};el('next').onclick=()=>{const i=objects.findIndex(o=>o.id===selected);if(i>=0&&i<objects.length-1)openObject(objects[i+1].id);};render();