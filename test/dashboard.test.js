import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeProgress} from '../public/dashboard-model.js';
const lessons=[{id:'one',title:'One'},{id:'two',title:'Two'},{id:'three',title:'Three'}];
test('next lesson is the first incomplete lesson and only known completions count',()=>{
 assert.deepEqual(summarizeProgress(lessons,['one','three','old','one']),{count:2,total:3,percent:67,next:lessons[1]});
});
test('new and completed learners get the correct states',()=>{
 assert.deepEqual(summarizeProgress(lessons,[]),{count:0,total:3,percent:0,next:lessons[0]});
 assert.deepEqual(summarizeProgress(lessons,['one','two','three']),{count:3,total:3,percent:100,next:null});
 assert.deepEqual(summarizeProgress([],null),{count:0,total:0,percent:0,next:null});
});
