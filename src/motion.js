export function initMotion(gsap,ScrollTrigger,Lenis){
 gsap.registerPlugin(ScrollTrigger);const root=document.documentElement,header=document.querySelector('.masthead'),abort=new AbortController();
 const lenis=new Lenis({autoRaf:false,lerp:.1,smoothWheel:true,syncTouch:false,prevent:node=>Boolean(node.closest?.('textarea,.enquiry-form'))});
 const tick=time=>lenis.raf(time*1000);lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(tick);gsap.ticker.lagSmoothing(0);
 const media=gsap.matchMedia();media.add({desktop:'(min-width:801px)',mobile:'(max-width:800px)'},context=>{
  const mobile=context.conditions.mobile,stage=document.querySelector('.scene-stage');root.classList.add('motion-enabled');
  const film=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{id:'sea-to-story',trigger:stage,start:()=>`top ${header.offsetHeight}`,end:()=>`+=${Math.round(innerHeight*(mobile?.55:1.2))}`,pin:stage,pinSpacing:true,scrub:true,invalidateOnRefresh:true,anticipatePin:1}});
  film.to('.scene-world,.scene-cartoon',{scale:mobile?1.1:1.2,xPercent:mobile?-1:-3,transformOrigin:'68% 50%',duration:.8},0)
   .to('.scene-silk',{xPercent:-18,yPercent:42,scale:1.08,duration:.75},0)
   .to('.scene-shade',{opacity:0,duration:.22},.32)
   .fromTo('.scene-conclusion',{autoAlpha:0,clipPath:'inset(0% 100% 0% 0%)'},{autoAlpha:1,clipPath:'inset(0% 0% 0% 0%)',duration:.48},.52);
  // 3D: each canvas stack swings in on its hinge while its earlier layers fan out behind it.
  document.querySelectorAll('.stage-art').forEach((art,index)=>{const left=!mobile&&index===1;gsap.timeline({scrollTrigger:{trigger:art,start:'top 95%',end:'center 55%',scrub:true}}).fromTo(art.querySelector('.hinge'),{rotateY:left?64:-64,z:-160,transformOrigin:left?'100% 50%':'0% 50%'},{rotateY:0,z:0,ease:'none'},0).fromTo(art.querySelector('.stack'),{'--spread':0},{'--spread':1,ease:'none'},.15)});
  gsap.fromTo('.course-line',{clipPath:'inset(0% 0% 100% 0%)'},{clipPath:'inset(0% 0% 0% 0%)',ease:'none',scrollTrigger:{trigger:'.course',start:'top 75%',end:'bottom 70%',scrub:true}});
  return()=>root.classList.remove('motion-enabled');
 });
 const normalize=path=>path.replace(/\/index\.html$/,'/');
 const targetForHash=hash=>{try{return document.getElementById(decodeURIComponent(hash.slice(1)))}catch{return null}};
 const position=target=>target.getBoundingClientRect().top+scrollY-header.offsetHeight-16;
 document.addEventListener('click',event=>{const link=event.target.closest('a[href*="#"]');if(!link||event.defaultPrevented||event.button>0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;const url=new URL(link.href);if(url.origin!==location.origin||normalize(url.pathname)!==normalize(location.pathname)||!url.hash)return;const target=targetForHash(url.hash);if(!target)return;event.preventDefault();history.pushState(null,'',url.hash);lenis.scrollTo(position(target),{immediate:event.detail===0,force:true});if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');target.focus({preventScroll:true})},{signal:abort.signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){gsap.ticker.remove(tick);lenis.stop()}else{lenis.start();gsap.ticker.add(tick);ScrollTrigger.refresh()}},{signal:abort.signal});
 let disposed=false;const refresh=()=>{if(!disposed){lenis.resize();ScrollTrigger.refresh()}};document.fonts.ready.then(refresh);for(const img of document.querySelectorAll('.scene-stage img'))if(!img.complete)img.addEventListener('load',refresh,{once:true,signal:abort.signal});refresh();
 if(location.hash){const target=targetForHash(location.hash);if(target)requestAnimationFrame(()=>{if(!disposed)lenis.scrollTo(position(target),{immediate:true,force:true})})}
 return()=>{disposed=true;abort.abort();media.revert();gsap.ticker.remove(tick);lenis.destroy();root.classList.remove('motion-enabled')};
}
