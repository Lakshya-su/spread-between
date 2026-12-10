const assert=require('node:assert/strict'); const m=require('../assets/model.js');
const start={S:9900,E:50,I:50,R:0,V:0}; const cfg={population:10000,beta:.32,latent:4,infectious:5,report:.3};
const a=m.simulate(start,cfg,30,{contact:0,vaccination:0,isolation:0});
assert.equal(a.length,31); for(const row of a){assert.ok(Math.abs(row.S+row.E+row.I+row.R+row.V-10000)<1e-6);assert.ok(['S','E','I','R','V'].every(k=>row[k]>=0));}
const b=m.simulate(start,cfg,30,{contact:.5,vaccination:0,isolation:0}); assert.ok(b.at(-1).infections<a.at(-1).infections);
const c=m.simulate(start,cfg,30,{contact:0,vaccination:100000,isolation:0}); assert.ok(c.every(x=>x.S>=0));
assert.deepEqual(m.simulate(start,cfg,30,{}),m.simulate(start,cfg,30,{contact:0,vaccination:0,isolation:0}));
console.log('model checks passed');
