(function(){
const canvas=document.getElementById('heroCanvas'),home=document.getElementById('home');
if(!canvas||!window.HERO_SERIES)return;
const $=id=>document.getElementById(id),ctx=canvas.getContext('2d');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,fmt=x=>Math.round(x).toLocaleString('zh-CN');
const BIN=4,days=[];
HERO_SERIES.forEach(r=>r.cases.forEach((v,i)=>{const d=new Date(r.start+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+i);days.push({date:d,cases:v})}));
const slabs=[];for(let i=0;i+BIN<=days.length;i+=BIN){const g=days.slice(i,i+BIN);slabs.push({from:g[0].date,to:g.at(-1).date,mean:g.reduce((s,d)=>s+d.cases,0)/BIN})}
const threshold=[...slabs].map(s=>s.mean).sort((a,b)=>a-b)[Math.floor(slabs.length*.8)];
const N=slabs.length,peakMean=Math.max(...slabs.map(s=>s.mean)),peakDay=days.reduce((a,b)=>b.cases>a.cases?b:a);
const md=d=>(d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日',ymd=d=>d.getUTCFullYear()+' 年 '+md(d);
const statLabel=$('heroStatLabel'),statValue=$('heroStatValue'),statNote=$('heroStatNote');
function showDefault(){statLabel.textContent='单日最高报告病例';statValue.textContent=fmt(peakDay.cases);statNote.textContent='采样日期为 '+ymd(peakDay.date)}
function showSlab(s){statLabel.textContent=ymd(s.from)+'至 '+(s.to.getUTCFullYear()!==s.from.getUTCFullYear()?s.to.getUTCFullYear()+' 年 ':'')+md(s.to);statValue.textContent=fmt(s.mean);statNote.textContent='这 4 天的平均每日报告病例'}
showDefault();

const stops=[[52,70,104],[150,84,124],[255,77,61]];
function tint(k){const x=Math.min(1,Math.max(0,k))*2,i=Math.min(1,Math.floor(x)),f=x-i,a=stops[i],b=stops[i+1];return a.map((c,j)=>c+(b[j]-c)*f)}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/Math.hypot(...a));
const LIGHT=norm([-.45,.8,-.55]);
let w=0,h=0,frame=0,born=performance.now(),hover=null,polys=[],mx=0,my=0;

function path(s,t){
  const wob=still?0:.035*Math.sin(t*.000349+s*5);
  const entryLift=.11*(1-s)**2;
  const arch=.86*Math.sin(Math.PI*Math.min(1,s*1.12))*(.55+.45*s);
  return [-1.55+3.1*s,-.62+entryLift+arch+wob,.55*Math.sin(Math.PI*2*s*.7+.4)];
}
function resize(){const dpr=Math.min(devicePixelRatio||1,2);w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}

function build(t){
  const yaw=-.48+(still?0:mx*.07),pitch=.2+(still?0:my*.07),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const cam=p=>{const x=p[0]*cy-p[2]*sy,z=p[0]*sy+p[2]*cy;return [x,p[1]*cp-z*sp,p[1]*sp+z*cp]};
  const D=3.4,S=Math.min(w*.425,h*.8),ox=w*.575,oy=h*.565;
  const proj=p=>{const k=D/(p[2]+D);return [ox+p[0]*k*S,oy-p[1]*k*S]};
  const out=[],step=3.1/N,entrySpan=.1,spacingScale=.883;
  for(let i=0;i<N;i++){
    const progress=i/(N-1);
    const s=progress-Math.max(0,progress-entrySpan)*(1-spacingScale);
    const c=path(s,t),tan=norm(sub(path(Math.min(1,s+.002),t),path(Math.max(0,s-.002),t)));
    const u0=norm(cross(tan,[0,1,0])),v0=cross(u0,tan),phi=.95*Math.sin(s*Math.PI*2.3-(still?0:t*.000349))+.25;
    const u=add(mul(u0,Math.cos(phi)),mul(v0,Math.sin(phi))),v=add(mul(u0,-Math.sin(phi)),mul(v0,Math.cos(phi)));
    if(hover===i)c[1]+=.035;
    const grow=still?1:Math.min(1,Math.max(0,(t-born-i*13)/520)),e=1-Math.pow(1-grow,3);
    const k=Math.sqrt(slabs[i].mean/peakMean),hw=.15*e,hh=(.05+.3*k)*e,hd=step*.32;
    const corner=(a,b,c2)=>cam(add(add(add(c,mul(u,a*hw)),mul(v,b*hh)),mul(tan,c2*hd)));
    const P={};for(const a of[-1,1])for(const b of[-1,1])for(const c2 of[-1,1])P[a+','+b+','+c2]=corner(a,b,c2);
    const faces=[[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],tan],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1],mul(tan,-1)],
      [[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1],u],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1],mul(u,-1)],
      [[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1],v],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],mul(v,-1)]];
    const base=tint(k),cc=cam(c),list=[];
    faces.forEach(([a,b,c3,d,n],fi)=>{const pts=[a,b,c3,d].map(q=>P[q.join(',')]),nc=cam(n),mid=mul(add(add(pts[0],pts[1]),add(pts[2],pts[3])),.25);mid[2]+=D;
      if(dot(nc,mid)>=0)return;const fog=Math.max(.5,Math.min(1,1-cc[2]*.18)),lit=(.42+.58*Math.max(0,dot(nc,LIGHT)))*fog,rim=fi>1?.7:1;
      list.push({pts:pts.map(proj),rgb:base.map(x=>Math.min(255,x*lit*rim)),big:fi<2})});
    out.push({i,depth:cc[2],list});
  }
  return out.sort((a,b)=>b.depth-a.depth);
}

function inside(p,pts){let r=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])r=!r}return r}
function draw(t){
  ctx.clearRect(0,0,w,h);polys=build(t);const progress=still?1:Math.min(1,(t-born)/1600);statValue.textContent=fmt(peakDay.cases*progress);if(progress<1){const x=w*(.15+.8*progress);ctx.strokeStyle='rgba(255,77,61,.45)';ctx.beginPath();ctx.moveTo(x,h*.18);ctx.lineTo(x,h*.82);ctx.stroke();ctx.fillStyle='#ff8d80';ctx.font='12px Consolas';ctx.fillText(progress<.91?'2020.'+String(Math.min(12,2+Math.floor(progress*11))).padStart(2,'0'):'2021.01',x+8,h*.22)}
  ctx.save();ctx.translate(0,h*1.58);ctx.scale(1,-.45);ctx.globalAlpha=.12;polys.forEach(({list})=>list.forEach(f=>{ctx.beginPath();f.pts.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=`rgb(${f.rgb.map(x=>x|0).join(',')})`;ctx.fill()}));ctx.restore();
  polys.forEach(({i,list})=>{const on=hover===i,dim=hover!==null&&!on;list.forEach(f=>{
    ctx.beginPath();f.pts.forEach((p,j)=>j?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();
    const [r,g,b]=on?f.rgb.map(x=>Math.min(255,x*1.35+30)):f.rgb;ctx.fillStyle='rgba('+(r|0)+','+(g|0)+','+(b|0)+','+(dim?.55:1)+')';if((slabs[i].mean>=threshold||on)&&f.big){ctx.shadowColor='#ff4d3d';ctx.shadowBlur=on?16:7}ctx.fill();ctx.shadowBlur=0;
    if(f.big){ctx.strokeStyle=on?'rgba(255,255,255,.9)':'rgba(210,225,255,.22)';ctx.lineWidth=on?1.4:1;ctx.stroke()}})});
  if(hover!==null){const item=polys.find(x=>x.i===hover),face=item&&item.list[0];if(face){const q=face.pts[0],v=slabs[hover];ctx.font='12px Consolas, Microsoft YaHei';const label=md(v.from)+' - '+md(v.to)+'  '+fmt(v.mean)+' 例/日',tw=ctx.measureText(label).width,pad=12;let tx=q[0]+40;if(tx+tw>w-pad)tx=q[0]-40-tw;tx=Math.max(pad,Math.min(w-pad-tw,tx));const ty=Math.max(20,Math.min(h-65,q[1]-35)),endX=tx<q[0]?tx+tw:tx;ctx.strokeStyle='#d8b4c7';ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.lineTo(endX,ty+4);ctx.stroke();ctx.fillStyle='#e8ecf2';ctx.fillText(label,tx,ty)}}
}
function loop(t){draw(t);frame=(!still||t-born<2000)&&!home.hidden?requestAnimationFrame(loop):0}
function start(){if(!home.hidden&&!frame){resize();frame=requestAnimationFrame(loop)}}
canvas.addEventListener('mousemove',e=>{const b=canvas.getBoundingClientRect(),p=[e.clientX-b.left,e.clientY-b.top];mx=(p[0]/w-.5)*2;my=(p[1]/h-.5)*2;let hit=null;
  for(let k=polys.length-1;k>=0&&hit===null;k--)if(polys[k].list.some(f=>inside(p,f.pts)))hit=polys[k].i;
  if(hit!==hover){hover=hit;showDefault();canvas.style.cursor=hit===null?'':'crosshair';if(still)draw(performance.now())}});
canvas.addEventListener('mouseleave',()=>{hover=null;showDefault();if(still)draw(performance.now())});
window.addEventListener('resize',()=>{if(!home.hidden){resize();draw(performance.now())}});
window.addEventListener('hashchange',()=>requestAnimationFrame(start));
start();
})();
