const worker=new Worker('practice.js');
const label=document.getElementById('total');
function fail(){
  label.textContent='Could not open SQLite. Reload to try again.';
  worker.terminate();
}
worker.onerror=fail;
worker.onmessage=({data})=>{
  if(data.error)return fail();
  const total=data.rows.reduce((sum,row)=>sum+row[1],0);
  label.textContent=total+' votes';
  document.getElementById('query').textContent=data.answer;
  for(const [name,count] of data.rows){
    const li=document.createElement('li');
    const line=document.createElement('div');
    line.className='bar';
    const title=document.createElement('strong');
    title.textContent=name;
    const value=document.createElement('span');
    value.textContent=count+(count===1?' vote':' votes');
    line.append(title,value);
    const track=document.createElement('div');
    track.className='track';
    const fill=document.createElement('div');
    fill.className='fill';
    fill.style.width=(total?100*count/total:0)+'%';
    track.append(fill);
    li.append(line,track);
    document.getElementById('chart').append(li);
  }
  worker.terminate();
};
worker.postMessage({report:true});
