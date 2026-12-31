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
let dinoTimer
function showPage(name,back,label){
 clearTimeout(dinoTimer)
 clearTimeout(timer)
 window.speechSynthesis?.cancel()
 document.body.dataset.page=name
 main.hidden=name!=='math'
 home.hidden=!['front','practice'].includes(name)
 routes.hidden=name!=='front'
 $('#practice').hidden=name!=='practice'
 puzzle.hidden=!home.hidden||!main.hidden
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
}
function picker(key,values,labels){
 return '<div class="picker" data-key="'+key+'">'+values.map((v,i)=>
  '<button aria-pressed="'+(puzzles[key]===v)+'" data-value="'+v+'">'+labels[i]+'</button>').join('')+'</div>'
}
function wallKey(){return puzzles.max+'-'+puzzles.stage}
function duelKey(){return puzzles.strength+'-'+puzzles.dinoFirst}
function hub(){
 showPage('hub',front,'Start')
 puzzle.innerHTML='<h1>Knobeln</h1><div class="modes">'+
 '<article><h2>'+bricks+'Zahlenmauern</h2><p>3 Mauern pro Runde</p>'+
 picker('max',[10,20],['Bis 10','Bis 20'])+
 picker('stage',[0,1,2,3],stages.map((s,i)=>'<small>'+(i+1)+'</small>'+s))+
 '<button id="goWall" class="primary"></button></article>'+
 '<article><h2>'+egg+'Dino-Duell</h2><p>Wer nimmt das letzte Ei?</p>'+
 picker('strength',[0,1,2],strengths)+
 '<p>Wer fängt an?</p>'+picker('dinoFirst',[false,true],['Ich','Dino'])+
 '<button id="goDuel" class="primary"></button></article></div>'
 for(const btn of puzzle.querySelectorAll('.picker button')){
  btn.onclick=()=>{
   puzzles[btn.parentNode.dataset.key]=JSON.parse(btn.dataset.value)
   for(const node of btn.parentNode.children)node.setAttribute('aria-pressed',node===btn)
   persist();playLabels()
  }
 }
 playLabels()
 $('#goWall').onclick=()=>openWall(false)
 $('#goDuel').onclick=()=>openDuel(false)
}
function playLabels(){
 const w=puzzles.walls[wallKey()],d=puzzles.duels[duelKey()]
 $('#goWall').textContent=w&&w.index<3?'Weiter · '+(w.index+1)+' / 3':'Mauern bauen'
 $('#goDuel').textContent=d&&!d.finished&&duelState(d).winner!=='child'?'Weiter':'Duell starten'
}

let walls,selectedError=null
function openWall(fresh){
 const key=wallKey()
 if(fresh||!puzzles.walls[key]||puzzles.walls[key].index===3)
  puzzles.walls[key]=wallRound(puzzles.max,puzzles.stage)
 walls=puzzles.walls[key]
 selectedError=null
 persist()
 showPage('wall',hub,'Knobeln')
 wallScreen()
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
}
function wallScreen(){
 const w=walls.walls[walls.index]
 const full=!w.values.includes(null)
 puzzle.innerHTML='<div class="gameTitle"><h2>'+stages[walls.stage]+'</h2><span>'+(walls.index+1)+' / 3</span></div>'+
 '<div class="wallPlay"><article class="board"><div id="wall"></div><div class="feedback" role="status"></div></article>'+
 '<div class="controls"><div id="numbers"></div><div class="actions"><button id="rule">? So geht’s</button><button class="primary" id="check">Prüfen ✓</button></div></div></div>'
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
  info.textContent='Passt genau!'
  $('.controls').innerHTML='<button id="nextWall" class="primary">'+(walls.index===2?'Fertig ✓':'Weiter ›')+'</button>'
  $('#nextWall').onclick=()=>{
   walls.index++;persist()
   if(walls.index===3)wallEnd()
   else wallScreen()
  }
  return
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
 }else info.textContent=full?'Alles fertig?':'Stein antippen · Zahl wählen'
 for(let n=1;n<=walls.max;n++){
  const key=document.createElement('button')
  key.textContent=n
  key.disabled=errors.length>0
  key.onclick=()=>{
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
   w.solved=true;persist();beep(740)
   selectedError=null
  }else selectedError=0
  wallScreen()
 }
}
function wallEnd(){
 puzzle.innerHTML='<article class="ending">'+bricks+'<h1>Geschafft!</h1><p>3 von 3 Mauern gebaut</p><div class="actions"><button class="primary" id="done">Zum Start</button><button id="again">Neue Runde</button></div></article>'
 $('#done').onclick=front
 $('#again').onclick=()=>openWall(true)
}

let duel
function openDuel(fresh){
 const key=duelKey()
 const old=puzzles.duels[key]
 if(fresh||!old||old.finished||duelState(old).winner==='child')
  puzzles.duels[key]=duelRound(puzzles.strength,puzzles.dinoFirst,old?.total)
 duel=puzzles.duels[key]
 persist()
 showPage('duel',hub,'Knobeln')
 puzzle.innerHTML='<div class="gameTitle"><h2>Dino-Duell</h2><span>'+strengths[duel.strength]+'</span></div>'+
 '<div class="arena"><div class="nest"><div id="rival"></div><article><p id="eggCount"></p><div id="eggs"></div></article></div><div class="controls"><div id="turn" role="status"></div><div id="moves"></div></div></div>'
 $('#rival').append($('#buddy'))
 duelScreen()
}
function playMove(n){
 duel.moves.push(n)
 persist()
 duelScreen()
}
function duelScreen(){
 clearTimeout(dinoTimer)
 const {left,dinoTurn,winner}=duelState(duel)
 const last=duel.moves.at(-1)
 $('#eggCount').textContent=left+(left===1?' Ei':' Eier')
 $('#eggs').innerHTML=Array.from({length:duel.total},(_,i)=>
  i<left?egg:'<i class="'+(i<left+last?'recent':'')+'"></i>').join('')
 let turn=winner==='child'?'Du gewinnst!':winner?'Dino gewinnt!':dinoTurn?'Dino ist dran':'Du bist dran'
 const detail=last?(dinoTurn?'Du nimmst ':'Dino nimmt ')+last+(last===1?' Ei.':' Eier.'):'Wer das letzte Ei nimmt, gewinnt.'
 $('#turn').innerHTML='<p>'+detail+'</p><h2>'+turn+'</h2>'
 const buttons=$('#moves')
 buttons.replaceChildren()
 function action(text,fn,disabled=false,style=''){
  const button=document.createElement('button')
  button.className=style
  button.textContent=text
  button.onclick=fn
  button.disabled=disabled
  buttons.append(button)
 }
 if(!winner){
  action('1 Ei',()=>playMove(1),dinoTurn,'take')
  action('2 Eier',()=>playMove(2),dinoTurn||left<2,'take')
 }else{
  beep(winner==='child'?760:360)
 }
 if(winner!=='child'){
  action('↶ Zug zurück',()=>{
   if(rewind(duel)){persist();duelScreen()}
  },duel.moves.length<(dinoTurn?1:2),winner?'primary':'rewind')
 }
 if(winner){
  action('Nochmal',()=>{
   if(winner==='child')return openDuel(true)
   // Dieselbe Ausgangslage noch einmal spielen, auch bei einem Start des Dinos.
   duel.moves=duel.moves.slice(0,duel.dinoFirst?1:0)
   persist();duelScreen()
  },false,winner==='child'?'primary':'')
  if(winner==='child'&&duel.strength<2){
   action('Stärkerer Dino',()=>{puzzles.strength++;persist();openDuel(false)})
  }
  action('Fertig',()=>{duel.finished=true;persist();hub()},false,'rewind')
 }else if(dinoTurn){
  dinoTimer=setTimeout(()=>playMove(pick(dinoOptions(left,duel.strength))),950)
 }
}
front()
