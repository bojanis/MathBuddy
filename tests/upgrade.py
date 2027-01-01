"""Vergleicht echte lokale Spielstände vor und nach dem Versionswechsel."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from shutil import which
from tempfile import TemporaryDirectory
import subprocess
import threading
from playwright.sync_api import sync_playwright

previous=True
class Release(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        if not previous:
            return super().do_GET()
        path=self.path.split('?')[0].lstrip('/') or 'index.html'
        if path not in ('game/style.css','index.html','game/lessons.js','game/app.js',
                        'game/fredoka.ttf','game/puzzles.js','game/play.js'):
            self.send_error(404)
            return
        data=subprocess.check_output(['git','show','4171dd9:'+path])
        self.send_response(200)
        self.send_header('Content-type',self.guess_type(path))
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(data)

with ThreadingHTTPServer(('127.0.0.1',0),Release) as server, TemporaryDirectory() as profile, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:%s/'%server.server_port
    def launch():
        browser=pw.chromium.launch_persistent_context(profile,executable_path=which('chromium'),
            viewport={'width':375,'height':548},has_touch=True,is_mobile=True,reduced_motion='reduce')
        p=browser.pages[0]
        p.set_default_timeout(5000)
        p.goto(url)
        if not previous and p.locator("#audioChoice").is_visible():p.click("#quiet")
        return browser,p
    browser,p=launch()
    # Vorversion: eine Rechenaufgabe mit Tipp, eine fertige und eine
    # begonnene Mauer sowie zwei parallele Meister-Partien.
    old=p.evaluate('''() => {
      start(1,2); hint()
      choices.children[round.task.options.indexOf(round.task.answer)].click()
      $('#choices .end').click()
      puzzles.stage=3
      openWall(true)
      for(const n of [2,3,2,5,5])$('#numbers').children[n-1].click()
      $('#check').click();$('#nextWall').click()
      $('#numbers button').click()
      puzzles.max=20
      openWall(true);$('#numbers button').click()
      for(const strength of [0,1,2])for(const first of [false,true]){
        puzzles.strength=strength;puzzles.dinoFirst=first
        openDuel(true)
        if(first)playMove(1)
        playMove(2);playMove(1)
      }
      hub()
      return {state,puzzles}
    }''')
    browser.close()
    previous=False
    browser,p=launch()
    assert p.evaluate('state')==dict(old['state'],voiceChoice=True,muted=True)
    for key in ['walls','duels']:
        assert p.evaluate('puzzles.'+key)==old['puzzles'][key]
    assert p.evaluate("puzzles.solutions[10]")==[[2,3,2]]
    p.tap('#routes button:last-child')
    p.tap('#goDuel')
    assert p.evaluate('duel')==old['puzzles']['duels']['2-true']
    p.evaluate('''() => {
      duel.moves.push(1,2,2)
      duelScreen()
      if(duelState(duel).winner!=='child')throw Error('Sieg')
      $('#moves button').click()
    }''')
    assert p.evaluate('duel')==old['puzzles']['duels']['2-false']
    p.tap('#library')
    p.tap('#goWall')
    assert p.evaluate('walls')==old['puzzles']['walls']['20-3']
    # Ein erreichbarer Fall mit vier Lösungen. Jede Spiegelung zählt.
    p.evaluate('''() => {
      puzzles.max=10;openWall(true)
      walls.walls[0].fixed[5]=walls.walls[0].values[5]=6
      persist();wallScreen()
    }''')
    def enter(vals):
        for i,n in enumerate(vals):
            p.evaluate('''([i,n])=>{
              document.querySelector('[data-id="'+i+'"]').click()
              $('#numbers').children[n-1].click()
            }''',[i,n])
        p.tap('#check')
    enter([1,1,3,2,4])
    p.tap('#another')
    enter([1,1,3,2,4])
    assert 'schon' in p.inner_text('.feedback'),p.inner_text('.feedback')
    assert p.evaluate('puzzles.solutions[6].length===1')
    assert p.locator('#found').get_attribute('aria-label')=='Meine Lösungen anzeigen, 1'
    enter([3,1,1,4,2])
    p.tap('#another')
    p.tap('#numbers button:first-child')
    browser.close()
    browser,p=launch()
    p.tap('#routes button:last-child')
    p.tap('#goWall')
    assert p.evaluate('walls.walls[0].values[0]===1')
    p.tap('#found')
    assert p.locator('#foundList>div').count()==2
    p.tap('#closeList')
    enter([2,1,2,3,3])
    p.tap('#another')
    enter([1,2,1,3,3])
    assert 'Du hast alle gefunden!' in p.inner_text('.feedback')
    assert p.locator('#another').count()==0
    browser.close()
    browser,p=launch()
    p.tap('#routes button:last-child')
    p.tap('#goWall')
    assert 'Du hast alle gefunden!' in p.inner_text('.feedback')
    p.tap('#found')
    assert p.locator('#foundList>div').count()==4
    p.tap('#closeList')
    p.tap('#nextWall')
    assert p.evaluate('walls.index===1')
    browser.close()
    print('Rechnen, angefangene Mauern, sechs alte Duelle und Sammlung nach mehreren Browserneustarts geprüft.')
