const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const source=['lessons','puzzles'].map(f=>fs.readFileSync(__dirname+'/../game/'+f+'.js','utf8')).join('\n')
const {wallPool,gaps,wallRound,checkWall,openings,dinoOptions,duelState,rewind,makeTask,duelRound,rememberWall,allFound}=
 vm.runInNewContext(source+';({wallPool,gaps,wallRound,checkWall,openings,dinoOptions,duelState,rewind,makeTask,duelRound,rememberWall,allFound})')

// Unabhängige Aufzählung aller Mauern über die drei Grundsteine.
let cases=0,solutions=0
for(const max of [10,20]){
 const valid=[]
 for(let a=1;a<=max;a++)for(let b=1;b<=max;b++)for(let c=1;c<=max;c++){
  const l=a+b,r=b+c
  if(l+r<=max) valid.push([a,b,c,l,r,l+r])
 }
 if(max===10)assert.equal(valid.filter(x=>x[5]===10).length,16)
 for(let top=max===10?6:11;top<=max;top++){
  const found=[]
  const possible=valid.filter(row=>row[5]===top)
  if(top===6)assert.equal(possible.length,4)
  for(const values of possible){
   assert(!allFound(found,top))
   assert(rememberWall(found,{values}))
   assert(!rememberWall(found,{values:values.slice()}))
  }
  assert.equal(possible.length,found.length)
  assert(allFound(found,top))
 }
 const pool=wallPool(max)
 const expected=valid.filter(row=>row[5]>=(max===10?6:11))
 assert.deepEqual(JSON.parse(JSON.stringify(pool)),expected)
 for(const masks of gaps)for(const mask of masks){
  const tested=new Set()
  for(const row of pool){
   const fixed=row.map((n,i)=>mask.includes(i)?null:n)
   if(tested.has(fixed.join()))continue
   tested.add(fixed.join()); cases++
   let count=0
   for(const values of valid){
    const fits=fixed.every((n,i)=>n===null||values[i]===n)
    assert.equal(checkWall({fixed,values},max).solved,fits)
    if(fits){count++;solutions++}
   }
   assert(count>0)
   if(mask.length<5) assert.equal(count,1)
   for(const i of mask){
    for(const n of [null,0,-1,1.5,row[i]+1,max+1]){
     const values=row.slice(); values[i]=n
     assert(!checkWall({fixed,values},max).solved)
    }
   }
  }
 }
 for(let s=0;s<4;s++)for(let trial=0;trial<20;trial++){
  const round=wallRound(max,s)
  const tops=round.walls.map(w=>valid.find(row=>w.fixed.every((n,i)=>n===null||n===row[i]))[5])
  assert.equal(new Set(tops).size,3)
 }
}
console.log(cases,'Mauerfälle,',solutions,'passende Lösungen geprüft')

// Vollständiger Spielbaum. Das Kind muss bei jedem möglichen Dino-Zug gewinnen können.
let starts=0
for(const strength of [0,1,2])for(const dinoFirst of [true,false]){
 const totals=strength===2?[9,10,11,12,13,14,15]:openings(dinoFirst)
 for(const total of totals){
  const d={total,strength,dinoFirst,moves:[]}
  function canWin(n,isDino){
   const state=duelState(d)
   assert.equal(state.left,n);assert.equal(state.dinoTurn,isDino)
   if(!n){
    assert.equal(state.winner,isDino?'child':'dino')
    return isDino
   }
   const legal=n===1?[1]:[1,2]
   const moves=isDino?dinoOptions(n,strength):legal
   assert(moves.length)
   const wins=moves.map(k=>{
    assert(legal.includes(k))
    d.moves.push(k)
    const result=canWin(n-k,!isDino)
    if(!isDino){
     const copy={...d,moves:d.moves.slice()}
     if(n>k)copy.moves.push(1)
     assert(rewind(copy));assert.deepEqual(copy.moves,d.moves.slice(0,-1))
    }
    d.moves.pop()
    return result
   })
   return isDino?wins.every(Boolean):wins.some(Boolean)
  }
  const shouldWin=strength<2||dinoFirst===(total%3===0)
  assert.equal(canWin(total,dinoFirst),shouldWin)
  if(shouldWin)starts++
 }
}
console.log(starts,'Startvarianten mit sicherem Gewinnweg')
for(let n=1;n<=15;n++){
 const legal=n===1?[1]:[1,2]
 const best=legal.filter(k=>(n-k)%3===0)
 assert.deepEqual([...dinoOptions(n,2)],best.length?best:legal)
}
// Neue Meister-Partien zeigen die Eier vor der Startwahl. Auch nach einer
// Wiederholung derselben Gewinnseite darf kein Wechsel erzwungen werden.
let previous,previousSide
const bySide=[[0,0],[0,0]]
const counts=Array(7).fill(0)
for(let i=0;i<50000;i++){
 const d=duelRound(2,false,previous)
 assert.equal(d.dinoFirst,null)
 assert.equal(duelState(d).dinoTurn,null)
 assert(d.total>=9&&d.total<=15&&d.total!==previous)
 const side=Number(d.total%3===0)
 counts[d.total-9]++
 if(i)bySide[previousSide][side]++
 previous=d.total
 previousSide=side
}
assert(counts.every(count=>count>0))
for(const row of bySide)assert(Math.abs(row[0]/(row[0]+row[1])-0.5)<0.02)
console.log('Meister, Übergänge nach Gewinnseite',bySide)
let middle=0,all=0
for(let level=0;level<4;level++)for(const kind of [1,2,3,5,6,7]){
 let hits=0
 for(let i=0;i<4000;i++){
  const q=makeTask(level,kind,i%10)
  assert.equal(new Set(q.options).size,3)
  assert(q.options.includes(q.answer))
  if(q.options.sort((a,b)=>a-b)[1]===q.answer)hits++
 }
 assert(hits<1800)
 middle+=hits;all+=4000
}
console.log('Mittlerer Wert', (100*middle/all).toFixed(2)+' % bei',all,'Aufgaben')
