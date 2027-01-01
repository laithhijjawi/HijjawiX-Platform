import {RecoveryRoom} from './recovery.js';
import {openSeat,relay,release} from './rift.js';
import {transition} from './room.js';
import owner from './owner.js';
import {defaults,valid,product,sitemap} from './catalog.js';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=n=>json({error:n},n);
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
export class Hub {
  constructor(ctx){this.ctx=ctx;this.db=ctx.storage}
  webSocketMessage(socket,message){relay(this.ctx,socket,message)}
  webSocketClose(socket){release(this.ctx,socket)}
  webSocketError(socket){release(this.ctx,socket)}
  async recovery(){
    if(!this.group)this.group=this.db.get('players').then(saved=>new RecoveryRoom(this.db,saved))
    return this.group
  }
  async alarm(){
    if(this.group||await this.db.get('players'))return (await this.recovery()).expire()
    await this.db.deleteAll()
  }
  async fetch(req){
    const path=new URL(req.url).pathname;
    if(path.startsWith('/hx/rift/')){
      if(new URL(req.url).searchParams.get('v')==='6')return (await this.recovery()).accept()
      return openSeat(this.ctx,req)
    }
    if(path==='/hx/catalog'){
      const current=await this.db.get('catalog')||{items:defaults,version:0};
      if(req.method==='GET'){
        const items=current.items.map(a=>a.id==='rift'&&['/downloads/RIFT-3.0.apk','/downloads/RIFT-4.0.apk','/downloads/RIFT-4.1.apk','/downloads/RIFT-4.2.apk','/downloads/RIFT-4.3.apk','/downloads/RIFT-4.4.apk'].includes(a.apk)
          ? {...a,...defaults.find(d=>d.id==='rift')} : a);
        return json({...current,items});
      }
      const {item,version}=await req.json();
      if(version!==current.version)return fail(409);
      if(!valid(item))return fail(400);
      const items=current.items.filter(a=>a.id!==item.id);
      if(items.length>=60)return fail(400);
      const next={items:[item,...items],version:version+1};
      await this.db.put('catalog',next);
      return json(next);
    }
    const data=await req.json();
    const previous=await this.db.get('room');
    const {room,view,error}=transition(previous,data,Date.now());
    if(error)return fail(error);
    if(previous!==room){
      await this.db.put('room',room);
      await this.db.setAlarm(room.expires);
    }
    return json(view);
  }
}
export default {
 async fetch(req,env){
  const url=new URL(req.url),p=url.pathname;
  if(p==='/.well-known/assetlinks.json')return Response.json([{
    relation:['delegate_permission/common.handle_all_urls'],
    target:{namespace:'android_app',package_name:'com.hijjawix.rift',
      sha256_cert_fingerprints:['E3:8D:61:0D:C6:A2:3B:CB:59:F4:B7:09:06:BD:AA:0E:A1:20:67:67:9E:2C:B1:A9:7F:81:1A:46:BB:82:C5:D7']}
  }]);
  const hub=name=>env.HUB.get(env.HUB.idFromName(name));
  if(/^\/hx\/rift\/[A-Z2-9]{8}$/.test(p)){
    if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket'||req.headers.get('Origin')!==url.origin)return fail(403);
    return hub(url.searchParams.get('v')==='6'?'v6'+p:p).fetch(req);
  }
  if(p.startsWith('/hx/')){
    if(p==='/hx/catalog'&&req.method==='GET')return hub('catalog').fetch(req);
    if(req.method!=='POST'||req.headers.get('Origin')!==url.origin||req.headers.get('Content-Type')!=='application/json')return fail(403);
    if(Number(req.headers.get('Content-Length')||Infinity)>4096)return fail(413);
    if(p==='/hx/catalog'){
      const token=req.headers.get('Authorization')||'';
      if(!token.startsWith('Bearer ')||await digest(token.slice(7))!==(env.OWNER_HASH||owner))return fail(401);
    }else if(!/^\/hx\/room\/[a-f0-9]{32}$/.test(p))return fail(404);
    let data;
    try{data=await req.clone().json()}catch{return fail(400)}
    if(!data||typeof data!=='object')return fail(400);
    return hub(p==='/hx/catalog'?'catalog':p).fetch(req);
  }
  if(p==='/sitemap.xml'||p.startsWith('/apps/')){
    const {items}=await (await hub('catalog').fetch(url.origin+'/hx/catalog')).json();
    if(p==='/sitemap.xml')return new Response(sitemap(items),{headers:{'Content-Type':'application/xml'}});
    const app=items.find(a=>p==='/apps/'+a.id+'/');
    if(!app)return new Response('404',{status:404});
    return new Response(product(app),{headers:{'Content-Type':'text/html;charset=utf-8','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com"}});
  }
  const upstream=await env.ASSETS.fetch(req);
  const res=new Response(upstream.body,upstream);
  const csp=res.headers.get('Content-Security-Policy');
  if(csp && (p.startsWith('/ev-diagnostic/')||p.startsWith('/rift/'))){
    const allowed=p.startsWith('/rift/')?"wss://"+url.host:'https://ev-api.hijjawix.com';
    res.headers.set('Content-Security-Policy',csp.replace("connect-src 'self';","connect-src 'self' "+allowed+";"));
  }
  if(p.startsWith('/rift/'))res.headers.set('Permissions-Policy','camera=(self), microphone=(self), geolocation=(), payment=()');
  if(p.startsWith('/tesla-sound/'))res.headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=(self), payment=()');
  if(p.startsWith('/downloads/')&&res.status===200){
    res.headers.set('Content-Disposition','attachment');
    res.headers.set('Content-Type',p.endsWith('.apk')?'application/vnd.android.package-archive':'application/octet-stream');
  }
  return res;
 }
};
