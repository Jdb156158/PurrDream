// All poses are relative to the cat's face. +x points to the tail.
const cats=[
  {name:'蛋卷',color:'#e48330',day:[[0,0],[1,0],[2,0]],night:[[0,0],[1,0]],habit:'睡着就蜷起来，尾巴那格会空出来。'},
  {name:'芝麻',color:'#46405a',day:[[0,0],[1,0]],night:[[0,0],[1,0],[2,0]],habit:'后腿蹬直，朝尾巴方向多占一格。'},
  {name:'桃酥',color:'#b36135',day:[[0,0],[1,0],[1,1]],night:[[0,0],[1,0],[1,-1]],habit:'脸不动，后腿翻到身体另一侧。'},
  {name:'雪团',color:'#a277b6',day:[[0,0],[1,0]],night:[[0,1],[1,1]],habit:'整个身子往侧面滚一格，转身会改变方向。'},
  {name:'芋泥',color:'#737e9a',day:[[0,0],[1,0],[0,1]],night:[[0,0],[1,0],[0,1],[1,1]],habit:'摊开肚子睡，刚好占满一个小方块。'},
  {name:'可可',color:'#79534d',day:[[0,0]],night:[[-1,0]],habit:'向耳朵那头挪一格，醒来要挨着主人的枕头。'}
];
const themes=[
 ['蜜糖阁楼','#b9dbbd','#72af9e','#f7ac7c','#bc652d'],
 ['樱花小院','#ffcece','#dc8499','#ffdfb6','#cd815e'],
 ['海盐假日','#a7dcf0','#5aa3be','#e8ae9b','#a96232'],
 ['月光露台','#c5c1f0','#8586ce','#ffd695','#80503b']
];
function randomSeed(n){return ()=>(n=n*16807%2147483647)/2147483647}
function turn([x,y],r){return [[x,y],[-y,x],[-x,-y],[y,-x]][r&3]}
function cells(id,p,sleep=false){
  return cats[id][sleep?'night':'day'].map(v=>{
    const [x,y]=turn(v,p.r);return [p.x+x,p.y+y];
  });
}
function same(a,b){return a[0]===b[0]&&a[1]===b[1]}
function near(a,b){return Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])===1}
function inside(level,[x,y]){return x>=0&&y>=0&&x<level.cols&&y<level.rows}
function free(level,shape,occupied){
  return shape.every(a=>inside(level,a)&&!occupied.some(b=>same(a,b)));
}
function allowed(level,positions,id,p){
  const occupied=level.human.concat(level.toys);
  positions.forEach((v,i)=>{if(i!==id&&v.x!==null)occupied.push(...cells(i,v))});
  return free(level,cells(id,p),occupied);
}
function verdict(level,positions){
  const issues=[],taken=new Map();
  level.after.forEach((p,i)=>taken.set(p.join(),i===0?'head':'owner'));
  level.toys.forEach(p=>taken.set(p.join(),'toy'));
  positions.forEach((v,id)=>{
    if(v.x===null)return;
    const body=cells(id,v,true);
    body.forEach((p,j)=>{
      const other=taken.get(p.join());
      if(!inside(level,p))issues.push({id,p,other:'edge'});
      else if(other!==undefined)issues.push({id,p,other,foot:j>0});
      else taken.set(p.join(),id);
    });
    if(id===5&&!near(body[0],level.after[0]))issues.push({id,p:body[0],other:'lonely'});
  });
  return issues;
}
function choices(level,id){
  const result=[];
  for(let y=0;y<level.rows;y++)for(let x=0;x<level.cols;x++)for(let r=0;r<4;r++){
    const p={x,y,r},day=cells(id,p),night=cells(id,p,true);
    if(!free(level,day,level.human.concat(level.toys))||!free(level,night,level.after.concat(level.toys)))continue;
    if(id===5&&!near(night[0],level.after[0]))continue;
    result.push({p,day,night});
  }
  return result;
}
// Search day and night together, trying the current placements first for hints.
function solve(level,preferred=[],rng=null){
  const order=[2,4,5,0,1,3].filter(i=>i<level.count),chosen=[];
  const options=cats.slice(0,level.count).map((_,i)=>{
    const list=choices(level,i);
    if(rng)for(let j=list.length-1;j>0;j--){
      const k=Math.floor(rng()*(j+1));[list[j],list[k]]=[list[k],list[j]];
    }
    const v=preferred[i];
    if(v&&v.x!==null){
      const index=list.findIndex(({p})=>p.x===v.x&&p.y===v.y&&p.r===v.r);
      if(index>=0)list.unshift(list.splice(index,1)[0]);
    }
    return list;
  });
  function search(k,day,night){
    if(k===order.length)return true;
    const id=order[k];
    for(const item of options[id]){
      if(!free(level,item.day,day)||!free(level,item.night,night))continue;
      chosen[id]=item.p;
      if(search(k+1,day.concat(item.day),night.concat(item.night)))return true;
    }
    return false;
  }
  return search(0,[],[])?chosen:null;
}
function makeLevel(n){
  const theme=n<=7?0:n<=15?1:n<=23?2:3;
  const count=[4,4,5,6][theme],cols=theme===3?5:4,rows=theme>=2?5:4;
  const rng=randomSeed(87347+n*3559),pick=a=>a[Math.floor(rng()*a.length)];
  const all=Array.from({length:cols*rows},(_,i)=>[i%cols,Math.floor(i/cols)]);
  const adjacent=p=>all.filter(q=>near(p,q));
  for(let trial=0;trial<500;trial++){
    const head=n===1?[3,2]:pick(all);
    const human=[head,n===1?[2,2]:pick(adjacent(head))];
    const roll=n>=10&&n%3!==0;
    const after=roll?[human[1],pick(adjacent(human[1]))]:human;
    if(roll&&same(after[1],head))continue;
    const toys=n===1?[[0,0]]:[];
    const total=[n<4?1:2,2+n%2,2+n%2,3+n%3][theme];
    while(toys.length<total){
      const p=pick(all);
      if(!human.concat(after,toys).some(q=>same(p,q)))toys.push(p);
    }
    const level={n,theme,count,cols,rows,human,after,toys,roll};
    const solution=solve(level,[],rng);
    if(!solution)continue;
    const onBed=n===1?[0,2]:n<4?[0,2]:n<8?[2]:[];
    level.start=solution.map((p,i)=>onBed.includes(i)?{...p}:{x:null,y:null,r:n===1?0:i===0||i===1||i===3?Math.floor(rng()*2)*2:Math.floor(rng()*4)});
    return level;
  }
  throw Error('无法生成第 '+n+' 夜');
}
