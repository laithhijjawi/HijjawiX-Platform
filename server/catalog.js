import {defaults} from '../public/defaults.js';
export {defaults};
const fields=Object.keys(defaults[0]);
export function valid(a){
 if(!a||Object.keys(a).length!==fields.length||!fields.every(k=>typeof a[k]==='string'&&a[k].length<=300))return false;
 if(!/^[a-z][a-z0-9-]{1,36}$/.test(a.id)||!['engineering','islamic','education','entertainment','utilities','math','health'].includes(a.category))return false;
 if(![a.ar,a.en,a.description,a.english].every(x=>x.trim())||a.ar.length>60||a.en.length>60||a.version.length>18)return false;
 return !!(a.url||a.apk)&&[a.url,a.apk].every(u=>{
  if(!u)return true;
  if(!/^(?:\/(?!\/)|https:\/\/)/.test(u)||/[\\\s<>"]/.test(u))return false;
  try{const link=new URL(u,'https://hijjawix.com');return !link.username&&!link.password&&link.protocol==='https:'}catch{return false}
 });
}
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function sitemap(items){
 return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/','/ninetact/','/rift/','/tesla-sound/','/ev-diagnostic/','/ev-diagnostic/local','/challenge/',...items.map(a=>'/apps/'+a.id+'/')].map(p=>'<url><loc>https://hijjawix.com'+p+'</loc></url>').join('')+'</urlset>';
}
export function product(app){
 const {ar,en,description,english,id,url,apk,version}=Object.fromEntries(Object.entries(app).map(([k,v])=>[k,escape(v)]));
 const icon=defaults.some(a=>a.id===id)?'/art/'+id+'.svg':'/logo.svg';
 const shot=['alarm','ninetact','rift','tesla','ev','fold','ayah','hussein'].includes(id);
 const cover=shot?'/art/'+id+'.webp':icon;
 const link=(href,label,english)=>href?'<a class="go" href="'+href+'" data-en="'+english+'">'+label+' ↗</a>':'';
 return `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${ar} | ${en} · Hijjawi X</title><meta name="description" content="${description}"><meta property="og:title" content="${en} · Hijjawi X"><meta property="og:image" content="https://hijjawix.com${cover}"><meta property="og:description" content="${description}"><link rel="canonical" href="https://hijjawix.com/apps/${id}/">
 <link rel="stylesheet" href="/v2.css"><link rel="icon" href="${icon}"><body class="product"><main>
 <nav><a href="/#explore"><img width="36" src="/logo.svg" alt=""> HIJJAWI X</a><button id="lang">EN</button></nav>
 <article><div><img src="${icon}" width="74" alt=""><small dir="ltr">${version}</small><h1 data-en="${en}">${ar}</h1><p data-en="${english}">${description}</p>
 ${link(url,id==='alarm'?'جرّب الأسئلة':id==='hussein'?'زيارة الموقع':'فتح التطبيق',id==='alarm'?'Try the challenge ↗':'Open ↗')}
 ${link(apk,id==='rift'?'تنزيل RIFT 4.4 لأندرويد':'تنزيل أندرويد APK',id==='rift'?'Android 4.4 APK ↓':'Android APK ↓')}
 ${id==='rift'?link('/rift/?guide=1','فيديو طريقة اللعب','Watch tutorial'):''}
 ${id==='rift'?'<p data-en="Updates 4.x. Everyone needs 4.4 for automatic host transfer and a 10-minute rejoin window. Use an up-to-date Android System WebView.">حدّث إصدار 4.x مباشرةً. للعودة خلال ١٠ دقائق ونقل الإدارة تلقائيًا، استخدموا جميعًا إصدار 4.4. استخدم إصدارًا حديثًا من Android System WebView.</p>':''}
 ${id==='pocketpad'?link('/downloads/PocketPad-Receiver-1.4.exe','مستقبل Windows x64','Windows x64 receiver ↓')+'<p data-en="Android 9+ · Windows x64 · Only approve your own phone.">أندرويد 9 أو أحدث · وافق على طلبات هاتفك فقط.</p>':''}
 ${id==='alarm'?'<p data-en="The browser demo does not set alarms. The Android 8+ beta installs separately. Test it before relying on it.">تجربة المتصفح للأسئلة فقط. نسخة أندرويد 8 أو أحدث تجريبية وتُثبّت بشكل مستقل. اختبر الرنين قبل الاعتماد عليها.</p>':''}
 </div><img class="preview" src="${cover}" alt="${en}"></article></main><script src="/product.js"></script></body></html>`;
}
