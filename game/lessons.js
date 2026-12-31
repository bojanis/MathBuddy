// Each question is plain data so an unfinished round can be resumed exactly.
const limits = [10,20,50,100]
const titles = ['Mixed practice','Addition','Subtraction','Missing number','Compare','Number hops','Story problems','Build numbers']
const rand = n => Math.floor(Math.random()*n)
const from = (low,high) => low+rand(high-low+1)
const pick = arr => arr[rand(arr.length)]
const tens = n => Math.floor(n/10)
const plural = (n,word) => n+' '+word+(n===1?'':'s')
function shuffle(values){
 for(let i=values.length-1;i>0;i--){
  const j=rand(i+1)
  ;[values[i],values[j]]=[values[j],values[i]]
 }
 return values
}

function choicesFor(answer,max,step=1){
 const answers = new Set([answer])
 for(const n of shuffle([answer-step,answer+step,answer-1,answer+1,answer-2*step,answer+2*step])){
  if(n>=0 && n<=max) answers.add(n)
 }
 return shuffle([...answers].slice(0,3))
}

// Keep larger numbers accessible by changing whole tens or adding a single digit.
function fact(level,minus,index){
 const max=limits[level]
 if(level===0){
  const total=from(3,10)
  const part=from(1,total-(minus?0:1))
  return [minus?total:total-part,part]
 }
 if(level===1){
  const total=from(11,20)
  const part=index%3===0 && total<=17 ? from(total-9,9) : from(1,9)
  return [minus?total:total-part,part]
 }
 const lower=limits[level-1]+1
 if(minus){
  if(index%3===1){
   const t=from(Math.ceil(lower/10),Math.min(9,max/10))
   return [10*t,10*from(1,t-1)]
  }
  return [from(lower,max),10]
 }
 const b=index%2?from(1,9):10*from(1,level===2?2:4)
 return [from(Math.max(10,lower-b),max-b),b]
}

function strategy(a,b,minus){
 if(b%10===0) return (minus?'Take away ':'Add ')+plural(b/10,'ten')+'. Keep the ones the same.'
 if(!minus && a%10+b>10){
  const toTen=10-a%10
  return 'Add '+toTen+' to reach '+(a+toTen)+'. Then add '+(b-toTen)+'.'
 }
 if(minus && a>10 && a-b<10) return 'Take away '+(a-10)+' to reach 10. Then take away '+(b-a+10)+'.'
 return 'Start at '+a+'. Count '+(minus?'back ':'on ')+plural(b,'step')+'.'
}

function makeTask(level,kind,index,first=false){
 const max=limits[level], low=level===0?1:limits[level-1]+1
 let answer, text, hint, visual, options, prompt='Pick the answer'
 if(kind===4){
  const a=from(low,max)
  const b=from(Math.max(0,a-9),a-1)
  const pair=shuffle([a,b])
  const bigger=rand(2)
  answer=bigger?a:b
  options=pair
  text=bigger?'Which is greater?':'Which is smaller?'
  visual={type:'pair',pair}
  hint=level===0?'Count each group. Greater means more. Smaller means fewer.':
    tens(a)===tens(b)?'The tens match. Compare the ones.':'Look at the tens first. More tens means a greater number.'
 }else if(kind===5){
  const step=level<2?1:pick([1,10])
  const back=rand(2)
  const end=from(Math.max(low,step*3),max)
  const row=Array.from({length:4},(_,i)=>end-step*(back?i:3-i))
  const gap=index%2?from(1,2):3
  answer=row[gap]
  row[gap]='?'
  text='Find the missing number'
  visual={type:'line',row}
  hint='Count '+(back?'back':'forward')+' by '+(step===1?'ones':'tens')+' from '+row[0]+'.'
  options=choicesFor(answer,max,step)
 }else if(kind===7){
  answer=from(level===0?2:low,Math.min(max,99))
  text=level===0?'How many dots?':'What number is this?'
  visual={type:'blocks',amount:answer}
  hint=level===0?'A full row has 5 dots. Count the blue dots.':'Each long bar is 10. Count the bars by tens, then add the single blocks.'
  options=choicesFor(answer,max,10)
 }else{
  const minus=kind===2 || (kind===6 && index%2===1)
  const [a,b]=first?[3,2]:fact(level,minus,index)
  const total=minus?a-b:a+b
  const gap=kind===3, story=kind===6
  answer=gap?b:total
  const op=minus?'−':'+'
  text=gap?a+' + ? = '+total:a+' '+op+' '+b+' = ?'
  if(story){
   const [person,item]=pick([['Mia','shell'],['Ben','marble'],['Sam','sticker'],['Lily','bead']])
   text=person+' has '+plural(a,item)+'. '+person+(minus?' gives away ':' finds ')+b+(minus?'. How many are left?':' more. How many now?')
  }
  hint=gap?'Start at '+a+'. How much more do you need to reach '+total+'?':strategy(a,b,minus)
  if(level===0 && !gap) hint=minus?'Crossed-out apples are gone. Tap each apple that is left.':'Tap all the apples to count them together.'
  visual={type:level===0&&!gap?'apples':level<2?'frames':'jump',a,b,minus,gap,total,story}
  if(gap)prompt='What goes in the box?'
  options=first?[4,5,6]:choicesFor(answer,max,b%10===0?10:1)
 }
 return {kind,answer,text,hint,visual,options,prompt}
}

function nextTask(round,level,activity,first){
 const index=round.stars
 const review=round.review.findIndex(item=>item.due<=index)
 if(review>=0){
  const task=round.review.splice(review,1)[0].task
  if(task.kind!==4) task.options=shuffle(task.options.slice())
  return task
 }
 const kind=activity||[1,2,7,3,5,4,6,2,1,6][index]
 let task
 for(let tries=0;tries<20;tries++){
  task=makeTask(level,kind,index,first)
  if(!round.recent.includes(JSON.stringify([task.text,task.visual])))break
 }
 round.recent.push(JSON.stringify([task.text,task.visual]))
 round.recent=round.recent.slice(-4)
 return task
}

// A worked example stays on screen after a child needed support.
function explain(q){
 const v=q.visual, n=q.answer
 if(v.type==='pair'){
  return Math.max(...v.pair)+' is greater than '+Math.min(...v.pair)+'.'
 }
 if(v.type==='line'){
  return v.row.map(x=>x==='?'?n:x).join(', ')+'.'
 }
 if(v.type==='blocks'){
  if(n<10)return n>5?'5 + '+(n-5)+' = '+n+'.':plural(n,'dot')+' in the first row.'
  return plural(tens(n),'ten')+' and '+plural(n%10,'one')+' make '+n+'.'
 }
 const {a,b,minus,total}=v
 if(!minus && a%10+b>10 && b<10 && a%10){
  const first=10-a%10
  return a+' + '+first+' = '+(a+first)+'. Then '+(a+first)+' + '+(b-first)+' = '+total+'.'
 }
 if(minus && a>10 && total<10){
  return a+' − '+(a-10)+' = 10. Then 10 − '+(10-total)+' = '+total+'.'
 }
 if(b%10===0){
  return plural(tens(a),'ten')+(minus?' minus ':' plus ')+plural(tens(b),'ten')+' gives '+plural(tens(total),'ten')+'. Keep '+plural(total%10,'one')+'.'
 }
 return a+(minus?' − ':' + ')+b+' = '+total+'.'
}
