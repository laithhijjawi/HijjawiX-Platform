// One in-memory relay per invitation. Never persist voice or game frames.
export function openSeat(ctx,req){
 const host=new URL(req.url).searchParams.get('role')==='host'
 const players=ctx.getWebSockets()
 if(host?players.length!==0:players.length!==1||!ctx.getWebSockets('host').length)
  return new Response('Room unavailable',{status:409})
 const [client,socket]=Object.values(new WebSocketPair())
 ctx.acceptWebSocket(socket,[host?'host':'guest'])
 socket.serializeAttachment({time:Date.now(),count:0})
 if(!host)for(const s of [players[0],socket])s.send('{"t":"paired"}')
 return new Response(null,{status:101,webSocket:client})
}
export function relay(ctx,socket,payload){
 const host=ctx.getTags(socket).includes('host')
 const target=ctx.getWebSockets(host?'guest':'host')[0]
 if(!target||target.readyState!==1)return
 const rate=socket.deserializeAttachment(),now=Date.now()
 if(now-rate.time>1000){rate.time=now;rate.count=0}
 if(++rate.count>150)return
 socket.serializeAttachment(rate)
 if(typeof payload==='string'){
  if(payload.length>(host?245760:512))return
  let event
  try{event=JSON.parse(payload)}catch{return}
  if(!(host?['ping','setup','begin','state']:['ping','hello','ready','turn','quit']).includes(event?.t))return
 }else if(payload.byteLength!==1920)return
 target.send(payload)
}
export function release(ctx,socket){
 for(const player of ctx.getWebSockets())if(player.readyState===1)player.close(1000,'Room closed')
 if(socket.readyState!==3)socket.close(1000,'Room closed')
}
