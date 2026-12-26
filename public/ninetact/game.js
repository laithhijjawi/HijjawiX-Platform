import {start,legal,play,choose} from './engine.js';
const $=id=>document.getElementById(id);
const grid=$('grid'), score=document.querySelectorAll('.score span');
let en=false,state,timer;
try{en=localStorage.getItem('hx-language')==='en'}catch{}
const tr=(ar,english)=>en?english:ar;
const symbol=n=>n===1?'X':n===-1?'O':n===2?'–':'';
const bot=()=>!$('rival').selectedIndex && state.turn===-1 && !state.result;
function language(){
  document.documentElement.lang=tr('ar','en');
  document.documentElement.dir=tr('rtl','ltr');
  $('lang').textContent=tr('EN','عربي');
  for(const el of document.querySelectorAll('[data-en]')){
    el.dataset.ar??=el.textContent;
    el.textContent=tr(el.dataset.ar,el.dataset.en);
  }
}
function draw(){
  const {cells,boards,result,turn,last,forced}=state;
  $('status').textContent=result===2?tr('تعادل','Draw'):result?tr('الفائز ','Winner ')+symbol(result):
    bot()?tr('يفكّر…','Thinking…'):tr('دور ','Turn ')+symbol(turn)+(forced>=0&&boards.length>1?tr(' · لوحة ',' · Board ')+(forced+1):'');
  $('share').hidden=!result;
  $('share').textContent=tr('شارك النتيجة','Share result');
  grid.replaceChildren();
  boards.forEach((v,b)=>{
    let box=grid;
    if(boards.length>1){
      box=document.createElement('div');
      box.className='small '+(v?'closed'+(v===-1?' o':''):forced===b||forced<0?'open':'');
      box.dataset.mark=symbol(v);
      grid.append(box);
    }
    for(let j=0;j<9;j++){
      const i=9*b+j,cell=document.createElement('button');
      cell.className='cell'+(cells[i]===-1?' o':'')+(last===i?' last':'');
      cell.textContent=symbol(cells[i]);
      cell.disabled=bot()||!legal(state,i);
      cell.setAttribute('aria-label',tr('لوحة ','Board ')+(b+1)+tr(' خانة ',' cell ')+(j+1)+' '+cell.textContent);
      cell.onclick=()=>move(i);
      box.append(cell);
    }
  });
}
function move(i){
  state=play(state,i);
  if(Math.abs(state.result)===1){
    const el=score[state.result===1?0:1];
    el.textContent=Number(el.textContent)+1;
  }
  draw();
  if(bot()) timer=setTimeout(()=>move(choose(state,$('skill').selectedIndex)),330);
}
function reset(){
  clearTimeout(timer);
  state=start(Boolean($('mode').selectedIndex));
  $('skill').hidden=Boolean($('rival').selectedIndex);
  draw();
}
for(const el of document.querySelectorAll('select')) el.onchange=()=>{
  score.forEach(s=>s.textContent=0);
  reset();
};
$('lang').onclick=()=>{
  en=!en;
  try{localStorage.setItem('hx-language',tr('ar','en'))}catch{}
  language();draw();
};
$('reset').onclick=reset;
$('share').onclick=async()=>{
  const text='NINETACT · '+$('mode').selectedOptions[0].textContent+' · '+$('status').textContent+' '+location.href;
  try{
    if(navigator.share) await navigator.share({text});
    else {await navigator.clipboard.writeText(text);$('share').textContent=tr('تم النسخ','Copied')}
  }catch(e){if(e.name!=='AbortError') window.prompt('NINETACT',text)}
};
language();reset();
