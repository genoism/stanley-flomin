(function(){
  var root=document.documentElement;
  root.classList.remove('no-js');
  var reduce=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO='IntersectionObserver' in window;
  var motion=!reduce && hasIO;
  if(motion) root.classList.add('motion');

  var h=document.querySelector('.site-header');

  /* Scroll progress bar */
  var bar=document.createElement('div');
  bar.className='scroll-progress'; bar.setAttribute('aria-hidden','true');
  var fill=document.createElement('span'); bar.appendChild(fill);
  document.body.appendChild(bar);

  /* Experience timeline: line draws with scroll */
  var tl=document.querySelector('.timeline');

  var ticking=false;
  function onScroll(){
    if(h) h.classList.toggle('scrolled', window.scrollY>8);
    var max=root.scrollHeight-window.innerHeight;
    fill.style.setProperty('--sp', max>0 ? Math.min(1, window.scrollY/max).toFixed(4) : 0);
    if(tl && motion){
      var r=tl.getBoundingClientRect(), vh=window.innerHeight;
      var p=(vh*0.85 - r.top)/(r.height + vh*0.35);
      tl.style.setProperty('--tp', Math.max(0, Math.min(1, p)).toFixed(3));
    }
    ticking=false;
  }
  if(tl && motion) tl.style.setProperty('--tp','0');
  onScroll();
  window.addEventListener('scroll',function(){ if(!ticking){ ticking=true; requestAnimationFrame(onScroll); } },{passive:true});
  window.addEventListener('resize',onScroll,{passive:true});

  /* Word-by-word headline split (text stays intact for screen readers) */
  function splitWords(el){
    var i=0;
    (function walk(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(n){
        if(n.nodeType===3){
          var frag=document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function(part){
            if(!part) return;
            if(/^\s+$/.test(part)){ frag.appendChild(document.createTextNode(part)); return; }
            var w=document.createElement('span'); w.className='w'; w.setAttribute('aria-hidden','true');
            var inner=document.createElement('span'); inner.textContent=part; inner.style.setProperty('--i', i++);
            w.appendChild(inner); frag.appendChild(w);
          });
          node.replaceChild(frag,n);
        } else if(n.nodeType===1){ walk(n); }
      });
    })(el);
    /* keep accessible name: original text as label */
    if(!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g,' ').trim());
    el.classList.add('split');
  }
  if(motion){
    document.querySelectorAll('.hero .display, .cs-hero .display, .contact .display, main.hero .display').forEach(splitWords);
    document.querySelectorAll('.hero .display em, .cs-hero .display em, .contact .display em, main.hero .display em').forEach(function(em){ em.classList.add('mark'); });
  }

  /* Extra reveal targets on case-study pages and section heads */
  if(motion){
    var extra=document.querySelectorAll('.cs-hero > *, .cover, .prose > section, .next, .section-head, .about .eyebrow, .about h2, .cols > div');
    extra.forEach(function(e){ if(!e.classList.contains('reveal')) e.classList.add('reveal'); });
    /* stagger siblings */
    document.querySelectorAll('.cols, .hero-grid, .meta, .contact-links').forEach(function(g){
      Array.prototype.forEach.call(g.children,function(c,k){ if(c.classList.contains('reveal')) c.style.transitionDelay=(k*90)+'ms'; });
    });
    document.querySelectorAll('.cols > div').forEach(function(c,k){ c.style.transitionDelay=(k*110)+'ms'; });
  }

  var els=document.querySelectorAll('.reveal');
  function show(e){
    e.classList.add('in');
    e.querySelectorAll('.mark').forEach(function(m){ m.classList.add('drawn'); });
    if(e.classList.contains('mark')) e.classList.add('drawn');
  }
  if(!hasIO){els.forEach(show); document.querySelectorAll('.mark').forEach(function(m){m.classList.add('drawn')});}
  else{
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){show(e.target);io.unobserve(e.target);}})},{rootMargin:'0px 0px -8% 0px',threshold:0.05});
    els.forEach(function(e){io.observe(e)});
  }

  /* Count-up stats (case studies) */
  if(motion){
    document.querySelectorAll('.stats strong').forEach(function(s){
      var m=s.textContent.trim().match(/^([^0-9]*)(\d+(?:\.\d+)?)(.*)$/);
      if(!m) return;
      var target=parseFloat(m[2]), final=s.textContent;
      var so=new IntersectionObserver(function(es){
        if(!es[0].isIntersecting) return;
        so.disconnect();
        var t0=null, dur=1100;
        function step(t){
          if(t0===null) t0=t;
          var k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,3);
          s.textContent = k<1 ? m[1]+Math.round(target*e)+m[3] : final;
          if(k<1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      },{threshold:0.6});
      so.observe(s);
    });
  }

  /* Contact glow follows pointer (fine pointers only) */
  var contact=document.querySelector('.contact');
  if(contact && motion && window.matchMedia('(pointer:fine)').matches){
    contact.addEventListener('pointermove',function(ev){
      var r=contact.getBoundingClientRect();
      contact.style.setProperty('--mx', ((ev.clientX-r.left)/r.width-0.5).toFixed(3));
      contact.style.setProperty('--my', ((ev.clientY-r.top)/r.height-0.5).toFixed(3));
    });
    contact.addEventListener('pointerleave',function(){ contact.style.setProperty('--mx',0); contact.style.setProperty('--my',0); });
  }

  var links=document.querySelectorAll('.toc a');
  if(links.length && hasIO){
    var map={}; links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a;});
    var so=new IntersectionObserver(function(es){es.forEach(function(e){ if(e.isIntersecting){ links.forEach(function(a){a.classList.remove('active')}); var a=map[e.target.id]; if(a) a.classList.add('active'); } })},{rootMargin:'-30% 0px -60% 0px'});
    Object.keys(map).forEach(function(id){var s=document.getElementById(id); if(s) so.observe(s);});
  }
  var y=document.getElementById('year'); if(y) y.textContent=new Date().getFullYear();
})();
