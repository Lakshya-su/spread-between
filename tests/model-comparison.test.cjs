const assert=require('node:assert/strict');const {score}=require('../assets/compare-models.js');
assert.deepEqual(score([10,20],[12,16]),{mae:3,rmse:Math.sqrt(10)});
assert.throws(()=>score([],[]));assert.throws(()=>score([1],[1,2]));
console.log('model comparison scores passed');
