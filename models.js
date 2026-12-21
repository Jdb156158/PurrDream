// The pieces are made of separate soft volumes, posed in bed coordinates.
function createModels(canvas){
  const T=THREE, scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,1500);
  camera.position.z=850;
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  const ball=new T.SphereGeometry(1,25,18),small=new T.SphereGeometry(1,12,8);
  const materials=new Map(),groups=[];
  const white='#fff5dd',peach='#ff9389',coffee='#592e2b',black='#3e354b',orange='#ffab45';
  const fur=[orange,black,'#fff1d8','#fff9f4','#92a3b5','#ab795d'];
  const spots=['#da672c','#302839','#ff9d48','#ebdcd9','#60758d','#6b453f'];
  const ribbons=['#24a994','#ef4545','#e77385','#a08de1','#5096c6','#84bf71'];
  function fabric(color,silk=false){
    const key=color+String(silk);
    if(materials.has(key))return materials.get(key);
    const mat=new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color(color).convertLinearToSRGB()},silk:{value:+silk}},
      vertexShader:`
        varying vec3 n,p;
        void main(){
          n=normalMatrix*normal;p=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 n,p;
        uniform vec3 tint;
        uniform float silk;
        float grain(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711056,.00583715))));}
        void main(){
          vec3 N=normalize(n);
          float lambert=dot(N,normalize(vec3(-.46,.72,.69)));
          float rim=pow(1.-max(0.,N.z),2.);
          float soft=smoothstep(-.82,.94,lambert);
          vec3 col=tint*mix(vec3(.61,.47,.51),vec3(1.03,1.,.94),soft);
          col+=vec3(.085,.064,.057)*soft+rim*vec3(.21,.15,.115);
          float spec=pow(max(0.,dot(N,normalize(vec3(-.31,.41,1.)))),silk>.5?28.:5.);
          col+=spec*mix(.059,.34,silk);
          vec2 uv=gl_FragCoord.xy;
          float fuzz=grain(uv)+grain(floor(uv*.58))-.99;
          col+=(.047*fuzz+.008*sin(uv.y*1.9+uv.x*2.1))*(1.-silk);
          gl_FragColor=vec4(col,1.);
        }`
    });
    materials.set(key,mat);return mat;
  }
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();parent.add(g);g.position.set(x,-y,z);return g;
  }
  function blob(parent,x,y,z,a,b,d,color,angle=0,silk=false){
    const m=new T.Mesh(Math.max(a,b)<.17?small:ball,fabric(color,silk));parent.add(m);
    m.scale.set(a,b,d);m.position.set(x,-y,z);m.rotation.z=-angle;
    return m;
  }
  function cord(parent,pts,width,color){
    const path=new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(x,-y,z)));
    const m=new T.Mesh(new T.TubeGeometry(path,8,width,5),fabric(color));
    parent.add(m);
    for(const [x,y,z] of [pts[0],pts[pts.length-1]])blob(parent,x,y,z,width,width,width,color);
  }
  // Rounded ears taper from a wide base to a tiny tip.
  const earGeo=ball.clone(),pos=earGeo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const v=pos.getY(i);
    pos.setX(i,pos.getX(i)*(1-v*.61));
    pos.setZ(i,pos.getZ(i)*(1-v*.48));
  }
  earGeo.computeVertexNormals();
  function ear(g,x,y,z,w,h,color,angle){
    const m=blob(g,x,y,z,w,h,w*.55,color,angle);m.geometry=earGeo;
  }
  function bow(g,x,y,z,color){
    for(const side of [-1,1])blob(g,x+side*.078,y,z,.061,.083,.05,color,.31*side);
    blob(g,x,y,z+.036,.046,.046,.045,'#ffcd59',0,true);
  }
  function paw(g,x,y,z,color,pads=false){
    const unit=group(g,x,y,z);
    blob(unit,0,0,0,.117,.129,.085,color);
    for(let i=-1;i<=1;i++)blob(unit,i*.061,-.074+Math.abs(i)*.018,.021,.052,.062,.057,color);
    if(pads){
      blob(unit,0,.024,.084,.053,.042,.016,peach);
      for(let i=-1;i<=1;i++)blob(unit,i*.058,-.05+Math.abs(i)*.016,.065,.021,.026,.017,peach);
    }
    return unit;
  }
  function eyes(g,type,id){
    const dark=id===1,ink=dark?'#291f2a':'#512c2a';
    for(const s of [-1,1]){
      const x=s*.176,y=.013;
      if(type===1||(type===2&&s===-1)){
        const k=type===1?1:-1;
        cord(g,[[x-.067,y+.014*k,.258],[x,y-.026*k,.281],[x+.067,y+.014*k,.258]],.016,dark?'#ffe6af':ink);
      }else{
        const rad=type===2?.097:.086;
        const iris=['#ab581e','#ffc941','#7bb389','#68bfe7','#f3bb4d','#88b9cc'][id];
        blob(g,x,y,.243,rad+.012,rad+.018,.046,ink);
        blob(g,x,y,.257,rad,rad+.007,.043,iris);
        blob(g,x-s*.006,y-.013,.274,rad*.76,rad*.93,.041,'#251a2c');
        blob(g,x-.026,y-.052,.314,.022,.023,.009,'#fffdf6');
        blob(g,x+.032,y+.017,.314,.009,.01,.009,white);
      }
    }
    if(type===2)blob(g,0,.147,.312,.047,.058,.018,'#963641');
    else for(const s of [-1,1])cord(g,[[0,.102,.324],[s*.033,.127,.32],[s*.067,.108,.309]],.0105,ink);
  }
  function face(id){
    const g=group(scene),color=fur[id];
    const faces=[0,1,2].map(type=>{const part=group(g);eyes(part,type,id);return part});
    for(const s of [-1,1]){
      const outer=id===2?(s<0?black:orange):id===5?spots[id]:color;
      ear(g,s*.287,-.227,.005,.144,.243,outer,s*.42);
      ear(g,s*.295,-.254,.078,.089,.151,'#ff9896',s*.42);
      for(let j=-1;j<=1;j++)ear(g,s*.273+.041*j,-.192,.132,.032,.075,white,j*.37);
    }
    blob(g,0,0,0,.464,.357,.27,color);
    if(id===2) {
      blob(g,-.232,-.135,.083,.194,.175,.134,black,-.27);
      blob(g,.257,-.125,.086,.163,.156,.127,orange,.43);
    }
    if(id===0||id===4){
      for(const s of [-1,0,1]){
        blob(g,.105*s,-.239,.174,.039,.096-.015*Math.abs(s),.049,spots[id],.26*s);
        if(s)for(let j=0;j<2;j++)blob(g,s*.374,-.076+j*.078,.13,.071,.026,.039,spots[id],s*-.33);
      }
    }
    if(id===5)blob(g,0,.003,.107,.335,.263,.177,spots[id]);
    for(const s of [-1,1]){
      blob(g,s*.071,.121,.235,.114,.095,.074,id===1?'#ffeed7':white);
      blob(g,s*.258,.116,.202,.073,.035,.018,id===1?'#ed8c86':'#ffaaa0',-.17*s);
      for(let j=0;j<2;j++)cord(g,[[s*.32,.06+j*.047,.193],[s*.416,.03+j*.08,.15],[s*.477,.026+j*.1,.13]],.006,id===1?'#eeded2':'#9d603e');
    }
    blob(g,0,.083,.316,.035,.024,.016,id===1?'#ef8787':'#9a4842');
    for(let i=-1;i<=1;i++)ear(g,i*.046,-.327,.045,.047,.061,color,.4*i);
    if(id===3||id===2)bow(g,id===3?-.275:.276,-.21,.219,ribbons[id]);
    const mark=group(g,.246,.12,.25);
    blob(mark,0,0,0,.04,.034,.008,'#fd6e76');
    for(let i=-1;i<=1;i++)blob(mark,i*.04,-.042+Math.abs(i)*.012,0,.016,.02,.009,'#fd6e76');
    return {g,faces,mark};
  }
  function cat(id){
    const g=group(scene),color=fur[id],head=face(id);
    g.add(head.g);
    if(id===5)blob(g,0,-.18,.17,.31,.265,.17,color);
    const belly=group(g),rear=group(g),scarf=group(g);
    const haunch=blob(g,0,0,.205,.76,.402,.264,id===2?'#fff1d7':color);
    const patch=blob(g,0,0,.422,.32,.22,.091,id===2?orange:spots[id]);
    const torso=blob(belly,0,0,.18,.72,.408,.25,color);
    const bib=blob(belly,0,0,.324,.55,.31,.139,id===1?'#574757':white);
    if(id===0)for(let i=-1;i<=1;i++)blob(belly,i*.22,.31,.304,.053,.105,.074,spots[id],i*.28);
    if(id===2)blob(belly,.22,-.072,.406,.26,.24,.078,orange);
    if(id===4)for(let i=-1;i<=1;i++)blob(belly,i*.22,-.30,.32,.055,.093,.065,spots[id]);
    blob(rear,0,0,.167,.421,.412,.29,id===2?'#fcaf58':color);
    const hind=[];
    for(const s of [-1,1]){
      blob(rear,.04,s*.205,.355,.184,.149,.124,id===2?white:color);
      const foot=paw(rear,.137,s*.19,.435,id===1?'#f9eadd':white,true);
      foot.rotation.z=-Math.PI*.5;hind.push(foot);
    }
    const tail=group(rear);
    for(let i=0;i<18;i++){
      const a=i*.195-1.51;
      const tint=(id===0||id===4||id===2)&&Math.floor(i/4)%2===0?(id===2?black:spots[id]):color;
      blob(tail,.034+.318*Math.cos(a),.312*Math.sin(a),.275+.010*i,.115,.114,.111,tint);
    }
    for(const s of [-1,1]){
      blob(scarf,.161,s*.238,.396,.19,.114,.11,color,s*.24);
      paw(scarf,.103,s*.265,.535,white);
    }
    blob(scarf,.04,0,.435,.113,.287,.084,ribbons[id]);
    blob(scarf,.145,0,.502,.077,.078,.06,'#ffbd31',0,true);
    blob(scarf,.161,0,.561,.026,.018,.01,coffee);
    return {g,head,belly,torso,bib,rear,tail,scarf,hind,haunch,patch};
  }
  function sleeper(){
    const g=group(scene);
    const hair='#643524',skin='#ffbc8b';
    blob(g,0,0,.13,.43,.433,.19,hair);
    for(const s of [-1,1]){
      blob(g,s*.343,-.26,.17,.11,.13,.097,hair);
      blob(g,s*.34,.053,.26,.076,.084,.046,skin);
    }
    blob(g,0,.04,.233,.359,.324,.192,skin);
    for(let i=-1;i<=1;i++)blob(g,i*.195,-.183+.043*Math.abs(i),.32,.166,.109,.097,hair,-.32);
    for(const s of [-1,1]){
      blob(g,.14*s,-.255,.39,.179,.13,.057,'#9678ce',s*-.24);
      cord(g,[[s*.204,-.25,.451],[s*.147,-.225,.454],[s*.092,-.246,.452]],.011,coffee);
      blob(g,s*.216,.137,.38,.072,.042,.02,'#ff7f76');
    }
    blob(g,0,-.245,.453,.04,.048,.017,'#ffc543');
    const faces=[];
    for(let i=0;i<3;i++){
      const e=group(g);faces.push(e);
      for(const s of [-1,1]){
        const x=.142*s;
        if(i===2&&s===1){
          blob(e,x,.06,.4,.08,.093,.04,white);
          blob(e,x,.06,.426,.056,.068,.03,coffee);
          blob(e,x-.018,.031,.45,.016,.023,.01,white);
        }else cord(e,[[x-.066,.042,.398],[x,.042+(i===2?-.045:.031),.418],[x+.066,.042,.398]],.015,coffee);
      }
      blob(e,0,.16,.416,i===2?.066:.026,i===2?.063:.022,.02,i===2?'#ab3b45':coffee);
    }
    const cover=group(g);
    blob(cover,0,.335,.352,.451,.118,.12,'#9689d5');
    blob(cover,0,.271,.45,.445,.048,.056,white);
    for(const s of [-1,1])blob(cover,s*.183,.253,.496,.075,.076,.052,skin);
    return {g,faces};
  }
  function teddy(){
    const g=group(scene),tan='#cb8045';
    blob(g,0,.124,.14,.255,.265,.19,tan);
    for(const s of [-1,1]){
      blob(g,s*.24,-.275,.16,.115,.112,.086,tan);
      blob(g,s*.24,-.275,.212,.071,.07,.061,'#ffbc8b');
      blob(g,s*.233,.246,.265,.11,.128,.098,tan);
      blob(g,s*.233,.256,.336,.076,.085,.053,'#ffcb95');
      blob(g,s*.207,.088,.292,.094,.109,.096,tan);
    }
    blob(g,0,-.12,.241,.32,.259,.194,tan);
    blob(g,0,-.048,.418,.13,.094,.05,white);
    blob(g,0,-.082,.462,.04,.03,.03,coffee);
    for(const s of [-1,1])blob(g,s*.124,-.147,.43,.024,.035,.021,coffee);
    bow(g,0,.122,.416,'#f06055');
    return g;
  }
  const toys=Array.from({length:5},teddy),human=sleeper();
  cats.forEach((_,i)=>groups.push(cat(i)));
  function place(g,x,y,size,lift=0){
    g.visible=true;g.position.set(x,-y,lift);g.scale.setScalar(size);
  }
  function showFace(faces,index){faces.forEach((f,i)=>f.visible=i===index)}
  function drawCat(id,points,size,lift,state,time){
    const {g,head,belly,torso,bib,rear,tail,scarf,haunch,patch}=groups[id];
    const [h,m=h,t=m]=points;
    const dx=(m[0]-h[0])/size,dy=(m[1]-h[1])/size;
    const tx=(t[0]-h[0])/size,ty=(t[1]-h[1])/size;
    const hx=id===4?0:dx,hy=id===4?0:dy;
    const a=Math.atan2(dy,dx),b=Math.atan2(ty-hy,tx-hx);
    place(g,h[0],h[1],size,lift);
    const breath=Math.sin(time*.003+id)*.013;
    head.g.position.set(0,0,.513);
    head.g.scale.set(1,1+breath,1);
    head.g.rotation.z=(state.hurt?.21:0)+.099*Math.cos(a)+.018*Math.sin(time*.002+id);
    const blink=(time+id*893)%3800<125;
    showFace(head.faces,state.hurt?2:state.sleep||blink||id===0||id===2?1:0);
    head.mark.visible=state.mark;
    haunch.visible=patch.visible=false;
    if(id===5){
      g.rotation.z=(1-state.r)*Math.PI/2;
      head.g.position.y=.06;head.g.scale.setScalar(.88);
      belly.visible=rear.visible=false;
      scarf.position.set(0,-.26,.016);scarf.rotation.z=-Math.PI/2;return;
    }
    const long=Math.hypot(tx,ty);
    const straight=Math.abs(dx*ty-dy*tx)<.06;
    if(!straight){
      const length=Math.hypot(tx-hx,ty-hy);
      haunch.visible=patch.visible=true;
      haunch.position.set((tx+hx)*.5,-(ty+hy)*.5,.21);
      haunch.rotation.z=-b;
      haunch.scale.x=length*.5+.33;
      patch.rotation.z=-b;
      patch.position.set(.44*tx+.56*hx,-.44*ty-.56*hy,.414);
    }
    const bx=straight?tx:dx,by=straight?ty:dy;
    belly.position.set(bx*.52,-by*.52,0);
    belly.rotation.z=-a;
    const chunky=id===4&&points.length===4;
    if(chunky){
      const reach=Math.hypot(points[3][0]-t[0],points[3][1]-t[1])/size;
      belly.position.set((tx*reach+dx)*.5,-(ty*reach+dy)*.5,0);
      belly.scale.set(1+.17*reach,1+1.16*reach,1);
    }
    else belly.scale.set(1,1+breath,1);
    torso.scale.x=(straight?long:Math.hypot(dx,dy))*.5+.33;
    bib.scale.x=torso.scale.x*.78;
    rear.position.set(tx*.928,-ty*.928,.024);
    rear.rotation.z=-(straight?a:b);
    tail.rotation.z=.10*Math.sin(time*.0028+id);
    tail.position.set(.072,.034,.051);

    scarf.position.set(.321*Math.cos(a),-.321*Math.sin(a),0);
    scarf.rotation.z=-a;
  }
  function render(sceneData,now){
    groups.forEach(o=>o.g.visible=false);toys.forEach(o=>o.visible=false);
    sceneData.pets.forEach(p=>drawCat(p.id,p.points,p.size,p.lift,p,now));
    const {x,y,size,hurt}=sceneData.kid;
    place(human.g,x,y,size,hurt?62:0);
    human.g.rotation.z=hurt?-.17:.025;
    showFace(human.faces,hurt?2:1);
    sceneData.bears.forEach(([x,y],i)=>place(toys[i],x,y,size));
    renderer.render(scene,camera);
  }
  function resize(w,h,ratio){
    camera.left=-w/2;camera.right=w/2;camera.top=(h-824)/2;camera.bottom=-(h+824)/2;camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);
  }
  return {render,resize};
}
