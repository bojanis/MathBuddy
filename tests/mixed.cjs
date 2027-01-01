const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const rules=['lessons','topics','mixed'].map(n=>fs.readFileSync(__dirname+'/../game/'+n+'.js','utf8')).join('\n')
// Reproduzierbare Runden mit und ohne Wiederholungen, auch über die Rundengrenze.
let seed=51491
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const math=Object.create(Math)
math.random=random
const {nextTask,mixType,mixKey,mixControl,markMixed,correctTopic,limits}=vm.runInNewContext(
 rules+';({nextTask,mixType,mixKey,mixControl,markMixed,correctTopic,limits})',{Math:math})
let count=0
for(let level=0;level<4;level++){
 const topics=new Set(),max=limits[level]
 for(const errors of [0,.15,.5,1]){
  let r={recent:[],review:[],stars:0}
  let last,mode,previous,retry=false
  const recent=[],due=new Map()
  for(let n=0;n<100;n++){
   const order=[]
   let themed=0,stretch=0
   for(r.stars=0;r.stars<10;){
    const q=nextTask(r,level,0,!level&&!n&&!r.stars)
    const key=mixKey(q),control=mixControl(q)
    order.push(q.id??q.kind)
    assert.notEqual(mixType(q),last)
    assert.equal(q.cue,!r.stars||control!==mode)
    last=mixType(q)
    mode=control
    if(r.mix.retry){
     assert(!retry)
     assert(count>=due.get(key))
     assert(!q.missed&&!q.asked&&!q.input&&!q.solved&&!q.wrong)
     due.delete(key)
    }else assert(!recent.includes(key),key)
    retry=r.mix.retry
    recent.push(key)
    if(recent.length>30)recent.shift()
    if(q.id){
     themed++
     if(q.slot==='think')stretch++
     if(q.hour){
      assert(q.choices.includes(q.answer[0]))
      if(!topics.has('clock')||!level)assert.equal(q.minutes,0)
      if(level===1)assert(q.choices.every(t=>+t.split(':')[1]%30===0))
     }
     topics.add(q.id)
     assert(correctTopic(q,q.pay?Array(q.answer[0]).fill(1):q.answer))
     const values=[...q.answer,...q.lines.join(' ').matchAll(/\d+/g)].map(x=>Array.isArray(x)?+x[0]:x)
     assert(values.every(x=>typeof x!=='number'||x>=0&&x<=max),JSON.stringify(q))
    }else{
     assert(q.options.includes(q.answer))
     if(q.kind===r.mix.extra&&q.visual.b<10&&q.visual.a%10+q.visual.b>10)stretch++
    }
    const missed=random()<errors
    if(missed)Object.assign(q,q.id?{input:[0],missed:true,solved:true}:{wrong:[0],asked:true})
    r.stars++
    count++
    markMixed(r,q,missed)
    if(missed&&!retry)assert(r.review.some(x=>mixKey(x.task)===key))
    if(missed&&r.review.some(x=>mixKey(x.task)===key))due.set(key,count+2)
    r=JSON.parse(JSON.stringify(r))
   }
   if(!errors){
    assert.equal(themed,5)
    assert(stretch>=1&&stretch<=2)
   }
   assert.notEqual(order.join(),previous)
   previous=order.join()
   r.review.forEach(item=>item.due=Math.max(0,item.due-10))
   assert(r.review.filter(x=>x.afterDay==null).length<=5)
  }
 }
 for(const id of ['clock','money','mirror','pattern','pay'])assert(topics.has(id),id)
}
// In Stufe 2 zählen nur neue Aufgaben, die wirklich über die 10 führen.
// Nach jedem Schritt den gespeicherten Zustand laden.
let r={recent:[],review:[],stars:0}
let fourth=false
for(let n=0;n<40;n++){
 let fresh=0
 const struggling=n>=20
 for(r.stars=0;r.stars<10;){
  const q=nextTask(r,1,0),v=q.visual
  const crossing=!!(v&&(v.a-10)*(v.total-10)<0||q.bridge||
   q.id==='double'&&q.answer[0]>10&&q.answer[0]<20)
  const before=r.mix.tenPoints??0
  if(crossing&&!r.mix.retry)fresh++
  const helped=struggling&&crossing&&!r.mix.retry
  r.stars++
  markMixed(r,q,helped)
  if(!crossing||r.mix.retry)assert.equal(r.mix.tenPoints??0,before)
  r=JSON.parse(JSON.stringify(r))
 }
 if(n<6)assert.equal(fresh,[1,1,1,2,2,3][n])
 if(n>=6&&!struggling){
  assert(fresh===3||fresh===4)
  fourth||=fresh===4
 }
 if(n>=30)assert(fresh<=1)
 r.review.forEach(item=>item.due=Math.max(0,item.due-10))
}
assert(fourth)
assert.equal(r.mix.tenPoints,0)
console.log(count+' gemischte Aufgaben auf vier Stufen geprüft')
