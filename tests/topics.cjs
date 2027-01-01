const assert=require('node:assert/strict')
const fs=require('node:fs')
const api=new Function(['lessons','topics'].map(f=>fs.readFileSync('game/'+f+'.js','utf8')).join('\n')+
 '\nreturn {skills,makeTopic,correctTopic}')()
const {skills,makeTopic,correctTopic}=api
let count=0
for(const id in skills)for(let k=0;k<900;k++){
 const q=makeTopic(id,k%3), [x,y,z]=q.answer
 const [line,next]=q.lines
 const numbers=s=>s.match(/\d+/g).map(Number)
 const sum=a=>a.reduce((x,y)=>x+y,0)
 const sign=(a,b)=>a<b?'<':a>b?'>':'='
 assert(!correctTopic(q,[]))
 if(q.choices){
  assert(q.choices.includes(x))
  assert.equal(new Set(q.choices).size,q.choices.length)
 }
 if(q.pay){
  for(let n=0;n<=21;n++)assert.equal(correctTopic(q,Array(n).fill(1)),n===x)
  assert(correctTopic(q,[...Array(Math.floor(x/2)).fill(2),...Array(x%2).fill(1)]))
 }else assert(correctTopic(q,q.answer))
 if(q.sum){
  for(let n=0;n<=q.sum;n++)assert.equal(correctTopic(q,[n,q.sum-n]),n>0&&n<q.sum)
  assert(!correctTopic(q,[1,q.sum]))
 }
 switch(id){
 case 'plus10':case 'minus10':{
  const [a,b]=numbers(line), direction=id==='plus10'?1:-1
  assert(x>0&&y>0&&b===x+y&&b<10)
  assert.equal(a+direction*x,10)
  assert.equal(10+direction*y,z)
  assert.equal(a+direction*b,z)
  break
 }
 case 'bonds':assert.equal(numbers(line)[0]+x,10);break
 case 'neighbors':assert.equal(x+1,numbers(line)[0]);assert.equal(y,x+2);break
 case 'sort':assert.deepEqual(q.answer,[...new Set(q.order)].sort((a,b)=>a-b));break
 case 'compare':case 'tensCompare':assert.equal(x,sign(...(q.dots||numbers(line))));break
 case 'table':{
  const j=q.cells.indexOf('_')
  assert.equal(x,q.cells[j%3]+q.cells[j-j%3]);break
 }
 case 'train':assert.equal(x,sum(numbers(line)));assert.equal(y,x+numbers(line)[1]);assert(y<=10);break
 case 'near':assert.equal(x,numbers(line)[2]+1);break
 case 'related':assert.equal(x,numbers(line)[2]+10);break
 case 'swap':assert.deepEqual([x,y],numbers(line).slice(0,2).reverse());break
 case 'inverse':assert.equal(numbers(next)[0]-x,numbers(next)[1]);break
 case 'small':case 'tensAdd':case 'tensSub':case 'double':{
  const [a,b]=numbers(line)
  assert.equal(x,line.includes('+')?a+b:a-b)
  assert(x>=0&&x<=(id==='small'?5:100));break
 }
 case 'half':assert.equal(x*2,numbers(line)[0]);break
 case 'parity':assert.equal(x==='gerade',Number(line)%2===0);break
 case 'sticks':assert.equal(x,10*q.sticks);break
 case 'tensLine':{
  const a=line.replace('_',x).split(/\s+/).map(Number)
  assert(a.every((v,j)=>v===a[0]+(a[1]-a[0])*j&&v>=0&&v<=100));break
 }
 case 'money':assert.equal(x,sum(q.coins));break
 case 'clock':
  for(const column of [0,1]){
   const distinct=new Set(q.choices.map(time=>time.split(':')[column]))
   assert([1,3].includes(distinct.size))
  }
  assert.deepEqual(x.split(':').map(Number),[q.hour,q.minutes]);break
 case 'chart':assert(q.pictures?q.bars[x]===Math.max(...q.bars):q.bars.includes(x));break
 case 'pattern':{
  const a=q.pattern.map(v=>v==='_'?x:v)
  assert.deepEqual(a.slice(0,a.length/2),a.slice(a.length/2));break
 }
 case 'mirror':{
  const reflected=q.mirror.map(v=>[2,1,0,5,4,3,8,7,6][v]).sort()
  assert.deepEqual(q.answer,reflected)
  assert(!correctTopic(q,reflected.slice(1)));break
 }
 }
 count++
}
console.log(count,'Aufgaben in',Object.keys(skills).length,'Übungen geprüft')
for(let n=0;n<1000;n++){
 const q=makeTopic('clock',0,true)
 assert.equal(q.minutes,0)
 assert(q.choices.every(t=>t.endsWith(':00')))
 assert.equal(new Set(q.choices).size,3)
 assert(q.choices.includes(q.answer[0]))
}
