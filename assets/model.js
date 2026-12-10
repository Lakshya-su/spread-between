(function(root){
function simulate(initial,cfg,days,policy={}){
 let {S,E,I,R,V=0}=initial, infections=0, reported=0; const out=[{S,E,I,R,V,infections,reported,daily:0}];
 const contact=Math.min(1,Math.max(0,policy.contact||0)), iso=Math.min(1,Math.max(0,policy.isolation||0)), vacc=Math.max(0,policy.vaccination||0);
 for(let d=0;d<days;d++){let daily=0; for(let j=0;j<4;j++){
  const dt=.25, infected=Math.min(S,cfg.beta*(1-contact)*(1-iso)*S*I/cfg.population*dt), progress=Math.min(E,E/cfg.latent*dt), recover=Math.min(I,I/cfg.infectious*dt), vaccinated=Math.min(S-infected,vacc*dt);
  S-=infected+vaccinated; E+=infected-progress; I+=progress-recover; R+=recover; V+=vaccinated; infections+=infected; daily+=progress*cfg.report;
 } reported+=daily;out.push({S,E,I,R,V,infections,reported,daily});} return out;
}
function simulateFit(days,beta,seed,report){
 const population=56000000;
 const cfg={population,beta,latent:4,infectious:5,report};
 return simulate({S:population-3*seed,E:2*seed,I:seed,R:0,V:0},cfg,days);
}
function fit(values,report,onCandidate){
 let best=null;
 for(let beta=.16;beta<=.51;beta+=.005){
  for(let seed=1000;seed<=120000;seed*=1.12){
   const rows=simulateFit(values.length,beta,seed,report);
   let err=0;
   for(let i=0;i<values.length;i++)err+=(rows[i+1].daily-values[i])**2;
   if(onCandidate)onCandidate({err,beta,seed});
   if(!best||err<best.err)best={err,beta,seed};
  }
 }
 return best;
}
function summarize(rows){if(!Array.isArray(rows)||rows.length<2)throw new Error('需要至少一天的模拟结果');let peakDay=1;for(let i=2;i<rows.length;i++)if(rows[i].daily>rows[peakDay].daily)peakDay=i;const last=rows[rows.length-1];return {reported:last.reported,infections:last.infections,peak:rows[peakDay].daily,peakDay};}
function compareAssumptions(values,reports,policies){
 if(!values.length||values.some(x=>!Number.isFinite(x)||x<0)||reports.some(x=>!Number.isFinite(x)||x<=0||x>1))throw new Error('数据或报告比例无效');
 return reports.map(report=>{
  const {beta,seed}=fit(values,report);
  const cfg={population:56000000,beta,latent:4,infectious:5,report};
  const past=simulateFit(values.length,beta,seed,report);
  const fitMae=values.reduce((sum,v,i)=>sum+Math.abs(past[i+1].daily-v),0)/values.length;
  const run=policy=>{
   const rows=simulate(past.at(-1),cfg,60,policy);
   return {...summarize(rows),dailyInfections:rows.slice(1).map((row,i)=>row.infections-rows[i].infections)};
  };
  return {report,beta,initialInfectious:seed,fitMae,baseline:run({}),plans:policies.map(run)};
 });
}
function sensitivity(values,reports,policy){
 return compareAssumptions(values,reports,[policy]).map(({report,beta,initialInfectious,fitMae,baseline,plans:[scenario]})=>({
  report,beta,initialInfectious,fitMae,baselineReported:baseline.reported,policyReported:scenario.reported,
  baselineInfections:baseline.infections,policyInfections:scenario.infections
 }));
}
const api={simulate,simulateFit,fit,summarize,sensitivity,compareAssumptions}; if(typeof module!=='undefined')module.exports=api;root.EpiModel=api;
})(typeof window!=='undefined'?window:globalThis);


