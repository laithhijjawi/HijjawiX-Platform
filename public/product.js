let english=false;
try{english=localStorage.getItem('hx-language')==='en'}catch{}
function translate(){
 document.documentElement.lang=english?'en':'ar';
 document.documentElement.dir=english?'ltr':'rtl';
 document.querySelector('#lang').textContent=english?'عربي':'EN';
 for(const el of document.querySelectorAll('[data-en]')){
  el.dataset.ar??=el.textContent;el.textContent=english?el.dataset.en:el.dataset.ar;
 }
}
document.querySelector('#lang').onclick=()=>{
 english=!english;translate();
 try{localStorage.setItem('hx-language',document.documentElement.lang)}catch{}
};
translate();
