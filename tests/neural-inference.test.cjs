const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const {predict}=require('../assets/neural-inference.js');
const source=fs.readFileSync(path.join(__dirname,'../data/neural-model.js'),'utf8');const model=JSON.parse(source.replace(/^window\.NEURAL_MODEL=/,'').replace(/;\s*$/,''));const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'neural-cases.json'),'utf8'));
for(const r of rows)assert.ok(Math.abs(predict(model,r.input)-r.pytorch)<.1,r.start);
assert.throws(()=>predict(model,[1,2]));assert.throws(()=>predict(model,Array(21).fill(-1)));assert.throws(()=>predict(model,Array(21).fill(NaN)));assert.throws(()=>predict({...model,x_std:0},Array(21).fill(1)));
console.log('neural inference: 28 PyTorch comparisons and invalid input checks passed');
