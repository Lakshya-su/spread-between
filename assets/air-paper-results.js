(() => {
  const office = document.getElementById('officePaperChart');
  const classroom = document.getElementById('classroomPaperChart');
  if (!window.echarts || !office || !classroom) return;

  const blue = '#5ab8ff';
  const amber = '#e9b879';
  const muted = '#a0adbf';
  const gridLine = {lineStyle:{color:'#233040'}};
  const axisLabel = {color:muted,fontSize:12};
  const tooltip = {backgroundColor:'#131c27',borderColor:'#34465d',textStyle:{color:'#e8ecf2'}};
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;

  function drawOffice(chart) {
    const fresh = window.OfficePlacementData.placements.map(({trials}) => trials);
    const aged = [[44],[64],[77],[]]; // Küpper et al. (2019), Table 1.
    const labels = ['摆位 1','摆位 2','摆位 3','桌下'];
    const groups = [{name:'新滤网',color:blue,data:fresh},{name:'人工老化',color:amber,data:aged}];
    chart.setOption({
      animation:false,
      grid:{top:54,right:18,bottom:51,left:62},
      legend:{top:5,textStyle:{color:muted},data:groups.map(group => group.name)},
      tooltip:{...tooltip,formatter:({seriesName,value}) =>
        `${labels[value[1]]} · ${seriesName}<br>${value[2]}：${value[0]} m³/h`},
      xAxis:{type:'value',min:0,max:220,interval:55,name:'m³/h',nameLocation:'center',nameGap:24,
        nameTextStyle:{color:muted},axisLabel,splitLine:gridLine},
      yAxis:{type:'category',inverse:true,data:labels,axisLabel,axisTick:{show:false},splitLine:{show:true,...gridLine}},
      series:groups.flatMap(({name,color,data}) => [
        {name,type:'scatter',symbolSize:7,itemStyle:{color,opacity:.48},data:data.flatMap((values,index) =>
          values.map(value => [value,index,'单次试验']))},
        {name,type:'scatter',symbol:'diamond',symbolSize:15,itemStyle:{color,opacity:1},data:data.flatMap((values,index) =>
          values.length ? [[mean(values),index,`均值（${values.length} 次）`]] : [])}
      ])
    });
  }

  const rows = window.ClassroomCrossVentilation;
  const times = rows.map(row => row[0]);
  const sensors = [
    {name:'测点 2',color:blue,column:1},
    {name:'测点 3',color:amber,column:2},
    {name:'测点 5',color:'#9ed8b6',column:3}
  ];
  const rateButtons = document.querySelectorAll('[data-paper-measure]');
  const sensorButtons = document.querySelectorAll('[data-cross-sensor]');
  const measure = document.getElementById('classroomPaperMetric');
  const rateAt = (index,column) => index < 5 ? null : (rows[index][column] - rows[index-5][column]) / 5;
  const highlight = times.indexOf('10:50');
  let mode = 'level';
  let selected = null;
  const isShown = index => selected === null || selected.has(index);

  function drawClassroom(chart) {
    const rate = mode === 'rate';
    const unit = rate ? 'ppm/min' : 'ppm';
    const markerSensor = sensors.findIndex((_,index) => isShown(index));
    if (rate) {
      const rates = sensors.map(({name,column}) => {
        const value = rateAt(highlight,column);
        return `${name} ${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(1)}`;
      });
      measure.textContent = `截至 10:50 的 5 分钟平均变化率 · ${rates.join('、')} ppm/min`;
    } else {
      const [,,point5] = sensors;
      measure.textContent = `10:43 开始穿堂通风 · 到 10:50，测点 2 已降至 ${rows[highlight][1].toLocaleString('en-US')} ppm，测点 5 仍为 ${rows[highlight][point5.column].toLocaleString('en-US')} ppm`;
    }
    classroom.setAttribute('aria-label', rate ? '穿堂通风前后，三处测点的五分钟 CO₂ 变化率' : '穿堂通风前后，三处测点的 CO₂ 浓度曲线');
    chart.setOption({
      animation:false,
      color:sensors.map(sensor => sensor.color),
      grid:{top:76,right:18,bottom:28,left:60},
      legend:{top:5,textStyle:{color:muted},selectedMode:false,
        selected:Object.fromEntries(sensors.map(({name},index) => [name,isShown(index)]))},
      tooltip:{...tooltip,trigger:'axis',valueFormatter:value => value == null ? '—' : `${value} ${unit}`},
      xAxis:{type:'category',data:times,boundaryGap:false,axisLine:{onZero:false},axisLabel:{...axisLabel,hideOverlap:true}},
      yAxis:{type:'value',name:unit,nameTextStyle:{color:muted},scale:!rate,axisLabel,splitLine:gridLine},
      series:sensors.map(({name,column},index) => ({
        name,type:'line',showSymbol:false,lineStyle:{width:2},
        data:rows.map((row,i) => rate ? rateAt(i,column) : row[column]),
        markLine:index===markerSensor ? {silent:true,symbol:'none',lineStyle:{color:'#b8c6d8',type:'dashed'},
          label:{formatter:'10:43 通风切换',color:'#dce5f2'},data:[{xAxis:'10:43'}]} : undefined
      }))
    },true);
  }

  function observeChart(host, draw) {
    let chart;
    new ResizeObserver(() => {
      if (!host.clientWidth || !host.clientHeight) return;
      if (chart) chart.resize();
      else {
        chart = echarts.init(host,null,{renderer:'svg'});
        draw(chart);
      }
    }).observe(host);
  }

  observeChart(office,drawOffice);
  observeChart(classroom,drawClassroom);
  sensorButtons.forEach((button,index) => {
    button.style.setProperty('--point-color',sensors[index].color);
    button.addEventListener('click',() => {
      selected ??= new Set();
      if (selected.has(index)) selected.delete(index);
      else selected.add(index);
      sensorButtons.forEach((choice, position) => {
        choice.setAttribute('aria-pressed',String(selected.has(position)));
        choice.classList.toggle('is-muted',!isShown(position));
      });
      const chart = echarts.getInstanceByDom(classroom);
      if (chart) drawClassroom(chart);
    });
  });
  rateButtons.forEach(button => button.addEventListener('click',() => {
    mode = button.dataset.paperMeasure;
    rateButtons.forEach(choice => choice.setAttribute('aria-pressed',String(choice===button)));
    const chart = echarts.getInstanceByDom(classroom);
    if (chart) drawClassroom(chart);
  }));
})();
