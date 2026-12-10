(function(){
  const width=5,depth=3,height=2.6;
  const particles=Array.from({length:64},(_,i)=>[
    .12+((i*37)%67)/67*4.76,.12+((i*19)%71)/71*2.76,.27+((i*29)%73)/73*2.15
  ]);

  function scene(canvas,width,depth,height){
    const {width:w,height:h}=canvas.getBoundingClientRect();
    if(!w||!h)return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const pixelWidth=Math.round(w*dpr),pixelHeight=Math.round(h*dpr);
    if(canvas.width!==pixelWidth||canvas.height!==pixelHeight){
      canvas.width=pixelWidth;
      canvas.height=pixelHeight;
    }
    const ctx=canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);

    const scale=Math.min((w-20)/(.9*(width+depth)),(h-12)/(.42*(width+depth)+.93*height));
    const ox=w/2-.45*(width-depth)*scale,oy=h/2-(.42*(width+depth)-.93*height)*scale/2;
    const project=([x,y,z])=>[ox+.9*(x-y)*scale,oy+(.42*(x+y)-.93*z)*scale];
    function shape(vertices,fill,stroke){
      ctx.beginPath();
      for(const [i,point] of vertices.entries()){
        const [x,y]=project(point);
        if(i===0)ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
      }
      ctx.closePath();
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}
    }
    function box(x,y,z,dx,dy,dz,colors){
      const a=[x,y,z+dz],b=[x+dx,y,z+dz],c=[x+dx,y+dy,z+dz],d=[x,y+dy,z+dz];
      shape([b,c,[x+dx,y+dy,z],[x+dx,y,z]],colors[1]);
      shape([d,c,[x+dx,y+dy,z],[x,y+dy,z]],colors[2]);
      shape([a,b,c,d],colors[0]);
    }

    return {ctx,shape,box,project};
  }

  function drawRoom(canvas,scenario,fraction,color){
    const drawing=scene(canvas,width,depth,height);
    if(!drawing)return;
    const {ctx,shape,box,project}=drawing;
    box(0,0,-.13,width,depth,.13,['#1d2937','#111b27','#152230']);
    shape([[0,0,0],[0,depth,0],[0,depth,height],[0,0,height]],'#202f40','#3d5166');
    shape([[0,0,0],[width,0,0],[width,0,height],[0,0,height]],'#2b3b4e','#475d73');
    for(let y=.5;y<depth;y+=.5){
      shape([[.02,y,.01],[width-.02,y,.01],[width-.02,y+.012,.01],[.02,y+.012,.01]],'#2b3745');
    }
    shape([[2.35,.012,1.00],[4.34,.012,1.00],[4.34,.012,2.20],[2.35,.012,2.20]],'#142b42','#a7c3dc');
    for(const [left,right] of [[2.43,3.28],[3.41,4.26]]){
      shape([[left,.025,1.08],[right,.025,1.08],[right,.025,2.12],[left,.025,2.12]],
        scenario.windowOpen?'#213549':'#456d8e','#7497b7');
    }
    if(scenario.windowOpen){
      shape([[3.42,.04,1.08],[4.07,.68,1.08],[4.07,.68,2.12],[3.42,.04,2.12]],'#4b799a','#a7c3dc');
    }

    box(.34,.42,0,2.00,1.25,.31,['#667b95','#364c62','#465e75']);
    box(.34,.42,.31,2.00,1.25,.19,['#dfe5ed','#7d90a7','#a1adbc']);
    box(.98,.46,.49,1.31,1.17,.07,['#4d7897','#34546c','#426885']);
    box(.43,.63,.5,.49,.81,.12,['#f0f3f6','#a7bccd','#c4d1db']);
    box(.31,.4,0,.12,1.30,.72,['#597590','#3c5267','#495e73']);
    box(3.58,1.73,0,.46,.49,.78,['#c7d4df','#8196a8','#9eacba']);
    box(3.64,1.80,.78,.33,.34,.015,['#2c3e4f','#2c3e4f','#2c3e4f']);
    box(3.72,1.89,.8,.14,.15,.012,[scenario.purifierOn?'#9febce':'#64758b','#64758b','#64758b']);

    if(fraction>0.007){
      ctx.fillStyle=color;
      ctx.globalAlpha=.58*Math.sqrt(fraction);
      particles.slice(0,Math.ceil(particles.length*Math.sqrt(fraction))).forEach((point,i)=>{
        const [x,y]=project(point);
        ctx.beginPath();
        ctx.arc(x,y,i%5===0?2:1.3,0,2*Math.PI);
        ctx.fill();
      });
      ctx.globalAlpha=1;
    }
  }
  function drawOffice(canvas){
    const drawing=scene(canvas,7,4,2.45);
    if(!drawing)return;
    const {box,shape,project}=drawing;
    const floor=['#202f3e','#14202b','#182733'];
    const desk=['#6c7b8b','#465667','#536779'];
    const shelf=['#485a6c','#2d3b49','#36495a'];
    box(0,0,-.15,7,4,.15,floor);
    shape([[0,0,0],[0,4,0],[0,4,2.45],[0,0,2.45]],'#243449','#526780');
    shape([[0,0,0],[7,0,0],[7,0,2.45],[0,0,2.45]],'#2c3c50','#4d627b');
    shape([[.015,.5,1.18],[.015,3.5,1.18],[.015,3.5,2.13],[.015,.5,2.13]],'#345e7e','#8baec8');
    box(4.65,.08,0,1.9,.44,1.34,shelf);
    box(2.3,1.45,0,.13,1.06,.72,shelf);
    box(4.35,1.45,0,.13,1.06,.72,shelf);
    box(2.3,1.45,.72,2.18,1.06,.1,desk);
    box(1.15,1.45,.72,1.15,1.06,.1,desk);
    box(4.9,3.58,0,1.75,.37,.56,shelf);
    return project;
  }

  window.AirRoom={draw:drawRoom,drawOffice};
})();
