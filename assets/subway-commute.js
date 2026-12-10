(() => {
  const {speed,segments}=window.SubwayCommute;
  const byId=id=>document.getElementById(id);
  const route=byId('subwayRoute');
  const bars=byId('subwayBars');
  const waiting=byId('subwayWaiting');
  const format=(number,digits=1)=>number.toLocaleString('zh-CN',{minimumFractionDigits:digits,maximumFractionDigits:digits});
  let active=2;

  function makeSegment(item,index) {
    const li=document.createElement('li');
    const button=document.createElement('button');
    button.type='button';
    button.className='subway-stop';
    button.innerHTML=`<span class="subway-stop-line">${item.line ?? '↔'}</span><span><small>${item.kind}</small><strong>${item.label}</strong><span class="subway-station-en">${item.detail}</span></span>`;
    button.addEventListener('click',()=>select(index));
    li.append(button);
    route.append(li);

    const bar=document.createElement('button');
    bar.type='button';
    bar.className='subway-bar';
    bar.innerHTML=`<span>${item.kind}${item.meters ? ' · '+item.line+' 号线' : ''}</span><strong></strong><span class="subway-meter" aria-hidden="true"><i></i></span>`;
    bar.addEventListener('click',()=>select(index));
    bars.append(bar);
    return {button,bar};
  }

  const controls=segments.map(makeSegment);

  function select(index) {
    active=index;
    render();
  }

  function render() {
    const minutes=segments.map((item,index)=>index===0 ? waiting.valueAsNumber : item.minutes ?? item.meters/speed);
    const results=segments.map((item,index)=>item.concentration*minutes[index]);
    const total=results.reduce((sum,value)=>sum+value,0);
    const maxIndex=results.indexOf(Math.max(...results));
    byId('subwayWaitValue').textContent=`${minutes[0]} 分钟`;
    byId('subwayTotalTime').textContent=format(minutes.reduce((sum,value)=>sum+value,0),2);
    byId('subwayTotal').textContent=format(total,2);
    byId('subwayMainShare').textContent=`${segments[maxIndex].kind}（${format(100*results[maxIndex]/total,0)}%）`;
    controls.forEach(({button,bar},index)=>{
      const share=100*results[index]/total;
      button.setAttribute('aria-pressed',String(index===active));
      bar.setAttribute('aria-pressed',String(index===active));
      bar.setAttribute('aria-label',`${segments[index].kind}，${segments[index].label}，占累计暴露 ${format(share,1)}%`);
      bar.querySelector('strong').textContent=`${format(share,1)}%`;
      bar.querySelector('i').style.width=`${share}%`;
    });
    const item=segments[active];
    byId('subwayDetail').textContent=`${item.label} · ${item.kind}`;
    byId('subwayEquation').textContent=`${format(item.concentration,2)} μg/m³ × ${format(minutes[active],2)} 分钟 ≈ ${format(results[active],2)} μg·min/m³`;
    byId('subwayRow').textContent=item.link
      ? `车厢区间 ${item.from} → ${item.to} · LinkID ${item.link} · 距离 ${format(item.meters)} 米`
      : `站台记录 · StationID ${item.to ?? item.from}`;
  }

  waiting.addEventListener('input',render);
  byId('subwayReset').addEventListener('click',()=>{
    waiting.value=waiting.defaultValue;
    render();
  });
  render();
})();
