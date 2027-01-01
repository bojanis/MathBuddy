"""Interaktionstests für beide Spiele und kleine sowie große Bildschirme."""
from playwright.sync_api import sync_playwright
from shutil import which
from sys import argv

url=argv[1] if len(argv)>1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    ctx=browser.new_context(viewport={'width':375,'height':667},has_touch=True,is_mobile=True,reduced_motion='reduce')
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(5000)
    p.goto(url)
    p.click('#quiet')
    p.evaluate('document.fonts.ready')
    tap=p.tap
    ev=p.evaluate
    tap('#routes button:last-child')
    tap('[data-key=stage] button:last-child')
    tap('#goWall')
    tap('#rule')
    tap('#guide form:last-child button')
    tap('#numbers button:first-child')
    p.reload()
    tap('#routes button:last-child')
    tap('#goWall')
    assert ev('walls.walls[0].values[0]===1')
    ctx.set_offline(True)
    for i in range(4): tap('#numbers button:first-child')
    assert not p.locator('.conflict').count()
    tap('#check')
    assert p.locator('.conflict').count()==3
    assert p.locator('.feedback button').count()==3
    tap('.feedback button:last-child')
    assert p.locator('#wall [data-id="5"].conflict').count()==1
    ev('''() => {
      for(let index=0;index<3;index++){
       const w=walls.walls[index],top=w.fixed[5]
       const vals=[1,1,top-3,2,top-2]
       for(let i=0;i<5;i++){
        document.querySelector('[data-id="'+i+'"]').click()
        $('#numbers').children[vals[i]-1].click()
       }
       $('#check').click()
       if(!w.solved)throw Error('Mauer')
       $('#nextWall').click()
      }
    }''')
    assert p.inner_text('.ending h1')=='Geschafft!'
    tap('#done')
    tap('#routes button:last-child')
    tap('[data-key=strength] button:last-child')
    tap('#goDuel')
    assert ev('duel.dinoFirst===null && duel.moves.length===0')
    assert p.inner_text('#moves button:first-child')=='Ich'
    ev('duel.total=10;duelScreen()')
    tap('#moves button:first-child')
    tap('#moves .take:nth-child(2)')
    p.wait_for_function('duel.moves.length===2')
    assert ev('duel.moves.join()')=='2,2'
    tap('#moves .rewind')
    assert ev('duel.moves.length===0')
    ev('''() => {
      // Die letzte Position zurücknehmen und dieselbe Partie noch einmal versuchen.
      for(let i=0;i<3;i++){playMove(1);playMove(2)}
      playMove(1)
      if(duelState(duel).winner!=='child')throw Error('Sieg')
      openDuel()
      duel.total=10;duel.dinoFirst=false
      playMove(2);playMove(2);playMove(1);playMove(2);playMove(1);playMove(2)
      if(duelState(duel).winner!=='dino')throw Error('Dino')
      $('#moves .retry').click()
      if(duel.total!==10||duel.moves.length!==0)throw Error('Revanche')
      playMove(2);playMove(2);playMove(1);playMove(2);playMove(1);playMove(2)
      $('#moves .swap').click()
      if(!duel.dinoFirst||duel.total!==10||duel.moves.length!==0)throw Error('Start wechseln')
      playMove(1);playMove(1);playMove(2);playMove(1);playMove(2);playMove(1);playMove(2)
      $('#moves .swap').click()
      if(duel.dinoFirst||duel.total!==10||duel.moves.length!==0)throw Error('Start wechseln')
      playMove(2);playMove(2);playMove(1);playMove(2);playMove(1);playMove(2)
      $('#moves .undo').click()
      $('#moves .rewind').click()
      if(duel.moves.join()!=='2,2')throw Error('Rücksprung')
    }''')
    ctx.set_offline(False)
    p.reload()
    tap('#routes button:last-child')
    tap('#goDuel')
    assert ev("duel.moves.join()==='2,2'")
    for w,h in [(375,548),(375,667),(390,844),(430,932),(768,1024),(820,1180)]:
        for x,y in [(w,h),(h,w)]:
            p.set_viewport_size(dict(width=x,height=y))
            ev('''() => {
              const fits=(selector,label)=>{
               const rect=$(selector).getBoundingClientRect()
               if(rect.bottom>innerHeight+1||rect.right>innerWidth+1||rect.left<0||rect.width===0)
                 throw Error([innerWidth,innerHeight,label,selector,rect.bottom,rect.right].join(' '))
              }
              front();fits('#routes','Start')
              puzzles.strength=0;hub();fits('#goDuel','Knobeln')
              puzzles.max=20;puzzles.stage=3
              openWall(true);fits('#wall','Mauer');fits('#check','Mauer')
              for(const n of [2,3,12,5,15])$('#numbers').children[n-1].click()
              $('#check').click();fits('#another','Weitere Lösung')
              $('#another').click()
              fits('#check','Prüfen');fits('#leaveExtra','Weiter');fits('#found','Sammlung')
              puzzles.strength=2;openDuel()
              duel.total=15;duel.moves=[];duel.dinoFirst=null;duelScreen()
              fits('#eggs','Eier');fits('#moves .take','Duell')
              duel.dinoFirst=false;duel.moves=[1,2,1,2,1,2,1,2,1,2];duelScreen()
              for(const id of ['.swap','.retry','.undo'])fits('#moves '+id,'Revanche')
              for(let l=0;l<4;l++)for(let a=1;a<8;a++){
               start(l,a)
               for(let i=0;i<5;i++){
                round.task=makeTask(l,a,i)
                render();fits('#choices',[l,a])
                hint();fits('#choices',[l,a,'Tipp'])
               }
              }
            }''')
            print(x,y,'OK')
    assert not errors,errors
    print('Mauern, Duell, Rücksprung, Fortsetzen und Verbindungsabbruch geprüft')
