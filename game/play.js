const puzzle=$('#puzzle'), routes=$('#routes'), backButton=$('#library')
const puzzleKey='mathe-dino-knobeln-1'
const stages=['Baumeister','Detektiv','Profi','Freies Bauen']
const strengths=['Locker','Schlau','Meister']
let puzzles={walls:{},max:10,stage:0,strength:0,dinoFirst:false,duels:{}}
try{
 const progress=JSON.parse(localStorage.getItem(puzzleKey))
 if(progress)puzzles=progress
}catch{ $('#notice').hidden=false }
function persist(){
 try{localStorage.setItem(puzzleKey,JSON.stringify(puzzles))}
 catch{ $('#notice').hidden=false }
}
// Frühere Spielstände enthalten gelöste Mauern, aber noch keine Sammlung.
puzzles.solutions??={}
for(const r of Object.values(puzzles.walls)){
 if(r.stage!==3)continue
 for(const w of r.walls){
  if(w.solved&&checkWall(w,r.max).solved)rememberWall(puzzles.solutions[w.fixed[5]]??=[],w)
 }
}
let dinoTimer
function showPage(name,back,label){
 clearTimeout(dinoTimer)
 clearTimeout(timer)
 stopVoice()
 document.body.dataset.page=name
 resetVoice()
 main.hidden=name!=='math'
 home.hidden=!['front','practice'].includes(name)
 routes.hidden=name!=='front'
 $('#practice').hidden=name!=='practice'
 $('#study').hidden=name!=='study'
 $('#paths').hidden=name!=='practice'
 $('#topics').hidden=true
 $('#banner').hidden=false
 puzzle.hidden=!home.hidden||!main.hidden||name==='study'
 $('#play').hidden=name!=='practice'
 $('#progress').hidden=!puzzle.hidden
 $('#mascot').append($('#buddy'))
 if(name!=='math'){
  $('#score').textContent=totalStars()
  $('#progress').setAttribute('aria-label','Rechenfortschritt anzeigen, '+starsText(totalStars()))
 }
 backButton.hidden=!back
 backButton.innerHTML='<span>‹</span> '+(label||'')
 backButton.onclick=back
 window.scrollTo(0,0)
}

const egg=svg('<path fill="#fffdf3" d="M32 3C17 3 9 30 9 40C9 68 55 68 55 40C55 30 47 3 32 3Z"/><g stroke="none" fill="#58d5ae"><ellipse cx="22" cy="33" rx="6" ry="8" transform="rotate(23 22 33)"/><circle cx="37" cy="18" r="5"/><circle cx="40" cy="46" r="8"/></g>')
const bricks=svg('<rect x="3" y="33" width="28" height="22" rx="5" fill="#ffb5ce"/><rect x="33" y="33" width="28" height="22" rx="5" fill="#82d8ff"/><rect x="18" y="9" width="28" height="22" rx="5" fill="#ffda59"/><text x="32" y="26" text-anchor="middle" fill="#20274c" stroke="none" font-size="18">?</text>')
const calc=svg('<g transform="rotate(-12 22 22)"><rect x="3" y="5" width="37" height="37" rx="9" fill="#fff"/><path d="M12 23H31M22 14V32" stroke-width="6"/></g><g transform="rotate(10 42 41)"><rect x="24" y="23" width="36" height="36" rx="9" fill="#ffdb58"/><path d="M33 41H51" stroke-width="6"/></g>')
function front(){
 showPage('front')
 $('h1').textContent='Los geht’s!'
 $('#subtitle').textContent='Was spielst du heute?'
 routes.innerHTML=[['Rechnen',calc],['Knobeln',bricks]].map(([word,icon])=>
  '<button>'+icon+word+'<span aria-hidden="true">›</span></button>').join('')
 routes.firstChild.onclick=library
 routes.lastChild.onclick=hub
 guide(phrases.home,'#routes')
}
function picker(key,values,labels){
 return '<div class="picker" data-key="'+key+'">'+values.map((v,i)=>
  '<button aria-pressed="'+(puzzles[key]===v)+'" data-value="'+v+'">'+labels[i]+'</button>').join('')+'</div>'
}
function wallKey(){return puzzles.max+'-'+puzzles.stage}
function underway(d){
 return d&&!d.finished&&duelState(d).winner!=='child'
}
function duelKey(){
 if(puzzles.strength!==2)return puzzles.strength+'-'+puzzles.dinoFirst
 // Beide alten Meister-Spielstände zuerst zu Ende spielen lassen.
 const keys=['2-'+puzzles.dinoFirst,'2-'+!puzzles.dinoFirst]
 return keys.find(k=>underway(puzzles.duels[k]))??'meister'
}
function hub(){
 showPage('hub',front,'Start')
 puzzle.innerHTML='<h1>Knobeln</h1><div class="modes">'+
 '<article><h2>'+bricks+'Zahlenmauern</h2><p>3 Mauern pro Runde</p>'+
 picker('max',[10,20],['Bis 10','Bis 20'])+
 picker('stage',[0,1,2,3],stages.map((s,i)=>'<small>'+(i+1)+'</small>'+s))+
 '<button id="goWall" class="primary"></button></article>'+
 '<article><h2>'+egg+'Dino-Duell</h2><p>Wer nimmt das letzte Ei?</p>'+
 picker('strength',[0,1,2],strengths)+
 '<p id="startLabel">Wer fängt an?</p>'+picker('dinoFirst',[false,true],['Ich','Dino'])+
 '<button id="goDuel" class="primary"></button></article></div>'
 for(const btn of puzzle.querySelectorAll('.picker button')){
  btn.onclick=()=>{
   puzzles[btn.parentNode.dataset.key]=JSON.parse(btn.dataset.value)
   for(const node of btn.parentNode.children)node.setAttribute('aria-pressed',node===btn)
   persist();playLabels()
   const ask=btn.closest('[data-key=strength]')&&canChooseStart()
   say(joinWords(previewButton(btn),ask&&phrases.first),btn)
  }
 }
 playLabels()
 $('#goWall').onclick=()=>openWall(false)
 $('#goDuel').onclick=()=>openDuel()
 const wide=$('#goDuel').getBoundingClientRect().left>$('#goWall').getBoundingClientRect().right
 guide(joinWords(wide?phrases.hubWide:phrases.hub,canChooseStart()&&phrases.together),'.modes')
}
function canChooseStart(){return puzzles.strength!==2&&!underway(puzzles.duels[duelKey()])}
function playLabels(){
 const w=puzzles.walls[wallKey()],d=puzzles.duels[duelKey()]
 $('#goWall').textContent=w&&w.index<3?'Weiter · '+(w.index+1)+' / 3':'Mauern bauen'
 $('#startLabel').hidden=puzzles.strength===2
 $('[data-key=dinoFirst]').hidden=puzzles.strength===2
 $('#goDuel').textContent=underway(d)?'Weiter':'Duell starten'
}

let walls,selectedError=null
function openWall(fresh){
 const key=wallKey()
 const old=puzzles.walls[key]
 if(fresh||!old||old.index===3){
  const completed=(old?.completed??0)+Number(old?.index===3)
  puzzles.walls[key]={...wallRound(puzzles.max,puzzles.stage),completed}
 }
 walls=puzzles.walls[key]
 selectedError=null
 persist()
 showPage('wall',hub,'Knobeln')
 wallScreen(true)
}
const brickNames=['Unten links','Unten in der Mitte','Unten rechts','Mitte links','Mitte rechts','Oben']
function miniWall(a,b){
 const dots=(count,color)=>('<i class="'+color+'"></i>').repeat(count)
 const left=dots(a,'pink'),right=dots(b,'green')
 return '<div class="mini"><b>'+(a+b)+'<em>'+left+right+'</em></b><span><b>'+a+'<em>'+left+'</em></b> + <b>'+b+'<em>'+right+'</em></b></span></div>'
}
function showRule(){
 $('#example').innerHTML='<h2>So geht’s</h2><div class="samples">'+miniWall(2,1)+miniWall(3,2)+'</div><p>Die zwei Steine unten ergeben den Stein darüber.</p><p>Nur Zahlen ab 1.</p>'
 $('#guide').showModal()
 say(joinWords(phrases.wall,phrases.example),'#example')
}
function showCollection(found){
 const list=$('#foundList')
 list.replaceChildren()
 for(const [a,b,c] of found){
  const tile=document.createElement('div')
  for(const row of [[a+2*b+c],[a+b,b+c],[a,b,c]]){
   const line=document.createElement('div')
   for(const n of row){
    const block=document.createElement('b')
    block.textContent=n
    line.append(block)
   }
   tile.append(line)
  }
  list.append(tile)
 }
 $('#collection').showModal()
 say(phrases.collection,'#foundList')
 list.scrollTop=list.scrollHeight
}
$('#closeList').onclick=()=>$('#collection').close()
function nextWall(){
 selectedError=null
 walls.index++;persist()
 if(walls.index===3)wallEnd()
 else wallScreen(true)
}
function wallScreen(fresh=false){
 const restore=rememberFocus(puzzle)
 drawWall()
 restore()
 wallSpeech(fresh)
}
function drawWall(){
 const w=walls.walls[walls.index]
 const full=!w.values.includes(null)
 const free=walls.stage===3
 const found=free?(puzzles.solutions[w.fixed[5]]??=[]):[]
 const complete=free&&allFound(found,w.fixed[5])
 const nextLabel=walls.index===2?'Fertig ✓':'Weiter ›'

 puzzle.innerHTML='<div class="gameTitle"><h2>'+stages[walls.stage]+'</h2><span>'+(walls.index+1)+' / 3</span></div>'+
 '<div class="wallPlay"><article class="board"><div id="wall"></div><div class="feedback" role="status"></div></article>'+
 '<div class="controls"><div id="numbers"></div><div class="actions"><button id="rule">? So geht’s</button><button class="primary" id="check">Prüfen ✓</button></div></div></div>'
 if(found.length){
  const list=document.createElement('button')
  list.id='found'
  list.innerHTML=bricks+' '+found.length
  list.setAttribute('aria-label','Meine Lösungen anzeigen, '+found.length)
  list.onclick=()=>showCollection(found)
  $('.gameTitle').append(list)
 }
 const field=$('#wall')
 const errors=selectedError===null?[]:checkWall(w,walls.max).errors
 const marked=errors[selectedError]||[]
 for(const row of [[5],[3,4],[0,1,2]]){
  const line=document.createElement('div')
  for(const i of row){
   const fixed=w.fixed[i]!==null
   const brick=document.createElement('button')
   brick.disabled=fixed||w.solved
   brick.textContent=w.values[i]??'?'
   brick.dataset.id=i
   brick.className=[fixed?'fixed':'open',marked.includes(i)?'conflict':'',w.solved?'solved':''].join(' ')
   brick.setAttribute('aria-label',brickNames[i]+', '+(w.values[i]??'leer')+(fixed?', vorgegeben':''))
   if(!fixed)brick.setAttribute('aria-pressed',w.active===i&&!w.solved&&!errors.length)
   brick.onclick=()=>{w.active=i;selectedError=null;persist();wallScreen()}
   line.append(brick)
  }
  field.append(line)
 }
 const info=$('.feedback')
 if(w.solved){
  info.textContent=complete?'Du hast alle gefunden!':w.duplicate?'Die kennst du schon!':
   free?found.length+(found.length===1?' Lösung gefunden!':' Lösungen gefunden!'):'Passt genau!'
  $('.controls').innerHTML='<div class="solvedActions"><button id="nextWall" class="primary">'+nextLabel+'</button></div>'
  $('#nextWall').onclick=nextWall
  if(free&&!complete){
   const more=document.createElement('button')
   more.id='another'
   more.textContent='Noch eine Lösung?'
   more.onclick=()=>{
    w.extra=true;w.solved=false;w.duplicate=false
    w.values=w.fixed.slice();w.active=0
    persist();wallScreen(true)
   }
   $('.solvedActions').append(more)
  }
  return
 }
 if(w.extra){
  const next=document.createElement('button')
  next.textContent=nextLabel
  next.id='leaveExtra'
  next.onclick=nextWall
  $('.actions').append(next)
 }
 if(errors.length){
  info.setAttribute('aria-label','Tippe auf einen Stein zum Ändern')
  for(const [index,[a,b,c]] of errors.entries()){
   const chip=document.createElement('button')
   chip.textContent=w.values[a]+' + '+w.values[b]+' ≠ '+w.values[c]
   chip.setAttribute('aria-pressed',index===selectedError)
   chip.onclick=()=>{selectedError=index;wallScreen()}
   info.append(chip)
  }
 }else info.textContent=w.duplicate?'Die kennst du schon!':full?'Alles fertig?':'Stein antippen · Zahl wählen'
 for(let n=1;n<=walls.max;n++){
  const key=document.createElement('button')
  key.textContent=n
  key.disabled=errors.length>0
  key.onclick=()=>{
   w.duplicate=false
   w.values[w.active]=n
   const next=w.values.indexOf(null)
   if(next!==-1)w.active=next
   selectedError=null;persist();wallScreen()
  }
  $('#numbers').append(key)
 }
 if(errors.length){
  $('#check').textContent='Ändern'
  $('#check').disabled=false
  $('#check').onclick=()=>{
   w.active=marked.find(i=>w.fixed[i]===null)
   selectedError=null;wallScreen()
  }
  $('#rule').onclick=showRule
  return
 }
 $('#rule').onclick=showRule
 $('#check').disabled=!full
 $('#check').onclick=()=>{
  const result=checkWall(w,walls.max)
  if(result.solved){
   w.duplicate=free&&!rememberWall(found,w)
   // Eine bekannte Lösung schließt die Pflichtmauer ab. Beim freien
   // Weitersuchen bleibt sie zum Bearbeiten liegen.
   w.solved=!(w.extra&&w.duplicate)
   persist()
   selectedError=null
  }else selectedError=0
  wallScreen()
 }
}
function wallEnd(){
 puzzle.innerHTML='<article class="ending">'+bricks+'<h1>Geschafft!</h1><p>3 von 3 Mauern gebaut</p><div class="actions"><button class="primary" id="done">Zum Start</button><button id="again">Neue Runde</button></div></article>'
 guide(phrases.wallEnd,'.ending')
 $('#done').onclick=front
 $('#again').onclick=()=>openWall(true)
}

let duel
function openDuel(){
 const key=duelKey()
 const old=puzzles.duels[key]
 if(!underway(old))
  puzzles.duels[key]=duelRound(puzzles.strength,puzzles.dinoFirst,old?.total)
 duel=puzzles.duels[key]
 persist()
 showPage('duel',hub,'Knobeln')
 puzzle.innerHTML='<div class="gameTitle"><h2>Dino-Duell</h2><span>'+strengths[duel.strength]+'</span></div>'+
 '<div class="arena"><div class="nest"><div id="rival"></div><article><p id="eggCount"></p><div id="eggs"></div></article></div><div class="controls"><div id="turn" role="status"></div><div id="moves"></div></div></div>'
 $('#rival').append($('#buddy'))
 duelScreen(true)
}
function playMove(n){
 duel.moves.push(n)
 // Nur der letzte Spielzug zählt, nie das erneute Anzeigen des Ergebnisses.
 if(duelState(duel).winner)puzzles.completedDuels=(puzzles.completedDuels??0)+1
 persist()
 duelScreen()
}
function duelScreen(first=false){
 const restore=rememberFocus(puzzle)
 drawDuel()
 restore()
 duelSpeech(first||duel.moves.length===1&&duel.dinoFirst)
}
function drawDuel(){
 clearTimeout(dinoTimer)
 const {left,dinoTurn,winner}=duelState(duel)
 const choosing=duel.dinoFirst===null
 const lost=winner==='dino'
 backButton.innerHTML='<span>‹</span> '+(lost?'Fertig':'Knobeln')
 backButton.onclick=()=>{
  if(lost){duel.finished=true;persist()}
  hub()
 }
 const last=duel.moves.at(-1)
 $('#eggCount').textContent=left+(left===1?' Ei':' Eier')
 $('#eggs').innerHTML=Array.from({length:duel.total},(_,i)=>
  i<left?egg:'<i class="'+(i<left+last?'recent':'')+'"></i>').join('')
 const turn=choosing?'Wer fängt an?':winner==='child'?'Du gewinnst!':winner?'Dino gewinnt!':dinoTurn?'Dino ist dran':'Du bist dran'
 const detail=last?(dinoTurn?'Du nimmst ':'Dino nimmt ')+last+(last===1?' Ei.':' Eier.'):'Wer das letzte Ei nimmt, gewinnt.'
 $('#turn').innerHTML='<p>'+detail+'</p><h2>'+turn+'</h2>'
 const buttons=$('#moves')
 buttons.replaceChildren()
 buttons.classList.toggle('lost',lost)
 function action(text,fn,disabled=false,style='',icon=''){
  const button=document.createElement('button')
  button.className=style
  button.textContent=text
  if(icon)button.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icon+'"/></svg>')
  button.onclick=fn
  button.disabled=disabled
  buttons.append(button)
 }
 if(choosing){
  for(const first of [false,true]){
   action(first?'Dino':'Ich',()=>{
    duel.dinoFirst=first;persist();duelScreen()
   },false,'take')
  }
  return
 }
 const undo=()=>{if(rewind(duel)){persist();duelScreen()}}
 const undoIcon='M10 5 3 12l7 7M4 12h10q7 0 7 7'
 if(!winner){
  action('1 Ei',()=>playMove(1),dinoTurn,'take')
  action('2 Eier',()=>playMove(2),dinoTurn||left<2,'take')
  action('Zug zurück',undo,duel.moves.length<(dinoTurn?1:2),'rewind',undoIcon)
  if(dinoTurn)dinoTimer=setTimeout(()=>playMove(pick(dinoOptions(left,duel.strength))),950)
  return
 }
 if(lost){
  action('Nochmal',()=>{
   // Gleiche Eierzahl und gleicher erster Dinozug.
   duel.moves=duel.moves.slice(0,duel.dinoFirst?1:0)
   persist();duelScreen()
  },false,'primary retry','M4 4v7h7M4 11a8 8 0 1 1 2 7')
  action('Zug zurück',undo,false,'undo',undoIcon)
  if(duel.strength===2){
   action('Start wechseln',()=>{
    duel.dinoFirst=!duel.dinoFirst
    duel.moves=[]
    persist();duelScreen()
   },false,'swap','M3 7h18l-5-5M21 17H3l5 5')
  }
  return
 }
 action(underway(puzzles.duels[duelKey()])?'Weiter':'Nochmal',openDuel,false,'primary')
 if(duel.strength<2){
  action('Stärkerer Dino',()=>{puzzles.strength++;persist();openDuel()})
 }
 action('Fertig',()=>{duel.finished=true;persist();hub()},false,'rewind')
}
front()
if(!state.voiceChoice&&window.speechSynthesis)askAudio()
