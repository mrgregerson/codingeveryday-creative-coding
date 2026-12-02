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
let selected=null;
function selectObject(id){
  const o=byId(id); if(!o)return;
  selected=id;
  el('name').textContent=o.en.name; el('picture').innerHTML=art(o);
  el('label').textContent='TODO: show the selected object label'; el('prompt').textContent=o.en.prompt;
  el('status').textContent='Showing '+o.en.name;
  document.querySelectorAll('[data-object]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.object===id)));
}
function home(){selected=null;el('name').textContent='Welcome';el('picture').replaceChildren();el('label').textContent='Choose an object to read its label.';el('prompt').textContent='';el('status').textContent='Home';document.querySelectorAll('[data-object]').forEach(b=>b.setAttribute('aria-pressed','false'));}
objects.forEach((o,i)=>{const b=document.createElement('button');b.className='tile';b.dataset.object=o.id;b.setAttribute('aria-pressed','false');b.innerHTML=art(o)+`<span>${i+1}. ${o.en.name}</span>`;b.onclick=()=>selectObject(o.id);el('objects').append(b);});
el('home').onclick=home;document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;const i='123'.indexOf(e.key);if(e.key.length===1&&i>=0)selectObject(objects[i].id);if(e.key.toLowerCase()==='h')home();});
