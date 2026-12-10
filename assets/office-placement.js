(function(){
  const $=id=>document.getElementById(id);
  const layer=$('placementScene'),device=$('placementDevice'),picker=$('placementPoint');
  const canvas=layer.querySelector('canvas');
  const {placements,sensors}=OfficePlacementData;
  const formatter=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2});
  let placementIndex=1,project,drag;
  const trialMean=trials=>trials.reduce((sum,value)=>sum+value,0)/trials.length;

  function appendEvidenceRow(tbody,index,values){
    const row=tbody.insertRow(),heading=document.createElement('th');
    heading.scope='row';
    heading.textContent='摆位 '+(index+1);
    row.append(heading);
    for(const value of values)row.insertCell().textContent=value;
  }
  placements.forEach(({sensors:values,trials},i)=>{
    appendEvidenceRow($('placementSourceSensors'),i,values.map(value=>'约 '+value));
    appendEvidenceRow($('placementSourceTrials'),i,[trials.join('、'),formatter.format(trialMean(trials))]);
  });

  function button(text,label,action){
    const control=document.createElement('button');
    control.type='button';
    control.textContent=text;
    if(label)control.setAttribute('aria-label',label);
    control.addEventListener('click',action);
    return control;
  }

  const markers=placements.map((placement,i)=>button(String(i+1),'摆位 '+(i+1)+' · '+placement.label,()=>select(i)));
  const sensorMarkers=sensors.map(({name},i)=>button(String.fromCharCode(65+i),name,()=>{
    picker.selectedIndex=i;
    render();
  }));
  mountMarkers('placementMarkers',markers,'placement-marker');
  mountMarkers('placementSensors',sensorMarkers,'placement-sensor');
  picker.replaceChildren(...sensors.map(({name},i)=>new Option(String.fromCharCode(65+i)+' · '+name,String(i))));
  const bars=placements.map((placement,i)=>{
    const control=button('', '选择摆位 '+(i+1)+' · '+placement.label,()=>select(i));
    const title=document.createElement('span'),track=document.createElement('span'),value=document.createElement('strong');
    title.textContent=(i+1)+' · '+placement.label;
    track.className='placement-bar-track';
    const fill=document.createElement('span');
    track.append(fill);
    control.append(title,track,value);
    $('placementBars').append(control);
    return {control,fill,value};
  });

  function mountMarkers(id,controls,className){
    for(const control of controls)control.className=className;
    $(id).append(...controls);
  }
  function select(index){
    placementIndex=index;
    render();
  }
  function place(element,[x,y]){
    element.style.left=x+'px';
    element.style.top=y+'px';
  }

  function render(){
    const placement=placements[placementIndex],sensor=picker.selectedIndex;
    $('placementTitle').textContent='摆位 '+(placementIndex+1)+' · '+placement.label;
    $('placementPointValue').textContent='约 '+placement.sensors[sensor]+' m³/h';
    $('placementMean').textContent=formatter.format(trialMean(placement.trials))+' m³/h';
    bars.forEach(({control,fill,value},i)=>{
      const observed=placements[i].sensors[sensor];
      fill.style.width=(100*observed/225)+'%';
      value.textContent='约 '+observed;
      control.setAttribute('aria-pressed',String(i===placementIndex));
      markers[i].setAttribute('aria-pressed',String(i===placementIndex));
    });
    sensorMarkers.forEach((marker,i)=>marker.setAttribute('aria-pressed',String(i===sensor)));
    if(project&&!drag)place(device,project(placement.point));
  }

  function refresh(){
    if(!layer.getClientRects().length)return;
    project=AirRoom.drawOffice(canvas);
    if(!project)return;
    markers.forEach((marker,i)=>place(marker,project(placements[i].point)));
    sensorMarkers.forEach((marker,i)=>place(marker,project(sensors[i].point)));
    render();
  }
  function pointerPosition(event){
    const bounds=layer.getBoundingClientRect();
    return [event.clientX-bounds.left,event.clientY-bounds.top];
  }
  device.addEventListener('pointerdown',event=>{
    if(event.button!==0||!project||drag)return;
    drag={id:event.pointerId,start:pointerPosition(event)};
    device.setPointerCapture(event.pointerId);
    layer.classList.add('is-dragging');
  });
  device.addEventListener('pointermove',event=>{
    if(drag?.id===event.pointerId)place(device,pointerPosition(event));
  });
  function finishDrag(event,commit){
    if(drag?.id!==event.pointerId)return;
    const [startX,startY]=drag.start;
    drag=undefined;
    layer.classList.remove('is-dragging');
    const [x,y]=pointerPosition(event);
    if(!commit||Math.hypot(x-startX,y-startY)<4){render();return}
    const distances=placements.map(({point})=>{
      const [px,py]=project(point);
      return Math.hypot(px-x,py-y);
    });
    select(distances.indexOf(Math.min(...distances)));
  }
  device.addEventListener('pointerup',event=>finishDrag(event,true));
  device.addEventListener('pointercancel',event=>finishDrag(event,false));
  device.addEventListener('lostpointercapture',event=>finishDrag(event,false));
  device.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    const direction=event.key==='ArrowLeft'?-1:1;
    select((placementIndex+direction+placements.length)%placements.length);
  });
  picker.addEventListener('change',render);
  new ResizeObserver(refresh).observe(layer);
  render();
})();
