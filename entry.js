(() => {
 const $=s=>document.querySelector(s),root=document.documentElement,map=$('#map')
 let stop
 function enter(manual){
  if(stop)return
  clearTimeout(window.entryGuard)
  try{sessionStorage.setItem('core-arrived','1')}catch{}
  const animations=[]
  function close(){
   if(stop!==close)return
   stop=null
   clearTimeout(guard)
   root.classList.remove('descending');map.inert=false
   animations.forEach(a=>a.cancel())
   if(manual)$('#replay').focus({preventScroll:true})
  }
  const guard=setTimeout(close,4700);stop=close
  map.inert=true;root.classList.add('descending')
  if(manual)$('#skip').focus()
  function move(s,k,d,t=0,easing='ease-in-out'){
   const a=$(s).animate(k,{duration:d,delay:t,easing,fill:'both'})
   animations.push(a);return a
  }
  move('#floor',[{opacity:1},{opacity:0,transform:'scale(.93)'}],425,1000)
  for(const s of ['#gateL','#gateR'])
   move(s,[{translate:'0'},{translate:(s==='#gateL'?'-':'')+'110%'}],1450,1160,'cubic-bezier(.65,0,.25,1)')
  move('#shaft',[{opacity:1},{opacity:0}],800,1320)
  move('#scene',[{transform:'translateY(42vh) scale(.55)'},{transform:'translateY(0) scale(1)'}],2010,1120,'cubic-bezier(.3,.11,.16,1)')
  move('#panorama',[{scale:'1.35',transformOrigin:'0% 50%'},{scale:'1',transformOrigin:'0% 50%'}],1910,1020)
  for(const s of ['#pins','.maphead','.foot'])move(s,[{opacity:0},{opacity:1}],520,2700)
  move('#skip',[{opacity:1},{opacity:0}],320,2920).onfinish=close
 }
 $('#replay').onclick=()=>enter(true)
 $('#skip').onclick=()=>stop?.()
 document.addEventListener('keydown',e=>{if(e.key==='Escape')stop?.()})
 for(const name of ['hashchange','pagehide'])window.addEventListener(name,()=>stop?.())
 if(root.classList.contains('descending'))enter(false)
})()
