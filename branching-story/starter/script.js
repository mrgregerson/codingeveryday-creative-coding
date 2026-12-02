const scenes = {
  "start": {
    "title": "Be a museum detective",
    "text": "You find a notebook and a typewriter. Which will you examine first?",
    "choices": [
      {
        "text": "Inspect the notebook",
        "to": "notebook"
      },
      {
        "text": "Inspect the typewriter",
        "to": "typewriter"
      }
    ]
  },
  "notebook": {
    "title": "Examine the notebook",
    "text": "You notice handwritten marks on paper. What else would help you interpret it?",
    "choices": [
      {
        "text": "Look for the writer and date",
        "to": "evidence"
      },
      {
        "text": "Compare with the typewriter",
        "to": "typewriter"
      }
    ]
  },
  "typewriter": {
    "title": "Examine the typewriter",
    "text": "You see keys and a place to hold paper. How could the museum explain its use?",
    "choices": [
      {
        "text": "Look for evidence of its use",
        "to": "evidence"
      },
      {
        "text": "Compare with the notebook",
        "to": "notebook"
      }
    ]
  },
  "evidence": {
    "title": "Curator challenge",
    "text": "A label should distinguish what you can observe from what you infer. Find a trustworthy record before claiming an owner or date. What could your label say?",
    "choices": [
      {
        "text": "Return to the exhibit entrance",
        "to": "start"
      }
    ]
  }
};
const el = id => document.getElementById(id);
let current='start',history=[];
function render(focus=true){const scene=scenes[current];el('scene').textContent=scene.title;el('story').textContent=scene.text;el('choices').replaceChildren();scene.choices.forEach(c=>{const b=document.createElement('button');b.textContent=c.text;b.onclick=()=>go(c.to);el('choices').append(b);});el('back').disabled=history.length===0;el('status').textContent='Location: '+scene.title;if(focus)el('scene').focus();}
function go(to){if(!scenes[to])return;history.push(current);/* TODO: assign current to the chosen destination */ render();}
el('back').onclick=()=>{if(history.length){current=history.pop();render();}};el('restart').onclick=()=>{current='start';history=[];render();};render(false);