// Von unten links nach oben: a, b, c, a+b, b+c, Spitze.
const triangles=[[0,1,3],[1,2,4],[3,4,5]]
const gaps=[
 [[5],[3,5],[3,4,5]],
 [[1],[0,4],[2,3,5]],
 [[1,3,4],[1,3,4],[1,3,4]],
 [[0,1,2,3,4],[0,1,2,3,4],[0,1,2,3,4]]
]
function wallPool(max){
 const rows=[]
 for(let a=1;a<max;a++){
  for(let b=1;a+2*b<max;b++){
   for(let c=1;a+2*b+c<=max;c++){
    const top=a+2*b+c
    if(top>=(max===10?6:11)) rows.push([a,b,c,a+b,b+c,top])
   }
  }
 }
 return rows
}
function newWall(max,stage,index,usedTops){
 // Jede Aufgabe entsteht aus einer gültigen Mauer. Nur die Vorgaben bleiben.
 const rows=wallPool(max).filter(row=>!usedTops.includes(row[5]))
 const top=stage===3 && index===0 ? max : pick([...new Set(rows.map(r=>r[5]))])
 usedTops.push(top)
 const complete=pick(rows.filter(r=>r[5]===top))
 const fixed=complete.map((n,i)=>gaps[stage][index].includes(i)?null:n)
 return {fixed,values:fixed.slice(),active:fixed.indexOf(null)}
}
function checkWall(w,max){
 const valid=w.values.length===6 && w.values.every((v,i)=>
  Number.isInteger(v)&&v>=1&&v<=max&&(w.fixed[i]===null||w.fixed[i]===v))
 if(!valid)return {solved:false,errors:[]}
 const errors=triangles.filter(([a,b,c])=>w.values[a]+w.values[b]!==w.values[c])
 return {solved:!errors.length,errors}
}
function wallRound(max,stage){
 const usedTops=[]
 const walls=[0,1,2].map(i=>newWall(max,stage,i,usedTops))
 return {max,stage,walls,index:0}
}

// Die untere Reihe bestimmt die ganze Mauer. Links und rechts zählen getrennt.
function rememberWall(found,w){
 const base=w.values.slice(0,3)
 if(found.some(row=>row.every((value,i)=>value===base[i])))return false
 found.push(base)
 return true
}
function allFound(found,top){
 return found.length===wallPool(top<=10?10:20).filter(row=>row[5]===top).length
}

// Bei Locker und Schlau richtet sich die Eierzahl nach dem gewählten Start.

function openings(dinoFirst){
 return dinoFirst?[9,12,15]:[10,11,13,14]
}
function duelRound(strength,dinoFirst,previous){
 if(strength===2){
  // Beide Gewinnseiten gleich häufig, ohne eine feste Abfolge.
  const numbers=openings(Math.random()<0.5).filter(n=>n!==previous)
  return {strength,dinoFirst:null,total:pick(numbers),moves:[]}
 }
 const pool=openings(dinoFirst)
 const total=previous==null?pool[0]:pick(pool.filter(n=>n!==previous))
 return {strength,dinoFirst,total,moves:[]}
}
function dinoOptions(left,strength){
 if(left===1)return [1]
 if(strength===0 || (strength===1 && left>6))return [1,2]
 return left%3?[left%3]:[1,2]
}
function duelState(d){
 const left=d.total-d.moves.reduce((sum,n)=>sum+n,0)
 if(d.dinoFirst===null)return {left,dinoTurn:null,winner:null}
 const dinoTurn=d.dinoFirst!==(d.moves.length%2===1)
 return {left,dinoTurn,winner:left?null:(dinoTurn?'child':'dino')}
}
function rewind(d){
 // Den letzten eigenen Zug und gegebenenfalls die Antwort zurücknehmen.
 const count=duelState(d).dinoTurn?1:2
 if(d.moves.length<count)return false
 d.moves.splice(-count)
 return true
}
