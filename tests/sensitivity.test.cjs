const assert=require('node:assert/strict');
const m=require('../assets/model.js');
const p={contact:.3,isolation:.1,vaccination:0};
const values=Array(21).fill(3000);
const rows=m.sensitivity(values,[.2,.4],p);
assert.equal(rows.length,2); assert.equal(rows[0].report,.2);assert.equal(rows[1].report,.4);
for(const r of rows){assert.ok(Number.isFinite(r.beta)&&Number.isFinite(r.initialInfectious)&&r.fitMae>=0);assert.ok(r.baselineReported>0&&r.policyReported>0);assert.ok(r.policyReported<r.baselineReported);}
const zero=m.sensitivity(values,[.3],{})[0]; assert.ok(Math.abs(zero.policyReported-zero.baselineReported)<1e-7); assert.ok(Math.abs(zero.policyInfections-zero.baselineInfections)<1e-7);
console.log('sensitivity checks passed');
