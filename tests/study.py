"""Direktwahl, Eingabewege, Wiederaufnahme und Platz am Bildschirm."""
from sys import argv
from shutil import which
from playwright.sync_api import sync_playwright

url=argv[1] if len(argv)>1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    p=browser.new_page(viewport=dict(width=375,height=548),has_touch=True,is_mobile=True,reduced_motion='reduce')
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(url)
    p.click('#quiet')
    p.tap('#routes button:first-child')
    p.tap('#byTopic')
    p.tap('.domains button:nth-child(3)')
    p.tap('[data-id="plus10"]')
    p.evaluate('()=>{window.voices=[];speechSynthesis.speak=u=>voices.push(u.text)}')
    p.tap('[data-read]')
    p.tap('#quiet')
    assert p.evaluate('state.muted&&voices.length===0')
    p.tap('[data-tip]')
    p.tap('[data-read]')
    p.tap('#speakNow')
    assert p.evaluate('!state.muted&&voices[0].includes("Wie viel fehlt")')
    p.tap('#sound')
    p.tap('[data-key="1"]')
    p.tap('#library')
    p.tap('.domains button:nth-child(5)')
    p.tap('[data-id="pay"]')
    p.tap('[data-key="1"]')
    p.tap('[data-check]')
    p.tap('#library')
    p.tap('.domains button:nth-child(6)')
    p.tap('[data-id="mirror"]')
    p.tap('[data-tile="7"]')
    saved=p.evaluate('book')
    p.reload()
    p.tap('#routes button:first-child')
    p.tap('[data-id="mirror"]')
    assert saved==p.evaluate('book')
    assert p.get_attribute('[data-tile="7"]','aria-pressed')=='true'
    p.tap('#library')
    p.tap('.domains button:nth-child(5)')
    p.tap('[data-id="pay"]')
    assert p.evaluate('lesson.tasks[0].missed&&lesson.tasks[0].input[0]===1')
    p.tap('[data-erase]')
    for _ in range(p.evaluate('lesson.tasks[0].answer[0]')):
        p.tap('[data-key="1"]')
    p.tap('[data-check]')
    assert p.evaluate('lesson.total===1&&lesson.independent===0')
    p.reload()
    p.tap('#routes button:first-child')
    p.tap('[data-id="pay"]')
    p.tap('[data-next]')
    assert p.evaluate('lesson.total===1&&lesson.index===1')
    p.tap('#progress')
    assert 'Bezahlen' in p.inner_text('#details')
    p.tap('#report form button')
    p.context.set_offline(True)
    p.evaluate('''() => {
     const tap=s=>{
      const b=study.querySelector(s)
      if(!b||b.disabled)throw Error(lesson.tasks[lesson.index].id+' fehlt: '+s)
      b.click()
     }
     const type=digits=>{for(const n of digits)tap('[data-key="'+n+'"]')}
     for(const [id,fixture,bad,good] of [
       ['split',{sum:5,lines:['_ + _ = 5']},'11','23'],
       ['plus10',{answer:[2,5,15],lines:['8 + 7 = _','8 + _ = 10','10 + _ = _']},'2111','2515']
     ]){
      openTopic(id)
      const q=Object.assign(lesson.tasks[0],fixture,{input:[],at:0})
      renderTopic()
      type(bad);tap('[data-check]')
      if(!q.missed)throw Error(id)
      type(good);tap('[data-check]')
      if(!q.solved)throw Error(JSON.stringify(q))
     }
     delete book.rounds.split
     openTopic('split')
     lesson.index=2
     Object.assign(lesson.tasks[2],{sum:15,lines:['_ + _ = 15']})
     renderTopic()
     type('1');tap('[data-switch]');type('14');tap('[data-check]')
     if(!lesson.tasks[2].solved)throw Error('Zwei Stellen')
     openTopic('money')
     lesson.index=1
     Object.assign(lesson.tasks[1],{coins:[50,2,1],answer:[53]})
     renderTopic()
     tap('[data-key="5"]')
     tap('[data-key="3"]')
     tap('[data-check]')
     if(!lesson.tasks[1].solved)throw Error('53 Cent')
     for(const id in skills){
      delete book.rounds[id]
      openTopic(id)
      for(let i=0;i<3;i++){
       const q=lesson.tasks[i]
       if(i===1)tap('[data-tip]')
       if(q.pay)for(let n=0;n<q.answer[0];n++)tap('[data-key="1"]')
       else if(q.mirror)for(const k of q.answer)tap('[data-tile="'+k+'"]')
       else if(q.choices)tap('[data-pick="'+q.choices.indexOf(q.answer[0])+'"]')
       else if(q.order)for(const v of q.answer)tap('[data-key="'+v+'"]')
       else q.answer.forEach((v,k)=>{
        tap('[data-field="'+k+'"]')
        for(const digit of String(v))tap('[data-key="'+digit+'"]')
       })
       tap('[data-check]')
       if(!q.solved)throw Error(JSON.stringify(q))
       tap('[data-next]')
      }
      if(lesson.total!==3||lesson.independent!==2||lesson.tasks)throw Error(id)
      tap('[data-exit]')
     }
     if(topicStars()!==93)throw Error('Sterne')
    }''')
    for w,h in [(375,548),(548,375),(375,667),(667,375),(390,844),(844,390),(768,1024),(1024,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        overflow=p.evaluate('''()=>{
         const out=[]
         function fits(el,label){
          const box=el.getBoundingClientRect()
          if(box.bottom>innerHeight||document.documentElement.scrollWidth>innerWidth)out.push([label,box.bottom,document.documentElement.scrollWidth])
         }
         for(let k=0;k<domains.length;k++){
          book.group=k
          for(const id in domains[k][2]){
           openTopic(id)
           for(let i=0;i<3;i++){
            lesson.index=i
            const q=lesson.tasks[i]
            q.hint=true
            if(q.pay)q.input=Array(20).fill(1)
            renderTopic()
            fits(study,id)
           }
          }
          library()
          fits($('#topics'),domains[k][0])
         }
         return out
        }''')
        assert not overflow,(w,h,overflow)
        print(w,h,'OK',flush=True)
    assert not errors,errors
    browser.close()
    print('31 Themenrunden, Sterne, Speichern, Ton und Verbindungsabbruch geprüft')
