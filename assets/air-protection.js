(function(){
  const byId=id=>document.getElementById(id);
  const section=byId('air'),simulation=byId('air-decay');
  const device=byId('airDevice'),flow=byId('airFlow');
  const filterFlow=byId('airFilterFlow'),customNote=byId('airCustomNote');
  const area=byId('airArea'),height=byId('airHeight'),time=byId('airTime');
  const play=byId('airPlay'),chartHost=byId('airChart');
  const scenes=[...section.querySelectorAll('[data-air-scenario]')].map(node=>({
    id:node.dataset.airScenario,
    canvas:node.querySelector('canvas'),
    output:node.querySelector('output'),
    flow:node.querySelector('.air-scene-flow'),
    color:getComputedStyle(node).getPropertyValue('--scene-tone').trim()
  }));
  const duration=Number(time.max);
  const minutes=Array.from({length:duration+1},(_,minute)=>String(minute));
  const number=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
  const percent=fraction=>fraction>0&&fraction<.0005?'<0.1%':(fraction*100).toFixed(1)+'%';
  let scenarios=[],chart,timer;
  const visible=()=>!section.hidden&&!simulation.hidden;

  function updateMoment(){
    const minute=Number(time.value);
    byId('airTimeValue').textContent=minute+' 分钟';
    for(const [i,scene] of scenes.entries()){
      const scenario=scenarios[i];
      const fraction=scenario?AirModel.remaining(scenario.rate,minute):0;
      scene.output.textContent=scenario?percent(fraction):'—';
      if(scenario&&visible())AirRoom.draw(scene.canvas,scenario,fraction,scene.color);
    }
    if(chart&&scenarios.length){
      chart.setOption({series:[{id:'purifier',markLine:{data:[{xAxis:String(minute)}]}}]});
    }
  }

  function renderChart(){
    if(!visible())return;
    if(!chart){
      chart=echarts.init(chartHost,'signal');
      chart.getZr().on('click',({offsetX,offsetY})=>{
        if(!chart.containPixel({gridIndex:0},[offsetX,offsetY]))return;
        pause();
        const minute=chart.convertFromPixel({xAxisIndex:0},offsetX);
        time.value=Number(minute);
        updateMoment();
      });
    }
    chart.setOption({
      animation:false,
      tooltip:{trigger:'axis',confine:true,valueFormatter:value=>value.toFixed(1)+'%'},
      legend:{bottom:0,itemWidth:14},
      grid:{top:20,right:22,bottom:52,left:55},
      xAxis:{type:'category',name:'分钟',nameLocation:'end',nameGap:2,data:minutes,axisLabel:{interval:9,hideOverlap:true}},
      yAxis:{type:'value',min:0,max:100,axisLabel:{formatter:'{value}%'}},
      series:scenarios.map((scenario,i)=>({
        id:scenario.id,name:scenario.name,type:'line',showSymbol:false,
        lineStyle:{color:scenes[i].color,type:i===2?'dashed':'solid',width:2},
        itemStyle:{color:scenes[i].color},
        data:minutes.map(minute=>100*AirModel.remaining(scenario.rate,Number(minute))),
        ...(i===0?{markLine:{silent:true,symbol:'none',label:{show:false},
          lineStyle:{color:'#b6c4d4',type:'dotted'},data:[{xAxis:time.value}]}}:{})
      }))
    },true);
  }

  function render(){
    const custom=device.value==='custom';
    if(!custom)filterFlow.value=device.value;
    customNote.hidden=!custom;
    const cadr=Number(filterFlow.value),windowFlow=Number(flow.value);
    const volume=area.validity.valid&&height.validity.valid?area.valueAsNumber*height.valueAsNumber:0;
    byId('airCadr').textContent=number.format(cadr)+' m³/h';
    byId('airFlowValue').textContent=number.format(windowFlow)+' m³/h';
    byId('airVolume').textContent=volume>0?number.format(volume):'—';
    scenarios=volume>0?AirModel.compare(volume,cadr,windowFlow):[];
    for(const [i,scene] of scenes.entries()){
      const scenario=scenarios[i];
      scene.flow.textContent=scenario
        ?number.format(scenario.flow)+' m³/h 洁净空气量 · '+scenario.rate.toFixed(2)+' 次/小时'
        :'请输入有效的房间面积和层高。';
      if(!scenario){
        const ctx=scene.canvas.getContext('2d');
        ctx.resetTransform();
        ctx.clearRect(0,0,scene.canvas.width,scene.canvas.height);
      }
    }
    const crossover='开窗风量达到 '+number.format(cadr)+' m³/h 时，只开窗与只开净化器的曲线重合。';
    byId('airComparison').textContent=windowFlow===cadr?'当前只开窗与只开净化器的曲线重合。':
      (windowFlow>cadr?'只开窗比只开净化器清除更快。':'只开净化器比只开窗清除更快。')+crossover;
    byId('airFormula').textContent=volume>0
      ?'房间体积 '+number.format(volume)+' m³。每小时等效换气次数 = 洁净空气量 ÷ 房间体积。颗粒剩余比例 = exp(−等效换气次数 × 经过小时数)。'
      :'请输入有效的房间面积和层高，再计算等效换气次数。';
    if(!volume){
      pause();
      byId('airComparison').textContent='房间尺寸无效，无法计算曲线。';
    }
    play.disabled=!volume;
    renderChart();
    updateMoment();
  }

  function pause(){
    clearInterval(timer);
    timer=undefined;
    play.textContent='播放';
  }

  play.addEventListener('click',()=>{
    if(timer){pause();return}
    if(Number(time.value)===duration){time.value=0;updateMoment()}
    play.textContent='暂停';
    timer=setInterval(()=>{
      time.value=Number(time.value)+1;
      updateMoment();
      if(Number(time.value)===duration)pause();
    },160);
  });
  time.addEventListener('input',()=>{pause();updateMoment()});
  byId('airRestart').addEventListener('click',()=>{pause();time.value=0;updateMoment()});
  byId('airMatch').addEventListener('click',()=>{flow.value=filterFlow.value;render()});
  byId('airReset').addEventListener('click',()=>{
    pause();
    for(const input of [flow,area,height,time])input.value=input.defaultValue;
    device.selectedIndex=0;
    render();
  });
  for(const input of [flow,area,height])input.addEventListener('input',render);
  filterFlow.addEventListener('input',()=>{device.value='custom';render()});
  device.addEventListener('change',render);
  function syncVisibility(){
    if(!visible()){pause();return}
    if(!chart){render();return}
    chart.resize();
    updateMoment();
  }
  window.addEventListener('hashchange',syncVisibility);
  window.addEventListener('resize',syncVisibility);
  new ResizeObserver(syncVisibility).observe(chartHost);
  render();
})();
