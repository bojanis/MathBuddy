function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 for(let i=0;i<36;i++){
 const bit=document.createElement('i')
 bit.style.cssText='position:fixed;pointer-events:none;left:50%;top:52%;height:14px;width:9px;border-radius:3px;background:'+['#ff707c','#ffbe22','#5ad4a0','#9771ff','#5bbcff'][i%5]
 document.body.append(bit)
 const x=rand(640)-320
 bit.animate([{transform:'scale(0)'},{transform:'translate('+x+'px,-'+(50+rand(280))+'px) rotate(200deg)',offset:.42},{transform:'translate('+x*1.35+'px,220px) rotate(460deg)',opacity:0}],950).onfinish=()=>bit.remove()
 }
}
const $ = selector => document.querySelector(selector)
const main=$('main'), home=$('#home'), picture=$('#picture'), eq=$('#equation')
const choices=$('#choices'), message=$('#prompt'), sound=$('#sound'), report=$('#report')
const storeKey='math-buddy-v2'
let state={level:0,rounds:{},last:null,muted:true}
try{
 const saved=JSON.parse(localStorage.getItem(storeKey))
 if(saved?.rounds){
  state=saved
  // Auch angefangene Aufgaben und Wiederholungen auf Deutsch anzeigen.
  for(const [key,r] of Object.entries(state.rounds)){
   const l=Number(key.split('-')[0])
   if(r.task&&!r.task.id)describeTask(r.task,l)
   for(const review of r.review)if(!review.task.id)describeTask(review.task,l)
  }
 }
}catch{ $('#notice').hidden=false }
function save(){
 try{localStorage.setItem(storeKey,JSON.stringify(state))}
 catch{ $('#notice').hidden=false }
}
let level,activity,round,timer,audio,busy,playingTone
if(!state.voiceChoice)state.muted=true
function beep(hz){
 if(state.muted||!state.voiceChoice||document.hidden||holding||!window.AudioContext)return
 try{
  audio??=new AudioContext()
  const tone=audio.createOscillator(), gain=audio.createGain()
  playingTone=tone
  tone.frequency.value=hz
  gain.gain.value=.09
  gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.22)
  tone.connect(gain).connect(audio.destination)
  tone.start();tone.stop(audio.currentTime+.23)
 }catch{}
}
sound.setAttribute('aria-pressed',!state.muted)
function setMuted(muted){
 state.muted=muted
 sound.setAttribute('aria-pressed',!muted)
 if(muted){interrupt();previewMode(false)}
 save()
}
sound.onclick=()=>{
 state.voiceChoice=true
 setMuted(!state.muted)
 if(!state.muted)replay()
}
function svg(content){
 return '<svg aria-hidden="true" viewBox="0 0 64 64" stroke="#20274c" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">'+content+'</svg>'
}
const icons=[
 svg('<g transform="translate(6 6)"><use href="#star"/><path d="M19 24v4m14-4v4m-11 5q4 5 8 0" fill="none"/></g>'),
 svg('<path fill="#71dfab" d="M24 13Q24 6 32 6Q40 6 40 13V24H51Q58 24 58 32T51 40H40V51Q40 58 32 58T24 51V40H13Q6 40 6 32T13 24H24Z"/>'),
 svg('<rect x="6" y="23" width="52" height="18" rx="8" fill="#ff91b1"/>'),
 svg('<rect x="9" y="9" width="46" height="46" rx="11" fill="#bfabff" transform="rotate(8 32 32)"/><text x="32" y="45" text-anchor="middle" fill="#20274c" stroke="none" font-size="38">?</text>'),
 svg('<path d="M15 20Q9 9 21 9L55 26Q62 32 55 38L21 55Q9 56 15 44L38 32Z" fill="#7cd5ff"/>'),
 svg('<path d="M9 42Q28 -7 53 33M39 32L54 35L56 20" fill="none"/><circle cx="10" cy="48" r="7" fill="#ffb057"/><circle cx="53" cy="48" r="7" fill="#ffda57"/>'),
 svg('<path fill="#ff90b3" d="M5 12Q18 7 32 16Q46 7 59 12V51Q42 47 32 55Q21 47 5 51Z"/><path d="M32 17V53M13 24L24 26M13 33L24 35M40 26L51 24M40 35L51 33" fill="none"/>'),
 svg('<rect x="6" y="33" width="25" height="24" rx="4" fill="#83d8ff"/><rect x="33" y="33" width="25" height="24" rx="4" fill="#ffd658"/><rect x="20" y="7" width="25" height="24" rx="4" fill="#74e3ab"/>')
]
const colors=['#fff1c1','#d4f9e8','#ffe0eb','#eae2ff','#d9f3ff','#ffe8d2','#ffe1ec','#dbf7eb']
const current=(l,a)=>state.rounds[l+'-'+a]
const totalStars=()=>Object.values(state.rounds).reduce((sum,r)=>sum+r.total,topicStars())
const star='<svg viewBox="-2 -2 56 56"><use href="#star"/></svg>'
function starsText(n){return n+(n===1?' Stern':' Sterne')}
function library(){
 showPage('practice',front,'Start')
 $('#byLevel').setAttribute('aria-pressed',!book.active)
 $('#byTopic').setAttribute('aria-pressed',!!book.active)
 if(book.active)return topicMenu()
 guide(phrases.levels,'#paths')
 const l=state.level, a=state.lastActivity?.[l]??0
 const previous=current(l,a)
 const resume=previous && previous.stars<10
 $('h1').textContent=resume?'Weiter geht’s!':'Los geht’s!'
 $('#subtitle').textContent='Stufe '+(l+1)+' · '+titles[a]+(resume?' · '+previous.stars+'/10':'')
 $('#play b').textContent=resume?'Weiter':'Spielen'
 $('#play').onclick=()=>start(l,a)
 $('#levels').replaceChildren()
 limits.forEach((max,i)=>{
  const btn=document.createElement('button')
  btn.innerHTML='<span>Stufe '+(i+1)+'</span>Bis '+max
  btn.setAttribute('aria-pressed',state.level===i)
  btn.onclick=()=>{state.level=i;save();library();const target=$('#levels').children[i];target.focus({preventScroll:true});say(previewButton(target),target)}
  $('#levels').append(btn)
 })
 $('#activities').replaceChildren()
 titles.forEach((title,i)=>{
  const btn=document.createElement('button')
  const r=current(state.level,i)
  btn.innerHTML='<div style="background:'+colors[i]+'">'+icons[i]+'</div><span>'+title.replace('Sachaufgaben','Sach&shy;aufgaben')+'</span><small>'+star+(r?.stars||0)+' / 10</small>'
  btn.onclick=()=>start(state.level,i)
  $('#activities').append(btn)
 })
}
$('.brand').onclick=()=>front()

function start(l,a){
 if(book.active)setPath(false)
 level=l; activity=a
 const first=!state.last && level===0 && activity<=1
 state.last=[level,activity];state.level=level
 state.lastActivity??={}
 state.lastActivity[level]=activity
 round=state.rounds[level+'-'+activity]??={stars:0,total:0,independent:0,recent:[],review:[]}
 if(round.stars===10)round.stars=0
 round.task??=nextTask(round,level,activity,first)
 save()
 showRoundTask()
}

// Alle zehn Aufgaben verwenden denselben Spielstand. Ein Themenschritt
// leiht sich nur die Oberfläche, nie die eigenständige Dreier-Runde.
function showRoundTask(){
 const q=round.task
 const fromTopic=study.contains(document.activeElement)
 busy=false
 if(q?.id){
  const follow=fromTopic||choices.contains(document.activeElement)
  showPage('study',library,'Übungen')
  lesson={mixed:true,tasks:[q],index:0,position:round.stars+1}
  renderTopic()
  if(follow)study.querySelector('button:enabled')?.focus({preventScroll:true})
  announceTopic()
  return
 }
 showPage('math',library,'Übungen')
 $('#friend').append($('#buddy'))
 $('#lesson').textContent='Stufe '+(level+1)+' · '+titles[activity]+' · Bis '+limits[level]
 score()
 if(!q){busy=true;finish()}
 else{
  render()
  if(fromTopic)choices.querySelector('button:enabled')?.focus({preventScroll:true})
 }
}

function creditTask(q,helped){
 round.stars++;round.total++
 if(!helped)round.independent++
 if(activity===0)markMixed(round,q,helped)
 else if(helped)round.review.push({due:round.stars+2,task:{...q,asked:false,helped:false,wrong:[]}})
 score()
 round.task=round.stars===10?null:nextTask(round,level,activity)
 if(round.stars===10)round.review.forEach(r=>r.due=Math.max(0,r.due-10))
 save()
}

function apples(v){
 let counted=0
 const n=v.minus?v.a:v.total
 picture.style.setProperty('--size','min('+((v.minus?77:63)/n)+'vw,'+((v.minus?545:475)/n)+'px)')
 function group(length,green){
  const row=document.createElement('div')
  row.className='group'
  for(let i=0;i<length;i++){
   const taken=v.minus&&i>=v.total
   const apple=document.createElement('button')
   apple.className='apple'+(taken?' taken':'')
   apple.style.color=green?'#9bdd4a':'#ff585b'
   apple.innerHTML='<svg viewBox="0 0 100 102"><use href="#fruit"/></svg><span></span>'
   apple.setAttribute('aria-label',taken?'Weggenommener Apfel':'Apfel zählen')
   apple.disabled=taken
   apple.onclick=()=>{
    if(busy||apple.disabled)return
    apple.lastChild.textContent=++counted
    apple.disabled=true
    beep(380+counted*37)
   }
   row.append(apple)
  }
  picture.append(row)
 }
 group(v.a,false)
 if(!v.minus){picture.append('+');group(v.b,true)}
}
function frames(a,total=a,minus=false){
 let html=''
 for(let i=0;i<(Math.max(a,total)>10?20:10);i++){
  if(i%10===0)html+='<div class="frame">'
  let type=i<Math.min(a,total)?'blue':i<Math.max(a,total)?(minus?'cross':'green'):''
  html+='<i class="'+type+'"></i>'
  if(i%10===9)html+='</div>'
 }
 return html
}
function blocks(n){
 if(level===0)return frames(n)
 return '<div class="blocks">'+('<i></i>'.repeat(tens(n)))+'<div>'+('<b></b>'.repeat(n%10))+'</div></div>'
}
function model(v){
 if(v.type==='apples')return apples(v)
 if(v.type==='frames')picture.innerHTML=frames(v.a,v.total,v.minus)
 if(v.type==='blocks')picture.innerHTML=blocks(v.amount)
 if(v.type==='pair')picture.innerHTML=v.pair.map(n=>'<div class="compare">'+blocks(n)+'</div>').join('')
 if(v.type==='line')picture.innerHTML='<div class="line">'+v.row.map(n=>'<b>'+n+'</b>').join('')+'</div>'
 if(v.type==='jump'){
  const distance=v.gap?'?':v.b
  const label=(v.minus?'−':'+')+distance
  let ends=[v.a,v.gap?v.total:'?']
  if(v.minus)ends.reverse()
  picture.innerHTML='<div class="jump"><b>'+ends[0]+'</b><span>'+label+'<em>'+(v.minus?'⟵':'⟶')+'</em></span><b>'+ends[1]+'</b></div>'
 }
}
function score(){
 $('#score').textContent=round.stars+' / 10'
 $('#progress').setAttribute('aria-label','Fortschritt anzeigen, '+round.stars+' von 10 Sternen')
}
function render(){
 const moveFocus=choices.contains(document.activeElement)
 busy=false;score()
 ear.hidden=true
 const q=round.task,v=q.visual
 $('main .helpers').hidden=false
 eq.className='';message.className=''
 picture.replaceChildren()
 if(q.text.includes('=')){
  eq.innerHTML=q.text.split(' ').map(value=>value==='?'?'<span id="result">?</span>':'<span>'+value+'</span>').join('')
  if(level>0)eq.className='wide'
 }else{
  eq.textContent=q.text;eq.className='words'
 }
 model(v)
 choices.replaceChildren()
 q.options.forEach(value=>{
  const btn=document.createElement('button')
  btn.textContent=value
  if(q.wrong?.includes(value)){btn.disabled=true;btn.className='wrong'}
  btn.onclick=()=>answer(btn,value)
  choices.append(btn)
 })
 message.textContent=q.prompt
 if(moveFocus)choices.querySelector('button:enabled')?.focus({preventScroll:true})
 const full=activity===0?q.intro!==false:!familiarMath()&&round.stars===0
 if(activity===0)message.insertAdjacentHTML('afterbegin',mixedIcon(q))
 guide(mathSpeech(q,full),'#card')
 if(q.asked)hint(false)
 else if(q.helped) message.textContent='Versuch es noch mal!'
}
function hint(read=true){
 if(busy)return
 const q=round.task
 q.asked=true; q.helped=true
 message.className='explain'
 message.textContent=q.hint
 if(read)say(mathHint(q),message)
 save()
}
$('#hint').onclick=hint
$('#listen').hidden=!window.speechSynthesis
$('#listen').onclick=()=>replay()
function answer(btn,value){
 if(busy)return
 stopVoice()
 const q=round.task
 if(value!==q.answer){
  btn.disabled=true;btn.className='wrong';say(phrases.wrong,message)
  if(document.activeElement===document.body)choices.querySelector('button:enabled')?.focus({preventScroll:true})
  ;(q.wrong??=[]).push(value)
  q.helped=true
  if(!q.asked)message.textContent='Versuch es noch mal!'
  save()
  return
 }
 busy=true;btn.className='yes'
 if($('#result')){
  $('#result').textContent=value;$('#result').className='yes'
 }
 creditTask(q,q.helped)
 message.className=''
 message.textContent=pick(['Prima!','Genau richtig!','Gut überlegt!'])
 if(!q.asked)guide(phrases.correct,message)
 celebrate()
 const advance=showRoundTask
 if(q.asked){
  message.className='explain'
  message.textContent=explain(q)
  const solution=spokenSolution(message.textContent)
  guide(joinWords(phrases.correct,solution,phrases.continue),message,false)
  say(joinWords(phrases.correct,solution,!familiarMath()&&phrases.continue),message)
  replayButton()
  $('main .helpers').hidden=true
  choices.innerHTML='<button class="end yes">Weiter ›</button>'
  choices.firstChild.onclick=advance
  choices.firstChild.focus({preventScroll:true})
 }else timer=setTimeout(advance,1250)
}
function finish(){
 replayButton()
 eq.className='words';eq.textContent='10 Sterne! Geschafft!'
 picture.innerHTML=star.repeat(10)
 $('main .helpers').hidden=true
 message.textContent='Noch eine Runde?'
 choices.innerHTML='<button>Nochmal</button><button>'+(level<3?'Nächste Stufe':'Übungen')+'</button>'
 for(const btn of choices.children)btn.className='end'
 choices.firstChild.focus({preventScroll:true})
 guide(level<3?phrases.mathEnd:phrases.lastEnd,choices)
 choices.firstChild.onclick=()=>start(level,activity)
 choices.lastChild.onclick=()=>level<3?start(level+1,activity):library()
 celebrate()
}
$('#progress').onclick=()=>{
 const total=totalStars()
 $('#summary').textContent=total?starsText(total)+' gesammelt':'Löse eine Aufgabe und hol dir deinen ersten Stern!'
 $('#details').replaceChildren()
 limits.forEach((max,l)=>{
  const rows=titles.map((title,a)=>{
   const r=current(l,a)
   return r?.total?'<tr><td>'+title+'</td><td>'+r.total+'</td><td>'+r.independent+' / '+r.total+'</td></tr>':''
  }).join('')
  if(rows)$('#details').insertAdjacentHTML('beforeend','<h3>Stufe '+(l+1)+' · Bis '+max+'</h3><table><tr><th>Übung</th><th>Sterne</th><th>Auf Anhieb</th></tr>'+rows+'</table>')
 })
 const practice=Object.entries(state.rounds).filter(([,r])=>r.total>r.independent)
 practice.sort(([,a],[,b])=>a.independent/a.total-b.independent/b.total)
 if(practice.length){
  const [l,a]=practice[0][0].split('-').map(Number)
  const btn=document.createElement('button')
  btn.className='primary'
  btn.textContent='Noch mal üben · Stufe '+(l+1)+' · '+titles[a]
  btn.onclick=()=>{report.close();start(l,a)}
  $('#details').prepend(btn)
 }
 topicReport()
 report.showModal()
}
