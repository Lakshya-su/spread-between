(function(){
  const byId=id=>document.getElementById(id);
  const panel=byId('me-explore'),heatHost=byId('fitGridChart');
  const observations=CASES.filter(row=>row.date>='2020-04-07'&&row.date<='2020-04-27');
  const dates=observations.map(row=>row.date.slice(5));
  const actual=observations.map(row=>row.cases);
  const fmt=value=>Math.round(value).toLocaleString('zh-CN');
  const colors=CHART_COLORS;
  let heatmap,preview,report,candidates,bestIndex,selectedIndex,bestCurve,seeds,betas;

  function curve(candidate){
    return EpiModel.simulateFit(actual.length,candidate.beta,candidate.seed,report)
      .slice(1).map(day=>day.daily);
  }

  function select(index){
    selectedIndex=index;
    const candidate=candidates[index],isBest=index===bestIndex;
    heatmap.dispatchAction({type:'select',seriesIndex:0,dataIndex:index});
    byId('exploreBeta').textContent=candidate.beta.toFixed(3);
    byId('exploreSeed').textContent=fmt(candidate.seed);
    byId('exploreSse').textContent=fmt(candidate.err);
    byId('exploreBest').disabled=isBest;
    const series=[
      {name:'实际病例',data:actual,color:colors.signal},
      {name:'最佳拟合',data:bestCurve,color:colors.model}
    ];
    if(!isBest)series.push({name:'当前选择',data:curve(candidate),color:colors.saved[2],dashed:true});
    preview.setOption({
      tooltip:{trigger:'axis',valueFormatter:value=>fmt(value)+' 例'},
      legend:{bottom:0,itemWidth:14,itemGap:8,textStyle:{fontSize:11}},
      grid:{left:52,right:12,top:15,bottom:52},
      xAxis:{type:'category',data:dates,axisLabel:{hideOverlap:true}},
      yAxis:{type:'value'},
      series:series.map(({name,data,color,dashed})=>({
        name,data,type:'line',showSymbol:false,lineStyle:{color,width:2,type:dashed?'dashed':'solid'},itemStyle:{color}
      }))
    },true);
  }

  function loadGrid(proportion){
    report=proportion;
    candidates=[];
    const best=EpiModel.fit(actual,report,candidate=>candidates.push(candidate));
    bestIndex=candidates.findIndex(candidate=>candidate.beta===best.beta&&candidate.seed===best.seed);
    bestCurve=curve(best);
    betas=[...new Set(candidates.map(candidate=>candidate.beta))];
    seeds=[...new Set(candidates.map(candidate=>candidate.seed))];
    const heatData=candidates.map((candidate,index)=>({
      name:String(index),
      value:[Math.floor(index/seeds.length),index%seeds.length,Math.log10(1+candidate.err)]
    }));
    const scores=heatData.map(cell=>cell.value[2]);
    byId('exploreReport').textContent=Math.round(report*100)+'%';
    heatmap.setOption({
      tooltip:{
        confine:true,
        formatter:({dataIndex})=>{
          const {beta,seed,err}=candidates[dataIndex];
          return '传播率 β '+beta.toFixed(3)+' / 日<br>初始传染人数 '+fmt(seed)+' 人<br>误差平方和 '+fmt(err);
        }
      },
      grid:{left:65,right:16,top:36,bottom:86},
      xAxis:{
        type:'category',name:'传播率 β / 日',nameLocation:'middle',nameGap:26,
        data:betas.map(beta=>beta.toFixed(3)),axisLabel:{interval:13,hideOverlap:true}
      },
      yAxis:{
        type:'category',name:'初始传染人数',nameLocation:'end',
        data:seeds.map(fmt),axisLabel:{interval:6,hideOverlap:true}
      },
      visualMap:{
        min:Math.min(...scores),max:Math.max(...scores),dimension:2,orient:'horizontal',
        left:'center',bottom:0,itemWidth:10,itemHeight:90,
        text:['误差较高','误差较低'],textStyle:{fontSize:11,color:'#b4c2d2'},
        inRange:{color:['#479cd2','#293557','#841e3d','#df784a']}
      },
      series:[{
        type:'heatmap',data:heatData,progressive:0,selectedMode:'single',
        select:{itemStyle:{borderWidth:2,borderColor:'#fff'}},
        emphasis:{itemStyle:{borderWidth:1,borderColor:'#dfeaf5'}}
      }]
    },true);
    select(bestIndex);
  }

  function refresh(){
    if(!panel.getClientRects().length)return;
    if(!heatmap){
      heatmap=echarts.init(heatHost,'signal');
      preview=echarts.init(byId('fitPreviewChart'),'signal');
      heatmap.on('click','series.heatmap',event=>select(event.dataIndex));
    }
    const trace=/^#fit-report-([1-6]0)$/.exec(location.hash);
    byId('returnToExplorer').href=trace?location.hash:'#me-explore';
    const note=byId('fitTraceNote');
    note.hidden=!trace;
    if(trace)note.textContent='来自方案压力测试 · 查看报告比例 '+trace[1]+'% 的拟合';
    const proportion=Number(trace?trace[1]:byId('report').value)/100;
    if(report!==proportion)loadGrid(proportion);
    heatmap.resize();
    preview.resize();
  }

  heatHost.addEventListener('keydown',event=>{
    const steps={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,-1],ArrowUp:[0,1]};
    const step=steps[event.key];
    if(!step||selectedIndex===undefined)return;
    event.preventDefault();
    const x=Math.max(0,Math.min(betas.length-1,Math.floor(selectedIndex/seeds.length)+step[0]));
    const y=Math.max(0,Math.min(seeds.length-1,selectedIndex%seeds.length+step[1]));
    select(x*seeds.length+y);
  });
  byId('exploreBest').addEventListener('click',()=>select(bestIndex));
  window.addEventListener('resize',refresh);
  window.addEventListener('hashchange',refresh);
  refresh();
})();
