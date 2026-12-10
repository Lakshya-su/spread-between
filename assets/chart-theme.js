(function(){
const ink='#E6EAF0',muted='#6F7A8C',line='#1C2533',grid='#141B26';
const axis={axisLine:{lineStyle:{color:line}},axisTick:{show:false},axisLabel:{color:muted,fontSize:12,fontFamily:'Bahnschrift, "Segoe UI", sans-serif'},splitLine:{lineStyle:{color:grid}}};
window.CHART_COLORS={signal:'#FF4D3D',model:'#5AB8FF',baseline:'#8A94A6',saved:['#A9D8FF','#3F7FB5','#C9CFDA'],dim:'#4A566B'};
echarts.registerTheme('signal',{
  backgroundColor:'transparent',
  color:['#5AB8FF','#FF4D3D','#8A94A6','#A9D8FF','#3F7FB5'],
  textStyle:{color:ink,fontFamily:'"Microsoft YaHei UI","Microsoft YaHei",sans-serif'},
  legend:{textStyle:{color:'#A3ACBB',fontSize:12},itemWidth:16,itemHeight:3,itemGap:18,icon:'rect'},
  tooltip:{backgroundColor:'#0E131BEE',borderColor:'#26303F',borderWidth:1,textStyle:{color:ink,fontSize:12},axisPointer:{lineStyle:{color:'#3A4658'},crossStyle:{color:'#3A4658'}}},
  categoryAxis:axis,valueAxis:axis,
  line:{symbol:'circle'},
  markLine:{lineStyle:{color:'#3A4658'}}
});
})();
