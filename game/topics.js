// Die Reihenfolge im Menü ist keine Lernreihenfolge. Jede Übung ist einzeln spielbar.
const domains = [
 ['Zahlen', '#8be9bb', {
  count:['Zählen','1 … 20'], neighbors:['Nachbarn','□ 8 □'], sort:['Ordnen','2 4 9'],
  compare:['Vergleichen','< = >'], bonds:['Partner der 10','7 + □'], split:['Zerlegen','□ + □']
 }],
 ['Bis 10', '#ffdb68', {
  small:['Bis 5','+ −'], near:['Fast gleich','+1'], swap:['Tauschen','⇄'],
  inverse:['Umkehren','+ ↔ −'], train:['Zahlenzug','1 2 3'], table:['Tabelle','⊞']
 }],
 ['Bis 20', '#ffaecd', {
  plus10:['Über die 10','8 + 5'], minus10:['Unter die 10','14 − 6'], related:['Verwandte','+10'],
  double:['Verdoppeln','6 + 6'], half:['Halbieren','½'], parity:['Gerade?','●●']
 }],
 ['Zehner', '#bfaeff', {
  sticks:['Zehner zählen','▥'], tensCompare:['Vergleichen','< = >'], tensLine:['Zehnerreihe','10 …'],
  tensAdd:['Zehner plus','+'], tensSub:['Zehner minus','−']
 }],
 ['Alltag', '#8adfff', {
  clock:['Uhr lesen','◷'], money:['Geld zählen','€ ct'], pay:['Bezahlen','€'], chart:['Diagramme','▥']
 }],
 ['Formen', '#ffbd84', {
  shape:['Formen finden','△ ○'], position:['Lage','↕'], pattern:['Muster','○ △ ○'], mirror:['Spiegeln','◀┆▶']
 }]
]
const skills=Object.assign({},...domains.map(d=>d[2]))
const shapeNames=['Kreis','Quadrat','Dreieck','Rechteck']
const directions=['oben','rechts','unten','links']
const signs=['<','=','>']
const compareSign=(a,b)=>a===b?'=':a<b?'<':'>'
const range=n=>Array.from({length:n},(_,i)=>i)
// Alle drei Zeiten haben dieselbe Struktur. Keine ist durch die anderen beiden bestimmt.
function clockOptions(hour,minutes,selected,wholeHours=false){
 const value=hour+':'+String(minutes).padStart(2,'0')
 const other=selected&&selected!==value?selected.split(':').map(Number):null
 const mode=wholeHours?1:other?(other[0]===hour?0:other[1]===minutes?1:2):rand(3)
 const hours=shuffle(range(12).map(x=>x+1).filter(x=>x!==hour&&x!==other?.[0]))
 const mins=shuffle([0,15,30,45].filter(x=>x!==minutes&&x!==other?.[1]))
 const options=other?[value,selected]:[value]
 while(options.length<3){
  const h=mode===0?hour:hours.pop(), m=mode===1?minutes:mins.pop()
  options.push(h+':'+String(m).padStart(2,'0'))
 }
 return shuffle(options)
}
function makeTopic(id,i,firstRound=false){
 const n=(lo,hi)=>from(lo,hi)
 const make=(prompt,tip,lines,answer,extra={})=>({
  id,prompt,tip,lines,answer:Array.isArray(answer)?answer:[answer],...extra
 })
 switch(id){
 case 'count':{
  const a=[n(1,5),n(6,10),n(11,20)][i]
  return make('Wie viele Punkte?','Eine volle Reihe hat fünf Punkte.',['_'],a,{dots:[a]})
 }
 case 'neighbors':{
  const a=i===0?n(1,9):n(10,19)
  return make('Wer wohnt daneben?','Links eins weniger, rechts eins mehr.',['_  '+a+'  _'],[a-1,a+1],{single:a<=10})
 }
 case 'sort':{
  const values=shuffle(range(i?21:11)).slice(0,4)
  const answer=values.slice().sort((a,b)=>a-b)
  if(values.every((v,k)=>v===answer[k]))values.reverse()
  return make('Klein → groß','Beginne mit der kleinsten Zahl.',['_ _ _ _'],answer,{order:values})
 }
 case 'compare':case 'tensCompare':{
  const tensOnly=id==='tensCompare', step=tensOnly?10:1, max=tensOnly||!i?10:20
  const a=n(1,max)*step, b=rand(4)?pick(range(max).map(x=>(x+1)*step).filter(x=>x!==a)):a
  const dots=!tensOnly&&i===0?[a,b]:null
  return make('Welches Zeichen passt?','Die offene Seite zeigt zur größeren Menge. Gleich viel? Nimm =.',dots?['_']:[a+' _ '+b],compareSign(a,b),{choices:signs,dots})
 }
 case 'bonds':{
  const a=n(1,9)
  return make('Mach die 10 voll!','Zähle von '+a+' weiter bis 10.',[a+' + _ = 10'],10-a)
 }
 case 'split':{
  const a=i===2?n(11,20):n(4,10)
  return make('Finde zwei Teile!','Beide Teile sollen größer als null sein. Du kannst mit 1 anfangen.',['_ + _ = '+a],[1,a-1],{sum:a})
 }
 case 'small':case 'near':case 'inverse':case 'swap':case 'related':{
  const limit=id==='small'?5:10
  const a=n(1,id==='near'?7:limit-1), b=n(1,limit-a-(id==='near'?1:0)), c=a+b
  const plus=a+' + '+b+' = ', minus=c+' − '+b+' = '
  if(id==='small')return (i===0||i===2&&rand(2))?
   make('Wie viel?','Zähle weiter.',[plus+'_'],c):make('Wie viel?','Zähle zurück.',[minus+'_'],a)
  if(id==='near')return make('Was ändert sich?','Ein Teil wird um eins größer.',[plus+c,(a+1)+' + '+b+' = _'],c+1)
  if(id==='swap'){
   const x=a===b?(a===1?2:1):b
   return make('Tausche die Zahlen!','Die beiden Teile wechseln die Plätze.',[a+' + '+x+' = '+(a+x),'_ + _ = '+(a+x)],[x,a])
  }
  if(id==='inverse')return make('Rechne zurück!','Nimm einen Teil weg. Welcher bleibt übrig?',[plus+c,c+' − _ = '+a],b)
  return (i===0||i===2&&rand(2))?
   make('Jetzt mit einem Zehner mehr!','Nur die erste Zahl wächst um 10.',[plus+c,(a+10)+' + '+b+' = _'],c+10):
   make('Jetzt mit einem Zehner mehr!','Du nimmst beide Male gleich viel weg.',[minus+a,(c+10)+' − '+b+' = _'],a+10)
 }
 case 'train':{
  const a=n(1,6),b=n(1,Math.floor((10-a)/2))
  return make('Die letzten zwei addieren!','Addiere die beiden Zahlen direkt davor.',[a+'  '+b+'  _  _'],[a+b,a+2*b],{train:true})
 }
 case 'table':{
  const [a,b]=shuffle([1,2,3,4,5]).slice(0,2), [c,d]=shuffle([1,2,3,4,5]).slice(0,2)
  const cells=['+',a,b,c,a+c,b+c,d,a+d,b+d], k=pick([4,5,7,8]),answer=cells[k]
  cells[k]='_'
  return make('Was fehlt?','Nimm die Zahl ganz oben und die ganz links. Zähle sie zusammen.',[],answer,{cells})
 }
 case 'plus10':case 'minus10':{
  const up=id==='plus10', step=n(1,i===0?3:8), rest=n(1,9-step)
  const op=up?' + ':' − ', a=up?10-step:10+step, b=step+rest
  return make('Erst zur 10!',up?'Wie viel fehlt bis 10? Teile die '+b+' in zwei Sprünge.':'Nimm erst die Einer weg. Teile die '+b+' in zwei Sprünge.',
   [a+op+b+' = _',a+op+'_ = 10','10'+op+'_ = _'],[step,rest,up?10+rest:10-rest],{bridge:true})
 }
 case 'double':case 'half':{
  const a=i===0?n(1,5):n(6,10)
  return id==='double'?make('Verdopple!','Nimm dieselbe Zahl zweimal.',[a+' + '+a+' = _'],a*2):
   make('Finde die Hälfte!','Beide Teile sind gleich groß.',['_ + _ = '+(a*2)],a,{twins:true})
 }
 case 'parity':{
  const a=n(1,20)
  return make('Gerade oder ungerade?','Bilde Paare. Bleibt einer übrig? Dann ist die Zahl ungerade.',[String(a)],a%2?'ungerade':'gerade',{choices:['gerade','ungerade'],pairs:a})
 }
 case 'sticks':{
  const a=n(1,10)
  return make('Wie viele Einer?','Jeder Stab hat zehn Einer. Zähle in Zehnerschritten.',['_'],a*10,{sticks:a})
 }
 case 'tensLine':{
  const a=n(0,7)*10, values=[a,a+10,a+20,a+30]
  if(rand(2))values.reverse()
  const k=n(1,2), answer=values[k]
  values[k]='_'
  return make('Was fehlt?','Gehe in Zehnerschritten vor oder zurück.',[values.join('  ')],answer)
 }
 case 'tensAdd':case 'tensSub':{
  const a=n(1,9)*10, b=n(1,10-a/10)*10
  return id==='tensAdd'?make('Zehner plus','Zähle die Zehner zusammen.',[a+' + '+b+' = _'],a+b):
   make('Zehner minus','Rechne zuerst nur mit den Zehnern.',[(a+b)+' − '+b+' = _'],a)
 }
 case 'clock':{
  const wholeHours=firstRound&&i===0
  const hour=n(1,12),minutes=wholeHours?0:pick([0,15,30,45])
  const time=(h,m)=>h+':'+String(m).padStart(2,'0')
  const value=time(hour,minutes)
  return make('Wie spät ist es?','Der kurze Zeiger zeigt die Stunde. Der lange zählt pro Zahl fünf Minuten.',[],value,
   {hour,minutes,choices:clockOptions(hour,minutes,null,wholeHours),clockVersion:2})
 }
 case 'money':{
  const cent=i===1, unit=cent?'ct':'€'
  const coins=cent?[pick([10,20,50]),pick([1,2,5]),pick([1,2,5])]:
   i===0?[pick([5,10,20]),pick([1,2])]:[5,5,pick([1,2]),pick([1,2])]
  return make('Wie viel Geld?','Beginne mit dem größten Wert. Zähle die anderen dazu.',['_ '+unit],coins.reduce((a,b)=>a+b),{coins,unit})
 }
 case 'pay':{
  const value=i?n(11,20):n(3,9)
  return make('Bezahle genau!','Du darfst jede Münze und jeden Schein öfter nehmen.',[value+' €'],value,{pay:[1,2,5,10]})
 }
 case 'chart':{
  const bars=shuffle([1,2,3,4,5,6]).slice(0,3)
  const k=rand(3)
  return i===1?make('Von welcher Form gibt es die meisten?','Suche die höchste Säule.',[],bars.indexOf(Math.max(...bars)),{bars,choices:[0,1,2],pictures:true}):
   make('Wie viele '+['Kreise','Quadrate','Dreiecke'][k]+'?','Suche die Form unten. Zähle die Kästchen darüber.',['_'],bars[k],{bars})
 }
 case 'shape':{
  const k=rand(4)
  return make('Finde die Form!', ['Rund, ohne Ecken.','Vier gleich lange Seiten.','Drei Ecken.','Hier sind zwei Seiten länger als die anderen.'][k],
   [shapeNames[k]],k,{choices:shuffle(range(4).filter(x=>k!==3||x!==1)),pictures:true})
 }
 case 'position':{
  const k=rand(4)
  return make('Wo ist das Ei?','Schau vom Stern aus zum Ei.',[],directions[k],{place:k,choices:directions})
 }
 case 'pattern':{
  const [a,b,c]=shuffle(range(4)), unit=[[a,b],[a,a,b],[a,b,c]][i]
  const values=unit.concat(unit), hole=i===2?rand(6):values.length-1, answer=values[hole]
  values[hole]='_'
  return make('Was passt hierhin?','Suche die Gruppe, die sich wiederholt.',[],answer,{pattern:values,choices:shuffle(range(4)),pictures:true})
 }
 case 'mirror':{
  const cells=shuffle(range(9)).slice(0,3+i)
  return make('Spiegle nach rechts!','Beginne am Strich. Zähle auf beiden Seiten gleich viele Felder.',[],cells.map(k=>k+2-2*(k%3)).sort(),{mirror:cells})
 }
 default:throw Error('Unbekannte Übung')
 }
}
function correctTopic(q,values){
 if(q.sum)return values.length===2&&values.every(x=>Number.isInteger(x)&&x>0)&&values[0]+values[1]===q.sum
 if(q.pay)return values.every(x=>q.pay.includes(x))&&values.reduce((a,b)=>a+b,0)===q.answer[0]
 return q.answer.length===values.length&&q.answer.every((x,k)=>x===values[k])
}
function topicRound(id,firstRound=false){
 const tasks=[]
 for(let i=0;i<3;i++){
  let q
  for(let tries=0;tries<20;tries++){
   q=makeTopic(id,i,firstRound)
   if(!tasks.some(t=>JSON.stringify([t.lines,t.answer])===JSON.stringify([q.lines,q.answer])))break
  }
  tasks.push(q)
 }
 return tasks
}
