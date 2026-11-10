(function(){
  document.documentElement.classList.remove('no-js');
  var h=document.querySelector('.site-header');
  var onScroll=function(){ if(h) h.classList.toggle('scrolled', window.scrollY>8); };
  onScroll(); window.addEventListener('scroll',onScroll,{passive:true});
  var els=document.querySelectorAll('.reveal');
  if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});}
  else{
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}})},{rootMargin:'0px 0px -8% 0px'});
    els.forEach(function(e){io.observe(e)});
  }
  var links=document.querySelectorAll('.toc a');
  if(links.length && 'IntersectionObserver' in window){
    var map={}; links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a;});
    var so=new IntersectionObserver(function(es){es.forEach(function(e){ if(e.isIntersecting){ links.forEach(function(a){a.classList.remove('active')}); var a=map[e.target.id]; if(a) a.classList.add('active'); } })},{rootMargin:'-30% 0px -60% 0px'});
    Object.keys(map).forEach(function(id){var s=document.getElementById(id); if(s) so.observe(s);});
  }
  var y=document.getElementById('year'); if(y) y.textContent=new Date().getFullYear();
})();
