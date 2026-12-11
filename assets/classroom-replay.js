(function(){
  const $=id=>document.getElementById(id);
  const {positions,rows}=ClassroomReplayData;
  const replayMeter=classroomReplayMeter;
  const panel=$('air-classroom'),host=$('classroomChart'),slider=$('classroomTime'),play=$('classroomPlay');
  const sensorButtons=[...panel.querySelectorAll('[data-classroom-sensor]')];
  const colors=['#82b9ff','#7dd9bd'],names=positions.map(position=>'测点 '+position);
  const format=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:1});
  const ppm=value=>value==null?'—':format.format(value)+' ppm';
  const demo=rows.findIndex(row=>row[0]==='11:14');
  let chart,timer,selected=null;
  slider.max=rows.length-1;
  slider.value=demo;

  const gaps=rows.filter(row=>row[1]!=null&&row[2]!=null)
    .map(row=>Math.abs(row[1]-row[2])).sort((a,b)=>a-b);
  const middle=Math.floor(gaps.length/2);
  $('classroomMedian').textContent=ppm(gaps.length?(gaps[middle]+gaps[Math.floor((gaps.length-1)/2)])/2:null);
  $('classroomMaximum').textContent=ppm(gaps.at(-1));
  $('classroomPairs').textContent=gaps.length+' 条';

  function visible(){return !$('air').hidden&&!panel.hidden}

  function update(){
    const [time,first,second,people]=rows[Number(slider.value)];
    $('classroomClock').textContent=time;
    slider.setAttribute('aria-valuetext',time);
    $('classroomP1').textContent=ppm(first);
    $('classroomP3').textContent=ppm(second);
    $('classroomOccupancy').textContent=people==null?'人数缺测':'在室 '+people+' 人';
    const pairs=first!=null&&second!=null;
    if(selected?.size===0)$('classroomReading').textContent='点选测点查看曲线。';
    else if(!pairs)$('classroomReading').textContent=time+' 的记录有缺测，无法比较两个测点。';
    else if(selected?.size!==1)$('classroomReading').textContent=time+' · 两点相差 '+ppm(Math.abs(first-second))+'。';
    else{
      const index=selected.values().next().value;
      const reading=[first,second][index],gap=Math.max(first,second)-reading;
      $('classroomReading').textContent=time+' · 只看'+names[index]+
        (gap?'，比两点中较高的实测值低 '+ppm(gap)+'。':'，与两点中较高的实测值一致。');
    }
    if(chart&&visible())chart.setOption({series:names.map((_,i)=>({id:'point-'+i,markLine:{data:[{xAxis:time}]}}))});
  }

  function showSensors(){
    for(const [i,button] of sensorButtons.entries()){
      button.setAttribute('aria-pressed',String(selected?.has(i)??false));
      button.classList.toggle('is-muted',selected!==null&&!selected.has(i));
    }
    if(chart)chart.setOption({legend:{selected:Object.fromEntries(names.map((name,i)=>[name,selected===null||selected.has(i)]))}});
    update();
  }

  function showChart(){
    if(!visible())return;
    if(!chart){
      chart=echarts.init(host,'signal');
      chart.setOption({
        animation:false,
        tooltip:{trigger:'axis',confine:true,valueFormatter:value=>ppm(value)},
        legend:{show:false},
        grid:{left:55,right:14,top:16,bottom:33},
        xAxis:{type:'category',data:rows.map(row=>row[0]),axisLabel:{interval:14,hideOverlap:true}},
        yAxis:{type:'value',name:'ppm',scale:true},
        series:names.map((name,i)=>({
          id:'point-'+i,name,type:'line',showSymbol:false,
          data:rows.map(row=>row[i+1]),lineStyle:{color:colors[i],width:2,type:i?'dashed':'solid'},
          itemStyle:{color:colors[i]},markLine:{silent:true,symbol:'none',label:{show:false},
            lineStyle:{color:'#b4c2d2',type:'dotted'},data:[{xAxis:rows[demo][0]}]}
        }))
      });
      chart.getZr().on('click',({offsetX,offsetY})=>{
        if(!chart.containPixel({gridIndex:0},[offsetX,offsetY]))return;
        pause();
        slider.value=chart.convertFromPixel({xAxisIndex:0},offsetX);
        update();
      });
    }
    chart.resize();
    showSensors();
  }

  function pause(){
    clearInterval(timer);
    timer=undefined;
    play.textContent='播放整段';
    replayMeter.classList.remove('is-playing');
  }
  play.addEventListener('click',()=>{
    if(timer){pause();return}
    slider.value=0;
    update();
    play.textContent='暂停';
    replayMeter.classList.add('is-playing');
    timer=setInterval(()=>{
      slider.value=Number(slider.value)+1;
      update();
      if(Number(slider.value)===rows.length-1)pause();
    },140);
  });
  slider.addEventListener('input',()=>{pause();update()});
  $('classroomDemo').addEventListener('click',()=>{pause();slider.value=demo;update()});
  for(const [i,button] of sensorButtons.entries())button.addEventListener('click',()=>{
    selected??=new Set();
    if(selected.has(i))selected.delete(i);
    else selected.add(i);
    showSensors();
  });
  function syncVisibility(){
    if(visible())showChart();
    else pause();
  }
  window.addEventListener('hashchange',syncVisibility);
  window.addEventListener('resize',syncVisibility);
  new ResizeObserver(syncVisibility).observe(host);
  showSensors();
})();
