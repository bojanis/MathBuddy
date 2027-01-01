const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const rules = ['lessons','topics','mixed'].map(n=>fs.readFileSync(__dirname+'/../game/'+n+'.js','utf8')).join('\n')
const {makeTask,explain,nextTask,limits} = vm.runInNewContext(rules+';({makeTask,explain,nextTask,limits})')
for (let l=0;l<4;l++){
 for(let kind=1;kind<=7;kind++){
  for(let i=0;i<1000;i++){
   const q=makeTask(l,kind,i%10),v=q.visual
   assert.equal(new Set(q.options).size,kind===4?2:3)
   assert(q.options.includes(q.answer))
   assert(q.options.every(x=>Number.isInteger(x)&&x>=0&&x<=limits[l]))
   assert(!/undefined|NaN/.test([explain(q),q.hint,q.text].join()))
   if(kind===4){
    assert.equal(q.answer,q.text.includes('größer')?Math.max(...v.pair):Math.min(...v.pair))
   }else if(kind===5){
    const row=v.row.map(x=>x==='?'?q.answer:x)
    const step=row[1]-row[0]
    assert([1,10].includes(Math.abs(step)))
    assert(row.every((x,j)=>x===row[0]+j*step&&x>=0&&x<=limits[l]))
   }else if(kind===7){
    assert.equal(v.amount,q.answer)
   }else{
    assert(v.a>=0&&v.b>=0&&v.a<=limits[l]&&v.b<=limits[l])
    assert.equal(v.total,v.minus?v.a-v.b:v.a+v.b)
    assert(v.total>=0&&v.total<=limits[l])
    assert.equal(q.answer,kind===3?v.b:v.total)
    if(l>0)assert(Math.max(v.a,v.total)>limits[l-1])
    if(l>1&&v.minus)assert.equal(v.b%10,0)
   }
  }
 }
}
const round={stars:0,review:[],recent:[]}
const first=nextTask(round,0,0,true)
round.review.push({due:3,task:first})
for(round.stars=1;round.stars<3;round.stars++)assert.notEqual(nextTask(round,0,0),first)
assert.equal(nextTask(round,0,0),first)
console.log('28.000 Aufgaben und zeitversetzte Wiederholung erfolgreich geprüft')
