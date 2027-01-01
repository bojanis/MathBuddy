"""Mit Playwright und lokalem Chromium ausführen."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright

url = argv[1] if len(argv)>1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    errors=[]
    page=browser.new_page(viewport={'width':375,'height':750},reduced_motion='reduce')
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.set_default_timeout(4000)
    page.goto(url)
    page.click('#quiet')
    assert page.locator('html').get_attribute('lang')=='de'
    assert page.title()=='Mathe-Dino'
    assert page.url==url
    assert page.locator('html').get_attribute('translate')=='no'
    assert page.inner_text('#routes button:first-child').startswith('Rechnen')
    page.click('#routes button:first-child')
    assert page.inner_text('#play b')=='Spielen'
    assert page.inner_text('#listen')=='Vorlesen'
    assert 'Gemischt' in page.inner_text('#activities')
    page.click('#levels button:nth-child(2)')
    page.click('#play')
    assert page.evaluate('level===1 && activity===0')
    page.click('#hint')
    before=page.evaluate('round.task')
    page.evaluate('''() => {
      const old=JSON.parse(localStorage.getItem(storeKey))
      const task=old.rounds['1-0'].task
      task.prompt='???'
      task.hint='???'
      localStorage.setItem(storeKey,JSON.stringify(old))
    }''')
    page.reload()
    page.click('#routes button:first-child')
    page.click('#play')
    assert page.evaluate('round.task')==before
    page.evaluate("choices.children[round.task.options.indexOf(round.task.answer)].click()")
    page.click('#choices .end')
    page.click('#library')
    page.click('#levels button:nth-child(4)')
    page.click('#activities button:nth-child(7)')
    assert page.evaluate('level===3 && activity===6')
    page.click('#library')
    page.click('#levels button:nth-child(2)')
    page.click('#play')
    assert page.evaluate('round.stars===1 && level===1 && activity===0')
    page.click('#progress')
    assert '0 / 1' in page.inner_text('#details')
    page.click('#report form button')
    page.click('#sound')
    page.evaluate('localStorage.clear()')
    page.reload()
    page.add_script_tag(content=(Path(__file__).parent/'solve.js').read_text())
    page.evaluate('''() => {
      const check=(test,detail)=>{if(!test)throw Error(detail)}
      const queue=[]
      let spoken
      speechSynthesis.speak=utterance=>{spoken=utterance}
      window.setTimeout=f=>queue.push(f)
      check(state.muted,'Stumm starten')
      $('#quiet').click()
      start(0,0)
      $('#listen').click()
      check(!spoken && $('#audioChoice').open,'Erst fragen')
      $('#quiet').click()
      check(!spoken && state.muted && !$('#audioChoice').open,'Stumm bleiben')
      $('#listen').click()
      $('#speakNow').click()
      check(!state.muted && !$('#audioChoice').open && spoken.lang==='de-DE','Vorlesen nach Zustimmung')
      for(let l=0;l<4;l++){
        for(let a=0;a<8;a++){
          start(l,a)
          for(let index=0; index<10;index++){
            const q=round.task
            check(document.body.scrollWidth <= innerWidth,JSON.stringify(q))
            if(q.id){
              check(!study.hidden&&lesson.mixed,'Gemischte Themenaufgabe')
              if(index===1)study.querySelector('[data-tip]').click()
              solveStudy(q)
              check(round.stars===index+1,'Sterne in Gemischt')
              study.querySelector('[data-next]').click()
              continue
            }
            $('#listen').click()
            check(spoken.lang==='de-DE' && spoken.text.includes(' oder '),'Vorlesesprache')
            const btn=choices.children[q.options.indexOf(q.answer)]
            if(index===1){
              choices.children[q.options.findIndex(x=>x!==q.answer)].click()
              check(q.helped && !q.asked && message.textContent!==q.hint && round.stars===index,'Fehlversuch')
            }
            btn.click()
            check(round.stars===index+1,'Punktestand')
            if(q.asked)choices.firstChild.click()
            else queue.shift()()
          }
          check(round.independent===9 && choices.textContent.includes('Nochmal'),'Rundenende')
        }
      }
      check(totalStars()===320,'Gesamtstand')
      start(0,0)
      check(round.stars===0 && round.total===10,'Wiederholung')
    }''')
    # Eine Themenrunde und eine Eingabe in Gemischt unabhängig speichern.
    page.evaluate('''() => {
      setMuted(true)
      openTopic('plus10')
      $('[data-key="4"]').click()
      start(0,0)
      while(mixControl(round.task)!=='key'){
        const q=round.task
        if(q.id){solveStudy(q);$('[data-next]').click()}
        else{
          choices.children[q.options.indexOf(q.answer)].click()
          showRoundTask()
        }
      }
      $('[data-key="0"]').click()
    }''')
    saved=page.evaluate('({round,book})')
    assert saved['round']['task']['input']==[0]
    page.reload()
    page.click('#routes button:first-child')
    page.click('#play')
    assert page.evaluate('({round,book})')==saved
    page.add_script_tag(content=(Path(__file__).parent/'solve.js').read_text())
    page.evaluate('''() => {
      const q=round.task
      for(let i=1;i<q.answer.length;i++){
        $('[data-field="'+i+'"]').click()
        $('[data-key="0"]').click()
      }
      $('[data-check]').click()
      if(!q.missed)throw Error('Fehlversuch')
      solveStudy(q)
      const copy=round.review.find(x=>mixKey(x.task)===mixKey(q))?.task
      if(!copy||copy.input||copy.solved)throw Error('Wiederholung mit Eingabe')
    }''')
    page.reload()
    assert page.evaluate('book')==saved['book']
    assert page.evaluate('current(0,0).total')==saved['round']['total']+1
    assert not errors,errors
    print('Alle 32 Runden, Fehlversuche, Tipps, Neuladen, Aufgabenwechsel, Spielstände und Neustart erfolgreich geprüft')
