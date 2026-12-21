const models=createModels($('#figures')), dialog=$('dialog'),main=$('main');
const total=30, key='purrdream-v1', now=()=>performance.now();
let records={},level,board,positions,undo,drag,hint,phase,start,issues,penalties;
let scale,W,H,ratio,frameData,sound=true,audio,messageTimer,moving;
try{records=JSON.parse(localStorage.getItem(key))||{}}catch{}
const unlocked=()=>min(total,max(0,...Object.keys(records).map(Number))+1);
const copy=a=>a.map(p=>({...p}));
const mix=(a,b,t)=>a+(b-a)*t;
function soundOn(){
  if(!sound||!window.AudioContext)return;
  audio??=new AudioContext();
  if(audio.state==='suspended')audio.resume();
}
function note(f,e,d=.16,v=.066,delay=0){
  if(!sound||!audio)return;
  const t=audio.currentTime+delay,o=audio.createOscillator(),a=audio.createGain();
  o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(e,t+d);
  a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(v,t+.012);
  a.gain.exponentialRampToValueAtTime(.001,t+d);
  o.connect(a).connect(audio.destination);o.start(t);o.stop(t+d);
}
function message(text,warn=false){
  clearTimeout(messageTimer);
  $('#tip').classList.toggle('warn',warn);
  const count=positions.filter(p=>p.x===null).length;
  $('#tip').textContent=text||(hint?'金色标记是猫脸的位置':count?'拖猫上床，轻点猫咪转身':'都躺好啦，拉星星或点关灯');
  if(text&&!hint)messageTimer=setTimeout(()=>message(),2400);
}
function layout(){
  const w=main.clientWidth,h=main.clientHeight;
  scale=min(w/420,h/824);ratio=min(window.devicePixelRatio,2);
  W=w/scale;H=h/scale;
  $('#panel').style.transform='translate('+((w-420*scale)/2)+'px,'+((h-824*scale)/2)+'px) scale('+scale+')';
  for(const c of [room,shade,fx]){
    c.canvas.width=round(w*ratio);c.canvas.height=round(h*ratio);
    c.setTransform(scale*ratio,0,0,scale*ratio,w*ratio/2,(h-scale*824)*ratio/2);
    c.lineCap=c.lineJoin='round';
  }
  models.resize(W,H,ratio);
  paintRoom(room,W,H,board,level);
}
function load(n){
  level=makeLevel(n);
  const {cols,rows}=level,cell=332/rows;
  board={cols,rows,cell,x:-cols*cell/2,y:158};
  $('#level b').textContent='第 '+n+' 夜';$('#level span').textContent='×'+level.count;
  positions=copy(level.start);undo=[];penalties=new Set();
  layout();daylight();
}
function daylight(){
  phase='day';drag=hint=moving=null;issues=[];
  main.classList.remove('dark');
  $('#result').hidden=true;$('#tip').hidden=false;
  $('#action b').textContent='关灯睡觉';
  $('#undo').disabled=!undo.length;
  message();
  frameData=arrange(now());
}
function point([x,y]){
  return [board.x+(x+.5)*board.cell,board.y+(y+.5)*board.cell];
}
function rug(id,p){
  const list=positions.map((q,i)=>q.x===null||level.start[i].x===null?i:-1).filter(i=>i>=0);
  const i=list.indexOf(id),n=list.length,cols=n<=3?n:Math.ceil(n/2),rows=n<=3?1:2;
  const across=min(cols,n-floor(i/cols)*cols);
  const x=(i%cols-(across-1)/2)*353/cols,y=628+(floor(i/cols)-(rows-1)/2)*83;
  const shape=cells(id,{x:0,y:0,r:p.r});
  const xs=shape.map(a=>a[0]),ys=shape.map(a=>a[1]);
  const w=max(...xs)-min(...xs)+1,h=max(...ys)-min(...ys)+1;
  const size=min(76,336/cols/w,154/rows/h);
  return {id,size,points:shape.map(([a,b])=>[x+(a-(min(...xs)+max(...xs))*.5)*size,y+(b-(min(...ys)+max(...ys))*.5)*size]),lift:0};
}
function place(id,p){
  return p.x===null?rug(id,p):{id,size:board.cell,points:cells(id,p).map(point),lift:0};
}
function tween(a,b,t){
  return [mix(a[0],b[0],t),mix(a[1],b[1],t)];
}
function ease(v){const x=min(1,max(0,v));return x*x*(3-2*x)}
function arrange(time){
  const night=phase!=='day',elapsed=night?max(0,time-start):0;
  const t=ease((elapsed-310)/850),awake=elapsed>1180;
  const pets=positions.map((p,id)=>{
    const pet=place(id,p);pet.r=p.r;
    if(drag&&drag.active&&drag.id===id){
      pet.size=board.cell;
      pet.points=cells(id,{x:0,y:0,r:p.r}).map(([x,y])=>[drag.x+x*pet.size,drag.y+y*pet.size]);
      pet.lift=160;return pet;
    }
    if(moving&&moving.id===id){
      const v=ease((time-moving.time)/210),from=moving.pet;
      pet.points=pet.points.map((pt,i)=>tween(from.points[i],pt,v));
      pet.size=mix(from.size,pet.size,v);pet.lift=120*(1-v);
      if(v===1)moving=null;
    }
    if(!night||p.x===null)return pet;
    const end=cells(id,p,true).map(point),beg=pet.points;
    const transition=id===0?ease((elapsed-250)/540):id===1?ease((elapsed-565)/660):t;
    pet.points=Array.from({length:max(beg.length,end.length)},(_,i)=>{
      const xy=tween(beg[min(i,beg.length-1)],end[min(i,end.length-1)],transition);
      if(id===2&&i===2){
        const [dx,dy]=turn([.36*sin(PI*t),0],p.r);
        xy[0]+=dx*pet.size;xy[1]+=dy*pet.size;
      }
      return xy;
    });
    if(id===0&&transition===1)pet.points=end;
    pet.sleep=elapsed>220;
    pet.hurt=awake&&issues.some(err=>err.id===id||err.other===id);
    pet.mark=awake&&issues.some(err=>err.foot&&err.other===id&&same(err.p,end[0]));
    if(awake&&issues.some(err=>err.id===id&&err.other==='head'&&err.foot)){
      const last=pet.points.length-1;
      pet.points[last]=tween(pet.points[last],pet.points[last-1],.43*ease((elapsed-1180)/185));
    }
    if(pet.hurt){
      pet.lift=issues.some(e=>e.id===id)?0:23;
      pet.points[0][0]+=sin((elapsed-1180)*.05)*max(0,6-(elapsed-1180)/120);
    }
    return pet;
  });
  const owner=level.human.map((p,i)=>tween(point(p),point(level.after[i]),t));
  const hurt=awake&&issues.some(e=>e.other==='head'||e.other==='owner');
  return {pets,kid:{x:owner[0][0],y:owner[0][1]-(hurt?7:0),legs:owner[1],size:board.cell,hurt},bears:level.toys.map(point),elapsed};
}
function cellBox(c,xy,fill,border,dashed=false){
  const [x,y]=point(xy),s=board.cell;
  if(dashed)c.setLineDash([5,5]);
  box(c,x-s*.47,y-s*.47,s*.94,s*.94,10,fill,border,2.6);
  c.setLineDash([]);
}
function bedDetails(data){
  const c=shade,{x,y,legs,size:s}=data.kid;
  cord(c,pull);
  if(phase==='day'){
    if(level.roll)for(const xy of level.after){
      const [mx,my]=point(xy);
      oval(c,mx,my,14,14,'#ffe08d');
      oval(c,mx+5,my-4,13,13,themes[level.theme][1]);
    }
    if(level.count===6)for(let j=0;j<level.rows;j++)for(let i=0;i<level.cols;i++){
      if(near([i,j],level.after[0])){const [a,b]=point([i,j]);heart(c,a,b,11,'#e07b80')}
    }
  }
  for(const [u,v] of [[x,y],legs]){
    shadow(c,u+4,v+8,s*.69,s*.65);
    const blanket=u===legs[0]&&v===legs[1];
    box(c,u-.48*s,v-.48*s,s*.96,s*.96,14,blanket?ramp(c,u-22,v-32,u+24,v+41,'#c1b9f1','#8f87cd','#605095'):ramp(c,u-24,v-34,u+24,v+41,'#fffdf0','#ffebc6','#e5ac71'));
    stitch(c,u-.43*s,v-.43*s,s*.86,s*.86,11,'#fff3c1c0');
  }
  c.save();c.translate(...legs);c.scale(s/80,s/80);
  c.rotate(Math.atan2(legs[1]-y,legs[0]-x));
  for(const a of [-1,1]){
    shadow(c,4,a*13+3,29,14);
    box(c,-18,a*13-9,37,18,9,ramp(c,-20,0,18,0,'#fdf6df','#ffc8be','#fa958d'));
    box(c,0,a*13-9,6,18,2,'#fff3db');
    star(c,-26,a*23,4,'#fff3a8');
  }c.restore();
  if(drag?.active&&drag.snap){
    for(const p of cells(drag.id,drag.snap))if(inside(level,p))cellBox(c,p,drag.valid?'#72db9f9c':'#f85b5c9c',drag.valid?'#138a65':'#bf3528');
  }
  for(const pet of data.pets){
    for(const [x,y] of pet.points)shadow(c,x+pet.size*.06,y+pet.size*.13+pet.lift*.06,pet.size*.73,pet.size*.65);
  }
  for(const [x,y] of data.bears)shadow(c,x+3,y+7,s*.54,s*.5);
}
function overlay(data,time){
  const c=fx,elapsed=data.elapsed;
  if(phase==='day'){
    if(drag?.active&&drag.snap){
      for(const v of cells(drag.id,drag.snap))if(inside(level,v))cellBox(c,v,null,drag.valid?'#218c65':'#e54337',true);
    }
    if(hint){
      const {id,p}=hint;
      const a=[p.x,p.y];cellBox(c,a,'#ffe57a5e','#fffcbe',false);
      const [x,y]=point(a);
      oval(c,x,y,19,19,'#ffdf66',0,'#b56f14',2);
      textAt(c,'脸',x,y,16,'#99501a');
      const [dx,dy]=turn([id===5?-1:1,0],p.r);
      textAt(c,['→','↓','←','↑'][(p.r+(id===5?2:0))%4],x+25*dx,y+25*dy,25,'#ffcc25','#693116');
    }
    return;
  }
  if(elapsed>580)for(const pet of data.pets){
    if(pet.hurt||positions[pet.id].x===null)continue;
    const [x,y]=pet.points[0];
    for(let i=0;i<2;i++)textAt(c,'z',x+17+9*i,y-25-i*12+3*sin(time/340+i),14+i*4,'#fff1a5','#815339');
  }
  if(elapsed>=1180)for(const err of issues){
    const x=max(0,min(level.cols-1,err.p[0])),y=max(0,min(level.rows-1,err.p[1]));
    cellBox(c,[x,y],'#ff74511a','#ff7356',true);
    const [px,py]=point([x,y]);
    textAt(c,'!',px+board.cell*.34,py-board.cell*.44+sin(time/100)*2,29,'#ff7655','#fff6c4');
    if(err.other==='head'&&err.foot){
      c.strokeStyle='#ffdc66';c.lineWidth=4;
      for(let i=-1;i<=1;i++){
        c.beginPath();c.moveTo(px-8+9*i,py-38+2*abs(i));
        c.lineTo(px-8+16*i,py-52+6*abs(i)+3*sin(time/74));c.stroke();
      }
      oval(c,px-16,py+2,4,3,'#ee6375');
      for(let i=-1;i<=1;i++)oval(c,px-16+i*4,py-3+abs(i),1.7,2,'#ee6375');
    }
  }
  if(phase==='success')for(let i=0;i<23;i++){
    const z=(time/1400+i*.618)%1,x=sin(i*7.3)*167;
    star(c,x,486-z*340,6*sin(z*PI),'#fff0a8');
  }
}
function textAt(c,s,x,y,size,color,outline){
  c.textAlign='center';c.textBaseline='middle';c.font='900 '+size+'px system-ui';
  if(outline){c.strokeStyle=outline;c.lineWidth=4;c.strokeText(s,x,y)}
  c.fillStyle=color;c.fillText(s,x,y);
}
const layers=[room.canvas,shade.canvas,$('#figures'),fx.canvas];
function focusCollision(t){
  let transform='';
  if(phase==='sleeping'&&issues.length&&t>580&&t<2000){
    const target=issues.find(e=>e.other==='head')||issues[0];
    const [x,y]=point(target.p);
    const zoom=.59*(ease((t-580)/540)-ease((t-1520)/480));
    const dx=-max(-155,min(155,x))*scale*zoom,dy=(412-y)*scale*zoom;
    transform='translate('+dx+'px,'+dy+'px) scale('+(1+zoom)+')';
  }
  if(transform||layers[0].style.transform)for(const layer of layers)layer.style.transform=transform;
}
function draw(time){
  if(phase==='sleeping'&&time-start>=2040)finish();
  frameData=arrange(time);
  focusCollision(frameData.elapsed);
  for(const c of [shade,fx])c.clearRect(-W/2-1,(824-H)/2-1,W+2,H+2);
  bedDetails(frameData);models.render(frameData,time);overlay(frameData,time);
}
let last=-100;
function tick(t){
  if(!dialog.open&&(drag||moving||phase==='sleeping'||t-last>63)){draw(t);last=t}
  requestAnimationFrame(tick);
}
function pos(e){
  const rect=main.getBoundingClientRect();
  return [(e.clientX-rect.width/2)/scale,(e.clientY-rect.height/2)/scale+412];
}
function findPet(x,y){
  let best=null,dist=1;
  for(const pet of frameData.pets)pet.points.forEach(([u,v],part)=>{
    const d=hypot(x-u,y-v)/pet.size;
    if(d<.63&&d<dist){best={id:pet.id,part};dist=d}
  });
  return best;
}
function change(id,p){
  const prev=positions[id];
  if(prev.x===p.x&&prev.y===p.y&&prev.r===p.r)return;
  undo.push(copy(positions));
  positions[id]=p;hint=null;
  $('#undo').disabled=false;
  note(350,580,.1);message();
}
function rotate(id){
  const p=positions[id];
  if(!p||phase!=='day')return;
  const next={...p,r:(p.r+1)%4};
  if(p.x!==null&&!allowed(level,positions,id,next)){
    message('转不开啦，先抱回地毯再转',true);note(210,119);return;
  }
  moving={id,time:now(),pet:place(id,p)};
  change(id,next);note(620,820,.13);
}
main.onpointerdown=e=>{
  if(e.target.closest('button')||!e.isPrimary||e.button!==0||phase!=='day')return;
  const [x,y]=pos(e),hit=findPet(x,y);
  if(!hit)return;
  soundOn();main.setPointerCapture(e.pointerId);
  drag={...hit,ox:x,oy:y,active:false,pid:e.pointerId};
  moving=null;
};
function move(e){
  if(!drag||drag.pid!==e.pointerId)return;
  const [x,y]=pos(e);
  if(!drag.active&&hypot(x-drag.ox,y-drag.oy)<6)return;
  const {id,part}=drag,p=positions[id],s=board.cell;
  const [u,v]=turn(cats[id].day[part],p.r);
  if(!drag.active){note(460,720,.14);hint=null}
  drag.active=true;drag.x=x-u*s;drag.y=y-v*s;
  drag.snap=y>board.y+board.rows*s+33?null:{x:floor((drag.x-board.x)/s),y:floor((drag.y-board.y)/s),r:p.r};
  drag.valid=drag.snap&&allowed(level,positions,id,drag.snap);
  main.style.cursor='grabbing';
}
main.onpointermove=e=>{
  if(drag)move(e);
  else if(phase==='day'&&e.pointerType==='mouse')main.style.cursor=findPet(...pos(e))?'grab':'';
};
main.onpointerup=e=>{
  if(!drag||drag.pid!==e.pointerId)return;
  move(e);
  const {id,active,snap,valid}=drag;drag=null;main.style.cursor='';
  if(!active)rotate(id);
  else if(!snap)change(id,{x:null,y:null,r:positions[id].r});
  else if(valid)change(id,snap);
  else{note(217,108);message('这里挤不下，换个位置吧',true)}
  draw(now());
};
main.onpointercancel=()=>{drag=null;main.style.cursor=''};
function bedtime(){
  if(drag||phase==='sleeping')return;
  soundOn();
  if(phase==='success'){load(level.n===total?1:level.n+1);return}
  if(phase!=='day'){daylight();return}
  if(positions.every(p=>p.x===null)){message('先抱一只猫上床吧');return}
  issues=verdict(level,positions);phase='sleeping';start=now();moving=hint=null;
  main.classList.add('dark');$('#tip').hidden=true;$('#action b').textContent='嘘，睡着啦';
  note(850,240,.23);note(250,110,.51,.055,.28);
  if(issues.length){note(440,690,.13,.094,1.17);note(690,290,.35,.088,1.29)}
}
function finish(){
  const full=positions.every(p=>p.x!==null);
  const first=issues.find(e=>e.other==='head')||issues[0];
  phase=!full?'test':first?'miss':'success';
  $('#result').hidden=false;$('#result').classList.toggle('success',phase==='success');
  $('#retry').hidden=phase!=='success';
  let title,desc;
  if(first){
    const name=cats[first.id].name;
    const target={head:'碰到主人的脸了',owner:'挤到主人啦',toy:'撞上小熊了',edge:'要掉下床啦',lonely:'没挨着枕头'};
    title=name+(target[first.other]||'挤到了'+cats[first.other].name);
    if(full)penalties.add(JSON.stringify(positions));
    desc=full?'亮框标出冲突处，挪一挪再睡':'试睡不扣分，还能继续调整';
  }else if(!full){
    title='这几只睡得真香';desc='还有 '+positions.filter(p=>p.x===null).length+' 只在等你抱上床';
  }else{
    const score=max(0,10000-penalties.size*300);
    records[level.n]=max(records[level.n]||0,score);
    try{localStorage.setItem(key,JSON.stringify(records))}catch{}
    title=level.n===total?'三十夜好梦！':'一觉睡到天亮！';
    desc='第 '+level.n+' 夜  ·  '+score+' 分  ·  最佳 '+records[level.n];
    [392,523,659,784,1046].forEach((f,i)=>note(f,f,.47,.075,i*.108));
    main.classList.remove('dark');
  }
  $('#result h2').textContent=title;$('#result p').textContent=desc;
  $('#action b').textContent=phase==='success'?(level.n===total?'从头再玩':'下一夜'):phase==='test'?'继续摆放':'开灯再摆';
}
$('#action').onclick=bedtime;
const light=$('#lamp');
let pull=0,grip;
function switchLamp(){phase==='success'?daylight():bedtime()}
light.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  grip=e.clientY;light.setPointerCapture(e.pointerId);
};
light.onpointermove=e=>{
  if(light.hasPointerCapture(e.pointerId))pull=min(32,max(0,(e.clientY-grip)/scale));
};
light.onpointercancel=()=>{pull=0};
light.onpointerup=e=>{
  if(!light.hasPointerCapture(e.pointerId))return;
  pull=0;switchLamp();
};
light.onclick=e=>{if(e.detail===0)switchLamp()};
$('#retry').onclick=daylight;
$('#reset').onclick=()=>load(level.n);
$('#undo').onclick=()=>{
  if(!undo.length||drag)return;
  positions=undo.pop();daylight();
};
$('#sound').onclick=()=>{
  sound=!sound;
  $('#waves').setAttribute('d',sound?'M16 8Q20 12 16 16M19 5Q26 12 19 19':'M16 9l6 6m0-6-6 6');
  $('#sound').setAttribute('aria-label',sound?'关闭音效':'开启音效');
  soundOn();note(510,800);
};
$('#photo').onclick=()=>{
  const photo=document.createElement('canvas'),c=photo.getContext('2d');
  photo.width=1080;photo.height=1390;
  c.fillStyle='#fff1d7';c.fillRect(0,0,1080,1390);
  const k=scale*ratio;
  for(const target of layers){
    c.drawImage(target,target.width/2-205*k,target.height/2-365*k,410*k,480*k,35,34,1010,1182);
    if(target.id==='figures'&&phase!=='success'){c.fillStyle='#26377959';c.fillRect(35,34,1010,1182)}
  }
  textAt(c,$('#result h2').textContent,540,1280,49,'#753f27');
  textAt(c,'猫猫挤一挤  ·  第 '+level.n+' 夜',540,1350,31,'#ad6946');
  const a=document.createElement('a');a.href=photo.toDataURL();a.download='猫猫挤一挤-第'+level.n+'夜.png';a.click();
};
function guide(id,night){
  const shape=night?cats[id].night:cats[id].day;
  let html='<div class="diagram">';
  const ox=id===5?1:0,oy=id===2||id===5?1:0;
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    const index=shape.findIndex(([x,y])=>x+ox===i&&y+oy===j);
    html+=index<0?'<i></i>':'<i style="background:'+cats[id].color+'">'+(index===0?'●':'')+'</i>';
  }
  return html+'</div>';
}
function openDialog(title,html){
  $('.heading h2').textContent=title;$('article').innerHTML=html;
  if(!dialog.open)dialog.showModal();
  $('article').scrollTop=0;
}
$('#book').onclick=()=>{
  const list=cats.slice(0,level.count).map((cat,i)=>'<div class="guide"><div style="text-align:center;color:'+cat.color+'"><svg viewBox="0 0 24 24" width="48"><use href="#cat"/></svg><br>'+cat.name+'</div><div><p>'+cat.habit+'</p><div class="habit">'+guide(i,false)+' → '+guide(i,true)+'</div></div></div>').join('');
  openDialog('睡相图鉴','<p>圆点是猫脸。左边是睡前，右边是关灯后。旋转时，睡姿会跟着一起转。</p>'+list);
};
$('#help').onclick=()=>{
  openDialog('猫猫挤一挤','<h3>把床分给每一只猫</h3><p>拖动猫脸、身体或后腿都能搬家。点一下顺时针转身，转不开可以先拖回地毯。</p><p>点床头星星或「关灯睡觉」观察睡姿。全员上床后，睡着不重叠、不出界就过关。没摆完也能试睡。</p><p>每种新的失败摆法和每条新提示各扣 300 分。试睡免费，重开本夜重新计分。</p>'+(level.roll?'<p>月亮格是主人翻身后的新位置。</p>':'')+(level.count===6?'<p>爱心格紧挨主人的新枕头，可可睡着后要待在那里。</p>':'')+'<p>空格关灯，数字键转身，Z 撤销，R 重开。</p><div class="row"><button id="how">看睡相</button><button class="teal" id="clue">提示一步</button></div>');
  $('#how').onclick=$('#book').onclick;
  $('#clue').onclick=()=>{
    dialog.close();daylight();
    const solution=solve(level,positions);
    const id=solution.findIndex((q,i)=>['x','y','r'].some(k=>positions[i][k]!==q[k]));
    if(id<0){message('都摆对啦，关灯吧');return}
    const p=solution[id];hint={id,p};
    penalties.add('hint'+id+JSON.stringify(p));
    message(id===5?'可可放这里，耳朵朝'+['左','上','右','下'][p.r]:cats[id].name+'的脸放这里，身体朝'+['右','下','左','上'][p.r]);
  };
};
$('#level').onclick=()=>{
  const list=Array.from({length:total},(_,i)=>{
    const n=i+1;
    return '<button data-n="'+n+'" class="'+(n===level.n?'current ':'')+(records[n]?'teal':'')+'" '+(n>unlocked()?'disabled':'')+'>'+n+'<small>'+(records[n]|| (n>unlocked()?'未解锁':'挑战'))+'</small></button>';
  });
  openDialog('选择夜晚','<p>'+themes[level.theme][0]+' · 已通关 '+Object.keys(records).length+' / 30</p><div class="nights">'+list.join('')+'</div>');
  $('.nights').onclick=e=>{const btn=e.target.closest('button');if(btn&&!btn.disabled){dialog.close();load(+btn.dataset.n)}};
};
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
};
window.onkeydown=e=>{
  if(e.repeat||dialog.open||drag)return;
  if(e.code==='Space'){e.preventDefault();bedtime();return}
  if(/^[1-6]$/.test(e.key))rotate(+e.key-1);
  const id={z:'undo',r:'reset',b:'book',h:'help',l:'level',m:'sound'}[e.key.toLowerCase()];
  if(id)$('#'+id).click();
};
window.addEventListener('resize',layout);
load(unlocked());requestAnimationFrame(tick);
