const assert = require('node:assert/strict');
const { summarize } = require('../assets/model.js');
const rows = [{daily:0,reported:0,infections:0},{daily:3,reported:3,infections:5},{daily:8,reported:11,infections:20},{daily:8,reported:19,infections:31}];
assert.deepEqual(summarize(rows), {reported:19,infections:31,peak:8,peakDay:2});
assert.deepEqual(summarize([{daily:0,reported:0,infections:0},{daily:0,reported:0,infections:0}]), {reported:0,infections:0,peak:0,peakDay:1});
console.log('comparison metrics passed');
