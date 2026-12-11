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
    const roomWidth=7,roomDepth=4,wallHeight=2.45;
    const drawing=scene(canvas,roomWidth,roomDepth,wallHeight);
    if(!drawing)return;
    const {ctx,box,shape,project}=drawing;
    function light(from,to,start,end){
      const gradient=ctx.createLinearGradient(...project(from),...project(to));
      gradient.addColorStop(0,start);
      gradient.addColorStop(1,end);
      return gradient;
    }

    const floor=light([0,0,0],[roomWidth,roomDepth,0],'#354959','#1b2e3a');
    box(0,0,-.15,roomWidth,roomDepth,.15,[floor,'#101a22','#172733']);
    for(let y=.5;y<roomDepth;y+=.5){
      shape([[.01,y,0],[roomWidth,y,0],[roomWidth,y+.014,0],[.01,y+.014,0]],'#0d1b2640');
      for(let x=y%1===0?1.6:.6;x<roomWidth;x+=2){
        shape([[x,y-.5,0],[x+.014,y-.5,0],[x+.014,y,0],[x,y,0]],'#0d1b2633');
      }
    }
    shape([[0,0,0],[0,roomDepth,0],[0,roomDepth,wallHeight],[0,0,wallHeight]],
      light([0,1.6,2.3],[0,3.6,0],'#3e586c','#253746'),'#708798');
    shape([[0,0,0],[roomWidth,0,0],[roomWidth,0,wallHeight],[0,0,wallHeight]],
      light([0,0,wallHeight],[roomWidth,0,0],'#3b5063','#202e3e'),'#576d80');
    box(.01,0,0,roomWidth-.01,.045,.095,['#4e6271','#293c4a','#273a48']);
    box(0,.045,0,.045,roomDepth-.045,.095,['#566c7b','#2c4150','#243746']);

    // The light spill and the furniture's contact shadows share the floor plane.
    shape([[.045,.53,0],[3.3,1.27,0],[3.3,3.75,0],[.045,3.5,0]],
      light([0,2,0],[3.3,2.7,0],'#9ccbdf32','#9ccbdf00'));
    shape([[1.15,1.47,0],[4.48,1.47,0],[4.83,2.68,0],[1.49,2.68,0]],
      light([1.15,1.47,0],[4.83,2.68,0],'#0b141c39','#0b141c96'));
    shape([[4.65,.09,0],[6.55,.09,0],[6.8,.75,0],[4.87,.75,0]],'#0d192374');
    shape([[4.9,3.59,0],[6.65,3.59,0],[6.83,4,0],[5.06,4,0]],'#0d19236b');

    function pane(y1,y2,z1,z2,fill,stroke){
      shape([[.022,y1,z1],[.022,y2,z1],[.022,y2,z2],[.022,y1,z2]],fill,stroke);
    }
    pane(.5,3.5,1.18,2.13,'#c0cfce','#d8e3de');
    for(const [y1,y2] of [[.55,1.975],[2.025,3.45]]){
      pane(y1,y2,1.23,2.08,light([0,y1,2.08],[0,y2,1.23],'#a7d3e4','#446e8e'));
      shape([[.026,y1+.08,2.04],[.026,y1+.34,2.04],[.026,y2-.14,1.28],[.026,y2-.37,1.28]],'#d4edf244');
    }
    box(.02,.47,1.15,.14,3.06,.052,['#bac9ca','#627c8c','#6e8a97']);

    const cabinetTop=light([4.65,.08,1.34],[6.55,.52,1.34],'#627b87','#485c69');
    const cabinetFront=light([4.65,.52,1.34],[6.55,.52,0],'#405765','#273b49');
    box(4.65,.08,0,1.9,.44,1.34,[cabinetTop,'#253742',cabinetFront]);
    for(const [left,right] of [[4.72,5.57],[5.63,6.48]]){
      shape([[left,.521,.11],[right,.521,.11],[right,.521,1.2],[left,.521,1.2]],null,'#20333e');
      shape([[right-.26,.523,1.02],[right-.08,.523,1.02],[right-.08,.523,1.06],[right-.26,.523,1.06]],'#91a5aa');
    }

    const frame=['#4b6068','#2b3a44','#3a5059'];
    const deskTop=light([1.15,1.45,.82],[4.48,2.51,.82],'#ae9b80','#827764');
    const desk=[deskTop,'#514c44','#6a6052'];
    box(2.3,1.45,0,.13,1.06,.72,frame);
    box(4.35,1.45,0,.13,1.06,.72,frame);
    box(2.3,1.45,.72,2.18,1.06,.1,desk);
    box(1.15,1.45,.72,1.15,1.06,.1,desk);
    shape([[1.15,2.489,.821],[4.48,2.489,.821],[4.48,2.51,.821],[1.15,2.51,.821]],'#c8b99a7a');
    shape([[2.29,1.45,.821],[2.31,1.45,.821],[2.31,2.49,.821],[2.29,2.49,.821]],'#5b504273');
    box(4.9,3.58,0,1.75,.37,.56,['#6e7e80','#33454d','#4d626a']);
    return project;
  }

  window.AirRoom={draw:drawRoom,drawOffice};
})();
