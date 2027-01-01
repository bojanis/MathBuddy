// Gemischt plant nur die Reihenfolge. Die nächste Aufgabe entsteht erst nach
// der Antwort, damit eine fällige Wiederholung ihren Platz einnehmen kann.
function mixType(q){
 // Gleiche Inhalte auch bei unterschiedlichen Eingabearten nicht direkt koppeln.
 return ({compare:4,tensCompare:4,tensLine:5,count:7,sticks:7,bonds:3,
  plus10:1,minus10:2,tensAdd:1,tensSub:2})[q.id]??q.id??q.kind
}
function mixSkill(q){
 return q.id==='chart'&&q.pictures?'chartPick':q.id??q.kind
}
function mixControl(q){
 if(!q.id)return 'tap'
 if(q.choices)return 'pick'
 if(q.mirror||q.pay||q.order)return 'build'
 return 'key'
}
function mixKey(q){
 if(!q.id){
  const v=q.visual
  if(v.type==='pair')return JSON.stringify([4,...v.pair.slice().sort(),q.answer])
  if(v.type==='line')return JSON.stringify([5,v.row])
  if(v.type==='blocks')return JSON.stringify([7,v.amount])
  // Figuren, Antwortreihenfolge und Bilder machen aus einer Rechnung keine neue.
  return JSON.stringify([v.gap?3:v.minus?2:1,v.a,v.b])
 }
 if(q.hour)return 'Uhr '+q.answer[0]
 if(q.id==='tensLine')return JSON.stringify([5,q.lines[0].split(/\s+/).map(v=>v==='_'?'?':+v)])
 if(q.id==='double')return JSON.stringify([1,q.answer[0]/2,q.answer[0]/2])
 if(q.bridge||q.id==='tensAdd'||q.id==='tensSub')return JSON.stringify([mixType(q),...q.lines[0].match(/\d+/g).map(Number)])
 if(q.id==='bonds')return JSON.stringify([3,10-q.answer[0],q.answer[0]])
 if(q.sticks||q.id==='count')return JSON.stringify([7,q.answer[0]])
 const art=q.mirror?.slice().sort()??q.order?.slice().sort()??q.coins?.slice().sort()??
  q.cells??q.bars??q.pattern??q.dots??q.place
 return JSON.stringify([q.id,q.lines,q.prompt,art,q.unit])
}
function mixedState(r){
 if(!r.mix){
  // Frühere Runden enthalten die letzten vier Aufgaben als [Text, Bild].
  r.recent=r.recent.map(item=>{
   const [text,visual]=JSON.parse(item)
   const answer=visual.pair?(text.includes('größer')?Math.max(...visual.pair):Math.min(...visual.pair)):undefined
   return mixKey({visual,answer})
  })
  r.mix={seen:{},results:[],used:[]}
 }
 return r.mix
}
function mixedPlan(m,level,first){
 // Zwei kleine Themenblöcke halten die Wechsel der Bedienung überschaubar.
 const basics=shuffle([1,2,...shuffle([3,4,5,6,7]).slice(0,3)])
 // Ab drei Übergängen braucht es neben Plus und Minus eine Lücke oder Geschichte.
 if(level===1&&m.tenPoints>=6&&!basics.includes(3)&&!basics.includes(6)){
  basics[basics.findIndex(k=>k>2)]=pick([3,6])
 }
 const allowed=basics.filter(k=>k!==m.last&&k!==m.opener)
 const opener=first?1:pick(allowed)
 basics.splice(basics.indexOf(opener),1)
 basics.unshift(opener)
 const [a,b]=shuffle([['pick','pick'],['key','key']])
 const keys=a[0]==='key'?a:b
 keys.splice(pick([0,2]),0,'think')
 const cut=from(1,3),end=from(cut+1,5)
 const slots=[...basics.slice(0,cut),...a,...basics.slice(cut,end),...b,...basics.slice(end)]
 if(level===1){
  // Erst Plus und Minus, später auch Lücken und Geschichten. Die bereits
  // ausgelosten fünf Stufenaufgaben und fünf Themen bleiben erhalten.
  const sums=shuffle([1,2])
  if(sums[0]===opener)sums.reverse()
  const others=basics.filter(k=>k===3||k===6)
  const target=1+Math.floor((m.tenPoints??0)/3)
  m.crossings=[...sums,...others].slice(0,target)
  m.extra=null
 }else{
  m.extra=level>1&&opener!==1&&m.results.filter(Boolean).length>=6?1:null
 }
 return slots
}
function mixedPools(level,slot){
 if(slot==='pick')return ['clock','pattern','compare','chart','shape','position','parity',...(level>=2?['tensCompare']:[])]
 if(slot==='key')return level===0?['money','count','bonds','near','double','half','chart']:
  level===1?['money','count','related','double','half','chart']:
  ['money','sticks','tensLine','tensAdd','tensSub','chart','related']
 return ['mirror','pay','split','table','train','sort',...(level?['plus10','minus10']:[])]
}
function mixedTopic(id,level,slot,seen){
 let variant=level===0?0:level===1?1:2
 if(id==='chart')variant=slot==='pick'?1:0
 if(id==='count')variant=level?2:1
 if(id==='money')variant=level>=2?1:level?pick([0,2]):0
 if(id==='split')variant=level?2:0
 if(id==='related')variant=rand(2)
 if(id==='clock')variant=0
 const q=makeTopic(id,variant,id==='clock'&&(!seen||!level))
 const max=limits[level]
 if(q.hour){
  if(!level&&q.choices.some(t=>Number(t.split(':')[0])>10))return
  // In Stufe 2 bleiben auch die Ablenkungen bei vollen und halben Stunden.
  if(level===1){
   if(q.minutes%30)return
   if(q.choices.some(t=>Number(t.split(':')[1])%30))q.choices=clockOptions(q.hour,q.minutes,null,true)
  }
 }
 if((q.coins&&q.answer[0]>max)||q.pairs>max||q.sticks*10>max)return
 if(id.startsWith('tens')&&[...q.lines[0].match(/\d+/g).map(Number),...q.answer].some(x=>x>max))return
 return q
}
function mixedArithmetic(level,kind,first,stretch){
 const q=makeTask(level,kind,rand(10),first&&kind===1)
 const v=q.visual
 if(!level||v.a==null)return q
 const crosses=v.b<10&&(v.minus?v.b>v.a%10&&v.a%10!==0:v.b+v.a%10>10)
 if(crosses===stretch)return q
}
function crossesTen(q){
 if(q.bridge)return true
 if(q.id==='double')return q.answer[0]>10&&q.answer[0]<20
 const v=q.visual
 return !!v&&(v.minus?v.a>10&&v.total<10:v.a<10&&v.b<10&&v.total>10)
}
function freshMixed(r,level,slot,first){
 const m=r.mix,math=typeof slot==='number'
 const pool=math?[slot,...shuffle([1,2,3,4,5,6,7]).filter(k=>k!==slot)]:shuffle(mixedPools(level,slot))
 // Bevorzugt länger nicht gespielte Themen, ohne eine feste Rotation.
 if(!math)pool.sort((a,b)=>m.used.includes(a)-m.used.includes(b))
 for(const id of pool){
  // Alte, angefangene Runden behalten ihren bisherigen Plan.
  const stretch=m.crossings?m.crossings.includes(id):m.extra===id
  for(let i=0;i<36;i++){
   const q=math?mixedArithmetic(level,id,first,stretch):mixedTopic(id,level,slot,m.seen[id])
   if(!q)continue
   if(m.crossings?.length===0&&crossesTen(q))continue
   if(m.last===mixType(q)||m.types.includes(mixType(q)))break
   if(!r.recent.includes(mixKey(q)))return q
  }
 }
 // Viele Wiederholungen können alle Typen eines Blocks belegen.
 // Dann hat ein anderer Typ Vorrang vor der geplanten Bedienart.
 const fallback=shuffle([1,2,3,4,5,6,7]).filter(k=>k!==m.last)
 for(const kind of fallback){
  for(let i=0;i<30;i++){
   const q=mixedArithmetic(level,kind,false,false)
   if(q&&!r.recent.includes(mixKey(q)))return q
  }
 }
 return makeTask(level,fallback[0],rand(10))
}
function nextMixed(r,level,first=false){
 const m=mixedState(r)
 if(!r.stars||!m.slots){
  m.slots=mixedPlan(m,level,first)
  m.types=[]
 }
 const index=r.stars
 // Zwischen zwei Rückfragen liegt mindestens eine frische Aufgabe.
 const due=m.retry?-1:r.review.findIndex(x=>x.due<=index&&mixType(x.task)!==m.last)
 let q
 if(due>=0){
  q=r.review.splice(due,1)[0].task
  // Wenn möglich ersetzt eine Wiederholung eine Aufgabe derselben Gruppe.
  const remaining=m.slots.slice(index)
  let offset=remaining.indexOf(q.slot??q.kind)
  if(offset<0)offset=remaining.findIndex(slot=>(typeof slot==='string')===!!q.id)
  if(offset>0)m.slots[index+offset]=m.slots[index]
  if(!q.id&&q.kind!==4)q.options=shuffle(q.options.slice())
  if(q.hour||q.pictures)q.choices=shuffle(q.choices.slice())
 }else{
  q=freshMixed(r,level,m.slots[index],first)
  q.slot=q.id?m.slots[index]:q.kind
 }
 m.retry=due>=0
 q.cue=!index||mixControl(q)!==m.mode
 q.intro=!m.seen[mixSkill(q)]
 m.mode=mixControl(q)
 m.last=mixType(q)
 if(!index)m.opener=m.last
 m.types.push(m.last)
 if(q.id)m.used=[...m.used,q.id].slice(-8)
 r.recent=[...r.recent,mixKey(q)].slice(-30)
 return q
}
function markMixed(r,q,helped){
 const m=mixedState(r)
 m.last=mixType(q)
 m.mode=mixControl(q)
 m.seen[mixSkill(q)]=true
 m.results=[...m.results,!helped].slice(-8)
 if(m.crossings&&crossesTen(q)){
  // Auch Verdoppeln, die beiden Sprünge und Rückfragen belegen einen Platz.
  // Nur der erste Versuch zählt für die nächste Runde.
  const index=m.crossings.indexOf(mixType(q))
  if(index>=0)m.crossings.splice(index,1)
  else m.crossings.pop()
  if(!m.retry){
   // Nach drei selbständigen Lösungen steigt das Ziel um eins. Bei Hilfe
   // jetzt schon Platz für die Wiederholung lassen.
   m.tenPoints=Math.max(0,Math.min(10,(m.tenPoints??0)+(helped?-2:1)))
   if(helped)m.crossings.pop()
  }
 }
 // Jede verpasste Aufgabe kommt wieder. Bei großer Nachfrage bekommen
 // zunächst die noch nie wiederholten Aufgaben ihren zweiten Versuch.
 if(!helped||m.retry&&r.review.length>=3)return
 const task={...q}
 for(const key of q.id?['solved','hint','input','at','replace','retry','missed']:['asked','helped','wrong'])delete task[key]
 r.review.push({due:r.stars+2,task})
}
