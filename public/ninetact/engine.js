// NINETACT web adaptation of ClassicEngine and UltimateEngine.
// Indices are board-major. 1 = X, -1 = O, 2 = closed draw.
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
export function start(ultimate=false){
  return {cells:Array(ultimate?81:9).fill(0), boards:Array(ultimate?9:1).fill(0), forced:-1,turn:1,result:0,last:-1};
}
export function legal(s,i){
  const b=Math.floor(i/9);
  return !s.result && s.cells[i]===0 && !s.boards[b] && (s.forced<0||s.forced===b);
}
function outcome(a){
  for(const [i,j,k] of lines) if(Math.abs(a[i])===1 && a[i]===a[j] && a[j]===a[k]) return a[i];
  return a.includes(0)?0:2;
}
export function play(s,i){
  if(!legal(s,i)) return s;
  const cells=s.cells.slice(), boards=s.boards.slice(), b=Math.floor(i/9);
  cells[i]=s.turn;
  boards[b]=outcome(cells.slice(b*9,b*9+9));
  const result=boards.length===1?boards[0]:outcome(boards);
  return {cells,boards,result,turn:-s.turn,last:i,forced:boards[i%9]===0?i%9:-1};
}
const weight=[3,2,3,2,4,2,3,2,3];
function score(s){
  let total=0;
  for(let b=0;b<s.boards.length;b++){
    const v=s.boards[b];
    if(v===2) continue;
    if(v) total+=v*100*weight[b];
    else for(let i=0;i<9;i++) total+=s.cells[9*b+i]*weight[i];
  }
  if(s.boards.length===9) for(const line of lines){
    const a=line.map(i=>s.boards[i]);
    if(a.includes(2)) continue;
    const sum=a[0]+a[1]+a[2];
    if(Math.abs(sum)===2) total+=150*sum;
  }
  return total*s.turn;
}
function search(s,depth,alpha,beta){
  if(s.result) return s.result===2?0:-100000-depth;
  if(!depth) return score(s);
  for(let i=0;i<s.cells.length;i++) if(legal(s,i)){
    alpha=Math.max(alpha,-search(play(s,i),depth-1,-beta,-alpha));
    if(alpha>=beta) break;
  }
  return alpha;
}
export function choose(s,level){
  const depth=s.cells.length===9?[0,2,9][level]:[0,1,3][level];
  let best=-Infinity,move=-1;
  for(let i=0;i<s.cells.length;i++) if(legal(s,i)){
    const next=play(s,i);
    if(next.result===s.turn) return i;
    const block=play({...s,turn:-s.turn},i).result===-s.turn;
    const value=level===0?Number(block)+Math.random():-search(next,depth,-Infinity,Infinity)+Math.random()*.01;
    if(value>best){best=value;move=i}
  }
  return move;
}
