const PI=Math.PI,TAU=2*PI,{cos,sin,floor,min,max,round,abs,hypot}=Math;
const $=q=>document.querySelector(q);
const room=$('#room').getContext('2d'),shade=$('#shade').getContext('2d'),fx=$('#fx').getContext('2d');
function paint(c,fill,stroke,width=1){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function box(c,x,y,w,h,r,fill,stroke,width){
  c.beginPath();c.roundRect(x,y,w,h,r);paint(c,fill,stroke,width);
}
function oval(c,x,y,w,h,fill,rot=0,stroke,width){
  c.beginPath();c.ellipse(x,y,w,h,rot,0,TAU);paint(c,fill,stroke,width);
}
function ramp(c,x,y,X,Y,...colors){
  const g=c.createLinearGradient(x,y,X,Y);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
function radial(c,x,y,r,...colors){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
}
function shadow(c,x,y,w,h,color='#50210e91'){
  c.save();c.translate(x,y);c.scale(w,h);
  oval(c,0,0,1,1,radial(c,0,0,1,color,'#39142900'));c.restore();
}
function star(c,x,y,r,fill){
  c.beginPath();
  for(let i=0;i<10;i++){
    const a=-PI/2+i*PI/5,s=i%2?r*.56:r;
    c.lineTo(x+s*cos(a),y+s*sin(a));
  }
  c.closePath();paint(c,fill,fill,r*.15);
}
function heart(c,x,y,s,color){
  c.save();c.translate(x,y);c.scale(s,s);
  c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-2,-.4,-.62,-1.5,0,-.43);
  c.bezierCurveTo(.62,-1.5,2,-.4,0,1);paint(c,color);c.restore();
}
function stitch(c,x,y,w,h,r,color){
  c.setLineDash([3,4]);box(c,x,y,w,h,r,null,color,1.6);c.setLineDash([]);
}
function bloom(c,x,y,r){
  for(let j=0;j<5;j++)oval(c,x+cos(j*TAU/5)*r*.7,y+sin(j*TAU/5)*r*.7,r*.58,r*.53,'#ffe7b4');
  oval(c,x,y,r*.44,r*.44,'#eb9834');
}
function yarn(c,x,y,r,color,thread){
  c.save();c.translate(x,y);
  shadow(c,3,7,r*1.4,r*1.35);
  oval(c,0,0,r,r,radial(c,-r*.4,-r*.6,r*1.7,thread,color,'#8c4529'));
  for(let i=0;i<3;i++){
    c.rotate(2.15);for(let k=0;k<6;k++)oval(c,0,r*(-.58+.067*k),r*(.74+.036*k),r*.22,null,0,thread,1);
  }
  c.restore();
}
function plant(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  shadow(c,8,19,68,56);oval(c,0,0,37,39,'#964729');
  oval(c,0,-4,35,35,'#ffe2a0');oval(c,0,-4,30,30,'#70452a');
  for(let i=0;i<13;i++){
    c.rotate(2.39);const r=27+i%4*6;
    shadow(c,r,8,33,20);
    oval(c,r,0,27,12,ramp(c,0,-12,0,12,'#d8de60','#7fa638','#467335'),-.2);
    oval(c,r+3,0,18,1,'#e8ee7988',-.17);
  }
  bloom(c,-11,-8,11);bloom(c,12,7,9);c.restore();
}
function books(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  for(let i=0;i<2;i++){
    c.rotate(i?-.43:.09);c.translate(i?-6:0,i?-9:0);
    const f=i?'#43776d':'#b94932';
    shadow(c,6,16,88,56);
    box(c,-52,-29,104,72,6,'#753e23');box(c,-51,-29,101,69,5,'#ffdc9e');
    box(c,-53,-38,106,71,6,f);box(c,-48,-35,5,65,2,'#4b2d2044');
    box(c,-37,-33,85,61,3,null,'#f4c97f',1);
    star(c,3,-6,13,'#ffcf7a');box(c,-21,15,46,2,1,'#f4c97f');
  }c.restore();
}
function clock(c,x,y){
  c.save();c.translate(x,y);c.rotate(.23);shadow(c,5,9,35,34);
  for(const i of [-1,1]){
    oval(c,i*14,-17,10,6,'#ae3125',i*.55);
    oval(c,i*13,18,3,6,'#703f28',-i*.48);
  }
  oval(c,0,0,21,21,'#d95238');oval(c,0,0,18,18,'#ffe9b0',0,'#a84325',2);
  for(let i=0;i<12;i++)oval(c,14*sin(i*PI/6),14*cos(i*PI/6),1,1,'#8c5027');
  c.beginPath();c.moveTo(-7,-8);c.lineTo(0,0);c.lineTo(8,-6);paint(c,null,'#6a321c',2);c.restore();
}
function lamp(c){
  c.save();c.translate(142,97);c.scale(.77,.77);
  shadow(c,4,19,90,64);
  box(c,-51,-29,101,67,10,'#853b1d');
  box(c,-51,-44,101,69,11,ramp(c,0,-44,0,25,'#ffcf87','#ca7439'),'#9f4f23',1.5);
  box(c,-30,26,61,11,4,'#b9622e');
  oval(c,2,31,6,4,'#ffc459');
  for(let i=0;i<24;i++)oval(c,33*cos(i*TAU/24),16*sin(i*TAU/24),5,5,'#fff1c5');
  oval(c,0,0,33,17,'#fff0b9');oval(c,0,0,21,12,'#b6682a');oval(c,0,-3,18,10,'#ffbd4d');
  c.beginPath();c.moveTo(-19,-53);c.lineTo(19,-53);c.lineTo(36,-3);c.quadraticCurveTo(0,9,-36,-3);c.closePath();
  paint(c,ramp(c,0,-42,0,2,'#f99b48','#fff17f'),'#bb652d',2);
  for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(5*i,-48);c.lineTo(9*i,0);paint(c,null,'#ffe69c',3)}
  oval(c,0,-52,19,7,'#ffdc84',0,'#a1512b',2);
  oval(c,0,-52,9,4,'#fff6aa');
  oval(c,0,-10,99,99,radial(c,0,-10,99,'#fff28185','#ffbc3800'));
  c.restore();
}
function cord(c,pull){
  c.save();c.translate(142,97);c.scale(.77,.77);
  for(let i=0;i<14;i++)oval(c,23,3+i*(2.45+pull/13),2,2,'#ffeb87',0,'#af6b1f',.75);
  c.translate(0,pull);
  star(c,23,39,19,'#a45a17');star(c,23,37,17,'#ffca25');star(c,21,36,9,'#fff489');
  c.restore();
}
function paintRoom(c,w,h,board,level){
  const rand=randomSeed(1427),[name,cloth,deep,rug,wood]=themes[level.theme];
  const left=-w/2,top=(824-h)/2;
  c.fillStyle='#f3b879';c.fillRect(left,top,w,h);
  for(let y=top-21;y<h+top;y+=82){
    const col=['#db9156','#e89d62','#e6a268','#e69b5b'][floor(rand()*4)];
    for(let x=left-rand()*530;x<w/2;x+=530){
      box(c,x,y,530,82,1,ramp(c,0,y,0,y+82,col,'#f0ac6d',col),'#a75f3980',1.8);
      for(let i=0;i<103;i++){
        const a=x+rand()*530,b=y+rand()*82,len=min(x+530-a,rand()*197);
        c.beginPath();c.moveTo(a,b);c.bezierCurveTo(a+len*.4,b+rand()*6-3,a+len*.7,b+rand()*6-3,a+len,b);
        paint(c,null,i%3?'#ac531b23':'#ffdf8d55',rand()*1.8);
      }
      if(rand()<.7)oval(c,x+rand()*420+49,y+32,19,3,'#a741141e');
    }
  }
  for(let s of [-1,1]){
    const edge=w/2;
    c.save();c.scale(s,1);
    box(c,edge-75,top,86,h,0,ramp(c,edge-75,0,edge,0,'#5e2c1100','#56251137'));
    c.restore();
  }
  if(w>590){
    const offset=min(w*.345,497);
    books(c,-offset,330,1.52);
    plant(c,-offset-52,117,1.42);
    plant(c,offset+61,239,1.83);
    c.save();c.translate(offset,532);c.rotate(.21);
    shadow(c,0,25,118,101);
    oval(c,0,0,93,84,'#964821');oval(c,0,-9,92,81,'#ffc278',0,'#ffdf99',6);
    oval(c,0,-8,80,69,'#82472d');
    yarn(c,-25,-29,36,'#f69732','#ffda78');yarn(c,32,-15,37,'#8fb588','#d8eeae');yarn(c,-4,22,39,'#e97278','#ffa99a');
    c.restore();
    c.save();c.translate(-offset,591);c.rotate(-.29);
    shadow(c,8,16,94,74);box(c,-60,-41,120,82,3,'#f9e7b8');
    c.beginPath();c.moveTo(-60,-41);c.lineTo(0,10);c.lineTo(60,-41);paint(c,'#fff1d6','#bda581',1.5);heart(c,0,6,12,'#d64c49');
    c.restore();
  }
  books(c,-152,93,.71);plant(c,-224,62,.79);clock(c,-107,77);
  lamp(c);plant(c,218,79,.59);
  // Honey-coloured bed with a stitched quilt.
  const {x,y,cell,cols,rows}=board,bw=cols*cell,bh=rows*cell;
  const plank=(a,b,l,d,r)=>{
    box(c,a,b+7,l,d,r,'#803916');
    box(c,a,b,l,d,r,ramp(c,a,b,a,b+d,'#ffcc7f',wood,'#aa5627'),'#97421c',1.1);
    box(c,a+3,b+2,l-6,2,1,'#ffe9a78c');
  };
  shadow(c,2,y+bh*.61,bw*.83,bh*.84);
  box(c,x-10,y-12,bw+20,bh+33,31,'#71381b');
  plank(x-14,y-12,bw+28,bh+17,14);
  box(c,x,y,bw,bh,23,deep);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const xx=x+i*cell,yy=y+j*cell;
    box(c,xx+1,yy+1,cell-2,cell-2,12,ramp(c,xx,yy,xx+cell,yy+cell,'#fff4d6',cloth,cloth,deep));
    stitch(c,xx+4,yy+4,cell-8,cell-8,10,'#fffceaac');
  }
  c.save();c.beginPath();c.roundRect(x,y,bw,bh,18);c.clip();
  for(let i=0;i<bh;i+=2.6)box(c,x,y+i,bw,.68,0,i%2?'#fffee64d':'#315b3922');
  for(let i=0;i<bw;i+=3.1)box(c,x+i,y,.57,bh,0,'#48876935');
  c.restore();
  box(c,x,y,bw,bh,20,null,'#fce5ba',5);
  stitch(c,x,y,bw,bh,20,'#c6875c94');
  plank(x-6,y-17,bw+12,16,8);plank(x-6,y+bh-2,bw+12,21,8);
  for(const s of [-1,1])for(const t of [-1,1]){
    const a=(bw/2+8)*s,b=y+(t>0?bh:0);
    shadow(c,a+1,b+10,21,23);
    box(c,a-14,b-10,28,32,10,ramp(c,a-14,0,a+14,0,'#9f441f','#ffb24b','#8b3e1c'));
    oval(c,a,b-7,17,14,'#8e431c');oval(c,a,b-11,17,15,radial(c,a-7,b-18,24,'#ffe58b',wood,'#843514'));
    oval(c,a-6,b-18,5,2,'#ffefadac',-.4);
  }
  for(const s of [-1,1])bloom(c,39*s,y+bh+8,4);
  heart(c,0,y+bh+8,5,'#ffdda2');
  // Low shag rug. Loose yarn at the feet.
  shadow(c,0,647,258,139);
  for(let i=0;i<172;i++)oval(c,190*cos(i*TAU/172),629+91*sin(i*TAU/172),8,8,'#fff2ca');
  oval(c,0,629,191,92,rug,0,'#ffeec2',4);
  oval(c,0,629,185,86,null,0,'#ffdfaf',2);
  c.save();c.beginPath();c.ellipse(0,629,184,85,0,0,TAU);c.clip();
  for(let j=542;j<716;j+=4)for(let i=-190;i<194;i+=5){
    oval(c,i,j,2.3,1.1,rand()>.5?'#fff6d051':'#a656332a',j%8?.52:-.52);
  }
  c.restore();
  for(const i of [-1,0,1])heart(c,i*16,628,i===0?8:4,'#fff1d491');
  c.beginPath();c.moveTo(138,775);c.bezierCurveTo(224,809,208,735,175,761);c.bezierCurveTo(161,782,145,710,172,721);paint(c,null,'#bf732b',4);
  yarn(c,166,719,26,'#e89236','#ffcf58');
  for(let i=0;i<2;i++){
    c.save();c.translate(-181+i*35,725-i*13);c.rotate(.32);
    shadow(c,3,5,23,36);box(c,-16,-31,32,60,16,'#e7b177');
    oval(c,0,3,11,19,'#c38b5a');oval(c,0,15,18,19,'#ffe6a7');
    for(const s of [-1,1]){oval(c,s*10,4,6,6,'#ffdf9f');oval(c,s*6,14,1.5,2,'#763e24')}
    oval(c,0,21,4,3,'#87472f');c.restore();
  }
  c.save();c.translate(-151,3);c.rotate(.59);c.globalCompositeOperation='screen';
  for(let j=0;j<3;j++)for(let i=0;i<3;i++)box(c,-300+i*99,-190+j*133,85,118,5,'#fff5ad36');
  c.restore();
  const grain=c.createImageData(160,160);
  for(let i=0;i<grain.data.length;i+=4){
    const a=rand()>.5?255:0;grain.data.set([a,a,a,rand()*14],i);
  }
  const tex=document.createElement('canvas');tex.width=tex.height=160;tex.getContext('2d').putImageData(grain,0,0);
  c.fillStyle=c.createPattern(tex,'repeat');c.fillRect(left,top,w,h);
}
