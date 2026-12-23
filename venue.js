const $=s=>document.querySelector(s),dialog=$('dialog')
if(dialog){
 const photos=[...document.querySelectorAll('.photo')]
 let active=0
 function openPhoto(i){
  active=(i+photos.length)%photos.length
  const btn=photos[active],pic=btn.querySelector('img'),large=dialog.querySelector('img')
  large.sizes='96vw'
  large.srcset=pic.srcset
  large.src=pic.src
  large.alt=pic.alt
  $('#full').href=btn.dataset.photo+'-7680.webp?v=heavy2'
  if(!dialog.open)dialog.showModal()
 }
 photos.forEach((p,i)=>p.onclick=()=>openPhoto(i))
 $('#prev').onclick=()=>openPhoto(active-1)
 $('#next').onclick=()=>openPhoto(active+1)
 dialog.onkeydown=e=>{if(e.key==='ArrowLeft')openPhoto(active-1);if(e.key==='ArrowRight')openPhoto(active+1)}
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
}else{
 const target=$('#feed'),key=$('.news').dataset.feed,soon=key==='upcoming'
 function add(parent,type,value,color){
  const el=document.createElement(type)
  el.textContent=value
  if(color)el.style.color=color
  parent.append(el)
  return el
 }
 const date=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',dateStyle:'medium'})
 fetch('updates.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
  const colors={'New Feature':'#64ebfa','Bug Fix':'#ff85b7',Accessibility:'#8ae5df',Performance:'#66d5ff',Rework:'#c69aff',Improvement:'#88abff',Visuals:'#f993ff',Audio:'#aeafff',...data.custom,Other:'#bcbdd6'}
  const rows=data[key],primary=x=>Object.keys(colors).find(t=>x.tags?.includes(t))||'Other'
  $('#count').textContent='('+rows.length+')'
  if(!soon&&data.version)$('.kicker').textContent='Latest build '+data.version
  target.replaceChildren()
  if(!rows.length)add(target,'p',soon?'No projects are currently listed for review.':'No changes have been released yet.')
  const list=soon?[...rows].sort((a,b)=>(Date.parse(b.lastWorkedAt)||0)-(Date.parse(a.lastWorkedAt)||0)):rows.sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt))
  for(const type of soon?['Current work']:Object.keys(colors)){
   const group=list.filter(x=>soon||primary(x)===type)
   if(!group.length)continue
   if(!soon)add(target,'h2',type,colors[type])
   for(const x of group){
    const entry=add(target,'article',''),head=add(entry,'div','')
    add(head,'h3',x.title)
    if(soon&&x.lastWorkedAt)add(head,'small','Last worked on '+date.format(new Date(x.lastWorkedAt)))
    const tags=add(head,'div','');tags.className='tags'
    for(const t of x.tags||[])if(soon||t!==type)add(tags,'span',t,colors[t])
    add(entry,'p',x.summary)
   }
  }
 }).catch(()=>target.textContent='Updates are unavailable. Please try again later.')
}
