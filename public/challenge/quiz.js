const get=id=>document.getElementById(id);
let count=0,solution;
function ask(){
 const level=get('level').selectedIndex,rand=()=>1+Math.floor(Math.random()*[9,50,12][level]),a=rand(),b=rand();
 solution=level===2?a*b:a+b;
 get('q').textContent=a+(level===2?' × ':' + ')+b+' = ?';
 get('answer').value='';
}
get('level').onchange=()=>{count=0;get('result').textContent='';ask()};
get('quiz').onsubmit=e=>{
 e.preventDefault();
 const ok=get('answer').valueAsNumber===solution;
 if(ok){count++;ask()}
 get('result').textContent=ok?(count===5?'🏆 5 / 5':'✓ '+count+' / 5'):document.documentElement.lang==='ar'?'حاول مجددًا':'Try again';
 if(count===5)count=0;
 get('answer').select();
};
ask();
