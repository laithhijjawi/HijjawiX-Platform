let camera=null,scanEpoch=0
function stopScan(){
 scanEpoch++
 for(const t of camera?.getTracks()||[])t.stop()
 camera=null
 $('lens').srcObject=null
 $('scanner').hidden=true
}
function readInvite(raw){
 try{
  const url=new URL(raw)
  if(url.origin!==location.origin||url.pathname!=='/rift/')return null
  const pin=url.searchParams.get('room')
  return /^[A-Z2-9]{8}$/.test(pin)?pin:null
 }catch{return null}
}
async function scanRoom(){
 stopScan()
 const epoch=scanEpoch,video=$('lens'),hint=$('scanHint')
 $('scanner').hidden=false;hint.textContent='اسمح بالكاميرا ووجّهها نحو رمز الغرفة'
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:720}},audio:false})
  if(epoch!==scanEpoch){stream.getTracks().forEach(t=>t.stop());return}
  camera=stream;video.srcObject=stream;await video.play()
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true})
  function inspect(){
   if(epoch!==scanEpoch)return
   if(video.videoWidth&&video.readyState>=2){
    const w=video.videoWidth,h=video.videoHeight,size=Math.min(w,h)
    canvas.width=canvas.height=Math.min(size,540)
    g.drawImage(video,(w-size)/2,(h-size)/2,size,size,0,0,canvas.width,canvas.height)
    const qr=jsQR(g.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,{inversionAttempts:'dontInvert'})
    if(qr){
     const pin=readInvite(qr.data)
     if(pin){stopScan();$('pin').value=pin;connect(true);return}
     hint.textContent='هذا الرمز ليس دعوة غرفة RIFT'
    }
   }
   setTimeout(inspect,160)
  }
  inspect()
 }catch{
  if(epoch===scanEpoch){stopScan();statusText('تعذّر فتح الكاميرا. اسمح باستخدامها أو أدخل رمز الغرفة.')}
 }
}
