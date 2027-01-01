// Eigene Spielstände, damit angefangene Stufen und Knobelspiele unberührt bleiben.
const bookKey='mathe-dino-themen-1', study=$('#study')
let book={group:0,rounds:{},active:false}, lesson
try{
 const saved=JSON.parse(localStorage.getItem(bookKey))
 if(saved?.rounds)book=saved
}catch{ $('#notice').hidden=false }
for(const q of book.rounds.clock?.tasks||[]){
 if(!q.solved&&!q.clockVersion){
  q.choices=clockOptions(q.hour,q.minutes,q.input?.[0])
  q.clockVersion=2
 }
}
for(const q of book.rounds.chart?.tasks||[]){
 if(q.pictures)q.prompt='Von welcher Form gibt es die meisten?'
}
function keepBook(){
 try{localStorage.setItem(bookKey,JSON.stringify(book))}
 catch{ $('#notice').hidden=false }
}
function topicStars(){return Object.values(book.rounds).reduce((sum,r)=>sum+r.total,0)}
function setPath(active){
 book.active=active
 keepBook()
}
$('#byLevel').onclick=()=>{setPath(false);library()}
$('#byTopic').onclick=()=>{setPath(true);library()}

const topicArt=[
 svg('<circle fill="#fff" cx="23" cy="21" r="13"/><circle fill="#ffda57" cx="43" cy="42" r="13"/><circle fill="#fc93b8" cx="14" cy="48" r="7"/>'),
 icons[1],icons[5],
 svg('<path d="M8 9h12v46H8zM26 9h12v46H26zM44 9h12v46H44z" fill="#fff"/><path stroke-width="2" d="M8 23h12M26 23h12M44 23h12M8 38h12M26 38h12M44 38h12"/>'),
 svg('<circle cx="32" cy="32" r="26" fill="#fff"/><path fill="none" d="M32 14V32L45 38" stroke-width="5"/><circle cx="32" cy="32" r="4" fill="#ffdf52"/>'),
 svg('<circle cx="22" cy="23" r="18" fill="#ff90b3"/><path fill="#fff" d="M36 15L59 54H13Z"/>')
]
function topicMenu(auto=true){
 $('#practice').hidden=$('#banner').hidden=true
 guide(phrases.topics,'.domains',auto)
 const box=$('#topics')
 box.hidden=false
 const [title,tint,items]=domains[book.group]
 box.innerHTML='<div class="domains">'+domains.map(([name,color],k)=>
  '<button style="--tint:'+color+'" aria-pressed="'+(k===book.group)+'">'+topicArt[k]+name+'</button>').join('')+
  '</div><h2>'+title+' <small>3 Aufgaben pro Runde</small></h2><div class="skills">'+
  Object.entries(items).map(([id,[label,sample]])=>{
   const r=book.rounds[id]
   const note=r?.tasks?'▶ Weiter':r?.total?star+' '+r.total:''
   return '<button data-id="'+id+'"><b style="background:'+tint+'">'+sample+'</b><span>'+label+'</span><small>'+note+'</small></button>'
  }).join('')+'</div>'
 Array.from(box.querySelectorAll('.domains button')).forEach((btn,k)=>btn.onclick=()=>{
  book.group=k;keepBook();topicMenu(false)
  const target=box.querySelector('.domains').children[k]
  target.focus({preventScroll:true});say(menuLines.groups[k],target)
 })
 for(const btn of box.querySelectorAll('[data-id]'))btn.onclick=()=>openTopic(btn.dataset.id)
}
function topicReport(){
 for(const [name,,items] of domains){
  const rows=Object.entries(items).map(([id,[label]])=>{
   const r=book.rounds[id]
   return r?.total?'<tr><td>'+label+'</td><td>'+r.total+'</td><td>'+r.independent+' / '+r.total+'</td></tr>':''
  }).join('')
  if(rows)$('#details').insertAdjacentHTML('beforeend','<h3>Themen · '+name+'</h3><table><tr><th>Übung</th><th>Sterne</th><th>Auf Anhieb</th></tr>'+rows+'</table>')
 }
}
function openTopic(id){
 showPage('study',library,'Themen')
 lesson=book.rounds[id]??={total:0,independent:0}
 if(!lesson.tasks){
  lesson.tasks=topicRound(id,lesson.total===0)
  lesson.index=0
 }
 renderTopic()
 if(lesson.tasks[lesson.index].solved)replayButton()
 announceTopic()
}
function shapeIcon(k){
 const path=['<circle cx="32" cy="32" r="25"','<rect x="8" y="8" width="48" height="48" rx="3"',
 '<path d="M32 6L60 55H4Z"','<rect x="3" y="15" width="58" height="34" rx="3"'][k]
 return svg(path+' fill="'+['#ff97ba','#82d7ff','#ffdb66','#88e3b2'][k]+'"/>')
}
function face(hour,min){
 const hand=(angle,length,color,width)=>'<path d="M80 80v-'+length+'" transform="rotate('+angle+' 80 80)" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"/>'
 return '<svg class="face" viewBox="0 0 160 160"><circle cx="80" cy="80" r="77" fill="#daf4ff" stroke="currentColor" stroke-width="4"/><circle cx="80" cy="80" r="69" fill="#fff"/>'+
 range(12).map(k=>'<text text-anchor="middle" fill="currentColor" x="'+(80+56*Math.sin(k*Math.PI/6))+'" y="'+(86-56*Math.cos(k*Math.PI/6))+'" font-size="17">'+(k||12)+'</text>').join('')+
 hand(30*hour+min/2,31,'#20274c',8)+hand(6*min,47,'#cc3a65',5)+'<circle cx="80" cy="80" r="5" fill="#20274c"/></svg>'
}
function token(v,unit='€'){
 const note=unit==='€'&&v>=5
 const tint=note?({5:'#c8dacf',10:'#ffb4a1',20:'#99d5ff'})[v]:unit==='ct'&&v<10?'#ffba87':'#ffdd72'
 return '<span class="cash '+(note?'note':'')+'" style="background:'+tint+'">'+v+'<small>'+unit+'</small></span>'
}
function dots(n){
 return '<div class="spots">'+range(n).map(()=>'<i></i>').join('')+'</div>'
}
function illustration(q){
 if(q.dots)return dots(q.dots[0])
 if(q.sticks)return '<div class="rods">'+'<i></i>'.repeat(q.sticks)+'</div>'
 if(q.coins)return q.coins.map(v=>token(v,q.unit)).join('')
 if(q.hour)return face(q.hour,q.minutes)
 if(q.bars)return '<div class="bars">'+q.bars.map((n,k)=>'<div>'+'<i></i>'.repeat(n)+shapeIcon(k)+'</div>').join('')+'</div>'
 if(q.pattern)return '<div class="sequence">'+q.pattern.map(k=>k==='_'?'<b>?</b>':shapeIcon(k)).join('')+'</div>'
 if(q.place!=null)return '<div class="where">'+range(9).map(k=>'<div>'+(k===4?star:k===[1,5,7,3][q.place]?egg:'')+'</div>').join('')+'</div>'
 if(q.mirror)return '<div class="mirror">'+[q.mirror,q.input].map((set,j)=>'<div>'+range(9).map(k=>{
  const on=set.includes(k)
  return j?'<button data-tile="'+k+'" aria-label="Reihe '+(1+Math.floor(k/3))+', Feld '+(k%3+1)+'" aria-pressed="'+on+'"></button>':'<i class="'+(on?'on':'')+'"></i>'
 }).join('')+'</div>').join('')+'</div>'
 if(q.pairs&&q.hint)return '<div class="pairs">'+'<i></i>'.repeat(q.pairs)+'</div>'
 return ''
}
function worksheet(q){
 let cursor=0
 function field(){
  const k=q.twins?0:cursor++, value=q.input[k]??''
  return '<button class="blank" data-field="'+k+'" aria-label="Feld '+(k+1)+', '+(value===''?'leer':value)+'" aria-pressed="'+(k===(q.order?q.input.length:q.at))+'">'+(value===''?'?':value)+'</button>'
 }
 if(q.cells)return '<div class="sumgrid">'+q.cells.map(x=>x==='_'?field():'<span>'+x+'</span>').join('')+'</div>'
 if(q.pay)return '<div class="price">'+q.lines[0]+'</div><div class="wallet">'+(q.input.length?q.input.map(x=>token(x)).join(''):'…')+'</div>'
 if(q.dots&&q.choices)return dots(q.dots[0])+'<b>'+(q.input[0]??'?')+'</b>'+dots(q.dots[1])
 const lines=q.lines.map((s,k)=>{
  if(q.bridge&&k===0)return '<div class="target">'+s.replace('_',q.input[2]??'?')+'</div>'
  return '<div class="sum'+(q.train?' train':'')+'">'+s.replaceAll('_',()=>q.choices?(q.input[0]??'?'):field())+'</div>'
 }).join('')
 const art=illustration(q)
 return (art?'<div class="art">'+art+'</div>':'')+lines
}
function autoField(q){
 return q.bridge||q.id==='swap'||q.train||q.sum<=10||q.single
}
function fieldArrow(q){
 if(q.order||q.choices||q.mirror||q.answer.length<2||autoField(q))return ''
 return '<button data-switch aria-label="Feld wechseln">'+(q.at?'←':'→')+'</button>'
}
function topicControls(q){
 if(q.mirror)return ''
 if(q.choices)return '<div class="options">'+q.choices.map((v,k)=>{
  const name=q.pictures?shapeNames[v]:signs.includes(v)?['kleiner','gleich','größer'][k]:v
  const label=q.pictures?shapeIcon(v):q.place!=null?['↑','→','↓','←'][k]+'<small>'+v+'</small>':v
  return '<button data-pick="'+k+'" aria-label="'+name+'" aria-pressed="'+(q.input[0]===v)+'">'+label+'</button>'
 }).join('')+'</div>'
 const keys=q.pay||q.order||[1,2,3,4,5,6,7,8,9,0]
 return '<div class="'+(q.pay||q.order?'options':'pad')+'">'+keys.map(v=>
  '<button data-key="'+v+'" '+(q.order&&q.input.includes(v)?'disabled':'')+'>'+(q.pay?token(v):v)+'</button>').join('')+'</div>'
}
function responseText(q){
 if(q.solved){
  if(q.pictures)return 'Richtig! '+shapeNames[q.input[0]]
  if(q.hour)return 'Richtig! '+q.input[0]+' · '+clockName(q.input[0])
  if(q.choices)return 'Richtig! '+q.input[0]
  return 'Richtig!'
 }
 if(q.retry)return 'Versuch es noch mal!'
 if(q.hint)return q.tip
 if(q.pay&&q.input.length===20)return '20 Stück · Nimm etwas zurück.'
 if(q.id==='split')return 'Beide Zahlen größer als 0'
 return ''
}
function mixedIcon(q){
 const keys=mixControl(q)==='key'
 const icon=keys?'<rect x="3" y="2" width="24" height="26" rx="5" fill="#abe7ff"/><path d="M9 9h1m5 0h1m5 0h1M9 15h1m5 0h1m5 0h1M9 21h1m5 0h1m5 0h1"/>':
  '<circle cx="11" cy="8" r="6" fill="#ffdf72"/><path fill="#fff" d="M9 17V8a2 2 0 0 1 4 0v6l10 2q3 1 2 5l-2 7H12L4 18q-1-3 2-3Z"/>'
 return '<span class="mixIcon" aria-hidden="true"><svg viewBox="0 0 30 30">'+icon+'</svg>'+(q.id?' → ✓':'')+'</span>'
}
function renderTopic(){
 const q=lesson.tasks[lesson.index]
 q.input??=[]
 q.at??=0
 const done=q.solved
 const filled=q.mirror||q.pay?q.input.length>0:q.answer.every((_,k)=>Number.isInteger(q.input[k])||!!q.input[k])
 let heading=skills[q.id][0]+' · '+(lesson.index+1)+' von 3'
 if(lesson.mixed){
  score()
  heading='Gemischt · '+lesson.position+' von 10'+(done?'':' '+mixedIcon(q))
 }else{
  $('#score').textContent=(lesson.index+Number(!!done))+' / 3'
  $('#progress').setAttribute('aria-label','Fortschritt anzeigen, '+$('#score').textContent+' Sterne')
 }
 const last=lesson.mixed?lesson.position===10:lesson.index===2
 const markup='<div class="studyCard"><p class="roundTitle">'+heading+'</p>'+
  '<h2>'+q.prompt+'</h2><div class="work">'+worksheet(q)+'</div></div>'+
  '<div class="toolsStudy"><div class="response" role="status">'+responseText(q)+'</div>'+
  (done?'<button class="primary" data-next>'+(last?'Fertig ✓':'Weiter ›')+'</button>':
  topicControls(q)+'<div class="submit">'+(!q.choices&&!q.mirror?'<button data-erase aria-label="Zurück">⌫</button>':'')+
  fieldArrow(q)+'<button data-check class="primary" '+(filled?'':'disabled')+'>Prüfen ✓</button></div>'+
  '<div class="helpers"><button data-tip>'+$('#hint').innerHTML+'</button>'+(window.speechSynthesis?'<button data-read>'+$('#listen').innerHTML+'</button>':'')+'</div>')+'</div>'
 updateStudy(markup,q)
 if(done)study.querySelectorAll('.work button').forEach(b=>b.disabled=true)
 if(lesson.mixed)save()
 else keepBook()
}
function finishTopic(id){
 replayButton()
 guide(phrases.topicEnd,'#study')
 delete lesson.tasks
 keepBook()
 window.scrollTo(0,0)
 study.innerHTML='<div class="studyCard endTopic"><div>'+star.repeat(3)+'</div><h2>Runde geschafft!</h2><button class="primary" data-exit>Themen</button><button data-again="'+id+'">Noch mal ↻</button></div>'
}
study.onclick=e=>{
 const btn=e.target.closest('button')
 if(!btn||btn.disabled)return
 const d=btn.dataset
 if('exit' in d)return library()
 if(d.again)return openTopic(d.again)
 const q=lesson.tasks[lesson.index], input=q.input
 if('read' in d)return replay()
 stopVoice()
 if('next' in d){
  if(lesson.mixed)return showRoundTask()
  if(lesson.index===2)return finishTopic(q.id)
  lesson.index++
  window.scrollTo(0,0)
 }else if(q.solved)return
 else if('check' in d){
  if(correctTopic(q,input)){
   q.solved=true
   if(lesson.mixed)creditTask(q,!!(q.hint||q.missed))
   else{
    lesson.total++
    if(!q.hint&&!q.missed)lesson.independent++
   }
  }else{
   q.missed=q.retry=q.replace=true
   q.at=0
  }
 }else{
  q.retry=false
  if('tip' in d)q.hint=true
  if('tile' in d){
   const k=+d.tile
   if(input.includes(k))input.splice(input.indexOf(k),1)
   else input.push(k)
   input.sort()
  }
  if('field' in d){
   if(q.order)input.splice(+d.field,1)
   else {q.at=+d.field;q.replace=true}
  }
  if('switch' in d){q.at=1-q.at;q.replace=true}
  if('pick' in d)input[0]=q.choices[d.pick]
  if('erase' in d){
   q.replace=false
   if(q.pay||q.order)input.pop()
   else{
    if(input[q.at]==null&&q.at>0)q.at--
    const v=input[q.at]
    input[q.at]=v>=10?Math.floor(v/10):null
   }
  }
  if('key' in d){
   const v=+d.key
   if(q.pay){
    if(input.length<20)input.push(v)
   }else if(q.order)input.push(v)
   else{
    const old=q.replace?null:input[q.at]
    const max=q.id.startsWith('tens')||q.sticks||q.coins?100:20
    q.replace=false
    input[q.at]=old!=null&&old*10+v<=max?old*10+v:v
    if(q.at<q.answer.length-1&&autoField(q)){q.at++;q.replace=true}
   }
  }
 }
 renderTopic()
 if('next' in d){
  ear.hidden=true
  announceTopic()
  study.querySelector('button:enabled')?.focus({preventScroll:true})
 }
 if('tip' in d)say(topicHint(q),'.response')
 if('check' in d){
  if(q.solved){replayButton();announceTopic();study.querySelector('[data-next]').focus({preventScroll:true})}
  else say(phrases.wrong,'.response')
 }
}
