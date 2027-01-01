import {defaults} from './defaults.js';
(() => {
'use strict';
const categories=[
{id:'islamic',icon:'۞',color:'#67e3bd',wash:'#164f4538',ar:'إسلاميات',en:'Islamic',descAr:'تطبيقات للقرآن الكريم والتدبر والمعرفة الإسلامية.',descEn:'Quran, reflection and Islamic learning apps.',apps:[]},
{id:'engineering',icon:'⌘',color:'#6faaff',wash:'#265eab29',ar:'الهندسة',en:'Engineering',descAr:'أدوات وحلول تقنية للهندسة والطاقة والتحليل.',descEn:'Engineering, energy and technical analysis tools.',apps:[]},
{id:'math',icon:'∑',color:'#b7a2ff',wash:'#7055ac33',ar:'الرياضيات',en:'Mathematics',descAr:'تعلّم وتدريب وحلول تفاعلية للمسائل الرياضية.',descEn:'Interactive maths learning, practice and tools.',apps:[]},
{id:'entertainment',icon:'✦',color:'#ffc391',wash:'#af634433',ar:'الترفيه والألعاب',en:'Games & Fun',descAr:'ألعاب مسلية وتحديات تفاعلية مع الأصدقاء.',descEn:'Fun games and interactive challenges with friends.',apps:[]},
{id:'education',icon:'✎',color:'#e8adff',wash:'#9e52ae2b',ar:'التعليم',en:'Education',descAr:'تجارب وأدوات تعليمية تساعد على التعلم بذكاء.',descEn:'Smart learning experiences and education tools.',apps:[]},
{id:'utilities',icon:'▦',color:'#7cebd2',wash:'#287e7930',ar:'الأدوات اليومية',en:'Utilities',descAr:'أدوات رقمية مفيدة لتبسيط المهام اليومية.',descEn:'Useful digital tools for everyday tasks.',apps:[]},
{id:'health',icon:'✚',color:'#ffa7b4',wash:'#963d582b',ar:'الصحة والحياة',en:'Health & Life',descAr:'أفكار وتطبيقات لتنظيم العادات والعناية اليومية.',descEn:'Ideas and apps for healthy everyday routines.',apps:[]}
];
const dict={
ar:{navHome:'الرئيسية',ventureLabel:'من مشاريعنا',ventureTitle:'مؤسسة حسين حجاوي',ventureIntro:'حلول هندسية متخصصة في التبريد بالضباب المائي، وأنظمة الرذاذ والتحكم بالغبار.',ventureKicker:'ENGINEERED CLIMATE SOLUTIONS',ventureName:'مؤسسة حسين حجاوي | Hussein Hijjawi Est.',ventureDescription:'أنظمة تبريد بالرذاذ المائي للحدائق والمطاعم والمزارع، وحلول خاصة لغرف التبريد وتقليل الغبار. تعرف على أعمال المؤسسة ومشاريعها.',ventureVisit:'زيارة موقع المؤسسة',ventureFooter:'مؤسسة حسين حجاوي',navApps:'التطبيقات',navAbout:'عن المطوّر',navContact:'تواصل معنا',explore:'استكشف التطبيقات',eyebrow:'مرحباً بك في عالم HIJJAWI X',heroLine1:'أفكار مبتكرة.',heroLine2:'عالم من الإمكانيات.',heroDescription:'منصة تجمع الإبداع بالتكنولوجيا؛ تطبيقات إسلامية، هندسية، تعليمية، رياضية وترفيهية صُمّمت لتكون مفيدة وسهلة الوصول.',start:'ابدأ الاستكشاف',meetDeveloper:'تعرّف على المطوّر',metricAvailable:'تطبيقات متاحة',metricCategories:'مجالات متنوعة',metricIdeas:'أفكار للمستقبل',floatingAyah:'آية لك',sceneCaption:'تطبيقات مستقلة، تجتمع في مكان واحد.',featuredLabel:'ابدأ من هنا',featuredTitle:'تطبيقات تستحق التجربة ✳',featuredAside:'متاحة الآن على الويب',available:'متاح الآن',ayahName:'آية لك',ayahDescription:'رسائل للتدبر من القرآن الكريم، حسب الموضوع والحالة الشعورية، مع خيارات المشاركة.',openApp:'فتح التطبيق',fireDescription:'لعبة استراتيجية تفاعلية عبر الإنترنت. العب بمفردك أو تحدَّ أصدقاءك.',playNow:'ابدأ اللعب',discoverLabel:'اكتشف عالمنا',categoriesTitle:'كل شغف، وله مساحته.',categoriesDescription:'اختر المجال الذي يهمك واستعرض التطبيقات الخاصة به. التصنيفات الجديدة تظهر حتى قبل إطلاق تطبيقاتها.',categories:'تصنيفات',allCategories:'كل المجالات',availableNow:'المتاح الآن',inDevelopment:'قيد التطوير',noResultsTitle:'لم نجد ما تبحث عنه',noResultsText:'جرّب كلمة أخرى أو استعرض كل التصنيفات.',missionLabel:'من الفكرة إلى المنتج',missionTitle:'التكنولوجيا عندما تلتقي بالشغف',missionText:'Hijjawi X مساحة لبناء ونشر منتجات رقمية ذات معنى؛ بعضها يخدم المعرفة، وبعضها يدعم التعلم والعمل، وبعضها صُمّم ببساطة ليمنحك تجربة ممتعة.',behindLabel:'الشخص خلف الأفكار',developerTitle:'تعرّف على المطوّر',developerRole:'مهندس كهرباء • بحث وتطوير • منتجات رقمية',developerName:'المهندس ليث حجاوي',developerBio:'مهندس متخصص في أنظمة الطاقة والبطاريات، والبحث والتطوير، وتحويل الأفكار الهندسية إلى حلول تقنية عملية. أعمل على تطوير أدوات وبرمجيات وتطبيقات تجمع بين الفائدة والابتكار والتجربة السلسة.',skill1:'هندسة الطاقة',skill2:'تقنيات البطاريات',skill3:'البحث والتطوير',skill4:'تطوير التطبيقات',contactLabel:'هل لديك فكرة؟',contactTitle:'لنبنِ شيئاً مفيداً معاً.',contactDescription:'للاقتراحات والتعاون والملاحظات حول التطبيقات، يسعدنا تواصلك.',contactButton:'راسل المطوّر',footerTagline:'أفكار مبتكرة. أثر يتجاوز الحدود.',rights:'جميع الحقوق محفوظة.',backToCategories:'العودة للتصنيفات ←',appsCount:n=>n===1?'تطبيق واحد':n===2?'تطبيقان':n+' تطبيقات',soon:'قيد التطوير',emptyTitle:'شيء جديد قيد التحضير!',emptyDesc:'نعمل على أفكار لهذا المجال. تابع المنصة للاطلاع على الإصدارات القادمة.',search:'ابحث عن تطبيق أو مجال...',categoryLabel:'استكشف التصنيف',launch:'فتح التطبيق ↗'},
en:{navHome:'Home',ventureLabel:'OUR PROJECTS',ventureTitle:'Hussein Hijjawi Est.',ventureIntro:'Engineered mist cooling, fog systems and dust control solutions.',ventureKicker:'ENGINEERED CLIMATE SOLUTIONS',ventureName:'Hussein Hijjawi Est.',ventureDescription:'Specialized mist cooling for gardens, restaurants and farms, plus solutions for refrigerated spaces and dust control. Explore the company’s field projects.',ventureVisit:'Visit company website',ventureFooter:'Hussein Hijjawi Est.',navApps:'Apps',navAbout:'About',navContact:'Contact',explore:'Explore Apps',eyebrow:'WELCOME TO THE WORLD OF HIJJAWI X',heroLine1:'Inspired by ideas.',heroLine2:'Built for possibility.',heroDescription:'Where creativity meets technology. Discover Islamic, engineering, educational, mathematical and entertainment apps designed for real life.',start:'Explore the Apps',meetDeveloper:'Meet the Developer',metricAvailable:'Available Apps',metricCategories:'App Categories',metricIdeas:'Future Ideas',floatingAyah:'Ayah Lak',sceneCaption:'Independent apps. One creative universe.',featuredLabel:'GET STARTED',featuredTitle:'Worth Exploring ✳',featuredAside:'Available on the web',available:'Available now',ayahName:'Ayah Lak',ayahDescription:'Reflect on verses from the Quran by topic and mood, with easy sharing.',openApp:'Open App',fireDescription:'An interactive online strategy game. Play solo or challenge friends.',playNow:'Play Now',discoverLabel:'EXPLORE THE UNIVERSE',categoriesTitle:'Something for every passion.',categoriesDescription:'Choose your field to explore its apps. Future categories are visible even before their first release.',categories:'Categories',allCategories:'All Categories',availableNow:'Available',inDevelopment:'In Development',noResultsTitle:'No results found',noResultsText:'Try a different search or browse every category.',missionLabel:'FROM IDEAS TO PRODUCTS',missionTitle:'Where technology meets passion',missionText:'Hijjawi X builds and shares meaningful digital products: apps for knowledge, learning, practical work and simply having fun.',behindLabel:'BEHIND THE IDEAS',developerTitle:'Meet the Developer',developerRole:'Electrical Engineer • R&D • Digital Products',developerName:'Eng. Laith Hijjawi',developerBio:'An engineer focused on energy systems, batteries, research and development, and turning engineering ideas into practical technology. I develop tools and digital applications with usefulness, innovation and a seamless experience in mind.',skill1:'Power Engineering',skill2:'Battery Technology',skill3:'Research & Development',skill4:'App Development',contactLabel:'HAVE AN IDEA?',contactTitle:"Let's build something useful.",contactDescription:'For suggestions, collaborations and feedback about our apps, get in touch.',contactButton:'Contact the Developer',footerTagline:'Inspired by ideas. Beyond limits.',rights:'All rights reserved.',backToCategories:'← Back to Categories',appsCount:n=>n===1?'1 app':n+' apps',soon:'In development',emptyTitle:'Something new is in the works!',emptyDesc:'We are exploring ideas for this field. Follow this platform for future releases.',search:'Search apps and categories...',categoryLabel:'EXPLORE CATEGORY',launch:'Open App ↗'}};
Object.assign(dict.ar,{news:'ما الجديد؟',newsXO:'غرف خاصة في NINETACT',newsRift:'RIFT 4.5 · جوائز وفخاخ وإدارة الغرفة',newsPad:'اقتران PocketPad برمز QR',eyebrow:'HIJJAWI X  ·  PLATFORM V2',heroDescription:'ألعاب مع الأصدقاء، وأدوات للهاتف، وتطبيقات هندسية من تطوير ليث حجاوي.',categoriesTitle:'التطبيقات والألعاب',categoriesDescription:'ابحث بالاسم أو اختر مجالًا.',metricIdeas:'إصدار المنصة',metricAvailable:'تجارب رقمية',categories:'نتائج',search:'ابحث عن لعبة أو تطبيق…'});
Object.assign(dict.en,{news:"What’s new",newsXO:'Private NINETACT rooms',newsRift:'RIFT 4.5 · Power-ups, traps and room controls',newsPad:'PocketPad QR pairing',eyebrow:'HIJJAWI X  ·  PLATFORM V2',heroDescription:'Multiplayer games, mobile tools and engineering apps by Laith Hijjawi.',categoriesTitle:'Apps & games',categoriesDescription:'Search by name or pick a category.',metricIdeas:'Platform release',metricAvailable:'Experiences',categories:'Results',search:'Find an app or game…'});
let catalog=defaults;
function hydrate(items){
 catalog=items;
 for(const c of categories)c.apps=items.filter(a=>a.category===c.id);
}
hydrate(defaults);
let lang=(()=>{try{return localStorage.getItem('hx-language')==='en'?'en':'ar'}catch{return 'ar'}})();
let filter='all',query='';

/* Phone navigation: desktop links stay accessible on compact screens. */
const nav=document.querySelector('.nav-links');
const navShell=document.querySelector('.nav-shell');
const mobileMenu=document.createElement('button');
mobileMenu.type='button';
mobileMenu.className='mobile-menu-toggle';
mobileMenu.setAttribute('aria-label','فتح القائمة');
mobileMenu.setAttribute('aria-expanded','false');
mobileMenu.setAttribute('aria-controls','mobileNavLinks');
mobileMenu.textContent='☰';
nav.id='mobileNavLinks';
navShell.append(mobileMenu);
function closeMobileMenu(){
  nav.classList.remove('is-open');
  mobileMenu.setAttribute('aria-expanded','false');
  mobileMenu.textContent='☰';
}
mobileMenu.addEventListener('click',()=>{
  const expanded=nav.classList.toggle('is-open');
  mobileMenu.setAttribute('aria-expanded',String(expanded));
  mobileMenu.textContent=expanded?'✕':'☰';
});
nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMobileMenu()});
document.addEventListener('click',e=>{if(!navShell.contains(e.target))closeMobileMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMobileMenu()});
window.addEventListener('resize',()=>{if(window.innerWidth>820)closeMobileMenu()});

const $=id=>document.getElementById(id);
const t=key=>dict[lang][key];
function updateLang(){
document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
document.querySelectorAll('[data-i18n]').forEach(el=>{const key=el.dataset.i18n;if(typeof t(key)==='string')el.textContent=t(key)});
$('langToggle').innerHTML=(lang==='ar'?'EN':'عربي')+' <span class="globe">◎</span>';
$('searchInput').placeholder=t('search');
$('searchInput').setAttribute('aria-label',t('search'));
document.title=lang==='ar'?'Hijjawi X | منصة تطبيقات وأفكار مبتكرة':'Hijjawi X | Creative Apps & Ideas';
mobileMenu.setAttribute('aria-label',lang==='ar'?'فتح القائمة':'Open navigation');
renderCategories();
if(activeCategoryId){const c=categories.find(x=>x.id===activeCategoryId);if(c)renderCategoryRoute(c)}
}
const local=(ar,en)=>lang==='ar'?ar:en;
function element(tag,cls,text){
 const el=document.createElement(tag);el.className=cls;if(text)el.textContent=text;return el;
}
function tile(a){
 const card=element('article','hub-card'),detail=element('a','hub-main'),img=element('img','hub-icon');
 const known=defaults.some(x=>x.id===a.id);
 img.src=known?'/art/'+a.id+'.svg':'/logo.svg';img.alt='';
 detail.href='/apps/'+a.id+'/';
 const title=element('h3','',a[lang]);title.dir='auto';
 const category=categories.find(c=>c.id===a.category);
 const heading=element('div','hub-head'),group=element('div','');
 group.append(element('small','',category[lang]),title);
 heading.append(img,group);
 const cover=element('img','hub-cover');cover.alt='';cover.loading='lazy';
 cover.src=known&&a.id!=='pocketpad'?'/art/'+a.id+'.webp':img.src;
 if(!known||a.id==='pocketpad')cover.classList.add('hub-illustration');
 detail.append(cover,heading,element('p','',local(a.description,a.english)));
 const row=element('div','hub-actions');
 const launch=element('a','hub-launch',a.id==='alarm'?local('جرّب الأسئلة','Try demo'):!a.url?local('تنزيل أندرويد','Android APK'):local('فتح ↗','Open ↗'));
 launch.href=a.url||a.apk;
 const more=element('a','hub-info',local('التفاصيل','Details'));more.href=detail.href;
 row.append(launch,more);card.append(detail,row);return card;
}
function renderCategories(){
 const live=categories.filter(c=>c.apps.length);
 $('appCount').textContent=String(catalog.length).padStart(2,'0');
 $('activeCount').textContent=String(live.length).padStart(2,'0');
 $('topics').replaceChildren();
 for(const c of [{id:'all',ar:'الكل',en:'All'},...live]){
  const b=element('button','filter-chip'+(filter===c.id?' active':''),c[lang]);
  b.setAttribute('aria-pressed',String(filter===c.id));
  b.onclick=()=>{filter=c.id;renderCategories()};$('topics').append(b);
 }
 const items=catalog.filter(a=>{
  const c=categories.find(v=>v.id===a.category);
  return (filter==='all'||a.category===filter)&&[a.id,a.ar,a.en,c.ar,c.en,a.description,a.english,a.id==='ninetact'?'اكس او tic tac toe XO':''].join(' ').toLowerCase().includes(query);
 });
 $('products').replaceChildren(...items.map(tile));
 $('noResults').hidden=!!items.length;
 $('categoryCount').textContent=String(items.length).padStart(2,'0');
}
let activeCategoryId=null;
function categoryFromHash(){
 const m=/^#category\/([a-z-]+)$/.exec(location.hash);
 return m?categories.find(c=>c.id===m[1])||null:null;
}
function renderCategoryRoute(c){
 const page=$('categoryRoute');
 page.style.setProperty('--accent',c.color);page.style.setProperty('--wash',c.wash);
 $('routeIcon').textContent=c.icon;$('routeEyebrow').textContent=t('categoryLabel');
 $('routeTitle').textContent=lang==='ar'?c.ar:c.en;
 $('routeDescription').textContent=lang==='ar'?c.descAr:c.descEn;
 $('routeStatus').textContent=c.apps.length?t('appsCount')(c.apps.length):t('soon');
 $('routeSectionTitle').textContent=c.apps.length?t('availableNow'):t('inDevelopment');
 const host=$('routeApps');host.replaceChildren();
 if(!c.apps.length){
  const box=document.createElement('div');box.className='route-empty';
  const icon=document.createElement('span');icon.className='route-empty-icon';icon.textContent='✧';
  const details=document.createElement('div');
  const heading=document.createElement('h3');heading.textContent=t('emptyTitle');
  const desc=document.createElement('p');desc.textContent=t('emptyDesc');
  details.append(heading,desc);box.append(icon,details);host.append(box);
 }else{
  host.className='hub-grid';host.append(...c.apps.map(tile));
 }
 page.hidden=false;document.body.classList.add('category-view-active');
}
function syncCategoryRoute(){
 const c=categoryFromHash();
 if(c){
  const changed=activeCategoryId!==c.id;
  activeCategoryId=c.id;renderCategoryRoute(c);
  if(changed)requestAnimationFrame(()=>{window.scrollTo(0,0);$('categoryRoute').focus({preventScroll:true})});
 }else{
  const wasActive=activeCategoryId!==null;activeCategoryId=null;
  $('categoryRoute').hidden=true;document.body.classList.remove('category-view-active');
  if(wasActive&&location.hash==='#explore')requestAnimationFrame(()=>$('explore').scrollIntoView({block:'start'}));
 }
}
function openCategory(c){const hash='#category/'+c.id;if(location.hash===hash)syncCategoryRoute();else location.hash=hash}
$('routeBack').addEventListener('click',()=>{location.hash='#explore'});
window.addEventListener('hashchange',syncCategoryRoute);
window.addEventListener('popstate',syncCategoryRoute);
$('langToggle').addEventListener('click',()=>{lang=lang==='ar'?'en':'ar';try{localStorage.setItem('hx-language',lang)}catch{}updateLang();if(activeCategoryId){const c=categories.find(x=>x.id===activeCategoryId);if(c)renderCategoryRoute(c)}});
$('filterRow').addEventListener('click',e=>{const btn=e.target.closest('[data-filter]');if(!btn)return;filter=btn.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('active',b===btn);b.setAttribute('aria-pressed',String(b===btn))});renderCategories()});
$('searchInput').addEventListener('input',e=>{query=e.target.value.trim().toLocaleLowerCase();renderCategories()});
fetch('/hx/catalog').then(r=>r.json()).then(data=>{
 if(data.version){hydrate(data.items);updateLang()}
}).catch(()=>{});
$('currentYear').textContent=new Date().getFullYear();
updateLang();
syncCategoryRoute();
})();