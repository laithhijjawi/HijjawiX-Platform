// Average the input into 24 kHz mono, delivering one 40 ms PCM frame at a time.
class VoiceCapture extends AudioWorkletProcessor{
 constructor(){
  super();this.frame=new Int16Array(960)
  this.pos=this.phase=this.sum=this.samples=0
 }
 process(inputs){
  const input=inputs[0]?.[0]
  if(!input)return true
  for(const x of input){
   this.phase+=24000;this.sum+=x;this.samples++
   if(this.phase>=sampleRate){
    this.frame[this.pos++]=Math.round(Math.max(-1,Math.min(1,this.sum/this.samples))*32767)
    this.phase-=sampleRate;this.sum=this.samples=0
    if(this.pos===960){
     this.port.postMessage(this.frame.buffer,[this.frame.buffer])
     this.frame=new Int16Array(960);this.pos=0
    }
   }
  }
  return true
 }
}
registerProcessor('rift-voice',VoiceCapture)
