// Die Aufgabendaten lassen sich speichern, damit das Kind später weiterspielen kann.
const limits = [10,20,50,100]
const titles = ['Gemischt','Plus','Minus','Lücken füllen','Vergleichen','Zahlenfolgen','Sachaufgaben','Zahlen bauen']
const rand = n => Math.floor(Math.random()*n)
const from = (low,high) => low+rand(high-low+1)
const pick = arr => arr[rand(arr.length)]
const tens = n => Math.floor(n/10)
function shuffle(values){
 for(let i=values.length-1;i>0;i--){
  const j=rand(i+1)
  ;[values[i],values[j]]=[values[j],values[i]]
 }
 return values
}

function choicesFor(answer,max,step=1){
 // Zuerst eine mögliche Rangposition wählen, dann passende Nachbarzahlen.
 const ranks=[0,1,2].filter(r=>answer>=r && max-answer>=2-r)
 const rank=pick(ranks)
 const answers=[answer]
 for(const sign of [-1,1]){
  const count=sign===-1?rank:2-rank
  const offsets=[...new Set([step,1,2*step,2,3,10])]
  const valid=offsets.map(d=>answer+sign*d).filter(n=>n>=0&&n<=max)
  answers.push(...shuffle(valid.slice(0,3)).slice(0,count))
 }
 return shuffle(answers)
}

// Bei größeren Zahlen nur ganze Zehner verändern oder eine einstellige Zahl addieren.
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
 if(b%10===0) return (minus?'Ziehe '+b/10+' Zehner ab.':'Zähle '+b/10+' Zehner dazu.')+' Die Einer bleiben gleich.'
 if(!minus && a%10+b>10){
  const toTen=10-a%10
  return 'Rechne erst '+a+' plus '+toTen+'. So kommst du auf '+(a+toTen)+'. Zähle noch '+(b-toTen)+' dazu.'
 }
 if(minus && a>10 && a-b<10) return 'Ziehe erst '+(a-10)+' ab. Jetzt bist du bei 10. Ziehe noch '+(b-a+10)+' ab.'
 return 'Starte bei '+a+'. Zähle '+b+(b===1?' Schritt':' Schritte')+(minus?' zurück.':' weiter.')
}

const stories=[
 ['Mia','Muschel','Muscheln'], ['Ben','Murmel','Murmeln'],
 ['Sam','Karte','Karten'], ['Lily','Perle','Perlen']
]
function storyText(v,previous){
 // Bei älteren Spielständen lässt sich die Geschichte am Namen erkennen.
 const [name,one,many]=stories.find(([person])=>previous?.startsWith(person+' '))||pick(stories)
 const amount=n=>n===1?'eine '+one:n+' '+many
 const start=name+' hat '+amount(v.a)+'. '
 return start+(v.minus
  ? name+' verschenkt '+amount(v.b)+'. Wie viele bleiben übrig?'
  : name+' findet noch '+amount(v.b)+'. Wie viele hat '+name+' jetzt?')
}

function describeTask(q,level){
 const v=q.visual
 q.prompt='Tippe auf die richtige Zahl'
 if(v.type==='pair'){
  const [a,b]=v.pair
  q.text=q.answer===Math.max(a,b)?'Welche Zahl ist größer?':'Welche Zahl ist kleiner?'
  q.hint=level===0?'Zähle die Punkte auf jeder Seite. Mehr Punkte bedeuten eine größere Zahl.':
    tens(a)===tens(b)?'Beide Zahlen haben gleich viele Zehner. Vergleiche die Einer.':'Vergleiche zuerst die Zehner. Die Zahl mit mehr Zehnern ist größer.'
 }else if(v.type==='line'){
  const next=v.row[1]==='?'?q.answer:v.row[1]
  const step=next-v.row[0]
  q.text='Welche Zahl fehlt?'
  q.hint='Starte bei '+v.row[0]+'. Zähle in '+(Math.abs(step)===1?'Einerschritten':'Zehnerschritten')+(step<0?' rückwärts.':' vorwärts.')
 }else if(v.type==='blocks'){
  q.text=level===0?'Wie viele Punkte siehst du?':'Welche Zahl siehst du?'
  q.hint=level===0?'In eine Reihe passen 5 Punkte. Zähle die blauen Punkte.':'Jede Stange zählt 10. Zähle erst die Zehner, dann die einzelnen Würfel.'
 }else{
  const {a,b,minus,gap,story,total}=v
  q.text=story?storyText(v,q.text):gap?a+' + ? = '+total:a+(minus?' − ':' + ')+b+' = ?'
  q.hint=gap?'Starte bei '+a+'. Wie viel fehlt noch bis '+total+'?':strategy(a,b,minus)
  if(level===0 && !gap) q.hint=minus?'Die durchgestrichenen Äpfel sind weg. Tippe auf jeden Apfel, der übrig ist.':'Tippe auf alle Äpfel und zähle sie zusammen.'
  if(gap)q.prompt='Welche Zahl fehlt?'
 }
 return q
}

function makeTask(level,kind,index,first=false){
 const max=limits[level], low=level===0?1:limits[level-1]+1
 let answer,visual,options
 if(kind===4){
  const a=from(low,max)
  const b=from(Math.max(0,a-9),a-1)
  const pair=shuffle([a,b])
  answer=rand(2)?a:b
  options=pair
  visual={type:'pair',pair}
 }else if(kind===5){
  const step=level<2?1:pick([1,10])
  const back=rand(2)
  const end=from(Math.max(low,step*3),max)
  const row=Array.from({length:4},(_,i)=>end-step*(back?i:3-i))
  const gap=index%2?from(1,2):3
  answer=row[gap]
  row[gap]='?'
  visual={type:'line',row}
  options=choicesFor(answer,max,step)
 }else if(kind===7){
  answer=from(level===0?2:low,Math.min(max,99))
  visual={type:'blocks',amount:answer}
  options=choicesFor(answer,max,10)
 }else{
  const minus=kind===2 || (kind===6 && index%2===1)
  const [a,b]=first?[3,2]:fact(level,minus,index)
  const total=minus?a-b:a+b
  const gap=kind===3, story=kind===6
  answer=gap?b:total
  visual={type:level===0&&!gap?'apples':level<2?'frames':'jump',a,b,minus,gap,total,story}
  options=choicesFor(answer,max,b%10===0?10:1)
 }
 return describeTask({kind,answer,visual,options},level)
}

function nextTask(round,level,activity,first){
 if(activity===0)return nextMixed(round,level,first)
 const index=round.stars
 const review=round.review.findIndex(item=>item.due<=index)
 if(review>=0){
  const task=round.review.splice(review,1)[0].task
  if(task.kind!==4) task.options=shuffle(task.options.slice())
  return task
 }
 const kind=activity
 let task
 for(let tries=0;tries<20;tries++){
  task=makeTask(level,kind,index,first)
  if(!round.recent.includes(JSON.stringify([task.text,task.visual])))break
 }
 round.recent.push(JSON.stringify([task.text,task.visual]))
 round.recent=round.recent.slice(-4)
 return task
}

// Nach einem Tipp bleibt der Lösungsweg sichtbar.
function explain(q){
 const v=q.visual, n=q.answer
 if(v.type==='pair'){
  return Math.max(...v.pair)+' ist größer als '+Math.min(...v.pair)+'.'
 }
 if(v.type==='line'){
  return v.row.map(x=>x==='?'?n:x).join(', ')+'.'
 }
 if(v.type==='blocks'){
  if(n<10)return n>5?'5 + '+(n-5)+' = '+n+'.':n+' Punkte in der ersten Reihe.'
  return tens(n)+' Zehner und '+n%10+' Einer ergeben '+n+'.'
 }
 const {a,b,minus,total}=v
 if(!minus && a%10+b>10 && b<10 && a%10){
  const first=10-a%10
  return a+' + '+first+' = '+(a+first)+'. Danach '+(a+first)+' + '+(b-first)+' = '+total+'.'
 }
 if(minus && a>10 && total<10){
  return a+' − '+(a-10)+' = 10. Danach 10 − '+(10-total)+' = '+total+'.'
 }
 if(b%10===0){
  return tens(a)+' Zehner '+(minus?'minus ':'plus ')+tens(b)+' Zehner ergeben '+tens(total)+' Zehner. Die Einer bleiben gleich.'
 }
 return a+(minus?' − ':' + ')+b+' = '+total+'.'
}
