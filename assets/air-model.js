(function(root){
  function compare(volume,cadr,windowFlow){
    if(!Number.isFinite(volume)||volume<=0||![cadr,windowFlow].every(flow=>Number.isFinite(flow)&&flow>=0)){
      throw new RangeError('房间体积和洁净空气量超出计算范围。');
    }
    return [
      {id:'purifier',name:'只开净化器',windowOpen:false,purifierOn:true,flow:cadr},
      {id:'both',name:'开窗＋净化器',windowOpen:true,purifierOn:true,flow:cadr+windowFlow},
      {id:'window',name:'只开窗',windowOpen:true,purifierOn:false,flow:windowFlow}
    ].map(scenario=>({...scenario,rate:scenario.flow/volume}));
  }

  function remaining(rate,minutes){return Math.exp(-rate*minutes/60)}
  const api={compare,remaining};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.AirModel=api;
})(globalThis);
