"""Prüft die tatsächlichen deutschen Sprachanfragen, ohne eine installierte Stimme vorauszusetzen."""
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
    walkthrough="""silent=>{
      const check=(v,why)=>{if(!v)throw Error(why)}
      const hears=text=>check(silent?!pending:pending?.text.includes(text),text+' / '+pending?.text)
      const tap=s=>{const b=$(s);check(b&&!b.disabled,s);b.click()}
      const sayCount=logVoice.length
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
