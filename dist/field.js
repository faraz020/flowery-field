/* The camera travels in world coordinates. Every stalk is rooted in the ground
   plane, so nearby petals pass the viewer faster than the distant meadow. */
(() => {
  const canvas = document.querySelector("#field");
  const ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const atlas = new Image();
  atlas.src = "assets/blossoms.webp";
  let seed = 502171;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const between = (a,b) => a+(b-a)*rand();
  const plants = [], cards = [], anchors = [];
  const totalDepth = 56;
  let width, height, focal, camera = 0, time = 0, previous = 0, phase = 0, paused = false;
  let pointer = 0, drift = 0, frame = 0;
  const fireflies = Array.from({length:58}, () => [rand(),rand(),rand()*6.28,rand()]);
  window.garden = {
    phase(value) { phase=value; if(value===0) camera=0; },
    pause(value) { paused=value; }
  };
  function resize() {
    width = innerWidth; height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1,1.6);
    canvas.width = Math.round(width*ratio); canvas.height = Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    focal=height*.92;
  }
  addEventListener("resize",resize);
  addEventListener("pointermove",e=>{pointer=e.clientX/width-.5;},{passive:true});
  resize();

  function leaf(g,x,y,dx,dy,w,color) {
    g.fillStyle=color;
    g.beginPath(); g.moveTo(x,y);
    g.quadraticCurveTo(x+dx*.34-w,y+dy*.76,x+dx,y+dy);
    g.quadraticCurveTo(x+dx*.64+w,y+dy*.23,x,y); g.fill();
    g.strokeStyle="rgba(199,204,134,.27)";g.lineWidth=.8;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+dx*.5,y+dy*.42,x+dx,y+dy);g.stroke();
  }
  function stalk(g,x,y,cx,cy,ex,ey,w,color) {
    g.lineWidth=w;g.strokeStyle=color;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(cx,cy,ex,ey);g.stroke();
  }
  function head(g,kind,x,y,size,angle,squash) {
    const row=rand()>.5?270:0;
    g.save();g.translate(x,y);g.rotate(angle);g.scale(1,squash);
    g.drawImage(atlas,kind*270,row,270,270,-size*.5,-size*.57,size,size);
    g.restore();
  }
  function growCard(index) {
    const c=document.createElement("canvas");
    c.width=280;c.height=480;
    const g=c.getContext("2d");
    g.lineCap="round";
    const kind=index%9, base=140, tip=between(104,177);
    const stem=["#506451","#697350","#4e6657","#536750"][index%4];
    const leaves=["#4e6856","#647555","#3e6457","#58684e"];
    // A forked stalk with separate leaves, secondary flowers and closed buds.
    const top=76, stemAt=t=>base+(tip-base)*t*t+Math.sin(t*Math.PI)*12;
    stalk(g,base,482,base+12,256,tip,top,3.8,stem);
    stalk(g,base-.9,480,base+10,256,tip-.7,top,1,"#b0a27a");
    for(let n=0;n<10;n++){
      const t=between(.1,.82),sx=stemAt(t),sy=480-(480-top)*t,side=n%2?-1:1;
      const dx=between(23,60)*side,dy=between(-66,-20);
      leaf(g,sx,sy,dx,dy,between(3,8),leaves[n%4]);
      if(n%2===0)leaf(g,sx+dx*.3,sy+dy*.3,dx*.48,dy*.76,3,leaves[(n+1)%4]);
    }
    if(kind===7){
      // Spires of individually shaded, overlapping lupine florets.
      for(let n=0;n<39;n++){
        const t=n/39,y=214-157*t,side=n%2?-1:1;
        const x=tip+Math.sin(t*3)*7+side*(1-t)*14;
        g.beginPath();g.fillStyle=["#7d66ae","#a78bc8","#9178bd","#b49cd7"][n%4];
        g.ellipse(x,y,4+10*(1-t),6+3*(1-t),side*.64,0,Math.PI*2);g.fill();
        g.fillStyle="#d0b9e6";g.beginPath();g.ellipse(x-2,y-3,3+2*(1-t),3,-.5,0,Math.PI*2);g.fill();
      }
    }else if(kind===8){
      for(let n=0;n<24;n++){
        const y=between(98,280),x=tip+between(-70,70);
        stalk(g,base,380,x+(base-x)*.35,y+22,x,y,1.4,stem);
        head(g,n%4===0?4:3,x,y,between(14,30),between(-.6,.6),between(.6,1));
      }
    }else{
      for(let n=0;n<3;n++){
        const side=n%2?-1:1,sx=stemAt(.48+n*.08),sy=310-n*38;
        const x=sx+side*between(40,89),y=sy-between(68,132);
        stalk(g,sx,sy,x+side*7,sy-61,x,y,2.3,stem);
        leaf(g,x-side*12,y+46,side*19,-34,4,leaves[n]);
        if(n===1 || (index+n)%4===0){
          g.fillStyle="#688061";g.beginPath();g.ellipse(x,y,5.5,10,side*.5,0,Math.PI*2);g.fill();
          g.fillStyle=["#ca7385","#e08e79","#9890bb"][n%3];g.beginPath();g.ellipse(x+side*2,y-4,4,6,side*.5,0,Math.PI*2);g.fill();
        }else head(g,kind,x,y,between(50,86),side*between(.2,.57),between(.56,.94));
      }
      head(g,kind,tip,top,between(122,169),between(-.34,.34),between(.78,1.15));
    }
    return c;
  }
  function grassCard(){
    const c=document.createElement("canvas");c.width=180;c.height=320;
    const g=c.getContext("2d");
    for(let i=0;i<24;i++){
      const x=between(40,140),dx=between(-72,72),dy=between(-294,-82);
      leaf(g,x,321,dx,dy,between(1.3,3),["#465c55","#394d4d","#737957","#596b59"][i%4]);
      if(i%5===0){
        for(let j=0;j<9;j++){
          const t=.77+j*.025;
          leaf(g,x+dx*t,321+dy*t,(j%2?1:-1)*between(3,8),-12,1.8,"#9c9674");
        }
      }
    }
    return c;
  }
  // Distribute clusters along both banks of a gently winding footpath.
  function pathX(z){return .85*Math.sin(z*.17)+.28*Math.sin(z*.41);}
  for(let i=0;i<2700;i++){
    const z=rand()*totalDepth, side=rand()<.5?-1:1;
    const x=pathX(z)+side*(between(.8,1.55)+Math.pow(rand(),1.34)*23);
    plants.push({x,z,tall:between(.49,1.61),card:Math.floor(rand()*68),wave:rand()*6.28,lean:between(-.17,.17)});
  }
  // Compose the entrance like a flower border, opening towards Rida's greeting.
  const border=[
    [.57,3.45,1.68,3],[.64,2.8,1.95,5],[.714,2.23,2.35,0],[.79,3.1,2.62,7],
    [.85,2.1,2.03,1],[.92,2.42,2.46,2],[.977,1.98,2.65,0],[1.045,2.36,2.23,7],
    [.60,1.9,1.18,4],[.765,1.72,1.42,3],[.87,1.73,1.58,5],[.99,1.65,1.46,4],
    [.045,2.0,1.0,2],[.123,1.95,.91,3],[.25,2.0,.79,1],[.38,2.46,.98,8]
  ];
  border.forEach(([fx,z,tall,card],i)=>anchors.push({fx,z,tall,card:card+9*(i%6),wave:i*.88,lean:(i%3-1)*.105}));
  function render(stamp){
    frame=requestAnimationFrame(render);
    if(stamp-previous < (reduced.matches?85:31))return;
    const dt=Math.min(.10,(stamp-previous)/1000);previous=stamp;
    if(!paused&&!reduced.matches) time+=dt;
    if((phase===1||phase===2)&&!paused&&!reduced.matches)camera+=dt*(phase===1?.64:.82);
    drift+=((reduced.matches?0:pointer)-drift)*.06;
    const camX=pathX(camera)+drift*.08;
    const horizon=height*.576;
    const list=[];
    function project(p,z,x,anchor){
      if(z<.68||z>totalDepth)return;
      const scale=focal/z,px=width/2+(x-camX)*scale;
      if(px < -scale*1.2 || px>width+scale*1.2)return;
      let tall=p.tall;
      if(!anchor && phase===0 && px<width*.57) tall*=.76;
      const y=horizon+scale*1.58;
      const size=tall*scale*1.17;
      if(y-size>height+6)return;
      list.push({p,z,px,y,size});
    }
    for(const p of plants){
      const z=((p.z-camera)%totalDepth+totalDepth)%totalDepth;
      project(p,z,p.x,false);
    }
    for(const p of anchors){
      const fx=width<680?.62+(p.fx-.5)*.91:p.fx;
      project(p,p.z-camera,(fx-.5)*width*p.z/focal,true);
    }
    list.sort((a,b)=>b.z-a.z);
    ctx.clearRect(0,0,width,height);
    for(const {p,z,px,y,size} of list){
      const sprite=cards[p.card],w=size*sprite.width/sprite.height;
      const wind=.026*Math.sin(time*.67+p.wave)+.009*Math.sin(time*1.41+z*.23);
      ctx.save();ctx.translate(px,y);ctx.transform(1,0,p.lean+wind,1,0,0);
      ctx.globalAlpha=Math.max(.47,1-z*.011);
      ctx.drawImage(sprite,-w*.5,-size,w,size);ctx.restore();
    }
    ctx.globalCompositeOperation="screen";
    for(const [a,b,c,d] of fireflies){
      const z=(b*19-camera*.15+1000)%19+.7;
      const px=(a*width+16*Math.sin(time*.24+c)+width)%width;
      const py=height*(.36+b*.61)+9*Math.sin(time*.43+c*3);
      const r=(1.2+4*d)/(1+z*.06);
      const glow=.38+.30*Math.sin(time*.93+c);
      ctx.globalAlpha=glow;
      ctx.drawImage(glowSprite,px-r*3,py-r*3,r*6,r*6);
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
  }
  const glowSprite=document.createElement("canvas");glowSprite.width=glowSprite.height=48;
  const gg=glowSprite.getContext("2d"),light=gg.createRadialGradient(24,24,0,24,24,24);
  light.addColorStop(0,"#ffffd6");light.addColorStop(.13,"#fff1ae");light.addColorStop(.36,"#ffc37285");light.addColorStop(1,"#e7ac6600");
  gg.fillStyle=light;gg.fillRect(0,0,48,48);
  atlas.decode().then(()=>{
    for(let i=0;i<63;i++)cards.push(growCard(i));
    for(let i=0;i<5;i++)cards.push(grassCard());
    frame=requestAnimationFrame(render);
    document.addEventListener("visibilitychange",()=>{
      cancelAnimationFrame(frame);previous=performance.now();
      if(!document.hidden)frame=requestAnimationFrame(render);
    });
  });
})();
