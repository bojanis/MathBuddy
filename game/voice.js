const ear=$('#ear'), audioDialog=$('#audioChoice')
const sentence=(id,...args)=>phrases[id].replace(/\{(\d+)\}/g,(_,k)=>args[k])
const joinWords=(...parts)=>parts.filter(Boolean).join(' ')
const optionsSpeech=items=>sentence('either',items.slice(0,-1).join(', '),items.at(-1))
const listening=()=>ear.getAttribute('aria-pressed')==='true'
let activeVoice,lit,repeatText='',repeatTarget,holding=false
function clearSpeech(){
 activeVoice=null
 lit?.classList.remove('speaking')
 lit=null
}
function stopVoice(){
 if(!activeVoice)return
 // Ein verspätetes Ende einer abgebrochenen Ansage darf keine weitere Taste vorlesen.
 clearSpeech()
 window.speechSynthesis?.cancel()
}
function say(text,target,next){
 stopVoice()
 if(!text||state.muted||!state.voiceChoice||!window.speechSynthesis||document.hidden||holding)return
 const u=new SpeechSynthesisUtterance(text)
 u.lang='de-DE'
 const voice=speechSynthesis.getVoices().find(v=>/^de[-_]DE$/i.test(v.lang))
 if(voice)u.voice=voice
 u.rate=.88
 activeVoice=u
 u.onstart=()=>{
  if(activeVoice!==u)return
  lit=typeof target==='string'?$(target):target
  lit?.classList.add('speaking')
 }
 u.onerror=()=>{if(activeVoice===u)clearSpeech()}
 u.onend=()=>{
  if(activeVoice!==u)return
  clearSpeech()
  next?.()
 }
 speechSynthesis.speak(u)
}
function sayClock(q,full,withHint=false){
 // Einzelne Äußerungen statt geschätzter Zeiten oder optionaler Wortgrenzen.
 const parts=[[phrases.clock,'.studyCard']]
 q.choices.forEach((value,k)=>{
  const last=k===q.choices.length-1
  const label=last?'Oder '+clockName(value)+'?':clockName(value)+'.'
  parts.push([label,'#study [data-pick="'+k+'"]'])
 })
 if(full)parts.push([phrases.check,'#study [data-check]'])
 if(withHint)parts.push([topicHint(q),'#study .response'])
 function read(i){
  if(i>=parts.length)return
  const [text,target]=parts[i]
  say(text,target,()=>read(i+1))
 }
 read(0)
}
function replayButton(){
 ear.hidden=!window.speechSynthesis
 ear.classList.add('replay')
 ear.setAttribute('aria-label','Noch einmal hören')
}
function guide(text,target,auto=true){
 repeatText=text
 repeatTarget=target
 if(auto)say(text,target)
}
function replay(){
 if(state.muted)return askAudio()
 if(!study.hidden&&lesson?.tasks&&!lesson.tasks[lesson.index].solved){
  const q=lesson.tasks[lesson.index]
  if(q.hour)return sayClock(q,true,q.hint)
  say(joinWords(topicSpeech(q,true),q.hint&&topicHint(q)),'.studyCard')
 }else if(!main.hidden&&!busy){
  say(joinWords(mathSpeech(round.task,true),round.task.asked&&mathHint(round.task)),'#card')
 }else say(repeatText,repeatTarget)
}
function previewMode(on){
 ear.setAttribute('aria-pressed',String(on))
 ear.querySelector('b').textContent=on?'Wähle':'Zuhören'
}
function resetVoice(){
 stopVoice()
 previewMode(false)
 repeatText=''
 const menu=['front','practice','hub'].includes(document.body.dataset.page)
 ear.hidden=!window.speechSynthesis||(!menu&&document.body.dataset.page!=='wall'&&document.body.dataset.page!=='duel')
 ear.classList.toggle('replay',!menu)
 ear.setAttribute('aria-label',menu?'Zuhören':'Noch einmal hören')
}
function askAudio(){
 $('#audioTitle').textContent=state.voiceChoice?'Ton einschalten?':'Dino spricht?'
 audioDialog.showModal()
}
function chooseAudio(muted){
 audioDialog.close()
 state.voiceChoice=true
 setMuted(muted)
 if(muted){previewMode(false);return}
 if(listening())say(phrases.listen,ear)
 else replay()
}
$('#quiet').onclick=()=>chooseAudio(true)
$('#speakNow').onclick=()=>chooseAudio(false)
audioDialog.oncancel=e=>{e.preventDefault();chooseAudio(true)}
ear.onclick=()=>{
 if(ear.classList.contains('replay'))return replay()
 previewMode(!listening())
 if(!listening())return
 if(state.muted)return askAudio()
 say(phrases.listen,ear)
}
function previewButton(btn){
 const index=Array.from(btn.parentElement.children).indexOf(btn)
 if(btn.closest('#routes'))return index?phrases.puzzles:phrases.arithmetic
 if(btn.closest('#levels'))return sentence('level',index+1,limits[index])
 if(btn.closest('#activities'))return menuLines.levels[index]
 if(btn.closest('.domains'))return menuLines.groups[index]
 if(btn.closest('.skills'))return previews[btn.dataset.id]
 if(btn.closest('.picker')){
  const key=btn.parentElement.dataset.key
  if(key==='max')return sentence('wallLimit',btn.dataset.value)
  if(key==='dinoFirst')return index?phrases.meFirst:phrases.youFirst
  return menuLines[key][index]
 }
 if(btn.id==='play')return sentence('play',menuLines.levels[state.lastActivity?.[state.level]??0],limits[state.level])
 if(btn.id==='goWall')return phrases.startWall
 if(btn.id==='goDuel')return phrases.startDuel
 return btn.id==='byLevel'?phrases.byLevel:phrases.byTopic
}
function interrupt(){
 stopVoice()
 if(playingTone){playingTone.stop();playingTone=null}
}
document.addEventListener('pointerdown',interrupt,true)
document.addEventListener('keydown',interrupt,true)
document.addEventListener('click',event=>{
 interrupt()
 const btn=event.target.closest('button')
 if(!btn||btn===ear||btn.closest('dialog'))return
 if(listening()){
  previewMode(false)
  if(btn.closest('#home,.modes')){
   event.preventDefault()
   event.stopImmediatePropagation()
   say(joinWords(previewButton(btn),phrases.again),btn)
  }
 }
},true)
function pauseVoice(){holding=true;interrupt();previewMode(false)}
function resumeVoice(){holding=document.hidden}
window.addEventListener('pagehide',pauseVoice)
window.addEventListener('blur',pauseVoice)
window.addEventListener('pageshow',resumeVoice)
window.addEventListener('focus',resumeVoice)
document.addEventListener('visibilitychange',()=>document.hidden?pauseVoice():resumeVoice())

function familiarMath(){
 return round.total-round.stars>=20
}
function spokenSolution(solution){
 return solution.replaceAll(' + ',' plus ').replaceAll(' − ',' minus ').replaceAll(' = ',' ist ')
}
function mathSpeech(q,full){
 const v=q.visual
 let question
 if(v.story)question=q.text
 else if(v.type==='pair')question=q.text
 else if(v.type==='line')question=sentence('series',v.row.map(n=>n==='?'?phrases.blank:n).join(', '))
 else if(v.type==='blocks')question=level?phrases.quantity:phrases.count
 else if(v.gap)question=sentence('missing',v.a,v.total)
 else question=sentence(v.minus?'difference':'sum',v.a,v.b)
 return joinWords(question,(full||q.cue)&&phrases.choose,full&&optionsSpeech(q.options))
}
function mathHint(q){
 const v=q.visual,h=spokenHints
 if(v.type==='blocks')return level?h.blocks:h.count
 if(v.type==='line')return h.line
 if(v.type==='pair')return h.pair
 if(v.gap)return h.gap
 if(v.type==='apples')return v.minus?h.taken:h.apples
 if(v.b%10===0)return h.tens
 if(v.minus)return v.a>10&&v.total<10?h.down:h.subtract
 return v.a%10+v.b>10?h.up:h.add
}
function clockName(value){
 const [hour,m]=value.split(':').map(Number)
 const names=['zwölf','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf']
 if(!m)return sentence('hour',hour===1?'ein':names[hour%12])
 return sentence(m===15?'quarterAfter':m===30?'halfHour':'quarterBefore',names[(hour+(m===15?0:1))%12])
}
function topicHint(q){
 if(q.id==='shape')return spokenHints[['circle','square','triangle','rectangle'][shapeNames.indexOf(q.lines[0])]]
 if(q.id==='small')return spokenHints[q.lines[0].includes('−')?'subtract':'add']
 if(q.id==='chart'&&q.pictures)return spokenHints.most
 if(q.id==='tensCompare')return spokenHints.compare
 return spokenHints[q.id]
}
function topicSpeech(q,full){
 const line=q.lines[0]||''
 const nums=s=>(s.match(/\d+/g)||[]).map(Number)
 const [a,b,c]=nums(line),p=phrases,s=sentence
 const how=words=>full&&words
 const question=(text)=>s(text.includes('−')?'difference':'sum',...nums(text))
 const original=()=>s(line.includes('−')?'subPart':'part',a,b,c)
 let text
 switch(q.id){
 case 'count':text=p.count;break
 case 'neighbors':text=s('neighbors',a);break
 case 'sort':text=joinWords(p.sort,how(p.sortHow));break
 case 'compare':case 'tensCompare':text=joinWords(q.dots?p.compare:s('compareNumbers',a,b),q.dots?p.dotSigns:p.signs);break
 case 'bonds':text=s('bonds',a);break
 case 'split':text=s('split',q.sum);break
 case 'small':case 'tensAdd':case 'tensSub':text=question(line);break
 case 'near':case 'related':text=joinWords(original(),question(q.lines[1]));break
 case 'swap':text=joinWords(original(),p.swap);break
 case 'inverse':text=joinWords(original(),s('inverse',...nums(q.lines[1])));break
 case 'train':text=joinWords(s('train',a,b),how(p.trainHow));break
 case 'table':text=joinWords(p.table,how(p.tableHow));break
 case 'plus10':case 'minus10':
  text=joinWords(s(q.id==='plus10'?'bridgeUp':'bridgeDown',a,b),(full||q.cue)&&s('bridgeHow',b),q.at===1?p.remainder:q.at===2?p.result:'')
  break
 case 'double':text=s('double',a);break
 case 'half':text=joinWords(s('half',a),(full||q.cue)&&p.halves);break
 case 'parity':text=joinWords(s('parity',a),(full||q.slot)&&p.parityButtons);break
 case 'sticks':text=joinWords(p.sticks,how(p.stickHow));break
 case 'tensLine':text=s('series',line.split(/\s+/).map(v=>v==='_'?p.blank:v).join(', '));break
 case 'money':text=joinWords(p.money,q.unit==='ct'?p.cent:p.euro);break
 case 'pay':text=joinWords(s('pay',a),how(p.payHow));break
 case 'clock':return p.clock
 case 'chart':text=q.pictures?p.most:joinWords(q.prompt,how(p.chartHow));break
 case 'shape':text=s('shape',(line==='Kreis'?'der ':'das ')+line);break
 case 'position':text=joinWords(p.position,(full||q.cue)&&p.arrows);break
 case 'pattern':text=p.pattern;break
 case 'mirror':text=joinWords(p.mirror,how(p.mirrorHow));break
 }
 const number=!q.mirror&&!q.pay&&!q.choices&&!q.order&&!q.bridge&&!q.coins&&!q.twins
 const controls=full||q.cue
 const pickCue=q.cue&&q.choices&&!['chart','position','parity'].includes(q.id)&&p.choose
 const keyCue=controls&&number&&(q.answer.length>1?p.keys:p.key)
 return joinWords(text,pickCue,keyCue,fieldArrow(q)&&p.arrow,controls&&p.check)
}
function topicResult(q){
 const last=lesson.mixed?lesson.position===10:lesson.index===2
 return joinWords(q.hour?sentence('clockDone',clockName(q.input[0])):phrases.correct,last?phrases.done:phrases.continue)
}
function announceTopic(){
 const q=lesson.tasks[lesson.index]
 const same=lesson.tasks.slice(0,lesson.index).some(t=>!!t.pictures===!!q.pictures&&!!t.dots===!!q.dots)
 const familiar=lesson.mixed?familiarMath()&&lesson.position<10:lesson.total-lesson.index-Number(!!q.solved)>=6
 const full=lesson.mixed?q.intro:!same&&!familiar
 if(q.solved){
  guide(topicResult(q),'.studyCard',false)
  const brief=q.hour?sentence('clockDone',clockName(q.input[0])):phrases.correct
  say(familiar?brief:repeatText,'.studyCard')
 }else if(q.hour)sayClock(q,full||q.cue)
 else guide(topicSpeech(q,full),'.studyCard')
}
function wallSpeech(fresh){
 const w=walls.walls[walls.index],p=phrases
 if(w.solved){
  const all=walls.stage===3&&allFound(puzzles.solutions[w.fixed[5]]||[],w.fixed[5])
  return guide(joinWords(all?p.complete:w.duplicate?p.duplicate:p.wallGood,walls.index===2?p.done:p.continue,$('#another')&&p.wallMore),'#wall')
 }
 if(selectedError!==null)return guide(p.wallError,'.conflict')
 if(w.duplicate)return guide(joinWords(p.duplicate,p.wallExtra),'#wall')
 const full=joinWords(p.wall,p.build,p.check)
 guide(full,'#wall',false)
 if(fresh)say(w.extra?p.wallExtra:w.values.includes(null)?(walls.index===0&&!(walls.completed>=2)?full:p.nextWall):p.wallFull,'#wall')
}
function duelSpeech(first){
 const {left,dinoTurn,winner}=duelState(duel),p=phrases
 const familiar=puzzles.completedDuels>=2
 if(winner==='child')return guide(joinWords(p.win,duel.strength<2?p.challenge:p.winMenu),'#moves')
 if(winner==='dino')return guide(joinWords(p.lose,duel.strength===2&&p.changeStart),'#moves')
 if(duel.dinoFirst===null){
  const choose=joinWords(sentence('eggs',left),p.first)
  guide(joinWords(p.duel,choose),'#moves',false)
  return say(familiar?choose:repeatText,'#moves')
 }
 if(dinoTurn)return guide(p.dinoTurn,'#turn',false)
 const move=duel.moves.at(-1)
 const turn=left===1?p.one:p.turn
 guide(joinWords(p.duel,turn),'#moves',false)
 const taken=move===1?p.takeOne:move===2?p.takeTwo:''
 const introduce=first&&!familiar
 say(joinWords(introduce&&p.duel,taken,(!familiar||!taken||left===1)&&turn),'#moves')
}

// Beim Tippen bleiben dieselben Tasten und das aktive Element im Dokument.
let renderedQuestion
function updateStudy(markup,q){
 if(renderedQuestion!==q||q.solved){
  renderedQuestion=q
  study.innerHTML=markup
  return
 }
 const focused=document.activeElement
 const next=document.createElement('div')
 next.innerHTML=markup
 function sync(current,fresh){
  if(current.isEqualNode(fresh))return
  if(current.nodeType===3){current.nodeValue=fresh.nodeValue;return}
  for(const name of current.getAttributeNames()){
   if(!fresh.hasAttribute(name))current.removeAttribute(name)
  }
  for(const attr of fresh.attributes){
   if(current.getAttribute(attr.name)!==attr.value)current.setAttribute(attr.name,attr.value)
  }
  children(current,fresh)
 }
 function children(parent,source){
  const nodes=Array.from(source.childNodes)
  nodes.forEach((node,i)=>{
   const old=parent.childNodes[i]
   if(!old)parent.append(node)
   else if(old.nodeName!==node.nodeName)old.replaceWith(node)
   else sync(old,node)
  })
  while(parent.childNodes.length>nodes.length)parent.lastChild.remove()
 }
 children(study,next)
 if(focused?.disabled&&study.contains(focused))study.querySelector('[data-key]:enabled,[data-check]:enabled')?.focus({preventScroll:true})
}
function rememberFocus(container){
 const prev=document.activeElement
 if(!container.contains(prev))return ()=>{}
 const group=prev.closest('#wall,#numbers,#moves,.feedback')
 const index=group?[...group.querySelectorAll('button')].indexOf(prev):-1
 return ()=>{
  const scope=group?.id?document.getElementById(group.id):container.querySelector('.feedback')
  const target=prev.id?document.getElementById(prev.id):scope?.querySelectorAll('button')[index]
  const fallback=container.querySelector('#nextWall,#done,#moves button:enabled,#wall [aria-pressed=true],#check:enabled')
  ;(target&&!target.disabled?target:fallback)?.focus({preventScroll:true})
 }
}
