"""Prüft die tatsächlichen deutschen Sprachanfragen, ohne eine installierte Stimme vorauszusetzen."""
from pathlib import Path
from sys import argv
from shutil import which
from playwright.sync_api import sync_playwright
url=argv[1] if len(argv)>1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport=dict(width=375,height=548),has_touch=True,is_mobile=True,reduced_motion='reduce')
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.add_init_script('''
      window.logVoice=[]
      window.pending=null
      window.tones=0
      window.collisions=0
      speechSynthesis.speak=u=>{
       if(pending)collisions++
       if(u.lang!=='de-DE'||!u.text||/undefined|NaN|Lücke|[{}_=]/.test(u.text))throw Error(u.text)
       pending=u
       u.onstart?.()
       logVoice.push(u.text)
      }
      speechSynthesis.cancel=()=>{pending=null}
      window.AudioContext=class{ createOscillator(){tones++;throw Error('Testton')} }
    ''')
    p.goto(url)
    ev=p.evaluate
    assert ev('!logVoice.length&&audioDialog.open')
    assert ev('''() => {
      for(const [t,name] of [['2:15','Viertel nach zwei'],['2:30','halb drei'],['2:45','Viertel vor drei'],['12:45','Viertel vor eins'],['1:00','ein Uhr']]){
        if(clockName(t)!==name)return false
      }
      return true
    }''')
    p.tap('#speakNow')
    assert ev('pending.text===phrases.home')
    p.tap('#ear')
    p.tap('#routes button:first-child')
    assert ev("pending.text.includes('Stufe')&&document.body.dataset.page==='front'&&!listening()")
    p.tap('#routes button:first-child')
    p.tap('#byTopic')
    p.tap('.domains button:nth-child(3)')
    p.tap('#ear')
    p.tap('[data-id="plus10"]')
    assert ev("pending.text.includes('Plusrechnen')&&!home.hidden")
    p.tap('[data-id="plus10"]')
    p.focus('[data-key="1"]')
    p.keyboard.press('Enter')
    assert ev("!pending&&document.activeElement.dataset.key==='1'&&lesson.tasks[0].at===1")
    p.tap('[data-read]')
    assert ev('pending.text.includes("zweite Sprung")')
    p.tap('[data-tip]')
    assert ev('pending.text===spokenHints.plus10')
    p.tap('#sound')
    assert ev('!pending&&state.muted')
    p.reload()
    assert ev('!audioDialog.open&&state.muted&&!pending')
    p.tap('#sound')
    assert ev('!!pending')
    p.mouse.click(10,490)
    assert ev('!pending')
    p.tap('#ear')
    ev("window.dispatchEvent(new Event('pagehide'))")
    assert ev('!pending&&!listening()')
    ev("window.dispatchEvent(new Event('pageshow'))")
    # Simulierte Beginn- und Ende-Ereignisse. Auch ein verspätetes Ende nach
    # einem Abbruch darf keine neue Markierung und keine weitere Ansage auslösen.
    ev('''() => {
      const check=(v,why)=>{if(!v)throw Error(why)}
      const end=()=>{const old=pending;pending=null;old.onend()}
      const tap=s=>$(s).click()
      openTopic('clock')
      const q=lesson.tasks[0]
      check(q.minutes===0&&q.choices.every(t=>t.endsWith(':00')),'Volle Stunde')
      check(pending.text===phrases.clock,'Uhrstart')
      end()
      const stale=pending
      check($('#study [data-pick="0"]').classList.contains('speaking'),'Erste Uhrzeit')
      tap('#study [data-pick="1"]')
      stale.onend()
      check(!pending&&!$('.speaking'),'Abbruch')
      q.choices=['2:45','2:15','2:30']
      q.hour=2;q.minutes=45;q.answer=['2:45']
      renderTopic()
      tap('[data-read]')
      const labels=['Viertel vor drei','Viertel nach zwei','halb drei']
      for(let k=0;k<3;k++){
       end()
       check(pending.text.includes(labels[k]),pending.text)
       check(document.querySelectorAll('.speaking').length===1&&$('.speaking').dataset.pick===String(k),'Markierung')
      }
      end()
      check(pending.text===phrases.check,'Haken')
      end()
      check(!pending&&!$('.speaking'),'Ende')
      tap('[data-read]');end()
      const prev=pending
      tap('#sound');prev.onend()
      check(!pending&&!$('.speaking'),'Stumm')
      tap('#sound');end()
      const old=pending
      window.dispatchEvent(new Event('pagehide'));old.onend()
      check(!pending&&!$('.speaking'),'Verlassen')
      window.dispatchEvent(new Event('pageshow'))
      openTopic('count')
      lesson.total=3;announceTopic()
      check(pending.text.includes(phrases.key),'Zweite Runde')
      lesson.total=6;announceTopic()
      check(pending.text===phrases.count,'Dritte Runde')
      tap('[data-read]')
      check(pending.text.includes(phrases.key),'Volle Erklärung')
      for(const digit of String(lesson.tasks[0].answer[0]))tap('[data-key="'+digit+'"]')
      tap('[data-check]')
      check(pending.text===phrases.correct,'Kurzes Lob')
      tap('#ear')
      check(pending.text.includes(phrases.continue),'Rückmeldung wiederholen')
      start(1,1)
      round.total=20
      round.task=describeTask({visual:{type:'frames',a:5,b:6,total:11,minus:false},answer:11,options:[10,11,12]},1)
      render()
      check(pending.text==='Wie viel ist 5 plus 6?','Bekannte Übung')
      tap('#listen')
      check(pending.text.includes('oder'),'Wiederholung')
      tap('#hint')
      check(!pending.text.includes('11'),'Keine Lösung vor der Antwort')
      choices.children[1].click()
      const worked='5 plus 5 ist 10. Danach 10 plus 1 ist 11.'
      check(pending.text.includes(worked),pending.text)
      tap('#ear')
      check(pending.text.includes(worked)&&pending.text.includes(phrases.continue),'Lösung wiederholen')
      check(spokenSolution('14 − 4 = 10. Danach 10 − 2 = 8.')==='14 minus 4 ist 10. Danach 10 minus 2 ist 8.','Minus')
      puzzles.strength=0;puzzles.dinoFirst=false;openDuel()
      duel.moves=[1,1,1,1,1,1];duel.total=7
      playMove(1)
      check(pending.text.includes('stärkerer Dino'),'Stärkerer Dino')
      duel.strength=2;duelScreen()
      check(!pending.text.includes('stärkerer Dino'),'Meister')
      check(puzzles.completedDuels===1,'Doppelzählung')
      puzzles.completedDuels=2;duel.moves=[2,1];duelScreen()
      check(pending.text===phrases.takeOne,'Kurzer Zug')
      tap('#ear')
      check(pending.text.includes(phrases.duel),'Spielregel wiederholen')
      puzzles.stage=0;openWall(true)
      walls.completed=2;wallScreen(true)
      check(pending.text===phrases.nextWall,'Kurze Mauer')
      tap('#ear');check(pending.text.includes(phrases.wall),'Mauer wiederholen')
      puzzles.completedDuels=0
      state.rounds={};book.rounds={};front()
    }''')
    p.add_script_tag(content=(Path(__file__).parent/'solve.js').read_text())
    # Nach zwei gemischten Runden bleibt der Pfeil auf Wunsch hörbar.
    ev("""() => {
      for(let n=0;n<3;n++){
        start(1,0)
        for(let i=0;i<10;i++){
          const q=round.task
          if(!q.id){
            choices.children[q.options.indexOf(q.answer)].click()
            showRoundTask()
            continue
          }
          solveStudy(q)
          const line=i===9?phrases.done:phrases.continue
          if(!pending.text.includes('Richtig')||pending.text.includes(line)!==(n<2||i===9)){
            throw Error('Gemischt, Runde '+(n+1)+' / '+pending.text)
          }
          $('#ear').click()
          if(!pending.text.includes(line))throw Error('Pfeil wiederholen')
          $('[data-next]').click()
        }
      }
      state.rounds={};front()
    }""")
    walkthrough="""silent=>{
      const check=(v,why)=>{if(!v)throw Error(why)}
      const hears=text=>check(silent?!pending:pending?.text.includes(text),text+' / '+pending?.text)
      const tap=s=>{const b=$(s);check(b&&!b.disabled,s);b.click()}
      const sayCount=logVoice.length
      // Beide kleinen Schritte benutzen die bekannten Fragen, Tipps und Lösungen.
      start(1,0)
      for(const [a,b,minus] of [[8,5,false],[14,6,true]]){
        const task={kind:minus?2:1,visual:{a,b,minus}}
        const steps={mix:{ten:{number:2},last:4,crossings:[]},recent:[],
          review:[{task,afterRound:5,afterDay:localDay(),part:0}]}
        for(const [x,y] of [[a,Math.abs(a-10)],[10,b-Math.abs(a-10)]]){
          steps.mix.ten.small=false
          const q=round.task=smallStep(steps,4)
          showRoundTask()
          hears('Wie viel ist '+x+(minus?' minus ':' plus ')+y+'?')
          tap('#listen');hears(phrases.choose)
          tap('#hint');hears(mathHint(q))
          choices.children[q.options.indexOf(q.answer)].click()
          hears(spokenSolution(explain(q)))
        }
      }
      state.rounds={}
      front();hears('Hallo')
      library()
      const transcript=[]
      book.active=true;book.rounds={}
      for(let k=0;k<domains.length;k++){
       book.group=k;library()
       for(const id in domains[k][2]){
        const selector='.skills [data-id="'+id+'"]'
        if(!silent){
         tap('#ear');tap(selector);hears(previews[id])
         check(!home.hidden,'Vorschau öffnet Spiel')
        }
        tap(selector)
        for(let i=0;i<3;i++){
         const q=lesson.tasks[i]
         hears(topicSpeech(q,i===0).split('.')[0])
         if(!silent)transcript.push([id,pending.text])
         if(!silent){
          tap('[data-read]');hears(topicSpeech(q,true))
         }
         tap('[data-tip]');check(!!topicHint(q),id+' Tipp');hears(topicHint(q))
         if(q.pay)for(let n=0;n<q.answer[0];n++)tap('[data-key="1"]')
         else if(q.mirror)for(const v of q.answer)tap('[data-tile="'+v+'"]')
         else if(q.choices)tap('[data-pick="'+q.choices.indexOf(q.answer[0])+'"]')
         else if(q.order)for(const v of q.answer)tap('[data-key="'+v+'"]')
         else q.answer.forEach((v,j)=>{
          tap('[data-field="'+j+'"]')
          for(const digit of String(v))tap('[data-key="'+digit+'"]')
         })
         check(!pending,'Spricht während der Eingabe')
         tap('[data-check]');hears('Richtig')
         tap('[data-next]')
        }
        hears('Geschafft');tap('[data-exit]')
       }
      }
      for(let a=0;a<8;a++){
       start(0,a)
       for(let i=0;i<10;i++){
        const q=round.task
        if(q.id){
         if(!silent)check(!!pending&&lesson.mixed,'Thema in Gemischt')
         tap('[data-tip]');hears(topicHint(q))
         solveStudy(q);hears('Richtig')
         tap('[data-next]')
         continue
        }
        hears(mathSpeech(q,false))
        if(!silent)transcript.push([a,pending.text])
        if(i===0){
         choices.children[q.options.findIndex(x=>x!==q.answer)].click()
         hears(phrases.wrong)
        }
        if(a===1&&i===0)tap('.apple')
        tap('#hint');hears(mathHint(q))
        choices.children[q.options.indexOf(q.answer)].click()
        hears(phrases.correct)
        tap('#choices .end')
       }
       hears('Zehn Sterne')
      }
      puzzles.max=10;puzzles.stage=3
      hub();hears('Zahlenmauern')
      openWall(true);hears(phrases.wall)
      for(let i=0;i<3;i++){
       const w=walls.walls[i],top=w.fixed[5]
       if(i===0){
        for(let j=0;j<5;j++)tap('#numbers button')
        tap('#check');hears(phrases.wallError)
       }
       for(const [j,n] of [1,1,top-3,2,top-2].entries()){
        tap('#wall [data-id="'+j+'"]');$('#numbers').children[n-1].click()
       }
       tap('#check');check(w.solved,'Mauer')
       if(!silent)check(!!pending,'Mauer-Erfolg')
       tap('#nextWall')
      }
      hears('Drei Mauern')
      for(let strength=0;strength<=2;strength++){
       puzzles.duels={};puzzles.strength=strength;puzzles.dinoFirst=false
       hub();openDuel()
       if(strength===2){
        hears(phrases.first);tap('#moves button')
       }
       if(!silent)check(!pending.text.includes(phrases.first),'Startfrage zur falschen Zeit')
       while(!duelState(duel).winner){
        if(duelState(duel).dinoTurn)playMove(1)
        else tap('#moves .take')
       }
       hears(duelState(duel).winner==='child'?phrases.win:phrases.lose)
      }
      if(silent)check(logVoice.length===sayCount&&tones===0,'Ton trotz Stummschaltung')
      check(!collisions,'Überlappung')
      return transcript
    }"""
    transcript=ev(walkthrough,False)
    for row in transcript[:93]:print(*row)
    assert ev('tones===1')
    ev('tones=0')
    p.tap('#sound')
    assert ev('state.muted&&!pending')
    ev(walkthrough,True)
    p.reload()
    assert ev('!audioDialog.open&&state.muted&&!pending')
    assert not errors,errors
    browser.close()
    print('Hörtexte, Wiederholung, Fokus, Sprechabbruch, stummer Durchgang und Spiele geprüft.')
