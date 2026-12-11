(function(){
  const $=id=>document.getElementById(id);
  const form=$('stressForm'),selectors=[$('stressPlanA'),$('stressPlanB')];
  const reports=[.1,.2,.3,.4,.5,.6];
  const fitRows=CASES.filter(row=>row.date>='2020-04-07'&&row.date<='2020-04-27');
  const dates=Array.from({length:60},(_,i)=>new Date(Date.UTC(2020,3,28+i)).toISOString().slice(0,10));
  const fmt=value=>Math.round(value).toLocaleString('zh-CN');
  const runButton=$('stressRun'),exampleButton=$('stressExample');
  const status=$('stressStatus'),output=$('stressOutput');
  const yieldToPage=()=>new Promise(resolve=>setTimeout(resolve,0));
  let entries=[],result,selected,chart,activeRun;

  function updateButtons(){
    runButton.disabled=Boolean(activeRun)||entries.length<2||selectors[0].value===selectors[1].value||!form.checkValidity();
    exampleButton.disabled=Boolean(activeRun);
  }

  function finishRun(){
    if(!activeRun)return;
    const {button}=activeRun;
    button.removeAttribute('aria-busy');
    button.querySelector('.stress-spinner').hidden=true;
    activeRun=undefined;
    updateButtons();
  }

  function clear(){
    finishRun();
    result=undefined;selected=undefined;
    $('stressRows').replaceChildren();
    $('stressOutput').hidden=true;
    const duplicate=selectors[0].value===selectors[1].value;
    updateButtons();
    $('stressStatus').textContent=entries.length<2?'请先在「策略实验」保存至少两套方案。':
      duplicate?'请选择两套不同的方案。':
      !form.checkValidity()?'请输入 0% 至 100% 之间的目标。':'';
  }

  function sync(next){
    const previous=selectors.map(select=>entries[Number(select.value)]?.plan);
    entries=next;
    for(const [index,select] of selectors.entries()){
      select.replaceChildren(...entries.map((entry,i)=>new Option(entry.name,String(i))));
      select.disabled=!entries.length;
      if(!entries.length){
        select.add(new Option('暂无已保存方案',''));
        continue;
      }
      const retained=entries.findIndex(entry=>entry.plan===previous[index]);
      let choice=retained>=0?retained:Math.min(index,entries.length-1);
      if(index===1&&entries.length>1&&choice===+selectors[0].value)choice=choice===0?1:0;
      select.value=String(choice);
    }
    clear();
  }

  function percent(value){return value.toFixed(2)+'%'}

  function showCell(rowIndex,planIndex,button){
    selected?.setAttribute('aria-pressed','false');
    selected=button;
    selected.setAttribute('aria-pressed','true');
    const scenario=result.scenarios[rowIndex],plan=result.plans[planIndex],outcome=scenario.plans[planIndex];
    $('stressDetailTitle').textContent=plan.name+' · 报告比例 '+Math.round(scenario.report*100)+'%';
    $('stressDetailTitle').style.setProperty('--plan-tone',plan.color);
    $('stressFitLink').href='#fit-report-'+Math.round(scenario.report*100);
    $('stressDetail').dataset.outcome=outcome.passed?'pass':'miss';
    $('stressDetailStatus').textContent=outcome.passed?'达标':'未达标';
    $('stressDetailReduction').textContent=percent(outcome.reduction);
    $('stressDetailGap').textContent='目标 '+result.target+'%';
    $('stressFitMae').textContent=fmt(scenario.fitMae)+' 例/日';
    $('stressBaseline').textContent=fmt(scenario.baseline.infections)+' 人';
    $('stressInfections').textContent=fmt(outcome.infections)+' 人';
    if(!chart)chart=echarts.init($('stressChart'),'signal');
    chart.setOption({
      tooltip:{trigger:'axis',valueFormatter:value=>fmt(value)+' 人'},
      legend:{bottom:0},
      grid:{left:60,right:20,top:16,bottom:55},
      xAxis:{type:'category',data:dates.map(date=>date.slice(5)),axisLabel:{hideOverlap:true}},
      yAxis:{type:'value',name:'每日模拟新增感染'},
      series:[
        {name:'对应基线',type:'line',data:scenario.baseline.dailyInfections,showSymbol:false,
          lineStyle:{color:CHART_COLORS.baseline,type:'dashed'},itemStyle:{color:CHART_COLORS.baseline}},
        {name:plan.name,type:'line',data:outcome.dailyInfections,showSymbol:false,
          lineStyle:{color:plan.color,width:2},itemStyle:{color:plan.color}}
      ]
    },true);
    chart.resize();
  }

  function render(){
    const {plans,scenarios}=result;
    for(const [i,id] of ['stressHeaderA','stressHeaderB'].entries()){
      const header=$(id),passes=scenarios.filter(row=>row.plans[i].passed).length;
      header.textContent=plans[i].name+' · '+passes+'/'+scenarios.length+' 达标';
      header.style.setProperty('--plan-tone',plans[i].color);
    }
    const body=$('stressRows');
    body.replaceChildren();
    let first,firstMiss;
    for(const [rowIndex,scenario] of scenarios.entries()){
      const row=body.insertRow(),heading=document.createElement('th');
      heading.scope='row';
      heading.textContent=Math.round(scenario.report*100)+'%';
      row.append(heading);
      for(const [planIndex,outcome] of scenario.plans.entries()){
        const cell=row.insertCell(),button=document.createElement('button');
        button.type='button';
        button.className=outcome.passed?'stress-cell stress-pass':'stress-cell stress-miss';
        button.setAttribute('aria-pressed','false');
        button.setAttribute('aria-controls','stressDetail');
        const number=document.createElement('strong'),status=document.createElement('span');
        const meta=document.createElement('span'),selection=document.createElement('span');
        number.textContent=percent(outcome.reduction);
        status.textContent=outcome.passed?'达标':'未达标';
        meta.className='stress-cell-meta';
        selection.className='stress-selected';
        selection.textContent='已选';
        selection.setAttribute('aria-hidden','true');
        button.setAttribute('aria-label',plans[planIndex].name+'，报告比例 '+heading.textContent+'，降幅 '+number.textContent+'，'+status.textContent);
        meta.append(status,selection);
        button.append(number,meta);
        button.addEventListener('click',()=>showCell(rowIndex,planIndex,button));
        cell.append(button);
        const choice=[rowIndex,planIndex,button];
        first??=choice;
        if(!outcome.passed)firstMiss??=choice;
      }
    }
    $('stressOutput').hidden=false;
    showCell(...(firstMiss??first));
    $('stressStatus').textContent=(result.example?'示例实验 · 累计感染降幅目标 '+result.target+'%。':'')+'已完成 '+scenarios.length+' 种假设下的对比。';
  }

  form.addEventListener('input',clear);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(runButton.disabled||!form.checkValidity())return;
    const target=$('stressTarget').valueAsNumber;
    const plans=selectors.map(select=>{
      const {name,color,plan}=entries[Number(select.value)];
      return {name,color,policy:{...plan.policy}};
    });
    run(target,plans);
  });
  $('stressExample').addEventListener('click',()=>{
    run(60,[
      {name:'示例 A',color:CHART_COLORS.saved[0],policy:{contact:.30,isolation:.10,vaccination:0}},
      {name:'示例 B',color:CHART_COLORS.saved[1],policy:{contact:.15,isolation:.05,vaccination:50000}}
    ],true);
  });

  async function run(target,plans,example=false){
    if(activeRun)return;
    const button=example?exampleButton:runButton;
    const operation={button};
    activeRun=operation;
    updateButtons();
    button.setAttribute('aria-busy','true');
    output.hidden=true;
    button.querySelector('.stress-spinner').hidden=false;
    status.textContent='正在计算六种报告比例…';
    try{
      const observed=fitRows.map(row=>row.cases);
      const policies=plans.map(plan=>plan.policy);
      const scenarios=[];
      for(const report of reports){
        // Let the browser paint between fits, including when opened from a local file.
        await yieldToPage();
        if(activeRun!==operation)return;
        scenarios.push(...EpiModel.compareAssumptions(observed,[report],policies));
      }
      for(const scenario of scenarios)for(const outcome of scenario.plans){
        outcome.reduction=100*(1-outcome.infections/scenario.baseline.infections);
        outcome.passed=outcome.reduction>=target;
      }
      result={target,plans,scenarios,example};
      render();
    }catch(error){
      output.hidden=true;
      status.textContent='测试未完成：'+error.message;
    }finally{
      if(activeRun===operation)finishRun();
    }
  }

  $('stressExport').addEventListener('click',()=>{
    if(!result)return;
    const snapshot={
      schemaVersion:1,model:'SEIR+V',data:'UKHSA England, cases by specimen date',
      metric:'percent_reduction_in_cumulative_simulated_infections',
      fittingObservations:fitRows,simulationDates:dates,...result
    };
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}));
    link.download='scenario-stress-test.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  });
  window.addEventListener('resize',()=>{
    if($('stressChart').getClientRects().length)chart?.resize();
  });
  window.ScenarioStress={sync};
})();
