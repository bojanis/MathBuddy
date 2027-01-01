// Eingaben über die sichtbaren Bedienelemente, auch in Gemischt.
function solveStudy(q){
 const tap=selector=>{
  const button=study.querySelector(selector)
  if(!button||button.disabled)throw Error(q.id+' / '+selector)
  button.click()
 }
 if(q.pay)for(let n=0;n<q.answer[0];n++)tap('[data-key="1"]')
 else if(q.mirror)for(const k of q.answer)tap('[data-tile="'+k+'"]')
 else if(q.choices)tap('[data-pick="'+q.choices.indexOf(q.answer[0])+'"]')
 else if(q.order)for(const n of q.answer)tap('[data-key="'+n+'"]')
 else q.answer.forEach((value,k)=>{
  tap('[data-field="'+k+'"]')
  for(const digit of String(value))tap('[data-key="'+digit+'"]')
 })
 tap('[data-check]')
 if(!q.solved)throw Error(q.id+' nicht gelöst')
}
