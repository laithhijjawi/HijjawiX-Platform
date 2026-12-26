const $=id=>document.getElementById(id),form=$('editor'),pick=$('pick'),msg=$('msg');
let data;
function load(d,id=''){
 data=d;
 pick.replaceChildren(new Option('إضافة تطبيق جديد',''),...d.items.map(a=>new Option(a.ar,a.id)));
 pick.value=id;
 $('publish').disabled=false;
}
pick.onchange=()=>{
 const item=data.items.find(a=>a.id===pick.value);
 for(const field of form.elements)if(field.name)field.value=item?.[field.name]??(field.name==='category'?'entertainment':'');
 form.elements.namedItem('id').readOnly=!!item;
 msg.textContent='';
};
fetch('/hx/catalog').then(r=>r.json()).then(d=>load(d)).catch(()=>msg.textContent='تعذّر تحميل القائمة. أعد فتح الصفحة.');
form.onsubmit=async e=>{
 e.preventDefault();
 const item=Object.fromEntries(new FormData(form));
 if(!pick.value&&data.items.some(a=>a.id===item.id)){msg.textContent='المعرّف مستخدم. اختر التطبيق من القائمة لتعديله.';return}
 $('publish').disabled=true;
 try{
 const r=await fetch('/hx/catalog',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+$('secret').value.trim()},body:JSON.stringify({item,version:data.version})});
 if(!r.ok){msg.textContent=r.status===401?'المفتاح غير صحيح':r.status===409?'تغيّرت القائمة. أعد تحميلها قبل التعديل.':'راجع الحقول وأدخل رابط تشغيل أو تنزيل صالحًا.';return}
 load(await r.json(),item.id);pick.onchange();msg.textContent='تم النشر على المنصة.';
 }catch{msg.textContent='تعذّر تأكيد الحفظ. تحقّق من الاتصال.'}
 finally{$('secret').value='';$('publish').disabled=false}
};
