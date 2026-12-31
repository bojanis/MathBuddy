"""Run with Playwright and a local Chromium browser."""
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
    page.click('#levels button:nth-child(2)')
    page.click('#play')
    assert page.evaluate('level===1 && activity===0')
    page.click('#hint')
    before=page.evaluate('round.task')
    page.reload()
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
      window.setTimeout=f=>queue.push(f)
      sound.click()
      for(let l=0;l<4;l++){
        for(let a=0;a<8;a++){
          start(l,a)
          for(let index=0; index<10;index++){
            const q=round.task
            check(document.body.scrollWidth <= innerWidth,JSON.stringify(q))
            const btn=choices.children[q.options.indexOf(q.answer)]
            if(index===1){
              choices.children[q.options.findIndex(x=>x!==q.answer)].click()
              check(q.helped && round.stars===index,'wrong answer')
            }
            btn.click()
            check(round.stars===index+1,'score')
            if(q.helped)choices.firstChild.click()
            else queue.shift()()
          }
          check(round.independent===9 && choices.textContent.includes('Play again'),'finish')
        }
      }
      check(totalStars()===320,'total')
      start(0,0)
      check(round.stars===0 && round.total===10,'replay')
    }''')
    assert not errors,errors
    print('Passed all 32 rounds, wrong answers, hints, reload, switching, progress and replay')
