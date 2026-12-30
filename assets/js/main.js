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

  /* ---------- Marker highlights on key phrases (v3) ---------- */
  var hlSpecs=[
    ['.hero .lead', '13+ years', 'hl-o'],
    ['.hero .lead', 'Vanguard, TD\u00a0Ameritrade', 'hl-m'],
    ['.hero .lead', 'Vanguard, TD Ameritrade', 'hl-m'],
    ['.card p', '~$14B in new assets', 'hl-o'],
    ['.card p', 'cut support calls', 'hl-m'],
    ['.card p', 'won the client', 'hl-o'],
    ['.about p', 'two hackathons', 'hl-m']
  ];
  function wrapPhrase(scope, phrase, cls){
    var els=document.querySelectorAll(scope);
    for(var i=0;i<els.length;i++){
      var el=els[i];
      if(el.querySelector('.'+cls+'[data-p="'+phrase.length+'"]')) continue;
      var walker=document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n;
      while((n=walker.nextNode())){
        if(n.parentNode.closest && n.parentNode.closest('.hl')) continue;
        var idx=n.textContent.indexOf(phrase);
        if(idx<0) continue;
        var mid=n.splitText(idx);
        mid.splitText(phrase.length);
        var sp=document.createElement('span');
        sp.className='hl '+cls; sp.dataset.p=phrase.length;
        mid.parentNode.insertBefore(sp, mid); sp.appendChild(mid);
        return true;
      }
    }
    return false;
  }
  hlSpecs.forEach(function(s){ wrapPhrase(s[0], s[1], s[2]); });
  function markHighlights(){
    var hm=document.querySelector('#hero-title em');
    if(hm) hm.classList.add('hl','hl-hero');
    var ah=document.querySelector('#about-title');
    if(ah && !ah.querySelector('.hl-a')){
      var ws=[].slice.call(ah.querySelectorAll('.wd')).filter(function(w){ return /^(Clarity|first,?)$/.test(w.textContent); });
      if(ws.length===2 && ws[0].parentNode===ws[1].parentNode){
        var sp=document.createElement('span'); sp.className='hl hl-a hl-m';
        ws[0].parentNode.insertBefore(sp, ws[0]);
        var node=ws[0];
        while(node){ var nx=node.nextSibling; sp.appendChild(node); if(node===ws[1]) break; node=nx; }
      } else if(ws.length===2){
        // on narrow screens the two words can fall on different lines: mark each one
        ws.forEach(function(w){ var s2=document.createElement('span'); s2.className='hl hl-a hl-m'; w.parentNode.insertBefore(s2, w); s2.appendChild(w); });
      } else if(!ah.dataset.lines){ wrapPhrase('#about-title', 'Clarity first', 'hl-a hl-m'); }
    }
  }
  markHighlights();

  var isHome=!!document.querySelector('.hero .display') && !!document.querySelector('.work');
  if(reduce && isHome){
    root.classList.add('static-thread');
    var stillHero=document.querySelector('.hero .display');
    splitLines(stillHero);stillHero.classList.add('in');
  }
  /* ---------- Self-drawing SVG strokes (underline swashes) ---------- */
  var strokes=[];
  function swash(mark, color){
    if(!mark) return;
    if(isHome && mark.closest('.contact')){
      var existing=mark.querySelector(':scope > .swash'); if(existing) existing.remove();
      var attached=svgEl('svg',{ 'class':'swash swash-attached', viewBox:'0 0 300 26', preserveAspectRatio:'none', 'aria-hidden':'true', focusable:'false' });
      var ap=svgEl('path',{ d:'M6 16 C 50 5, 110 22, 170 12 S 260 6, 294 13', fill:'none', stroke:color||'currentColor', 'stroke-width':'6', 'vector-effect':'non-scaling-stroke', pathLength:'1' });
      attached.appendChild(ap); mark.appendChild(attached);
      var ln=mark.closest('.ln'); if(ln) ln.classList.add('contact-underlined');
      strokes.push({host:mark,path:ap});
      return;
    }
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
    if(reduce && isHome){
      var stillMark=document.querySelector('.hero .display .mark');
      if(stillMark){stillMark.classList.add('has-hero-thread');}
      return;
    }
    if(!motion) return;
    document.querySelectorAll('.hero .display').forEach(function(hh){
      var mark=hh.querySelector('.mark');
      if(isHome){
        var previous=hh.querySelector(':scope > .swash'); if(previous) previous.remove();

        if(mark) mark.classList.add('has-hero-thread');
      } else { swash(mark, 'var(--accent)'); }
    });
    document.querySelectorAll('.cs-hero .display .mark, .contact .display .mark').forEach(function(m){ swash(m, 'currentColor'); });
    document.querySelectorAll('.lines.in .swash, .in .swash, .in .lines .swash').forEach(function(x){ x.classList.add('drawn'); });
  }
  addSwashes();

  /* ---------- The thread: scroll-drawn line down the home page ---------- */
  var thread=null;
  var stringDrawStart=window.scrollY>8?-1:null;
  var maxRevealScroll=Math.max(0,window.scrollY),maxRevealProgress=0;
  function buildThread(){
    if(!isHome || (!motion && !reduce) || !main) return;
    var previous=thread;
    if(thread){ thread.layer.remove(); thread=null; }
    var narrow=window.innerWidth<1100;
    var layer=svgEl('svg',{ 'class':'thread-layer', 'aria-hidden':'true', focusable:'false' });
    var mh=main.offsetHeight, mw=main.offsetWidth;
    main.insertBefore(layer, main.firstChild);
    var mr0=main.getBoundingClientRect();
    var mTop=mr0.top+window.scrollY;
    // Extend the same SVG to the document's top edge without changing its coordinates.
    layer.style.top=(-mTop)+'px';
    layer.setAttribute('width', mw); layer.setAttribute('height', mh+mTop);
    layer.setAttribute('viewBox','0 '+(-mTop)+' '+mw+' '+(mh+mTop));

    // Measure the final layout, ignoring entrance translations, so the route
    // stays aligned even if it is rebuilt while content is revealing.
    function shift(el){
      var x=0,y=0;
      for(var e=el;e && e!==main;e=e.parentElement){
        var cs=getComputedStyle(e);
        if(cs.translate && cs.translate!=='none'){
          var tr=cs.translate.split(' ');
          x+=parseFloat(tr[0])||0; y+=parseFloat(tr[1])||0;
        }
        if(cs.transform && cs.transform!=='none'){
          var m=new DOMMatrixReadOnly(cs.transform);
          x+=m.m41; y+=m.m42;
        }
      }
      return {x:x,y:y};
    }
    function norm(r,el){
      var sh=shift(el);
      var l=r.left-sh.x-mr0.left, t=r.top-sh.y-mr0.top;
      return {l:l,r:l+r.width,t:t,b:t+r.height,w:r.width,h:r.height};
    }
    function box(el){ return norm(el.getBoundingClientRect(),el); }

    var heroEl2=document.querySelector('.hero');
    var h1=document.querySelector('#hero-title');
    var simple=h1.querySelector('.hl-hero') || h1.querySelector('em');
    var simpleWord=simple.querySelector('.wd') || simple;
    var sb=box(simpleWord);
    var words=[].slice.call(h1.querySelectorAll('.wd'));
    var si=words.indexOf(simpleWord);
    var nextWords=words.slice(si+1);
    var hero=box(h1), hb=box(heroEl2);
    var clients=box(document.querySelector('.clients'));
    var contact=box(document.querySelector('.contact'));
    var W=mw;
    var gutterL=hero.l, gutterR=W;
    // The outer wraps share the same padding; use their content edges.
    [].slice.call(main.querySelectorAll('.wrap')).forEach(function(e){
      var r=box(e), cs=getComputedStyle(e);
      gutterL=Math.min(gutterL,r.l+parseFloat(cs.paddingLeft));
      gutterR=Math.min(gutterR,W-(r.r-parseFloat(cs.paddingRight)));
    });
    var gutter=Math.max(8,gutterR);
    var xR=W-gutter+Math.min(gutter/2,56);
    var cmds=[], nodes=[];
    function f(n){ return n.toFixed(1); }
    function M(x,y){ cmds.push('M '+f(x)+' '+f(y)); }
    function L(x,y){ cmds.push('L '+f(x)+' '+f(y)); }
    function C(a,b,c,d,e,g){ cmds.push('C '+f(a)+' '+f(b)+', '+f(c)+' '+f(d)+', '+f(e)+' '+f(g)); }

    // Use the actual glyph outlines here: font boxes include substantial empty
    // space above and below the letters. Keep a clear gap from the visible ink.
    var inkCanvas=document.createElement('canvas').getContext('2d');
    function glyph(el){
      var r=box(el), cs=getComputedStyle(el);
      inkCanvas.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
      inkCanvas.textBaseline='alphabetic';
      var m=inkCanvas.measureText(el.textContent);
      if(m.fontBoundingBoxAscent===undefined) return r;
      var baseline=r.t+m.fontBoundingBoxAscent;
      return {t:baseline-m.actualBoundingBoxAscent,b:baseline+m.actualBoundingBoxDescent};
    }
    var nextTop=nextWords.length?Math.min.apply(null,nextWords.map(function(w){return glyph(w).t;})):sb.b+50;
    var gapTop=glyph(simpleWord).b, gapBottom=nextTop;
    var sy=gapTop+(gapBottom-gapTop)*.48;
    var headRight=Math.max.apply(null,words.map(function(w){return box(w).r;}));
    var headTop=Math.min.apply(null,words.map(function(w){return box(w).t;}));
    var headBottom=Math.max.apply(null,words.map(function(w){return box(w).b;}));
    var clearance=narrow?14:26;
    var loopL=headRight+clearance;

    // Descend through the experience timeline, entering and leaving only
    // through the empty horizontal gaps above and below that list.
    var xpList=document.querySelector('.timeline');
    var xpRows0=[].slice.call(document.querySelectorAll('.timeline li'));
    var xpNodes=[];
    xpRows0.forEach(function(li){
      var r=box(li), es=getComputedStyle(li), ps=getComputedStyle(li,'::after');
      var bt=parseFloat(es.borderTopWidth)||0,bb=parseFloat(es.borderBottomWidth)||0;
      var pw=(parseFloat(ps.borderLeftWidth)||0)+(parseFloat(ps.borderRightWidth)||0);
      var cw=(parseFloat(ps.width)||0)+(ps.boxSizing==='border-box'?0:pw);
      xpNodes.push({el:li,x:r.l+(parseFloat(es.borderLeftWidth)||0)+parseFloat(ps.left)+cw/2,
        y:r.t+bt+(r.h-bt-bb)/2,f:0});
    });
    var xpBox=xpList?box(xpList):null;
    function experienceRoute(startX,startY){
      if(!xpBox || !xpNodes.length){ L(startX,contact.t-24); return; }
      var xpHead=document.querySelector('#xp-title').closest('.section-head');
      var headBottom0=box(xpHead).b;
      var enterTop=headBottom0+12, enterBottom=xpBox.t-14;
      var first=xpNodes[0],last=xpNodes[xpNodes.length-1];
      var tx=first.x;
      var mid=(enterTop+enterBottom)/2;
      var rad=Math.min(42,(enterBottom-enterTop)/2);
      var dir=tx<startX?-1:1;
      L(startX,mid-rad);
      C(startX,mid-rad*.448,startX+dir*rad*.448,mid,startX+dir*rad,mid);
      var cross=Math.abs(tx-startX);
      C(startX+dir*cross*.35,mid-2,tx-dir*cross*.35,mid+2,tx-dir*rad,mid);
      C(tx-dir*rad*.448,mid,tx,mid+rad*.448,tx,mid+rad);
      for(var k=0;k<xpNodes.length;k++){
        var nd=xpNodes[k];
        if(k===0){ L(nd.x,nd.y); }
        else{
          var prev=xpNodes[k-1],dy=nd.y-prev.y;
          C(prev.x,prev.y+dy*.33,nd.x,nd.y-dy*.33,nd.x,nd.y);
        }
      }
      L(last.x,xpBox.b+12);
      var exitTop=xpBox.b+12,exitBottom=contact.t-78;
      if(exitBottom>exitTop+16){
        var targetX=startX;
        if(startX<tx) targetX=startX;
        var emid=(exitTop+exitBottom)/2;
        var er=Math.min(48,(exitBottom-exitTop)/2);
        var ed=targetX<last.x?-1:1;
        var ew=Math.abs(targetX-last.x);
        L(last.x,emid-er);
        C(last.x,emid-er*.448,last.x+ed*er*.448,emid,last.x+ed*er,emid);
        C(last.x+ed*ew*.35,emid-2,targetX-ed*ew*.35,emid+2,targetX-ed*er,emid);
        C(targetX-ed*er*.448,emid,targetX,emid+er*.448,targetX,emid+er);
        L(targetX,contact.t-24);
      }else{
        L(last.x,contact.t-24);
      }
    }

    // The final line starts to the right of the headline; "simple" has only its highlight.
    var knot=null;
    if(loopL<xR-24){
      var kl=loopL+(narrow?5:18);
      var kr=Math.min(W-(narrow?16:36),xR-(narrow?1:8));
      var kt=Math.max(hb.t+16,headTop+(narrow?8:30));
      var kw=Math.min(kr-kl,W<600?100:(narrow?250:330));
      var kh=kw*(W<600?1.35:.90);
      var kcx=(kl+kr)/2,kcy=kt+kh/2;
      // An open, crossing knot. Its free end hangs down, ready to be pulled.
      var controls=[
        [52,12],[62,42],[42,72],[12,78],[0,58],
        [20,38],[58,30],[90,8],[100,32],[78,60],[46,88],[25,62],
        [40,22],[72,16],[92,40],[78,76],[62,100],[62,118]
      ];
      var ext=[controls[0]].concat(controls,[controls[controls.length-1]]),rawKnot=[];
      for(var ki=1;ki<ext.length-2;ki++){
        for(var kj=0;kj<32;kj++){
          var t=kj/32,ptK=[0,0];
          for(var axis=0;axis<2;axis++){
            var p0=ext[ki-1][axis],p1=ext[ki][axis],p2=ext[ki+1][axis],p3=ext[ki+2][axis];
            ptK[axis]=.5*(2*p1+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t);
          }
          rawKnot.push(ptK);
        }
      }
      rawKnot.push(controls[controls.length-1].slice());
      var kminX=Infinity,kmaxX=-Infinity,kminY=Infinity,kmaxY=-Infinity;
      rawKnot.forEach(function(p){kminX=Math.min(kminX,p[0]);kmaxX=Math.max(kmaxX,p[0]);kminY=Math.min(kminY,p[1]);kmaxY=Math.max(kmaxY,p[1]);});
      rawKnot.forEach(function(p){
        p[0]=kcx+((p[0]-kminX)/(kmaxX-kminX)-.5)*kw;
        p[1]=kcy+((p[1]-kminY)/(kmaxY-kminY)-.5)*kh;
      });
      var exitK=rawKnot[rawKnot.length-1];
      knot={points:rawKnot,exit:[exitK[0],exitK[1]]};
      M(exitK[0],exitK[1]);
      var descendK=Math.max(exitK[1]+(W<600?110:300),headBottom+24);
      var kd=descendK-exitK[1];
      C(exitK[0],exitK[1]+kd*.4,xR,descendK-kd*.4,xR,descendK);
      experienceRoute(xR,descendK);
    }else{
      M(xR,headTop+20);
      experienceRoute(xR,headTop+20);
    }
    // Hang the string from the top edge through an open gap in the navigation.
    var anchorLeft=Math.max(hero.l,headRight),anchorEyebrowTop=hb.t;
    var anchorEyebrow=heroEl2.querySelector('.eyebrow');
    if(anchorEyebrow){
      var eb=box(anchorEyebrow),erg=document.createRange();
      erg.selectNodeContents(anchorEyebrow);
      var erct=erg.getBoundingClientRect();
      var esh=shift(anchorEyebrow);
      anchorLeft=Math.max(anchorLeft,erct.right-esh.x-mr0.left);
      anchorEyebrowTop=eb.t;
    }
    var anchorCorridor=Math.min(W-10,anchorLeft+(narrow?14:28));
    var anchorNavBottom=(h?h.offsetHeight:mTop)-mTop;
    var anchorObstacles=[];
    if(h){
      [].slice.call(h.querySelectorAll('.brand,.nav a')).forEach(function(el){
        var r=el.getBoundingClientRect();
        if(r.width&&r.height)anchorObstacles.push([r.left-mr0.left,r.right-mr0.left]);
      });
    }
    anchorObstacles.sort(function(a,b){return a[0]-b[0];});
    var anchorPreferred=knot?knot.points[0][0]:xR;
    var anchorTopX=W-10,anchorBest=Infinity;
    var anchorGaps=[],anchorPrev=0;
    anchorObstacles.forEach(function(o){anchorGaps.push([anchorPrev,o[0]]);anchorPrev=o[1];});
    anchorGaps.push([anchorPrev,W]);
    anchorGaps.forEach(function(g,gi){
      // Use the wide spaces outside the navigation links, never the narrow
      // spaces between individual links.
      if(gi!==1 && gi!==anchorGaps.length-1 && anchorGaps.length>2)return;
      if(W<600 && gi===anchorGaps.length-1)return;
      var pad=W<600?16:42;
      var lo=g[0]+pad,hi=g[1]-pad;
      if(gi===anchorGaps.length-1)hi=g[1]-(W<600?10:32);
      if(hi<lo){
        if(g[1]-g[0]<20)return;
        lo=hi=(g[0]+g[1])/2;
      }
      var x=clamp(Math.max(anchorPreferred,anchorCorridor),lo,hi);
      var score=Math.abs(x-anchorPreferred);
      if(x<anchorCorridor)score+=(anchorCorridor-x)*.35;
      if(g[1]-g[0]<40)score+=150;
      if(score<anchorBest){anchorBest=score;anchorTopX=x;}
    });

    function anchorLengths(points){
      var a=[0];
      for(var i=1;i<points.length;i++)a.push(a[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
      return a;
    }
    function anchorAt(points,a,d){
      if(d<=0)return [points[0][0],points[0][1]];
      if(d>=a[a.length-1])return [points[points.length-1][0],points[points.length-1][1]];
      var lo=0,hi=a.length-1;
      while(hi-lo>1){var mid=(lo+hi)>>1;if(a[mid]<=d)lo=mid;else hi=mid;}
      var v=(d-a[lo])/((a[hi]-a[lo])||1);
      return [points[lo][0]+(points[hi][0]-points[lo][0])*v,points[lo][1]+(points[hi][1]-points[lo][1])*v];
    }
    function anchorCurve(end,dir){
      var pts=[];
      function bez(a,b,c,d,nSteps){
        for(var i=pts.length?1:0;i<=nSteps;i++){
          var t=i/nSteps,u=1-t;
          pts.push([
            u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],
            u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]
          ]);
        }
      }
      var top=[anchorTopX,-mTop-4];
      var nav=[anchorTopX,Math.min(anchorNavBottom+4,end[1]-20)];
      pts.push(top);
      for(var k=1;k<=12;k++)pts.push([top[0],top[1]+(nav[1]-top[1])*k/12]);
      var from=nav;
      if(anchorTopX<anchorCorridor){
        var turnY=Math.max(nav[1]+20,Math.min(anchorEyebrowTop-6,end[1]-20));
        var turn=[anchorCorridor,turnY];
        var dy=turn[1]-nav[1];
        bez(nav,[nav[0],nav[1]+dy*.55],[turn[0],turn[1]-dy*.55],turn,36);
        from=turn;
      }
      var depth=Math.max(20,end[1]-from[1]);
      var dl=Math.hypot(dir[0],dir[1])||1;
      var ux=dir[0]/dl,uy=dir[1]/dl;
      var handle=Math.min(depth*.48,Math.max(24,Math.hypot(end[0]-from[0],depth)*.45));
      bez(from,[from[0],from[1]+depth*.45],
        [end[0]-ux*handle,end[1]-uy*handle],end,64);
      return pts;
    }

    var d=cmds.join(' ');
    // geometry path (invisible) used for measuring progress along the route
    var body=svgEl('path',{ d:d, 'class':'thread-geom', fill:'none', stroke:'none' });
    layer.appendChild(body);
    var len=body.getTotalLength();
    // ── Hand-drawn ink: sample the route, add a natural wobble, and build a
    //    filled outline whose width swells and thins like a marker stroke. ──
    var step=narrow?5:6;
    var n=Math.max(24, Math.ceil(len/step));
    var P=[];
    for(var i=0;i<=n;i++){ var q=body.getPointAtLength(len*i/n); P.push([q.x,q.y]); }
    function rnd(k){ var x=Math.sin(k*127.1+311.7)*43758.5453; return x-Math.floor(x); }
    function noise(x,seed){
      var i0=Math.floor(x), t=x-i0; t=t*t*(3-2*t);
      return (rnd(i0+seed*57.3)*(1-t)+rnd(i0+1+seed*57.3)*t)*2-1;
    }
    var wobAmp=Math.min(narrow?2.2:6.5,gutter*.07);
    var C=[];
    for(var i2=0;i2<=n;i2++){
      var pa=P[Math.max(0,i2-1)], pb=P[Math.min(n,i2+1)];
      var tx=pb[0]-pa[0], ty=pb[1]-pa[1], tl=Math.hypot(tx,ty)||1;
      var nx=-ty/tl, ny=tx/tl;
      var s=i2/n*len;
      var w=noise(s/260,1)*0.55+noise(s/110,2)*0.32+noise(s/45,8)*0.13;
      // ease the wobble in after the start so the line leaves the swash cleanly
      var edge=Math.min(1, s/120, (len-s)/120);
      if(xpBox){
        var py=P[i2][1];
        var outside=Math.max(xpBox.t-py,py-xpBox.b,0);
        edge*=.18+.82*Math.min(1,outside/80);
        for(var xn=0;xn<xpNodes.length;xn++){
          edge*=Math.min(1,Math.abs(py-xpNodes[xn].y)/22);
        }
      }
      C.push([P[i2][0]+nx*w*wobAmp*edge, P[i2][1]+ny*w*wobAmp*edge, nx, ny, s]);
    }
    var wBase=Math.min(W<600?3.6:(narrow?4.6:8.5),gutter*.22);
    function widthAt(s, idx){
      var u=s/len;
      var v=1 + 0.24*noise(s/230,3) + 0.12*noise(s/83,4) + 0.05*noise(s/27,5);
      // slow drift of pressure over the page
      v *= 1 + 0.08*Math.sin(u*Math.PI*6+1.3);
      // brush lift: occasional thin passages
      var dip=noise(s/140,6); if(dip>0.55) v*=1-(dip-0.55)*0.55;
      // tapered, slightly blobby ends
      var e1=1, e2=Math.min(1, (len-s)/46);
      var taper=(0.28+0.72*Math.sin(e1*Math.PI/2))*(0.45+0.55*Math.sin(e2*Math.PI/2));
      return Math.max(1.2, wBase*v*taper);
    }
    var Lp=[], Rp=[];
    for(var j=0;j<=n;j++){
      var c0=C[Math.max(0,j-1)], c1=C[Math.min(n,j+1)];
      var dx=c1[0]-c0[0], dy=c1[1]-c0[1], dl=Math.hypot(dx,dy)||1;
      var mx=-dy/dl, my=dx/dl;
      var hw=widthAt(C[j][4], j)/2;
      if(xpBox){
        var wy=C[j][1],od=Math.max(xpBox.t-wy,wy-xpBox.b,0);
        var mix=Math.min(1,od/80);
        hw=Math.min(hw,2.6)*(1-mix)+hw*mix;
      }
      // rough edges: tiny independent jitter on each side
      var jl=(rnd(j*3.1+1)-0.5)*(narrow?0.5:0.9), jr=(rnd(j*5.7+9)-0.5)*(narrow?0.5:0.9);
      Lp.push([C[j][0]+mx*(hw+jl), C[j][1]+my*(hw+jl)]);
      Rp.push([C[j][0]-mx*(hw-jr), C[j][1]-my*(hw-jr)]);
    }
    function pt(p){ return p[0].toFixed(1)+' '+p[1].toFixed(1); }
    var ink='M '+pt(Lp[0]);
    for(var k1=1;k1<=n;k1++) ink+=' L '+pt(Lp[k1]);
    // rounded end cap
    var eA=C[n], eB=C[n-1], ex=eA[0]-eB[0], ey=eA[1]-eB[1], el=Math.hypot(ex,ey)||1;
    var capR=widthAt(len,n)/2;
    ink+=' Q '+pt([Rp[n][0]+ex/el*capR*2.2, Rp[n][1]+ey/el*capR*2.2])+' '+pt(Rp[n]);
    for(var k2=n-1;k2>=0;k2--) ink+=' L '+pt(Rp[k2]);
    // rounded start cap
    var sA=C[0], sB=C[1], sx2=sA[0]-sB[0], sy2=sA[1]-sB[1], sl=Math.hypot(sx2,sy2)||1;
    var capS=widthAt(0,0)/2;
    ink+=' Q '+pt([Lp[0][0]+sx2/sl*capS*2.2, Lp[0][1]+sy2/sl*capS*2.2])+' '+pt(Lp[0])+' Z';
    // centreline of the wobbled stroke, used as the reveal mask
    var cd='M '+pt(C[0]);
    for(var k3=1;k3<=n;k3++) cd+=' L '+pt(C[k3]);
    var uid='thr'+Math.round(len);
    var defs=svgEl('defs',{});
    var mask=svgEl('mask',{ id:uid, maskUnits:'userSpaceOnUse', x:-60, y:-60, width:mw+120, height:mh+120 });
    var mp=svgEl('path',{ d:cd, fill:'none', stroke:'#fff', 'stroke-width':(wBase*3.2).toFixed(1), 'stroke-linecap':'round', 'stroke-linejoin':'round', pathLength:'1', 'class':'thread-maskpath' });
    mask.appendChild(mp); defs.appendChild(mask);
    // dry-brush grain: subtle noise that knocks small holes into the ink
    var flt=svgEl('filter',{ id:uid+'f', x:'-2%', y:'-1%', width:'104%', height:'102%', 'color-interpolation-filters':'sRGB' });
    var tb=svgEl('feTurbulence',{ type:'fractalNoise', baseFrequency:'0.55 0.7', numOctaves:'2', seed:'7', result:'n' });
    var cm=svgEl('feColorMatrix',{ 'in':'n', type:'matrix', values:'0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.75', result:'a' });
    var cp=svgEl('feComposite',{ 'in':'SourceGraphic', in2:'a', operator:'in' });
    flt.appendChild(tb); flt.appendChild(cm); flt.appendChild(cp); defs.appendChild(flt);
    layer.appendChild(defs);
    // Draw the ink as short overlapping pieces, each revealed in order. A wide
    // mask stroke would also uncover later parts of the line where it crosses
    // itself (the hero loop), so pieces keep the reveal strictly sequential.
    var g=svgEl('g',{ filter:'url(#'+uid+'f)' });
    var pieces=[], chunk=narrow?3:3;
    for(var c0=0;c0<n;c0+=chunk){
      var c1=Math.min(n, c0+chunk);
      var pd='M '+pt(Lp[c0]);
      for(var a1=c0+1;a1<=c1;a1++) pd+=' L '+pt(Lp[a1]);
      if(c1===n) pd+=' Q '+pt([Rp[n][0]+ex/el*capR*2.2, Rp[n][1]+ey/el*capR*2.2])+' '+pt(Rp[n]);
      for(var a2=c1;a2>=c0;a2--) pd+=' L '+pt(Rp[a2]);
      if(c0===0) pd+=' Q '+pt([Lp[0][0]+sx2/sl*capS*2.2, Lp[0][1]+sy2/sl*capS*2.2])+' '+pt(Lp[0]);
      pd+=' Z';
      var pc=svgEl('path',{ d:pd, 'class':'thread-ink' });
      pc.style.display='none';
      g.appendChild(pc);
      pieces.push({el:pc, f:c1/n, on:false});
    }
    layer.appendChild(g);
    function anchorHalf(distance,total){
            var wave=(narrow?.35:.8)*(noise((distance+400)/130,3)-noise((total+400)/130,3));
      return Math.max(.8,widthAt(0,0)/2+wave);
    }
    var staticAnchor=anchorCurve([C[0][0],C[0][1]],[0,1]);
    var staticAnchorA=anchorLengths(staticAnchor),staticAnchorLen=staticAnchorA[staticAnchorA.length-1];
    (function(){
      if(!reduce && knot)return;
      var countA=Math.max(12,Math.ceil(staticAnchorLen/(narrow?5:6)));
      var ap=[];
      for(var i=0;i<=countA;i++)ap.push(anchorAt(staticAnchor,staticAnchorA,staticAnchorLen*i/countA));
      // Extend into the next stroke slightly to avoid a seam at the join.
      ap.push([C[Math.min(n,1)][0],C[Math.min(n,1)][1]]);
      countA++;
      var al=[],ar=[];
      for(var j=0;j<=countA;j++){
        var a=ap[Math.max(0,j-1)],b=ap[Math.min(countA,j+1)];
        var dx=b[0]-a[0],dy=b[1]-a[1],dl=Math.hypot(dx,dy)||1;
        var hw=anchorHalf(Math.min(staticAnchorLen,staticAnchorLen*j/(countA-1)),staticAnchorLen);
        al.push([ap[j][0]-dy/dl*hw,ap[j][1]+dx/dl*hw]);
        ar.push([ap[j][0]+dy/dl*hw,ap[j][1]-dx/dl*hw]);
      }
      for(var k=0;k<countA;k+=chunk){
        var endA=Math.min(countA,k+chunk);
        var left=al.slice(k,endA+1),right=ar.slice(k,endA+1);
        var path='M '+left.map(pt).join(' L ')+' L '+right.slice().reverse().map(pt).join(' L ')+' Z';
        var el=svgEl('path',{d:path,'class':'thread-ink thread-anchor'});
        el.style.display='none';
        g.appendChild(el);
        pieces.push({el:el,f:.0001,on:false,anchor:true});
      }
      layer.setAttribute('data-anchor-top',(staticAnchor[0][1]+mTop).toFixed(1));
    })();

    var heroEnd=0;
    for(var he=0;he<=n;he++){ if(P[he][1]>=headBottom+24 && he>n*.01){ heroEnd=he/n; break; } }
    var tangle=null;
    if(!reduce && knot){
      function cumulative(points){
        var a=[0];
        for(var i=1;i<points.length;i++)a.push(a[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
        return a;
      }
      function atLength(points,a,d){
        if(d<=0)return [points[0][0],points[0][1]];
        if(d>=a[a.length-1])return [points[points.length-1][0],points[points.length-1][1]];
        var lo=0,hi=a.length-1;
        while(hi-lo>1){var mid=(lo+hi)>>1;if(a[mid]<=d)lo=mid;else hi=mid;}
        var v=(d-a[lo])/((a[hi]-a[lo])||1);
        return [points[lo][0]+(points[hi][0]-points[lo][0])*v,points[lo][1]+(points[hi][1]-points[lo][1])*v];
      }
      var baseKnot=knot.points,finalA=cumulative(C);
      function initialString(scale){
        var k=baseKnot.map(function(p){return [knot.exit[0]+(p[0]-knot.exit[0])*scale,knot.exit[1]+(p[1]-knot.exit[1])*scale];});
        var incoming=anchorCurve(k[0],[k[2][0]-k[0][0],k[2][1]-k[0][1]]);
        var ia=cumulative(incoming);
        return {points:incoming.concat(k.slice(1)),anchor:ia[ia.length-1]};
      }
      var combined=initialString(1),kp=combined.points,ka=cumulative(kp);
      var initialLength=ka[ka.length-1];
      var te=chunk;
      while(te+chunk<=n && finalA[te+chunk]<=initialLength)te+=chunk;
      var stringLength=finalA[te];
      // Keep the anchored end fixed while matching the string to the final ink.
      var originalKnotLength=cumulative(baseKnot);
      var knotLen=originalKnotLength[originalKnotLength.length-1];
      var scaleK=1;
      for(var fit=0;fit<5;fit++){
        var delta=stringLength-ka[ka.length-1];
        if(Math.abs(delta)<.05)break;
        scaleK+=delta/knotLen;
        combined=initialString(scaleK);kp=combined.points;ka=cumulative(kp);
      }
      var anchorLength=combined.anchor;
      heroEnd=te/n;

      var stringFilter=svgEl('filter',{id:uid+'sf',filterUnits:'userSpaceOnUse',x:0,y:-mTop-20,width:mw,height:Math.max(100,C[te][1]+mTop+100),'color-interpolation-filters':'sRGB'});
      stringFilter.appendChild(svgEl('feTurbulence',{type:'fractalNoise',baseFrequency:'0.55 0.7',numOctaves:'2',seed:'7',result:'n'}));
      [cm,cp].forEach(function(el){stringFilter.appendChild(el.cloneNode(true));});
      defs.appendChild(stringFilter);
      var sg=svgEl('g',{filter:'url(#'+uid+'sf)','class':'thread-morph-group'});
      var stringPath=svgEl('path',{d:'','class':'thread-ink thread-morph',fill:'var(--accent)'});
      sg.appendChild(stringPath);layer.appendChild(sg);

      var headerH=h?h.offsetHeight:0;
      var range=clamp((mTop+knot.exit[1]-headerH-40)*.95,250,W<600?300:480);
      tangle={path:stringPath,group:sg,end:te,endF:te/n,cur:0,target:0,range:range,lastDraw:-1,last:-1};
      var count=W<600?420:700;
      var widths=[],points=[];
      for(var wi=0;wi<count;wi++){
        var wd=stringLength*wi/(count-1);
        var widx=Math.min(n,Math.max(0,Math.round(wd/stringLength*te)));
        var wa=C[Math.max(0,widx-1)],wb=C[Math.min(n,widx+1)];
        var wdx=wb[0]-wa[0],wdy=wb[1]-wa[1],wdl=Math.hypot(wdx,wdy)||1;
        var half=Math.hypot(Lp[widx][0]-C[widx][0],Lp[widx][1]-C[widx][1]);
        widths.push(Math.max(.65,half));
        points.push([0,0]);
      }
      function smoothK(v){v=clamp(v,0,1);return v*v*(3-2*v);}

      tangle.render=function(time){
        var p=tangle.cur;
        if(stringDrawStart===null)stringDrawStart=time;
        var dtDraw=clamp((time-stringDrawStart-150)/1500,0,1);
        var draw=dtDraw<.5?4*dtDraw*dtDraw*dtDraw:1-Math.pow(-2*dtDraw+2,3)/2;
        if(stringDrawStart<0 || dtDraw>=1 || p>0){draw=1;stringDrawStart=-1;}
        tangle.drawing=draw<1;
        if(tangle.last!==p || tangle.lastDraw!==draw || tangle.last<0){
          tangle.last=p;tangle.lastDraw=draw;
        }else return;

        layer.setAttribute('data-untie',p.toFixed(3));
        layer.setAttribute('data-draw',draw.toFixed(3));
        if(p>=1){sg.style.display='none';return;}
        sg.style.display='';
        if(draw<=0){stringPath.setAttribute('d','');return;}

        var e=.45*p+.55*p*p*(3-2*p);
        // One fixed-length window slides along the knot and then down the page.
        var start=e*stringLength;
        var visibleLength=stringLength*draw;
        var contract=1-.22*e;
        var exK=knot.exit[0],eyK=knot.exit[1];
        for(var i=0;i<count;i++){
          var d=start+visibleLength*i/(count-1);
          if(d<stringLength){
            var q=atLength(kp,ka,d*ka[ka.length-1]/stringLength); var localContract=1-(1-contract)*smoothK(d/Math.max(1,anchorLength));
            points[i][0]=exK+(q[0]-exK)*localContract;
            points[i][1]=eyK+(q[1]-eyK)*localContract;
          }else{
            var q2=atLength(C,finalA,d-stringLength);
            points[i][0]=q2[0];points[i][1]=q2[1];
          }
        }
        var leftSide=[],rightSide=[];
        for(var j=0;j<count;j++){
          var a0=points[Math.max(0,j-1)],b0=points[Math.min(count-1,j+1)];
          var dx=b0[0]-a0[0],dy=b0[1]-a0[1],dl=Math.hypot(dx,dy)||1;
          var nx=-dy/dl,ny=dx/dl;
          var material=widths[Math.min(count-1,Math.round(draw*j))];
          var hw=material+(rnd(j*3.1+1)-.5)*(W<600?.22:.55);
          leftSide.push(pt([points[j][0]+nx*hw,points[j][1]+ny*hw]));
          rightSide.push(pt([points[j][0]-nx*hw,points[j][1]-ny*hw]));
        }
        var end=points[count-1],before=points[count-2],begin=points[0],after=points[1];
        var edx=end[0]-before[0],edy=end[1]-before[1],edl=Math.hypot(edx,edy)||1;
        var bdx=begin[0]-after[0],bdy=begin[1]-after[1],bdl=Math.hypot(bdx,bdy)||1;
        var er=widths[Math.round((count-1)*draw)]||1;
        var outline='M '+leftSide.join(' L ');
        outline+=' Q '+pt([end[0]+edx/edl*er*2,end[1]+edy/edl*er*2])+' '+rightSide[count-1];
        rightSide.reverse();
        outline+=' L '+rightSide.join(' L ');
        outline+=' Q '+pt([begin[0]+bdx/bdl*2,begin[1]+bdy/bdl*2])+' '+leftSide[0]+' Z';
        stringPath.setAttribute('d',outline);
      };
      layer.setAttribute('data-untie-range',range.toFixed(1));
      layer.setAttribute('data-string-length',stringLength.toFixed(1));
      layer.setAttribute('data-untie-end',C[te][1].toFixed(1));
    }
    xpNodes.forEach(function(nd){
      var best=0,bd=Infinity;
      for(var z=0;z<=n;z++){
        var dd=Math.abs(C[z][0]-nd.x)+Math.abs(C[z][1]-nd.y);
        if(dd<bd){bd=dd;best=z;}
      }
      nd.f=best/n;
    });
    thread={tangle:tangle,xpNodes:xpNodes,layer:layer, body:body, mask:mp, pieces:pieces, shown:0, nodes:[], mTop:mTop, narrow:narrow, cur:previous?previous.cur:0, target:previous?previous.target:0, heroEnd:heroEnd, initialized:false};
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
      if(img.closest('.flow, .shots, .ba')) return; // Captioned images stay in their own layout space.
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
    var f=thread.cur;
    var ps=thread.pieces;
    for(var i=0;i<ps.length;i++){ var on=ps[i].f<=f+0.0005 || (f>0.0005 && i===0); if(on!==ps[i].on){ ps[i].on=on; ps[i].el.style.display=on?'':'none'; } }
    if(thread.tangle && thread.tangle.cur<1){
      for(var ti=0;ti<ps.length;ti++){if(ps[ti].on){ps[ti].on=false;ps[ti].el.style.display='none';}}
    }
    (thread.xpNodes||[]).forEach(function(nd){ nd.el.classList.toggle('thread-lit',f>=nd.f); });
  }
  var lastThreadTime=0;
  function threadLoop(now){
    now=now||performance.now();
    var dt=lastThreadTime?Math.min(64,now-lastThreadTime):16.67;
    lastThreadTime=now;
    if(thread && thread.tangle){
      var tg=thread.tangle,diff=tg.target-tg.cur;
      var changed=false;
      if(Math.abs(diff)>.0008){tg.cur+=diff*(1-Math.exp(-dt/85));changed=true;}
      else if(diff!==0){tg.cur=tg.target;changed=true;}
      if(changed || tg.drawing || tg.last<0){
        tg.render(now);
        if(changed)drawThread();
      }
    }
    if(thread){
      var d=thread.target-thread.cur;
      if(d>0.00015){ thread.cur+=d*0.11; drawThread(); }
      else if(d>0){ thread.cur=thread.target; drawThread(); }
      thread.layer.setAttribute('data-reveal',thread.cur.toFixed(4));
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
    if(thread && h){
      if(sy<=8){
        // At the top the header is transparent, revealing the string from y=0.
        thread.layer.style.clipPath='none';
      }else{
        var layerTop=thread.layer.getBoundingClientRect().top;
        var cut=Math.max(0,h.getBoundingClientRect().bottom-layerTop);
        thread.layer.style.clipPath='inset('+cut.toFixed(1)+'px 0 0 0)';
      }
    }
    if(!motion){
      if(thread && reduce){
        thread.cur=thread.target=1;
        drawThread();
      }
      return;
    }
    if(heroEl && sy<vh*1.3){
      orbs.forEach(function(o,i){ o.style.setProperty('--oy', (sy*(i?0.45:0.22)).toFixed(1)+'px'); });
    }
    if(thread){
      maxRevealScroll=Math.max(maxRevealScroll,sy);
      var revealScroll=maxRevealScroll;
      var target=revealScroll+vh*(thread.narrow?0.7:0.66)-thread.mTop;
      if(!thread.progressY){
        var L=thread.body.getTotalLength(),cached=[];
        for(var ci=0;ci<=700;ci++)cached.push(thread.body.getPointAtLength(L*ci/700).y);
        thread.progressY=cached;
      }
      var ys=thread.progressY;
      function progressAt(y){
        var prevY=ys[0];
        if(y<=prevY)return 0;
        for(var sN=1;sN<=700;sN++){
          var yy=ys[sN];
          if(yy>=y && yy>=prevY-0.5)return sN/700;
          prevY=Math.max(prevY,yy);
        }
        return 1;
      }
      var hi=progressAt(target);
      if(sy>=max-4 || revealScroll>=max-4) hi=1;
      if(sy>8){
        stringDrawStart=-1;
      }
      // intro: draw the first stretch of thread out of the swash on load
      if(thread.tangle){
        var tp=thread.tangle;
        tp.target=sy>=tp.range-1?1:clamp(sy/tp.range,0,1);
        if(!tp.ready){tp.cur=tp.target;tp.ready=true;tp.render(performance.now());}
        else if(stringDrawStart<0 && tp.drawing)tp.render(performance.now());
        if(revealScroll>=tp.range-1)hi=Math.max(hi,tp.endF);
        else hi=0;
      }else{
        hi=Math.max(hi, introF*(thread.heroEnd||0.08));
      }
      hi=Math.max(hi,maxRevealProgress);
      maxRevealProgress=clamp(hi,0,1);
      thread.target=maxRevealProgress;
      // Initial loads, restored positions and fast jumps must already show
      // every part of the line above the viewport.
      if(!thread.initialized){
        thread.cur=Math.max(thread.cur,thread.target);
        thread.initialized=true;
      }
      if(sy>0 && (!thread.tangle || revealScroll>=thread.tangle.range)){
        var above=progressAt(sy+(h?h.offsetHeight:0)-thread.mTop);
        thread.cur=Math.max(thread.cur,Math.min(thread.target,above));
      }
      if(!threadSmooth) thread.cur=thread.target;
      thread.layer.setAttribute('data-reveal',thread.cur.toFixed(4));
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
      c1.style.transform='translate3d('+(u*6).toFixed(2)+'%,'+(u*85).toFixed(2)+'%,0) scale('+(0.86+t*0.14).toFixed(3)+') rotate(' + (u*(window.innerWidth<1240?1:4)).toFixed(2) + 'deg)';
      c1.style.clipPath = t>=0.999 ? 'none' : 'inset('+((u)*38).toFixed(2)+'% 0 0 0 round 18px)';
      c1.style.opacity='1';
      c1.style.visibility = t<=0.001 ? 'hidden' : '';
      var active=t>0.5?1:0;
      pin.cards.forEach(function(c,i){ c.inert = i!==active; if(i!==active) c.setAttribute('aria-hidden','true'); else c.removeAttribute('aria-hidden'); });
      pin.dots.forEach(function(d,i){ d.classList.toggle('on', i===active); });
      var dotGroup=pin.dots[0] && pin.dots[0].parentElement;
      if(dotGroup){
        var sr=pin.stick.getBoundingClientRect();
        var dr=dotGroup.getBoundingClientRect();
        var headerBottom=h?h.getBoundingClientRect().bottom:0;
        // Only show the indicator while all of it is beside the visible stack
        // and clear of the sticky navigation.
        var clear=sr.width>0 && sr.left>=32 && dr.top>=headerBottom+8 && dr.bottom<=vh-8;
        dotGroup.classList.toggle('dots-clear',!!clear);
      }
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
  window.addEventListener('resize', function(){ clearTimeout(rt); rt=setTimeout(function(){ if(motion || (reduce && isHome)){ resplit(); markHighlights(); addSwashes(); } layout(); }, 180); }, {passive:true});
  if(document.fonts && document.fonts.ready){ document.fonts.ready.then(function(){ if(motion || (reduce && isHome)){ resplit(); markHighlights(); addSwashes(); } else { markHighlights(); } layout(); }); }
  window.addEventListener('load', function(){ layout(); });
  window.addEventListener('pageshow', function(){ update(); req(); });
  window.addEventListener('hashchange', function(){ req(); });
  if(isHome && motion && window.ResizeObserver){
    var observedHeight=main.offsetHeight, observedWidth=main.offsetWidth, layoutTimer;
    new ResizeObserver(function(){
      if(main.offsetHeight===observedHeight && main.offsetWidth===observedWidth) return;
      clearTimeout(layoutTimer);
      layoutTimer=setTimeout(function(){
        observedHeight=main.offsetHeight; observedWidth=main.offsetWidth;
        layout();
      },120);
    }).observe(main);
  }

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
    // highlights in plain paragraphs (no reveal wrapper) draw in on their own
    document.querySelectorAll('.hl').forEach(function(h){ if(!h.closest('.reveal, .lines')) io.observe(h); });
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
