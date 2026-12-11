(function(){
const $=id=>document.getElementById(id), data=CASES.filter(x=>x.date>='2020-04-07'&&x.date<='2020-05-25'), N=56000000;
const inputs=['contact','vacc','iso','report']; let fitResult, cfg, history, saved=[];
try{saved=JSON.parse(localStorage.getItem('epi-scenarios-v1')||'[]'); if(!Array.isArray(saved))saved=[]; saved=saved.slice(0,3)}catch(e){saved=[]}
const C=CHART_COLORS, main=echarts.init($('scenarioChart'),'signal'), fitChart=echarts.init($('fitChart'),'signal'); const fmt=x=>Math.round(x).toLocaleString('zh-CN');
const planPalette=[C.signal,'#F1BA74','#82DDC2'];
const usedColors=new Set();
for(const plan of saved){
 if(!Number.isInteger(plan.colorIndex)||!planPalette[plan.colorIndex]||usedColors.has(plan.colorIndex)){
  plan.colorIndex=planPalette.findIndex((_,i)=>!usedColors.has(i));
 }
 usedColors.add(plan.colorIndex);
}
function planColor(plan){return planPalette[plan.colorIndex]}
function syncStressPlans(){ScenarioStress.sync(saved.map((plan,i)=>({plan,name:savedName(i),color:planColor(plan)})))}
function params(){return {contact:+$('contact').value/100,vaccination:+$('vacc').value,isolation:+$('iso').value/100}}
function meanError(a,b){return a.reduce((sum,x,i)=>sum+Math.abs(x-b[i]),0)/a.length}
function rolling(a){return a.map((v,i)=>i<6?null:a.slice(i-6,i+1).reduce((p,c)=>p+c,0)/7)}
function refit(){const report=+$('report').value/100; fitResult=EpiModel.fit(data.slice(0,21).map(x=>x.cases),report); cfg={population:N,beta:fitResult.beta,latent:4,infectious:5,report};const s=fitResult.seed;history=EpiModel.simulate({S:N-3*s,E:2*s,I:s,R:0,V:0},cfg,data.length); const actual=data.map(x=>x.cases), predicted=history.slice(1).map(x=>x.daily); $('fitError').textContent=fmt(meanError(actual.slice(0,21),predicted.slice(0,21)));$('testError').textContent=fmt(meanError(actual.slice(21),predicted.slice(21)));fitChart.setOption({tooltip:{trigger:'axis'},legend:{data:['真实病例（7日平均）','模型（7日平均）'],bottom:0},grid:{left:55,right:15,top:25,bottom:55},xAxis:{type:'category',data:data.map(x=>x.date.slice(5))},yAxis:{type:'value'},series:[{name:'真实病例（7日平均）',type:'line',data:rolling(actual),showSymbol:false,lineStyle:{color:C.signal,width:2},itemStyle:{color:C.signal}},{name:'模型（7日平均）',type:'line',data:rolling(predicted),showSymbol:false,lineStyle:{color:C.model,width:2},itemStyle:{color:C.model},markLine:{symbol:'none',label:{formatter:'拟合结束',color:C.baseline,fontSize:10},lineStyle:{color:C.dim,type:'dashed'},data:[{xAxis:'04-27'}]}}]});}
const desktopStrategyChart=window.matchMedia('(min-width: 901px)');
function strategyChartPresentation(){
 const desktop=desktopStrategyChart.matches;
 return {
  tooltip:{trigger:'axis',valueFormatter:desktop?value=>fmt(value)+' 例/日':null},
  legend:{bottom:desktop?8:0},
  xAxis:{axisLabel:{interval:desktop?6:'auto',hideOverlap:desktop}}
 };
}
desktopStrategyChart.addEventListener('change',()=>main.setOption(strategyChartPresentation()));
const comparisonDates=Array.from({length:60},(_,i)=>new Date(Date.UTC(2020,3,28+i)).toISOString().slice(5,10));
const reduceChartMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let comparisonChart, comparisonEntries=[];

function draw(){
 const policy=params();
 $('contactVal').textContent=$('contact').value+'%';
 $('vaccVal').textContent=fmt(policy.vaccination)+' 人';
 $('isoVal').textContent=$('iso').value+'%';
 $('reportVal').textContent=$('report').value+'%';

 const start=history[21];
 const base=EpiModel.simulate(start,cfg,60,{});
 const current=EpiModel.simulate(start,cfg,60,policy);
 comparisonEntries=[
  {name:'基线情景',policy:null,rows:base},
  {name:'当前方案',policy,rows:current},
  ...saved.map((plan,i)=>({
   name:savedName(i),policy:plan.policy,color:planColor(plan),
   rows:EpiModel.simulate(start,cfg,60,plan.policy)
  }))
 ];

 const bt=base.at(-1).reported,pt=current.at(-1).reported;
 $('baseTotal').textContent=fmt(bt);
 $('policyTotal').textContent=fmt(pt);
 $('difference').textContent=(100*(pt/bt-1)).toFixed(1)+'%';
 const dates=comparisonDates.map(date=>date.split('-').map(Number).join('/'));
 const series=[
  {name:'基线',type:'line',data:base.slice(1).map(x=>x.daily),showSymbol:false,smooth:true,lineStyle:{width:2,color:C.baseline,type:'dashed'},itemStyle:{color:C.baseline}},
  {name:'当前方案',type:'line',data:current.slice(1).map(x=>x.daily),showSymbol:false,smooth:true,lineStyle:{width:3,color:C.model,shadowBlur:14,shadowColor:C.model+'88'},itemStyle:{color:C.model},areaStyle:{color:new echarts.graphic.LinearGradient(0,0,0,1,[{offset:0,color:C.model+'40'},{offset:1,color:C.model+'00'}])}},
  ...comparisonEntries.slice(2).map(item=>({
   name:item.name,type:'line',data:item.rows.slice(1).map(x=>x.daily),showSymbol:false,
   lineStyle:{width:1.5,type:'dotted',color:item.color},itemStyle:{color:item.color}
  }))
 ];
 const {tooltip,legend,xAxis}=strategyChartPresentation();
 main.setOption({tooltip,legend:{...legend,data:series.map(x=>x.name)},grid:{left:55,right:15,top:25,bottom:55},xAxis:{...xAxis,type:'category',data:dates},yAxis:{type:'value'},series},true);
 renderSaved();
 renderComparison(comparisonEntries);
 if(comparisonChart && !$('compare-chart').hidden) renderComparisonChart();
}
function renderComparisonChart(){
 if(!comparisonChart) comparisonChart=echarts.init($('planComparisonChart'),'signal');
 $('compareChartReport').textContent=$('compareReport').textContent;
 const series=comparisonEntries.map((item,i)=>{
  const color=item.color ?? (i===0 ? '#C9CFDA' : C.model);
  return {
   name:item.name,type:'line',data:item.rows.slice(1).map(row=>row.daily),
   showSymbol:false,itemStyle:{color},
   lineStyle:{color,width:i===1 ? 3 : 2,type:i===0 ? 'dashed' : 'solid'}
  };
 });
 comparisonChart.setOption({
  animation:!reduceChartMotion.matches,animationDuration:650,animationEasing:'cubicOut',
  tooltip:{trigger:'axis',valueFormatter:value=>fmt(value)+' 例/日'},
  legend:{bottom:8,data:series.map(item=>item.name)},
  grid:{left:12,right:24,top:12,bottom:58,containLabel:true},
  xAxis:{type:'category',data:comparisonDates,axisLabel:{interval:5,hideOverlap:true,showMinLabel:true,showMaxLabel:true}},
  yAxis:{type:'value',min:0,splitNumber:5},
  series
 },true);
}
function renderComparison(entries){
 const body=$('compareRows');body.replaceChildren();$('compareReport').textContent=$('report').value+'%';
 const baseline=EpiModel.summarize(entries[0].rows);
 entries.forEach(item=>{const result=EpiModel.summarize(item.rows),tr=document.createElement('tr'),first=document.createElement('td'),label=document.createElement('span'),detail=document.createElement('small');label.textContent=item.name;if(item.color){label.className='plan-label';label.style.setProperty('--plan-tone',item.color)}detail.textContent=item.policy?'接触 −'+Math.round(item.policy.contact*100)+'% · 接种 '+fmt(item.policy.vaccination)+' 人/日 · 隔离 '+Math.round(item.policy.isolation*100)+'%':'不额外施加模拟措施';first.append(label,detail);tr.append(first);const diff=baseline.reported===0?'—':((result.reported/baseline.reported-1)*100).toFixed(1)+'%';const date=new Date(Date.UTC(2020,3,27+result.peakDay));const peakDate=(date.getUTCMonth()+1)+' 月 '+date.getUTCDate()+' 日'+(result.peakDay===60?'（末日）':'');[fmt(result.reported),diff,fmt(result.peak),peakDate,fmt(result.infections)].forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===1)td.className='change';tr.append(td)});body.append(tr)})
}
function savedName(index){return '方案 '+(index+1)}
function renderSaved(){
 const count=$('savedCount');
 const summary='已保存 '+saved.length+'/3 · 仅在此浏览器';
 if(count.textContent!==summary)count.textContent=summary;
 const box=$('saved');
 box.replaceChildren();
 saved.forEach((plan,index)=>{
  const row=document.createElement('div');
  row.className='saved-item';
  row.style.setProperty('--plan-tone',planColor(plan));

  const name=document.createElement('strong');
  name.className='saved-name';
  name.textContent=savedName(index);
  row.append(name);

  for(const [label,value] of [['接触',plan.policy.contact],['隔离',plan.policy.isolation]]){
   const metric=document.createElement('span');
   metric.className='saved-metric';
   const amount=document.createElement('b');
   amount.textContent=Math.round(value*100)+'%';
   metric.append(label,amount);
   row.append(metric);
  }

  const remove=document.createElement('button');
  remove.type='button';
  remove.className='saved-remove';
  remove.title='删除'+savedName(index);
  remove.setAttribute('aria-label',remove.title);
  const icon=document.createElement('span');
  icon.className='saved-remove-icon';
  icon.setAttribute('aria-hidden','true');
  remove.append(icon);
  remove.onclick=()=>{
   const restoreFocus=remove.matches(':focus-visible');
   saved.splice(index,1);
   persist();
   syncStressPlans();
   draw();
   if(restoreFocus){
    const actions=box.querySelectorAll('.saved-remove');
    (actions[Math.min(index,actions.length-1)] || $('save')).focus();
   }
  };
  row.append(remove);
  box.append(row);
 });
}
function persist(){
 try{
  localStorage.setItem('epi-scenarios-v1',JSON.stringify(saved));
  return true;
 }catch(e){
  alert('浏览器无法保存方案，请检查本地存储设置。');
  return false;
 }
}
inputs.forEach(id=>$(id).addEventListener('input',()=>{if(id==='report')refit();draw()}));$('reset').onclick=()=>{for(const [k,v] of Object.entries({contact:30,vacc:0,iso:10,report:30}))$(k).value=v;refit();draw()};
$('save').onclick=()=>{
 if(saved.length>=3){
  alert('最多保存 3 套方案，请先删除一套。');
  return;
 }
 const colorIndex=planPalette.findIndex((_,i)=>!saved.some(plan=>plan.colorIndex===i));
 saved.push({policy:params(),colorIndex});
 if(!persist()){
  saved.pop();
  return;
 }
 syncStressPlans();
 draw();
 $('saved').lastElementChild.classList.add('is-new');
 const button=$('save');
 button.classList.remove('save-confirmed');
 // Restart the check when two saves happen before its animation ends.
 void button.offsetWidth;
 button.classList.add('save-confirmed');
};
function route(){
 const hash=location.hash;
 const oldFusionLink=hash==='#fusion',weeklyLink=hash==='#modelcompare-weekly';
 const fitTrace=/^#fit-report-([1-6]0)$/.test(hash);
 const labTab=hash==='#compare'?'tab-lab-compare':hash==='#sensitivity'?'tab-lab-stress':null;
 const page=oldFusionLink||weeklyLink?'modelcompare':fitTrace?'me-explore':labTab?'assessment':hash.slice(1);
 const name=['home','lab','assessment','air','modelcompare','method','me-explore','findings','compare-chart'].includes(page)?page:'home';
 const returningToComparison=!$('compare-chart').hidden && name==='assessment' && hash!=='#sensitivity';
 document.querySelectorAll('.view').forEach(v=>v.hidden=v.id!==name);

 const navPage=name==='method'?'me-explore':name==='compare-chart'?'assessment':name;
 document.querySelectorAll('[data-nav]').forEach(a=>{
  const active=a.dataset.nav===navPage;
  a.classList.toggle('active',active);
  if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 window.scrollTo(0,0);
 if(weeklyLink)$('tab-mc-weekly').click();
 if(oldFusionLink){
  $('tab-mc-method').click();
  const supplement=$('fusionSupplement');
  supplement.open=true;
  requestAnimationFrame(()=>supplement.scrollIntoView());
 }
 if(name==='compare-chart'){
  if(comparisonChart){
   comparisonChart.resize();
   comparisonChart.clear();
  }
  renderComparisonChart();
  $('planComparisonTitle').focus({preventScroll:true});
  return;
 }
 if(returningToComparison){
  $('tab-lab-compare').click();
  $('openPlanComparisonChart').focus();
  return;
 }
 requestAnimationFrame(()=>{
  if(name==='lab')main.resize();
  if(name==='method')fitChart.resize();
  if(labTab){
   $(labTab).click();
  }else if(name==='assessment'){
   window.dispatchEvent(new Event('resize'));
  }
 });
}
window.addEventListener('hashchange',route);
window.addEventListener('resize',()=>{
 if(!$('lab').hidden)main.resize();
 if(!$('method').hidden)fitChart.resize();
 if(!$('compare-chart').hidden)comparisonChart?.resize();
});
reduceChartMotion.addEventListener('change',()=>{
 if(comparisonChart && !$('compare-chart').hidden)renderComparisonChart();
});
syncStressPlans();refit();draw();route();
})();




