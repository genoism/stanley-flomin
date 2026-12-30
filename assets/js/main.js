(function(){
  var root=document.documentElement;
  root.classList.remove('no-js');
  var reduce=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO='IntersectionObserver' in window;
  var motion=!reduce && hasIO;
  if(motion) root.classList.add('motion');
  var fine=window.matchMedia('(pointer:fine)').matches;
  var desktop=function(){ return window.innerWidth>=1000; };
  var NS='http://www.w3.org/2000/svg';
  function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
  function svgEl(n,attrs){ var e=document.createElementNS(NS,n); for(var k in attrs) e.setAttribute(k,attrs[k]); return e; }
  var h=document.querySelector('.site-header');
  var main=document.getElementById('main');

  /* ---------- Scroll progress ---------- */
  var bar=document.createElement('div');
  bar.className='scroll-progress'; bar.setAttribute('aria-hidden','true');
  var fill=document.createElement('span'); bar.appendChild(fill);
  document.body.appendChild(bar);

  /* ---------- Masked line-by-line heading reveals ---------- */
  var lineHeads=[];
  function splitLines(el){
    if(el.dataset.lines) return;
    el.dataset.lines='1';
    if(!el.hasAttribute('aria-label') && !el.hasAttribute('aria-labelledby')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g,' ').trim());
    var words=[];
    (function walk(node, em){
      Array.prototype.slice.call(node.childNodes).forEach(function(n){
        if(n.nodeType===3){
          n.textContent.split(/(\s+)/).forEach(function(part){
            if(!part) return;
            if(/^\s+$/.test(part)){ words.push({space:true, node:document.createTextNode(part)}); return; }
            var w=document.createElement('span'); w.className='wd'; w.textContent=part;
            if(em) w.dataset.em='1';
            words.push({node:w, em:em});
          });
        } else if(n.nodeType===1){
          if(n.tagName==='BR'){ words.push({br:true}); return; }
          walk(n, em || n.tagName==='EM');
        }
      });
    })(el,false);
    while(el.firstChild) el.removeChild(el.firstChild);
    words.forEach(function(w){ if(!w.br) el.appendChild(w.node); });
    // group by line (offsetTop)
    var lines=[], lastTop=null, forceNew=false;
    words.forEach(function(w){
      if(w.br){ forceNew=true; return; }
      if(w.space){ if(lines.length) lines[lines.length-1].push(w); return; }
      var top=w.node.offsetTop;
      if(lastTop===null || Math.abs(top-lastTop)>4 || forceNew){ lines.push([]); lastTop=top; forceNew=false; }
      lines[lines.length-1].push(w);
    });
    while(el.firstChild) el.removeChild(el.firstChild);
    lines.forEach(function(line, li){
      var outer=document.createElement('span'); outer.className='ln'; outer.setAttribute('aria-hidden','true');
      var inner=document.createElement('span'); inner.className='ln-i'; inner.style.setProperty('--l', li);
      var emWrap=null;
      line.forEach(function(w){
        if(w.space){ (emWrap||inner).appendChild(w.node); return; }
        if(w.em){
          if(!emWrap){ emWrap=document.createElement('em'); emWrap.className='mark'; inner.appendChild(emWrap); }
          emWrap.appendChild(w.node);
        } else { emWrap=null; inner.appendChild(w.node); }
      });
      outer.appendChild(inner); el.appendChild(outer);
    });
    el.classList.add('lines');
    lineHeads.push(el);
  }
  function resplit(){
    lineHeads.forEach(function(el){
      // rebuild from aria-label text? simpler: unwrap and re-split keeping <em>
      var label=el.getAttribute('aria-label');
      var tmp=document.createElement('div');
      el.querySelectorAll('.ln-i').forEach(function(i){ while(i.firstChild) tmp.appendChild(i.firstChild); });
      while(el.firstChild) el.removeChild(el.firstChild);
      while(tmp.firstChild) el.appendChild(tmp.firstChild);
      // merge adjacent text
      el.normalize();
      el.classList.remove('lines'); delete el.dataset.lines;
      splitLines(el);
      if(label) el.setAttribute('aria-label', label);
    });
  }
  if(motion){
    document.querySelectorAll('.hero .display, .cs-hero .display, .contact .display, main.hero .display, .section-head .h2, .about .h2, .prose h2, #screens .h2').forEach(splitLines);
  }

  /* ---------- Extra reveal targets + stagger ---------- */
  if(motion){
    document.querySelectorAll('.cs-hero > *, .cover, .prose > section, .next, .section-head, .about .eyebrow, .cols > div, .clients, #screens > .eyebrow, #screens > .h2, #screens > .lead').forEach(function(e){ if(!e.classList.contains('reveal')) e.classList.add('reveal'); });
    document.querySelectorAll('.cols, .meta, .contact-links, .stats, .process, .shots, .ba, .paths, .flow-steps, .decisions').forEach(function(g){
      g.classList.add('stg');
      Array.prototype.forEach.call(g.children,function(c,k){ c.style.setProperty('--k', k); });
    });
  }

  /* ---------- Self-drawing SVG strokes (underline swashes) ---------- */
  var strokes=[];
  function swash(mark, color){
    if(!mark) return;
    var host=mark.closest('.display') || mark.parentElement;
    var old=host.querySelector(':scope > .swash'); if(old) old.remove();
    var s=svgEl('svg',{ 'class':'swash', viewBox:'0 0 300 26', preserveAspectRatio:'none', 'aria-hidden':'true', focusable:'false' });
    var p=svgEl('path',{ d:'M6 16 C 50 5, 110 22, 170 12 S 260 6, 294 13', fill:'none', stroke:color||'currentColor', 'stroke-width':'8', 'stroke-linecap':'round', pathLength:'1' });
    s.appendChild(p); host.appendChild(s);
    var hr=host.getBoundingClientRect(), mr=mark.getBoundingClientRect();
    s.style.left=(mr.left-hr.left - mr.width*0.06)+'px';
    s.style.top=(mr.bottom-hr.top - mr.height*0.2 + mr.height*0.1)+'px';
    s.style.width=(mr.width*1.12)+'px';
    s.style.height=Math.max(10, mr.height*0.24)+'px';
    s.style.right='auto'; s.style.bottom='auto';
    strokes.push({host:host, path:p});
  }
  function addSwashes(){
    if(!motion) return;
    document.querySelectorAll('.hero .display').forEach(function(hh){ swash(hh.querySelector('.mark'), 'var(--accent)'); });
    document.querySelectorAll('.cs-hero .display .mark, .contact .display .mark').forEach(function(m){ swash(m, 'currentColor'); });
    document.querySelectorAll('.lines.in .swash, .in .swash, .in .lines .swash').forEach(function(x){ x.classList.add('drawn'); });
  }
  addSwashes();

  /* ---------- The thread: scroll-drawn line down the home page ---------- */
  var thread=null;
  var isHome=!!document.querySelector('.hero .display') && !!document.querySelector('.work');
  function buildThread(){
    if(!isHome || !motion || !main) return;
    if(thread){ thread.layer.remove(); thread=null; }
    var narrow=window.innerWidth<1100;
    var layer=svgEl('svg',{ 'class':'thread-layer', 'aria-hidden':'true', focusable:'false' });
    var mh=main.offsetHeight, mw=main.offsetWidth;
    layer.setAttribute('width', mw); layer.setAttribute('height', mh);
    layer.setAttribute('viewBox','0 0 '+mw+' '+mh);
    main.insertBefore(layer, main.firstChild);
    var mTop=main.getBoundingClientRect().top+window.scrollY;
    function box(el){ var r=el.getBoundingClientRect(); return {l:r.left, r:r.right, t:r.top+window.scrollY-mTop, b:r.bottom+window.scrollY-mTop, w:r.width, h:r.height}; }
    var heroEl2=document.querySelector('.hero');
    var hero=box(document.querySelector('.hero .display'));
    var hb=box(heroEl2);
    var clients=box(document.querySelector('.clients'));
    var workSec=box(document.getElementById('work'));
    var head=box(document.querySelector('#work .section-head'));
    var about=box(document.querySelector('.about'));
    var xpHead=box(document.querySelector('#xp-title'));
    var xp=box(document.querySelector('.timeline'));
    var contact=box(document.querySelector('.contact'));
    var W=window.innerWidth;
    var cmds=[]; var nodes=[];
    function f(n){ return n.toFixed(1); }
    function M(x,y){ cmds.push('M '+f(x)+' '+f(y)); }
    function L(x,y){ cmds.push('L '+f(x)+' '+f(y)); }
    function C(a,b,c,d,e,g){ cmds.push('C '+f(a)+' '+f(b)+', '+f(c)+' '+f(d)+', '+f(e)+' '+f(g)); }
    function Q(a,b,c,d){ cmds.push('Q '+f(a)+' '+f(b)+', '+f(c)+' '+f(d)); }
    var mk=document.querySelector('.hero .display > .swash');
    var sx, sy;
    if(mk){ var mb=box(mk); sx=mb.r-2; sy=mb.t+mb.h*0.5; } else { sx=hero.l+200; sy=hero.b-40; }
    if(!narrow){
      var contentR=hero.r;
      var xR=Math.min(W-34, contentR+78);
      var xL=Math.max(34, hero.l-78);
      var R=46;
      M(sx, sy);
      // hero: a big loose loop that swings out to the right and comes back before diving down
      var loopTop=sy-Math.min(150, sy-hb.t-30);
      C(sx+150, sy-10, xR+40, sy-40, xR-10, loopTop+70);
      C(xR-50, loopTop-10, xR-170, loopTop+10, xR-150, loopTop+120);
      C(xR-135, loopTop+200, xR+10, loopTop+190, xR, loopTop+300);
      nodes.push({x:xR, y:loopTop+300, name:'hero'});
      // down the right margin, past the client marquee
      var yA=clients.b+44;
      L(xR, yA-R);
      Q(xR, yA, xR-R, yA);
      // sweep left across the gap under the marquee, with a soft wave
      var mid=(xR+xL)/2;
      C(mid+160, yA, mid+120, yA-26, mid, yA-8);
      C(mid-120, yA+10, xL+R+120, yA, xL+R, yA);
      Q(xL, yA, xL, yA+R);
      nodes.push({x:xL, y:yA+R+30, name:'clients'});
      // down the left margin alongside the case studies (pinned)
      var yB=workSec.b+ (about.t-workSec.b)*0.42;
      L(xL, yB-R);
      // a small knot/loop on the left between work and about
      C(xL, yB+30, xL-34, yB+34, xL-30, yB-4);
      C(xL-26, yB-40, xL+30, yB-34, xL+22, yB+6);
      C(xL+16, yB+34, xL, yB+30, xL, yB+70);
      nodes.push({x:xL, y:about.t+about.h*0.4, name:'about'});
      // into the experience rail
      var dot=document.querySelector('.timeline li');
      var railX=xL;
      if(dot){ var db=box(dot); railX=db.l+40.5; }
      var bendY=Math.max(xpHead.b+34, xp.t-44);
      L(xL, bendY-R);
      Q(xL, bendY, xL+R, bendY);
      L(railX-R, bendY);
      Q(railX, bendY, railX, bendY+R);
      L(railX, xp.b+10);
      nodes.push({x:railX, y:xp.t+30, name:'xp'});
      L(railX, contact.t-10);
    } else {
      var gL=10;
      var y0=hb.b-6;
      M(gL, y0);
      L(gL, about.t+about.h*0.45);
      nodes.push({x:gL, y:about.t+about.h*0.45, name:'about'});
      var dot2=document.querySelector('.timeline li');
      var railX2=gL;
      if(dot2){ var db2=box(dot2); railX2=db2.l+32.5; }
      var bendY2=Math.max(xpHead.b+26, xp.t-40), R2=22;
      L(gL, bendY2-R2);
      Q(gL, bendY2, gL+R2, bendY2);
      L(railX2-R2, bendY2);
      Q(railX2, bendY2, railX2, bendY2+R2);
      L(railX2, xp.b+10);
      nodes.push({x:railX2, y:xp.t+30, name:'xp'});
      L(railX2, contact.t-10);
    }
    var d=cmds.join(' ');
    var echo=svgEl('path',{ d:d, 'class':'thread-echo', pathLength:'1' });
    var body=svgEl('path',{ d:d, 'class':'thread-body', pathLength:'1' });
    layer.appendChild(echo); layer.appendChild(body);
    var tip=svgEl('circle',{ r: narrow?6:10, 'class':'thread-tip' });
    var tipDot=svgEl('circle',{ r: narrow?2.5:4, 'class':'thread-tip-dot' });
    var halo=svgEl('circle',{ r: narrow?16:26, 'class':'thread-halo' });
    layer.appendChild(halo); layer.appendChild(tip); layer.appendChild(tipDot);
    var len=body.getTotalLength();
    nodes.forEach(function(p){
      var c=svgEl('circle',{ cx:p.x, cy:p.y, r:narrow?6:10, 'class':'thread-node' });
      layer.appendChild(c);
      var best=0, bd=1e9;
      for(var sN=0;sN<=900;sN++){ var q=body.getPointAtLength(len*sN/900); var dd=(q.x-p.x)*(q.x-p.x)+(q.y-p.y)*(q.y-p.y); if(dd<bd){bd=dd; best=sN/900;} }
      p.el=c; p.f=best;
    });
    thread={layer:layer, body:body, echo:echo, tip:tip, tipDot:tipDot, halo:halo, nodes:nodes, mTop:mTop, narrow:narrow, cur:0, target:0};
    root.classList.add('has-thread');
  }

  /* ---------- Pinned case-study showcase (desktop home) ---------- */
  var pin=null;
  function setupPin(){
    var work=document.querySelector('.work');
    if(!work || !motion) return;
    if(pin && (!desktop())){ // unwrap
      var w=pin.work; pin.outer.parentNode.insertBefore(w, pin.outer); pin.outer.remove();
      pin.cards.forEach(function(c){ c.classList.remove('pin-card'); c.style.transform=''; c.removeAttribute('aria-hidden'); c.inert=false; });
      pin=null; root.classList.remove('has-pin'); return;
    }
    if(pin || !desktop()) return;
    var outer=document.createElement('div'); outer.className='pin-outer';
    var stick=document.createElement('div'); stick.className='pin-stick';
    work.parentNode.insertBefore(outer, work);
    outer.appendChild(stick); stick.appendChild(work);
    var cards=[].slice.call(work.querySelectorAll('.card'));
    cards.forEach(function(c,i){ c.classList.add('pin-card','in'); c.style.setProperty('--ci', i); });
    var dots=document.createElement('div'); dots.className='pin-dots'; dots.setAttribute('aria-hidden','true');
    cards.forEach(function(){ dots.appendChild(document.createElement('span')); });
    stick.appendChild(dots);
    pin={outer:outer, stick:stick, work:work, cards:cards, dots:[].slice.call(dots.children)};
    root.classList.add('has-pin');
  }

  /* ---------- Parallax targets ---------- */
  var px=[];
  if(motion){
    document.querySelectorAll('.card-media img, .cover-inner img, .about img, .ba img, .shots img, figure.wide img, .prose figure img').forEach(function(img){
      if(img.closest('.flow')) return;
      img.classList.add('pimg');
      px.push(img);
    });
  }

  /* ---------- Experience rows ---------- */
  var pending=[], ioRef=null;
  var xpRows=[].slice.call(document.querySelectorAll('.timeline li'));

  /* ---------- Thread draw (smoothed, follows scroll with a little lag) ---------- */
  var threadSmooth=false, introF=0;
  function drawThread(){
    if(!thread) return;
    var f=thread.cur, L=thread.body.getTotalLength();
    thread.body.style.strokeDashoffset=(1-f).toFixed(4);
    thread.echo.style.strokeDashoffset=(1-f).toFixed(4);
    var pt=thread.body.getPointAtLength(L*f);
    [thread.tip, thread.tipDot, thread.halo].forEach(function(c){ c.setAttribute('cx', pt.x.toFixed(1)); c.setAttribute('cy', pt.y.toFixed(1)); });
    var vis = f>0.002 && f<0.999 ? 1 : 0;
    thread.tip.style.opacity=vis; thread.tipDot.style.opacity=vis; thread.halo.style.opacity=vis*0.9;
    thread.nodes.forEach(function(n){ n.el.classList.toggle('on', f>=n.f-0.002); });
  }
  function threadLoop(){
    if(thread){
      var d=thread.target-thread.cur;
      if(Math.abs(d)>0.00015){ thread.cur+=d*0.11; drawThread(); }
      else if(thread.cur!==thread.target){ thread.cur=thread.target; drawThread(); }
    }
    requestAnimationFrame(threadLoop);
  }
  if(motion){
    threadSmooth=true;
    requestAnimationFrame(threadLoop);
    var i0=null;
    (function intro(t){ if(i0===null) i0=t; var k=clamp((t-i0-900)/1900,0,1); introF=1-Math.pow(1-k,3); req(); if(k<1) requestAnimationFrame(intro); })(performance.now());
    setTimeout(function(){ introF=1; req(); }, 3200);
  }

  /* ---------- Hero depth: orbs + pointer parallax ---------- */
  var orbs=[];
  if(motion && heroEl && isHome){
    ['o1','o2'].forEach(function(c){ var o=document.createElement('div'); o.className='hero-orb '+c; o.setAttribute('aria-hidden','true'); heroEl.insertBefore(o, heroEl.firstChild); orbs.push(o); });
    if(fine){
      var hx=0, hyy=0, htx=0, hty=0, hraf=false;
      function hloop(){ hx+=(htx-hx)*0.08; hyy+=(hty-hyy)*0.08; heroEl.style.setProperty('--hx', hx.toFixed(3)); heroEl.style.setProperty('--hyy', hyy.toFixed(3)); if(Math.abs(htx-hx)>0.001||Math.abs(hty-hyy)>0.001) requestAnimationFrame(hloop); else hraf=false; }
      window.addEventListener('pointermove', function(ev){ if(window.scrollY>window.innerHeight) return; htx=(ev.clientX/window.innerWidth-0.5)*2; hty=(ev.clientY/window.innerHeight-0.5)*2; if(!hraf){ hraf=true; requestAnimationFrame(hloop); } }, {passive:true});
    }
  }

  /* ---------- Scroll update ---------- */
  var heroEl=document.querySelector('.hero');
  var contactEl=document.querySelector('.contact');
  function update(){
    var sy=window.scrollY, vh=window.innerHeight;
    if(h) h.classList.toggle('scrolled', sy>8);
    var max=root.scrollHeight-vh;
    fill.style.setProperty('--sp', max>0 ? Math.min(1, sy/max).toFixed(4) : 0);
    if(!motion) return;
    if(heroEl && sy<vh*1.3){
      heroEl.style.setProperty('--hy', sy.toFixed(1)+'px');
      heroEl.style.setProperty('--ho', clamp(1-sy/(vh*0.8),0,1).toFixed(3));
      orbs.forEach(function(o,i){ o.style.setProperty('--oy', (sy*(i?0.45:0.22)).toFixed(1)+'px'); });
    }
    if(thread){
      var tipDoc=sy+vh*(thread.narrow?0.7:0.66);
      var L=thread.body.getTotalLength();
      var target=tipDoc-thread.mTop;
      var hi=0;
      // walk the path in order; stop at the first point that reaches the tip line
      // (robust to loops, where the path briefly goes back up)
      var N=700, prevY=thread.body.getPointAtLength(0).y;
      if(target>prevY){
        hi=1;
        for(var sN=1;sN<=N;sN++){
          var yy=thread.body.getPointAtLength(L*sN/N).y;
          if(yy>=target && yy>=prevY-0.5){ hi=sN/N; break; }
          prevY=Math.max(prevY,yy);
        }
      }
      if(sy>=max-4) hi=1;
      // intro: draw the first stretch of thread out of the swash on load
      hi=Math.max(hi, introF*(thread.narrow?0.05:0.07));
      thread.target=clamp(hi,0,1);
      if(!threadSmooth) thread.cur=thread.target;
      drawThread();
    }
    if(pin){
      var r=pin.outer.getBoundingClientRect();
      var total=pin.outer.offsetHeight-vh;
      var p=clamp(-r.top/total,0,1);
      // 0-.15 hold card 1, .15-.6 transition, .6-1 hold card 2
      var t=clamp((p-0.18)/0.5,0,1); t=t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2;
      var c0=pin.cards[0], c1=pin.cards[1];
      // card 1 recedes: scales down, lifts, tilts back and dims
      c0.style.transform='translate3d(0,'+(-t*90).toFixed(1)+'px,0) scale('+(1-t*0.16).toFixed(3)+') rotate('+(-t*1.6).toFixed(2)+'deg)';
      c0.style.opacity=(1-t*0.85).toFixed(3);
      c0.style.filter=t>0.01?'brightness('+(1-t*0.25).toFixed(3)+')':'';
      // card 2 rises from below as a solid card, growing and straightening, with a rounded curtain wipe
      var u=1-t;
      c1.style.transform='translate3d('+(u*6).toFixed(2)+'%,'+(u*85).toFixed(2)+'%,0) scale('+(0.86+t*0.14).toFixed(3)+') rotate(' + (u*4).toFixed(2) + 'deg)';
      c1.style.clipPath = t>=0.999 ? 'none' : 'inset('+((u)*38).toFixed(2)+'% 0 0 0 round 18px)';
      c1.style.opacity='1';
      c1.style.visibility = t<=0.001 ? 'hidden' : '';
      var active=t>0.5?1:0;
      pin.cards.forEach(function(c,i){ c.inert = i!==active; if(i!==active) c.setAttribute('aria-hidden','true'); else c.removeAttribute('aria-hidden'); });
      pin.dots.forEach(function(d,i){ d.classList.toggle('on', i===active); });
    }
    px.forEach(function(img){
      var host=img.closest('.pin-card') && pin ? img.closest('.card-media') : (img.parentElement||img);
      var rr=host.getBoundingClientRect();
      if(rr.bottom<-200 || rr.top>vh+200) return;
      var c=(rr.top+rr.height/2 - vh/2)/vh; // -1..1
      img.style.setProperty('--py', (-c*36).toFixed(1)+'px');
    });
    if(pending.length){
      pending=pending.filter(function(e){
        var rr=e.getBoundingClientRect();
        if(rr.top < vh*0.92 && rr.bottom > 0){ show(e); if(ioRef) ioRef.unobserve(e); return false; }
        return true;
      });
    }
    xpRows.forEach(function(li){
      var rr=li.getBoundingClientRect();
      li.classList.toggle('lit', rr.top+rr.height/2 < vh*0.7);
    });
    if(contactEl){
      var cr=contactEl.getBoundingClientRect();
      var cp=clamp((vh-cr.top)/(vh*0.75),0,1);
      contactEl.style.setProperty('--cp', cp.toFixed(3));
    }
  }
  var ticking=false;
  function req(){ if(!ticking){ ticking=true; requestAnimationFrame(function(){ update(); ticking=false; }); } }
  window.addEventListener('scroll', req, {passive:true});

  function layout(){ setupPin(); buildThread(); update(); }
  layout();
  var rt;
  window.addEventListener('resize', function(){ clearTimeout(rt); rt=setTimeout(function(){ if(motion) resplit(); layout(); }, 180); }, {passive:true});
  if(document.fonts && document.fonts.ready){ document.fonts.ready.then(function(){ if(motion){ resplit(); addSwashes(); } layout(); }); }
  window.addEventListener('load', function(){ layout(); });

  /* ---------- Reveal on enter ---------- */
  var els=document.querySelectorAll('.reveal, .lines');
  ioRef = ioRef;
  function show(e){
    e.classList.add('in');
    var host=e.closest('.display')||e;
    setTimeout(function(){ host.querySelectorAll('.swash').forEach(function(s){ s.classList.add('drawn'); }); }, 700);
  }
  if(!hasIO || reduce){ els.forEach(function(e){ e.classList.add('in'); }); }
  else{
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ show(e.target); io.unobserve(e.target); pending=pending.filter(function(x){return x!==e.target;}); } }); }, { rootMargin:'0px 0px -10% 0px', threshold:0.05 });
    ioRef=io;
    els.forEach(function(e){
      if(e.closest('.pin-card')){ e.classList.add('in'); return; }
      io.observe(e); pending.push(e);
    });
  }

  /* ---------- Count-up stats ---------- */
  if(motion){
    document.querySelectorAll('.stats strong').forEach(function(s){
      var m=s.textContent.trim().match(/^([^0-9]*)(\d+(?:\.\d+)?)(.*)$/);
      if(!m) return;
      var target=parseFloat(m[2]), fin=s.textContent;
      var so=new IntersectionObserver(function(es){
        if(!es[0].isIntersecting) return;
        so.disconnect();
        var t0=null, dur=1400;
        (function step(t){
          if(t0===null) t0=t;
          var k=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-k,4);
          s.textContent = k<1 ? m[1]+Math.round(target*e)+m[3] : fin;
          if(k<1) requestAnimationFrame(step);
        })(performance.now());
      },{threshold:0.6});
      so.observe(s);
    });
  }

  /* ---------- Pointer effects ---------- */
  if(motion && fine){
    document.querySelectorAll('.card').forEach(function(card){
      var media=card.querySelector('.card-media');
      card.addEventListener('pointermove', function(ev){
        var r=card.getBoundingClientRect();
        var x=(ev.clientX-r.left)/r.width-0.5, y=(ev.clientY-r.top)/r.height-0.5;
        card.style.setProperty('--rx', (-y*5).toFixed(2)+'deg');
        card.style.setProperty('--ry', (x*6).toFixed(2)+'deg');
        if(media){ media.style.setProperty('--tx', (-x*22).toFixed(1)+'px'); media.style.setProperty('--ty', (-y*18).toFixed(1)+'px'); }
      });
      card.addEventListener('pointerleave', function(){
        card.style.setProperty('--rx','0deg'); card.style.setProperty('--ry','0deg');
        if(media){ media.style.setProperty('--tx','0px'); media.style.setProperty('--ty','0px'); }
      });
    });
    document.querySelectorAll('.btn').forEach(function(b){
      b.addEventListener('pointermove', function(ev){
        var r=b.getBoundingClientRect();
        b.style.setProperty('--bx', ((ev.clientX-r.left-r.width/2)*0.25).toFixed(1)+'px');
        b.style.setProperty('--by', ((ev.clientY-r.top-r.height/2)*0.35).toFixed(1)+'px');
      });
      b.addEventListener('pointerleave', function(){ b.style.setProperty('--bx','0px'); b.style.setProperty('--by','0px'); });
    });
    if(contactEl){
      contactEl.addEventListener('pointermove', function(ev){
        var r=contactEl.getBoundingClientRect();
        contactEl.style.setProperty('--mx', ((ev.clientX-r.left)/r.width-0.5).toFixed(3));
        contactEl.style.setProperty('--my', ((ev.clientY-r.top)/r.height-0.5).toFixed(3));
      });
    }
  }

  /* ---------- Case-study TOC ---------- */
  var links=document.querySelectorAll('.toc a');
  if(links.length && hasIO){
    var map={}; links.forEach(function(a){map[a.getAttribute('href').slice(1)]=a;});
    var so=new IntersectionObserver(function(es){es.forEach(function(e){ if(e.isIntersecting){ links.forEach(function(a){a.classList.remove('active')}); var a=map[e.target.id]; if(a) a.classList.add('active'); } })},{rootMargin:'-30% 0px -60% 0px'});
    Object.keys(map).forEach(function(id){var s=document.getElementById(id); if(s) so.observe(s);});
  }
  var y=document.getElementById('year'); if(y) y.textContent=new Date().getFullYear();
})();
