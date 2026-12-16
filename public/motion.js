const hero=document.querySelector('.hero')
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
if(hero){
 const header=document.querySelector('header')
 function sticky(){header.classList.toggle('floating',scrollY<40)}
 sticky()
 addEventListener('scroll',sticky,{passive:true})
 const gallery=document.querySelectorAll('.index article,.picture,.banner,.split>img')
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
    e.target.classList.add('arrived')
    observer.unobserve(e.target)
  }
 },{rootMargin:'80px'})
 for(const el of gallery){
  el.classList.add('journey')
  observer.observe(el)
  el.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse'||reduce.matches)return
   const rect=el.getBoundingClientRect()
   const x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5
   el.style.transform='perspective(950px) rotateX('+(-y*12)+'deg) rotateY('+(x*14)+'deg) translateY(-6px)'
   el.style.setProperty('--spot',(x+.5)*100+'% '+(y+.5)*100+'%')
  })
  el.onpointerleave=()=>el.style.transform=''
 }
 hero.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse'||reduce.matches||hero.classList.contains('paused'))return
   hero.style.setProperty('--shift',((e.clientX/innerWidth-.5)*24)+'px')
   hero.style.setProperty('--rise',((e.clientY/hero.offsetHeight-.5)*18)+'px')
 })
}
