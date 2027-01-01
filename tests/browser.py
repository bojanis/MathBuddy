"""Mit Playwright und lokalem Chromium ausführen."""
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
    assert not errors,errors
    print('Alle 32 Runden, Fehlversuche, Tipps, Neuladen, Aufgabenwechsel, Spielstände und Neustart erfolgreich geprüft')
