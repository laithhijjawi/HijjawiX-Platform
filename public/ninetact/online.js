const $=id=>document.getElementById(id);
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
export function online(tr,apply){
  let id=new URLSearchParams(location.search).get('room'),key,view,busy=false,timeout,error='',pending=false;
  if(!/^[a-f0-9]{32}$/.test(id))id=null;
  const url=()=>location.origin+'/ninetact/?room='+id;
  function render(){
    $('create').hidden=!!id;
    $('leave').hidden=!id;
    $('invite').hidden=!view||view.ready;
    $('join').hidden=!pending;
    $('roomText').textContent=error||(pending?tr('دعوة للعب مع صديق','A friend invited you'):!view?'':tr('أنت ','You are ')+(view.seat===1?'X':'O')+(view.ready?tr(' · متصل',' · Online'):tr(' · بانتظار صديقك',' · Waiting for a friend')));
    $('mode').disabled=!!id;
    $('skill').hidden=!!id||!!$('rival').selectedIndex;
    $('rival').hidden=!!id;
    $('reset').hidden=!!id&&!(view?.state.result&&view.seat===1);
  }
  async function send(op,index){
    if(!id)return;
    if(busy){
      if(op==='play'||op==='again'){
        const revision=view?.revision;
        setTimeout(()=>{if(view?.revision===revision)send(op,index)},150);
      }
      return;
    }
    clearTimeout(timeout);busy=true;
    let retry=true;
    try{
      const response=await fetch('/hx/room/'+id,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,key,index,revision:view?.revision,ultimate:!!$('mode').selectedIndex}),signal:AbortSignal.timeout(8000)});
      if(response.status===403||response.status===410){
        error=response.status===403?tr('الغرفة ممتلئة','Room full'):tr('انتهت صلاحية الغرفة','Room expired');
        retry=false;view=null;return;
      }
      if(response.status===409)return;
      if(!response.ok)throw Error();
      const next=await response.json(),changed=next.revision!==view?.revision;
      view=next;error='';
      if(changed) apply(view);
    }catch{error=tr('إعادة الاتصال…','Reconnecting…')}
    finally{
      busy=false;render();
      if(retry) timeout=setTimeout(()=>send(view?'state':op),document.hidden?12000:error?4000:view?.ready?1800:3000);
    }
  }
  function enter(op){
    pending=false;
    if(!id)id=random(16);
    if(!key)key=random(24);
    try{localStorage.setItem('nt:'+id,key)}catch{}
    history.replaceState(null,'',url());
    render();
    document.querySelectorAll(".cell").forEach(c=>c.disabled=true);
    send(op);
  }
  $('create').onclick=()=>enter('create');
  $('join').onclick=()=>enter('join');
  $('leave').onclick=()=>location.replace('/ninetact/');
  $('invite').onclick=async()=>{
    try{
      if(navigator.share)await navigator.share({title:'NINETACT',url:url()});
      else{await navigator.clipboard.writeText(url());$('invite').textContent=tr('تم النسخ ✓','Copied ✓')}
    }catch(e){if(e.name!=='AbortError')prompt('NINETACT',url())}
  };
  if(id){
    try{key=localStorage.getItem('nt:'+id)}catch{}
    if(key)send('join');else pending=true;
  }
  render();
  return {active:()=>!!id,locked:()=>!!id&&(!view?.ready||view.seat!==view.state.turn),send,render};
}
