// The room owner simulates all computer players. Computer seats are reserved before joining.
let cpuCount=0,inviteURL=''
const validCount=n=>Number.isInteger(n)&&n>=0&&n<=4
const computer=a=>online?a.id>roundSeats.length:a!==me
function slotsFor(n){
 const bots=[[33,30],[110,113],[110,30],[33,113]]
 return [[47,72],[96,72],...bots.slice(0,n)]
}
function initSquad(){
 $('scan').onclick=scanRoom
 $('cancelScan').onclick=stopScan
 for(let i=0;i<=4;i++){
  const b=document.createElement('button')
  b.textContent=i
  b.onclick=()=>{
   if(link)return
   cpuCount=i;$('roomOptions').hidden=i===0
   for(const item of $('bots').children)item.setAttribute('aria-pressed',String(item===b))
   $('total').textContent='حتى '+(6-i)+' أصدقاء · '+i+' كمبيوتر'
   tone(340+i*80)
  }
  $('bots').append(b)
 }
 $('bots').firstChild.click()
 const pin=new URLSearchParams(location.search).get('room')?.toUpperCase()
 if(/^[A-Z2-9]{8}$/.test(pin)){
  lobby();$('pin').value=pin
  statusText('وصلتك دعوة. اضغط «انضم» للدخول.')
  history.replaceState(null,'',location.pathname)
 }
 $('pin').onkeydown=e=>{if(e.key==='Enter')$('join').click()}
 $('copyRoom').onclick=async()=>{
  try{await navigator.clipboard.writeText(inviteURL);$('copyRoom').textContent='تم النسخ ✓'}
  catch{prompt('رابط الدعوة',inviteURL)}
 }
 $('shareRoom').onclick=async()=>{
  if(!navigator.share)return $('copyRoom').click()
  try{await navigator.share({title:'RIFT',text:'تحدّاني في RIFT',url:inviteURL})}
  catch(e){if(e.name!=='AbortError')$('copyRoom').click()}
 }
 $('talk').onclick=toggleVoice
 $('music').onclick=()=>{
  audio()
  if(!sound){sound=true;musicOn=true;settings();save()}else musicOn=!musicOn
  try{localStorage.riftMusic=+musicOn}catch{}
  musicButton()
 }
 musicButton()
 window.addEventListener('pagehide',()=>{if(link)home();else stopVoice()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopVoice();stopScan()}})
 document.addEventListener('pointerdown',()=>{if(roomReady&&ac?.state==='suspended'){audio();$('voiceState').textContent=''}})
}
function showRoom(pin){
 inviteURL=new URL('/rift/?room='+pin,location.origin).href
 const qr=qrcode(0,'M')
 qr.addData(inviteURL);qr.make()
 $('qr').src=qr.createDataURL(6,24)
 $('roomCode').textContent=pin
 $('copyRoom').textContent='نسخ الرابط'
 $('invitation').hidden=false

}

// Incoming sound has its own gain, independent of the game soundtrack.
let localMic=null,micSource=null,voiceEpoch=0,requesting=false,worklet=null,loaded=null
let playback=null,speakingUntil=0
const streams=new Map()
function placeMic(target){
 const dock=$(target)
 dock.append($('talk'))
 if(target==='audioDock')$('hud').append($('voiceState'))
 else dock.append($('voiceState'))
 $('talk').hidden=!roomReady
 micLabel()
}
function micLabel(){
 $('talk').setAttribute('aria-pressed',String(!!localMic))
 $('talk').textContent=requesting?'إلغاء':localMic?'كتم المايك':'فتح المايك'
}
function muteMic(){
 voiceEpoch++;requesting=false
 micSource?.disconnect();micSource=null
 if(worklet){worklet.port.onmessage=null;worklet.disconnect();worklet=null}
 for(const track of localMic?.getTracks()||[])track.stop()
 localMic=null;micLabel()
 $('voiceState').textContent=''
}
function stopVoice(){
 muteMic();playback?.disconnect();playback=null;streams.clear();speakingUntil=0
}
function listen(data){
 if(!roomReady||document.hidden||!ac||data.byteLength!==1922)return
 const speaker=new Uint8Array(data)[0]
 let nextAudio=streams.get(speaker)||0
 if(ac.state!=='running'){$('voiceState').textContent='المس الشاشة لسماع المجموعة';return}
 if(!playback){playback=ac.createGain();playback.connect(ac.destination)}
 playback.gain.value=1/Math.sqrt(Math.max(1,seats.length-1))
 const time=ac.currentTime
 if(nextAudio>time+.24)return
 if(nextAudio<time+.005)nextAudio=time+.075
 const input=new Int16Array(data,2),buffer=ac.createBuffer(1,input.length,24000),out=buffer.getChannelData(0)
 for(let i=0;i<input.length;i++)out[i]=input[i]/32768
 const src=ac.createBufferSource()
 src.buffer=buffer;src.connect(playback);src.start(nextAudio)
 streams.set(speaker,nextAudio+buffer.duration);speakingUntil=time+.45
}
async function toggleVoice(){
 if(!roomReady)return
 if(localMic||requesting){muteMic();return}
 audio()
 if(!navigator.mediaDevices?.getUserMedia||!ac?.audioWorklet){$('voiceState').textContent='جرّب متصفحًا يدعم المايك';return}
 const epoch=++voiceEpoch
 requesting=true;micLabel()
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})
  if(epoch!==voiceEpoch){stream.getTracks().forEach(t=>t.stop());return}
  localMic=stream
  loaded??=ac.audioWorklet.addModule('./voice.js?v=4').catch(e=>{loaded=null;throw e})
  await loaded
  if(epoch!==voiceEpoch)return
  requesting=false
  micSource=ac.createMediaStreamSource(stream)
  worklet=new AudioWorkletNode(ac,'rift-voice')
  worklet.port.onmessage=({data})=>{
   if(epoch===voiceEpoch&&link?.readyState===1&&link.bufferedAmount<32000)link.send(data)
  }
  // The processor leaves its audio output silent, so there's no self-monitoring.
  micSource.connect(worklet);worklet.connect(ac.destination)
  stream.getAudioTracks()[0].onended=()=>{if(localMic===stream)muteMic()}
  micLabel();$('voiceState').textContent='المايك مفتوح'
 }catch(e){
  if(epoch===voiceEpoch){muteMic();$('voiceState').textContent=e.name==='NotAllowedError'?'اسمح للمايك من إعدادات المتصفح':'تعذّر فتح المايك'}
 }
}

// Original synth cues, bass pulses and a low-volume arpeggio.
let musicOn=true,beat=0,nextBeat=0,lastCount=0
try{musicOn=localStorage.riftMusic!=='0'}catch{}
function musicButton(){$('music').setAttribute('aria-pressed',String(musicOn&&sound))}
function note(hz,length,at,amp,type='sine',end=hz){
 if(!sound||!ac||ac.state==='closed')return
 const start=ac.currentTime+at,o=ac.createOscillator(),v=ac.createGain()
 o.type=type;o.frequency.setValueAtTime(hz,start);o.frequency.exponentialRampToValueAtTime(end,start+length)
 v.gain.setValueAtTime(.0001,start);v.gain.linearRampToValueAtTime(amp,start+.009)
 v.gain.exponentialRampToValueAtTime(.0001,start+length)
 o.connect(v);v.connect(ac.destination);o.start(start);o.stop(start+length+.01)
}
function tone(f,t=.16){
 const melody={530:[220,330,440],740:[554,659,880],820:[440,554,659,880,1108,1320],960:[659,988,1318],1100:[880,1108,1320,1760],140:[330,277,220,110],230:[230,196]}[f]||[f]
 melody.forEach((hz,i)=>{
  const at=i*(f===820||f===140?.12:.065)
  note(hz,t+.06,at,.105,'triangle')
  note(hz*2,t*.65,at,.032)
 })
 if([140,960,740].includes(f))note(150,.28,0,.15,'sine',42)
}
function soundtrack(){
 if(!ac||!sound||document.hidden)return
 if(mode==='count'){
  const n=Math.ceil(count)
  if(lastCount!==n){note(440,.16,0,.11);lastCount=n}
 }
 if(mode!=='run')return
 if(lastCount){note(880,.4,0,.13);lastCount=0}
 if(!musicOn||ac.currentTime<nextBeat)return
 nextBeat=ac.currentTime+.205
 const base=[110,87.31,130.81,98][Math.floor(beat/8)%4]
 const amp=(localMic||ac.currentTime<speakingUntil) ? .013 : .035
 if(!(beat%4))note(base,.72,0,amp*1.7,'triangle')
 if(!(beat%2))note(110,.13,0,amp*2,'sine',39)
 note(base*[2,3,4,6,4,3,4,3][beat%8],.26,0,amp)
 beat++
}
