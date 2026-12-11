(function(){
const byId=id=>document.getElementById(id),select=byId('modelPeriod'),target=byId('modelChart');let chart,inputChart;
const names={baseline:'最近 7 天均值',mlp:'神经网络',seir:'当前 SEIR'}, colors={baseline:CHART_COLORS.baseline,mlp:CHART_COLORS.model,seir:CHART_COLORS.saved[1]},keys=['baseline','mlp','seir'];const fmt=x=>Math.round(x).toLocaleString('zh-CN');
function render(){const period=MODEL_COMPARISON.find(x=>x.id===select.value);if(!period)return;const rows=period.rows,actual=rows.map(x=>x.observed);populateLive(rows);byId('modelRange').textContent=period.range+' · '+rows.length+' 个目标周';const box=byId('modelScores');box.replaceChildren();keys.forEach(k=>{let stat=CompareModels.score(actual,rows.map(x=>x[k]));let card=document.createElement('div');card.className='model-score';let title=document.createElement('b'),value=document.createElement('strong'),details=document.createElement('small');title.textContent=names[k];value.textContent=fmt(stat.mae);details.textContent='MAE / 例·日⁻¹　｜　RMSE '+fmt(stat.rmse);card.append(title,value,details);box.append(card)});const body=byId('modelRows');body.replaceChildren();rows.forEach(r=>{const tr=document.createElement('tr');[r.start.slice(5)+' — '+r.end.slice(5),fmt(r.observed),fmt(r.baseline),fmt(r.mlp),fmt(r.seir)].forEach(x=>{const td=document.createElement('td');td.textContent=x;tr.append(td)});body.append(tr)});
if(!chart)chart=echarts.init(target,'signal');chart.setOption({tooltip:{trigger:'axis',valueFormatter:v=>fmt(v)+' 例/日'},legend:{data:['实际病例',...keys.map(k=>names[k])],bottom:0},grid:{left:60,right:20,top:25,bottom:65},xAxis:{type:'category',data:rows.map(r=>r.start.slice(5))},yAxis:{type:'value'},series:[{name:'实际病例',type:'line',data:actual,showSymbol:true,symbolSize:5,lineStyle:{width:3,color:CHART_COLORS.signal},itemStyle:{color:CHART_COLORS.signal}},...keys.map(k=>({name:names[k],type:'line',data:rows.map(r=>r[k]),showSymbol:true,symbolSize:4,lineStyle:{width:2,color:colors[k],type:k==='seir'?'dashed':'solid'},itemStyle:{color:colors[k]}}))]},true);chart.resize()}
function dateAt(start,offset){const d=new Date(start+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10)}
function currentRow(){const period=MODEL_COMPARISON.find(x=>x.id===select.value);return period&&period.rows.find(x=>x.start===byId('liveWeek').value)}
function populateLive(rows){
  const week=byId('liveWeek'),old=week.value;
  week.replaceChildren(...rows.map(r=>new Option(r.start+' 至 '+r.end,r.start)));
  byId('methodWeek').replaceChildren(...rows.map(r=>new Option(r.start+' 至 '+r.end,r.start)));
  if(rows.some(row=>row.start===old))week.value=old;
  showLiveInput();
}
const methods={
  baseline:{days:7,action:'取最近一周的均值',explanation:'直接用最近 7 天的平均病例数作为下一周的估计。'},
  mlp:{days:21,action:'输入已训练的网络',explanation:'把这 21 个每日病例数交给已训练的网络，直接得到下一周的平均值。'},
  seir:{days:21,action:'重新拟合，再向后模拟',explanation:'用这 21 天重新拟合模型参数，再逐日模拟 7 天，计算平均报告病例数。'}
};
let selectedMethod='baseline';
const methodButtons=document.querySelectorAll('[data-model-method]');
function showMethod(row){
  if(!row)return;
  const {days,action,explanation}=methods[selectedMethod];
  const input=NEURAL_INPUTS[row.start],peak=Math.max(1,...(input??[]));
  const sourceRange=dateAt(row.start,-days)+' 至 '+dateAt(row.start,-1);
  const targetRange=row.start+' 至 '+row.end;
  byId('methodDays').textContent=days+' 天';
  byId('methodInputRange').textContent=sourceRange;
  byId('methodTargetRange').textContent=targetRange;
  byId('methodAction').textContent=action;
  byId('methodExplanation').textContent=explanation;
  byId('methodEstimate').textContent=fmt(row[selectedMethod]);
  byId('methodTimeline').setAttribute('aria-label',names[selectedMethod]+'使用 '+sourceRange+' 的病例估计 '+targetRange+' 的平均每日病例');
  byId('methodInputDays').replaceChildren(...Array.from({length:21},(_,i)=>{
    const bar=document.createElement('span');
    const date=dateAt(row.start,i-21);
    bar.classList.toggle('is-used',i>=21-days);
    bar.style.setProperty('--day-height',input?Math.max(8,input[i]/peak*100)+'%':'24%');
    bar.title=input?date+' · '+fmt(input[i])+' 例':date;
    return bar;
  }));
  byId('methodTargetDays').replaceChildren(...Array.from({length:7},(_,i)=>{
    const day=document.createElement('span');
    day.title=dateAt(row.start,i);
    return day;
  }));
  methodButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.modelMethod===selectedMethod)));
}
function showWeekComparison(row){
  if(!row)return;
  const results=keys.map(key=>({key,estimate:row[key],error:Math.abs(row[key]-row.observed)}))
    .sort((a,b)=>a.error-b.error);
  const smallest=results[0].error,largest=results.at(-1).error;
  const tied=results[1].error===smallest;
  byId('weekObserved').textContent=fmt(row.observed);
  byId('weekRankings').replaceChildren(...results.map(({key,estimate,error})=>{
    const card=document.createElement('li');
    card.className='week-method-card';
    card.dataset.method=key;
    const heading=document.createElement('header');
    heading.className='week-method-heading';
    const name=document.createElement('h3');
    name.textContent=names[key];
    heading.append(name);
    if(error===smallest){
      card.classList.add('is-best');
      const mark=document.createElement('span');
      mark.className='week-method-best';
      mark.textContent=tied?'并列最接近':'本周最接近';
      heading.append(mark);
    }
    const metrics=document.createElement('dl');
    metrics.className='week-method-metrics';
    for(const [label,value,kind] of [['日均估计',estimate,'estimate'],['绝对误差',error,'error']]){
      const metric=document.createElement('div');
      metric.className='week-method-'+kind;
      const term=document.createElement('dt');
      term.textContent=label;
      const amount=document.createElement('dd');
      amount.textContent=fmt(value);
      metric.append(term,amount);
      metrics.append(metric);
    }
    const track=document.createElement('span');
    track.className='week-error-track';
    track.setAttribute('aria-hidden','true');
    const fill=document.createElement('span');
    fill.style.width=(largest ? 100*error/largest : 0)+'%';
    track.append(fill);
    card.append(heading,metrics,track);
    return card;
  }));
}
function showLiveInput(){
  const row=currentRow(),input=row&&NEURAL_INPUTS[row.start];
  byId('methodWeek').value=row?.start ?? '';
  showWeekComparison(row);
  showMethod(row);
  byId('liveResult').hidden=true;
  byId('runInference').disabled=!input;
  byId('liveStatus').dataset.idle=String(Boolean(input));
  if(!input){
    byId('liveStatus').textContent='该周缺少完整输入，无法计算。';
    return;
  }
  byId('liveStatus').textContent='选择目标周后点击计算。';
  byId('liveInputRange').textContent=dateAt(row.start,-21)+' 至 '+dateAt(row.start,-1);
  const dates=input.map((_,i)=>dateAt(row.start,i-21));
  if(!inputChart)inputChart=echarts.init(byId('liveInputChart'),'signal');
  inputChart.setOption({
    tooltip:{trigger:'axis',valueFormatter:v=>fmt(v)+' 例'},
    grid:{left:55,right:10,top:10,bottom:24},
    xAxis:{type:'category',data:dates,axisLabel:{fontSize:10,formatter:date=>date.slice(5)}},
    yAxis:{type:'value',axisLabel:{fontSize:10}},
    series:[{type:'bar',data:input,itemStyle:{color:CHART_COLORS.signal+'CC'},barMaxWidth:18}]
  },true);
  inputChart.resize();
}
function runLive(){delete byId('liveStatus').dataset.idle;const row=currentRow(),input=row&&NEURAL_INPUTS[row.start];try{const value=NeuralInference.predict(NEURAL_MODEL,input),diff=Math.abs(value-row.observed);byId('livePrediction').textContent=fmt(value);byId('liveObserved').textContent=fmt(row.observed);byId('liveError').textContent=fmt(diff);byId('liveBaseline').textContent=fmt(row.baseline);byId('liveResult').hidden=false;byId('liveStatus').textContent='计算完成：目标周 '+row.start+' 至 '+row.end+'。'}catch(e){byId('liveResult').hidden=true;byId('liveStatus').textContent='计算未完成：'+e.message}}
byId('liveWeek').addEventListener('change',showLiveInput);byId('runInference').addEventListener('click',runLive);
byId('methodWeek').addEventListener('change',event=>{
  byId('liveWeek').value=event.target.value;
  showLiveInput();
});
methodButtons.forEach(button=>button.addEventListener('click',()=>{
  selectedMethod=button.dataset.modelMethod;
  showMethod(currentRow());
}));
function route(){
  const page=location.hash;
  if(!['#modelcompare','#modelcompare-weekly','#fusion'].includes(page))return;
  if(page==='#modelcompare')byId('tab-mc-live').click();
  requestAnimationFrame(render);
}
select.addEventListener('change',render);window.addEventListener('hashchange',route);window.addEventListener('resize',()=>{if(!byId('modelcompare').hidden){if(chart)chart.resize();if(inputChart)inputChart.resize()}});route();
})();
