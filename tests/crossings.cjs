// Ausführen im Projektordner mit node tests/crossings.cjs.
// Je zwei Runden an 14 lokalen Kalendertagen. Fester Startwert je Profil.
const fs=require('node:fs'),assert=require('node:assert/strict')
const rules=['lessons','topics','mixed'].map(n=>fs.readFileSync(__dirname+'/../game/'+n+'.js','utf8')).join('\n')
let seed,day
const math=Object.create(Math)
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
class Calendar extends Date{constructor(){super(2027,0,day,14)}}
const game=Function('Math','Date',rules+';return {nextTask,markMixed,mixKey,crossesTen,mixType,smallStep,canReview,makeTopic,describeTask,choicesFor,tenRound,freshTenAllowed}')(math,Calendar)
const {nextTask,markMixed,mixKey,crossesTen,mixType}=game
const blank=()=>({stars:0,total:0,recent:[],review:[]})
function answer(r,q,miss,tip=false){
 if(miss)Object.assign(q,q.id?{missed:true}:{wrong:[-1]})
 if(tip)q[q.id?'hint':'asked']=true
 r.stars++
 r.total++
 markMixed(r,q,miss||tip)
 if(r.stars===10){
  r.review.forEach(item=>item.due=Math.max(0,item.due-10))
  r.stars=0
 }
}
// Unabhängige Auswertung der angezeigten Rechnungen.
function fact(q){
 let a,b,minus
 if(q.id){
  if(!['plus10','minus10','double'].includes(q.id))return
  ;[a,b]=q.lines[0].match(/\d+/g).map(Number)
  minus=q.lines[0].includes('−')
 }else ({a,b,minus}=q.visual)
 if(minus&&a>10&&a-b<10)return a+'-'+b
 if(!minus&&a<10&&b<10&&a+b>10)return [a,b].sort().join('+')
}
const profiles=200,rounds=28
for(const rate of [0,.25,.5,.75,1]){
 let total=0,misses=0,twice=0,within=0,returned=0,repeatedRounds=0,max=0,late=0,distinct=0
 const dist={}
 for(let user=0;user<profiles;user++){
  seed=755+user
  const r=blank(),last=new Map(),rest=new Map()
  let prev
  for(let n=0;n<rounds;n++){
   day=1+Math.floor(n/2)
   let crosses=0,topics=0,recovered=0,repeated=false
   for(let j=0;j<10;j++){
    const q=nextTask(r,1,0),m=r.mix,key=fact(q)
    assert.notEqual(mixType(q),prev)
    prev=mixType(q)
    assert.equal(!!key,crossesTen(q))
    if(q.id)topics++
    if(!key){
     answer(r,q,false)
     continue
    }
    crosses++
    total++
    if(rest.has(key)){
     const prior=rest.get(key)
     assert(n>=prior.n+4&&day>prior.day)
     assert(m.retry&&m.ten.rested)
     recovered++
     returned++
     rest.delete(key)
    }
    if(last.get(key)===n){twice++;repeated=true}
    if(n-last.get(key)<=3)within++
    last.set(key,n)
    const miss=math.random()<rate
    if(miss)misses++
    const before=m.tenPoints??0
    answer(r,q,miss)
    if(m.retry)assert.equal(m.tenPoints??0,before)
    if(miss){
     const item=r.review.find(x=>fact(x.task)===key)
     assert(item)
     if(item.afterDay!=null)rest.set(key,{n,day})
    }
   }
   if(repeated)repeatedRounds++
   assert.equal(topics,5)
   assert(recovered<=1)
   assert.equal(crosses,r.mix.ten.used)
   assert(crosses<=4)
   if(rate===1)assert(crosses>=1&&crosses<=2)
   if(!rate&&n>=6)assert(crosses>=3&&crosses<=4)
   max=Math.max(max,crosses)
   if(n>=6)late+=crosses
   dist[crosses]=(dist[crosses]||0)+1
  }
  distinct+=last.size
 }
 const avg=(amount,count)=>+(amount/count).toFixed(3)
 console.log({rate,actual:avg(misses,total),perRound:avg(total,profiles*rounds),max,dist,
  afterSix:avg(late,profiles*(rounds-6)),sameRound:avg(twice,total),recent:avg(within,total),
  repeatedRounds:avg(repeatedRounds,profiles*rounds),different:avg(distinct,profiles),returned})
}

// Gezielte Randfälle mit Tageswechsel, gespeichertem Stand und Tipps.
const {smallStep,canReview,makeTopic,describeTask,choicesFor,tenRound,freshTenAllowed}=game
function sum(a,b,minus=false){
 const total=minus?a-b:a+b
 return describeTask({kind:minus?2:1,visual:{type:'frames',a,b,total,minus},
  answer:total,options:choicesFor(total,20)},1)
}
function state(){
 const mix={seen:{},results:[],used:[],types:[],slots:[1,2,3,'key','think',6,'key','pick','pick',4],
  tenPoints:4,crossings:[1,2],retry:false}
 mix.ten=tenRound(mix)
 return {...blank(),mix}
}
day=31
for(const q of [sum(8,5),sum(14,6,true),makeTopic('double',1),makeTopic('plus10',1),makeTopic('minus10',1)]){
 if(!fact(q))continue
 const r=state()
 answer(r,q,false,true)
 assert.equal(r.mix.tenPoints,4)
 assert.equal(r.review.length,1)
 assert.equal(r.review[0].task.tenMiss,false)
 assert.equal(r.review[0].afterDay,undefined)
 r.mix.retry=true
 answer(r,r.review.shift().task,false,true)
 assert.equal(r.review.length,0)
 assert.equal(r.mix.tenPoints,4)
}
for(const [q,steps] of [[sum(8,5),[[8,2,10],[10,3,13]]],[sum(14,6,true),[[14,4,10],[10,2,8]]]]){
 day=31
 let r=state()
 answer(r,q,true,true)
 assert.equal(r.mix.tenPoints,2)
 assert.equal(r.review[0].afterDay,undefined)
 assert.equal(r.review[0].due,3)
 r.mix.retry=true
 answer(r,r.review.shift().task,true)
 r=JSON.parse(JSON.stringify(r))
 const item=r.review[0],m=r.mix
 assert.equal(item.afterRound,5)
 assert.equal(item.afterDay,20270131)
 item.due=0
 r.stars=0
 m.last=4
 m.retry=false
 m.crossings=[3]
 for(let n=2;n<=4;n++){
  m.ten=tenRound(m)
  day=32
  assert(!canReview(r,item))
  assert(!freshTenAllowed(r,q))
  assert(!smallStep(r,'key'))
  if(n<=3){
   const part=smallStep(r,4)
   const {a,b,total,minus}=part.visual
   assert.deepEqual([a,b,total],steps[n-2])
   assert.equal(minus,q.visual.minus)
   assert(part.options.includes(total)&&!crossesTen(part))
   assert(!smallStep(r,6))
  }
 }
 m.ten=tenRound(m)
 day=31
 assert(!canReview(r,item))
 day=32
 assert(canReview(r,item))
 r.stars=1
 const again=nextTask(r,1,0)
 assert.equal(fact(again),fact(q))
 answer(r,again,true)
 assert.equal(r.review[0].afterRound,9) // Keine längere Pause beim dritten Fehler.
}
// Offene Wiederholungen aus der Vorgängerversion bleiben bis zum freien Platz erhalten.
day=1
{
 const r=state()
 const double={...makeTopic('double',1),lines:['6 + 6 = _'],answer:[12]}
 const bridge=makeTopic('minus10',1)
 r.review=[double,bridge,sum(8,5)].map(task=>({due:0,task}))
 const m=r.mix
 m.ten.used=2
 m.crossings=[1,2]
 assert(r.review.every(item=>!canReview(r,item)))
 assert(!freshTenAllowed(r,sum(5,8)))
 assert(!freshTenAllowed(r,sum(7,6)))
 const first=nextTask(r,1,0)
 assert.equal(first.id,'double')
 answer(r,first,true)
 assert.equal(r.review.at(-1).afterDay,20270101)
 assert.equal(m.tenPoints,4)
 assert.equal(r.review.length,3)
}
console.log('Pausen, Tageswechsel, Hilfen, Rechenschritte und alte Wartelisten geprüft')

// Auch ein plötzlicher Wechsel nach vielen mühelosen Runden darf die
// folgenden Runden nicht mit Wiederholungen füllen.
for(let i=0;i<100;i++){
 seed=34+i
 const r=blank()
 for(let n=0;n<18;n++){
  day=1+Math.floor(n/2)
  let c=0
  for(let j=0;j<10;j++){
   const q=nextTask(r,1,0)
   if(fact(q))c++
   answer(r,q,n>=10&&!!fact(q))
  }
  if(n>=10)assert(c<=2)
 }
}
