import { validateProjectBrief, buildProjectDraft } from './enquiry.js';
const root=document.documentElement,system=matchMedia('(prefers-color-scheme: dark)'),reduce=matchMedia('(prefers-reduced-motion: reduce)'),switcher=document.querySelector('#scheme-toggle');
let manual=null;try{const saved=localStorage.getItem('swiftworks-scheme');if(['day','night'].includes(saved))manual=saved}catch{}
function scheme(value){root.dataset.scheme=value;root.style.colorScheme=value==='night'?'dark':'light';switcher.setAttribute('aria-checked',String(value==='night'));switcher.querySelector('[data-scheme-label]').textContent=value==='night'?'Night':'Day';switcher.title=value==='night'?'Use day palette':'Use night palette'}
scheme(root.dataset.scheme||(system.matches?'night':'day'));switcher.disabled=false;requestAnimationFrame(()=>requestAnimationFrame(()=>root.dataset.paletteReady='true'));
switcher.addEventListener('click',()=>{manual=root.dataset.scheme==='night'?'day':'night';try{localStorage.setItem('swiftworks-scheme',manual)}catch{}scheme(manual)});
system.addEventListener('change',event=>{if(!manual)scheme(event.matches?'night':'day')});addEventListener('storage',event=>{if(event.key==='swiftworks-scheme'){manual=['day','night'].includes(event.newValue)?event.newValue:null;scheme(manual||(system.matches?'night':'day'))}});
const clearPreference=document.querySelector('[data-clear-preference]');
if(clearPreference){clearPreference.disabled=false;clearPreference.addEventListener('click',()=>{manual=null;let cleared=true;try{localStorage.removeItem('swiftworks-scheme')}catch{cleared=false}scheme(system.matches?'night':'day');document.querySelector('[data-preference-status]').textContent=cleared?'Saved theme cleared. This page now follows your system preference.':'This page now follows your system preference. Your browser blocked storage changes; use its site-data settings to remove a saved preference.'})}

let librariesPromise,motionDispose,motionVersion=0;
function libraries(){return librariesPromise??=(async()=>{for(const[name,url]of[['gsap','vendor/gsap.min.js'],['ScrollTrigger','vendor/ScrollTrigger.min.js']])if(!window[name])await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=url;script.onload=resolve;script.onerror=()=>{script.remove();reject(Error(name+' could not load'))};document.head.append(script)})})().catch(error=>{librariesPromise=null;throw error})}
async function motion(){const version=++motionVersion;motionDispose?.();motionDispose=null;if(reduce.matches||!document.querySelector('.scene-stage'))return;try{await libraries();const[{default:Lenis},{initMotion}]=await Promise.all([import('./vendor/lenis.mjs'),import('./motion.js')]);if(version===motionVersion&&!reduce.matches)motionDispose=initMotion(window.gsap,window.ScrollTrigger,Lenis)}catch(error){console.warn('The complete static site remains available.',error)}}
motion();reduce.addEventListener('change',motion);

let asciiObserver,asciiDispose,asciiVersion=0;
function ascii(){const canvas=document.querySelector('#contact-ascii');if(!canvas)return;asciiObserver=new IntersectionObserver(async entries=>{if(!entries.some(entry=>entry.isIntersecting))return;asciiObserver.disconnect();const version=++asciiVersion;try{const{initAsciiBackground}=await import('./ascii-background.js');if(version!==asciiVersion)return;const dispose=await initAsciiBackground(canvas,document.querySelector('#ascii-toggle'));if(version!==asciiVersion)dispose();else asciiDispose=dispose}catch(error){console.warn('The enquiry remains usable without its decorative background.',error)}},{rootMargin:'600px'});asciiObserver.observe(canvas.parentElement)}
ascii();let footerDispose;async function footer(){try{const{initFooterArt}=await import('./footer-art.js');footerDispose=await initFooterArt()}catch{}}footer();
addEventListener('pagehide',()=>{motionVersion++;motionDispose?.();motionDispose=null;asciiVersion++;asciiObserver?.disconnect();asciiDispose?.();asciiDispose=null;footerDispose?.()});
addEventListener('pageshow',event=>{if(event.persisted){motion();ascii();footer()}});

const form=document.querySelector('#project-form');
if(form){
 form.noValidate=true;
 const fields=[...form.querySelectorAll('input,textarea')],status=document.querySelector('#form-status');
 form.querySelector('button').disabled=false;
 let dirty=false;
 const clear=field=>{field.removeAttribute('aria-invalid');document.getElementById(field.id+'-error').textContent=''};
 for(const field of fields)field.addEventListener('input',()=>{dirty=fields.some(input=>input.value.trim());clear(field);status.textContent=''});
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const data=Object.fromEntries(fields.map(field=>[field.name,field.value]));
  const errors=validateProjectBrief(data);
  let first=null;
  for(const field of fields){
   clear(field);
   const message=errors[field.name]||(!field.checkValidity()?'Enter a valid email address.':'');
   if(message){field.setAttribute('aria-invalid','true');document.getElementById(field.id+'-error').textContent=message;first??=field}
  }
  if(first){first.focus();return}
  try{location.href=buildProjectDraft(data);status.textContent='Review and send the draft in your email app. Nothing has been delivered by this website.'}
  catch{status.textContent='The draft could not open. Copy your brief and email either studio address directly. Your input is still here.'}
 });
 addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue=''}});
}
// Plot the course: each leg drops straight into its waypoint (clear of the label), then runs down that step's margin.
const course=document.querySelector('.course');if(course){const path=course.querySelector('path'),plot=()=>{const box=course.getBoundingClientRect(),points=[[box.width/2,0]];for(const step of course.querySelectorAll('article')){const fix=step.querySelector('.fix').getBoundingClientRect(),x=fix.left+fix.width/2-box.left;const y=fix.top+fix.height/2-box.top;points.push([x,y-40],[x,y],[x,step.getBoundingClientRect().bottom-box.top+28])}path.setAttribute('d','M'+points.map(point=>point.map(Math.round).join(' ')).join('L'))};new ResizeObserver(plot).observe(course);document.fonts.ready.then(plot)}
// Each canvas stack tilts toward the pointer, so the earlier layers show between the canvases.
if(!reduce.matches&&matchMedia('(hover:hover)').matches)for(const art of document.querySelectorAll('.stage-art')){const stack=art.querySelector('.stack');art.addEventListener('pointermove',event=>{const r=art.getBoundingClientRect();stack.classList.add('is-tilting');stack.style.setProperty('--tx',((event.clientY-r.top)/r.height-.5)*-16+'deg');stack.style.setProperty('--ty',((event.clientX-r.left)/r.width-.5)*22+'deg')});art.addEventListener('pointerleave',()=>{stack.classList.remove('is-tilting');stack.style.removeProperty('--tx');stack.style.removeProperty('--ty')})}
