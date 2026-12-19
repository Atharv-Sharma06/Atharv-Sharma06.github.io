var H=(a,r={},i="")=>{let d=document.createElement(a);for(let[p,m]of Object.entries(r))d.setAttribute(p,m);return i&&(d.innerHTML=i),d},j=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;function V(){let a=H("figure",{class:"vis ms"});a.innerHTML=`
    <div class="ms-photo">
      <span class="ms-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      <span class="ms-sweep" aria-hidden="true"></span>
      <p class="ms-tag">Sample worksheet</p>
      <p class="ms-q"><b>4.</b> Solve for <i>x</i>.</p>
      <ol class="ms-work" aria-label="The student's work, step by step">
        <li><span class="hand">3x + 5 = 20</span><span class="ms-note" data-step="1"></span></li>
        <li><span class="hand"><span class="arrow" aria-hidden="true">\u2192</span> 3x = 15</span><span class="ms-note" data-step="2"></span></li>
        <li class="ms-final"><span class="hand"><span class="arrow" aria-hidden="true">\u2192</span> x = 3
          <svg class="ms-underline" viewBox="0 0 120 14" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8 C 14 3, 22 12, 34 7 S 56 3, 68 8 S 92 12, 104 6 S 116 5, 118 8" /></svg></span><span class="ms-note" data-step="3"></span></li>
      </ol>
    </div>
    <div class="ms-panel">
      <button type="button" class="btn btn-dark ms-check">Check the work</button>
      <div class="ms-result" aria-live="polite"></div>
    </div>
    <figcaption class="vis-caption">This sample uses a built-in answer key.</figcaption>`;let r=a.querySelector(".ms-check"),i=a.querySelector(".ms-result"),d=[...a.querySelectorAll(".ms-note")],p=a.querySelector(".ms-final .hand"),m=p.innerHTML,l=0;a.stop=()=>clearTimeout(l);let h=()=>{a.classList.add("checked"),d[0].innerHTML='<span class="ok">\u2713</span> copied',d[1].innerHTML='<span class="ok">\u2713</span> \u22125 both sides',d[2].innerHTML='<span class="bad">\u2717</span> check',i.innerHTML=`
      <p class="ms-verdict"><b>Can you fix step 3?</b> Divide both sides by 3.</p>
      <div class="answers"><button> x = 4 </button><button> x = 5 </button><button> x = 6 </button></div>
      <p class="ms-proof"></p>`,i.querySelectorAll("button").forEach((f,w)=>{f.onclick=()=>{let c=w+4,x=c===5;i.querySelector(".ms-proof").textContent=x?"Correct! 3 \xD7 5 + 5 = 20.":"3 \xD7 "+c+" + 5 = "+(3*c+5)+". Try again to get 20.",x&&(a.classList.add("solved"),i.querySelector(".ms-proof").insertAdjacentHTML("afterbegin",'<svg class="correction-check" viewBox="0 0 24 24" width="23" height="23" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".13"/><path d="m6.7 12.3 3.4 3.5 7.2-7.6" pathLength="1" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>'),d[2].textContent="\u2713 corrected",a.querySelector(".ms-final .hand").textContent="\u2192 x = 5",i.querySelector(".ms-verdict").textContent="All three steps check out.",i.querySelector(".answers").hidden=!0,r.focus({preventScroll:!0}))}}),r.textContent="Reset the sample"};return r.addEventListener("click",()=>{if(clearTimeout(l),a.classList.contains("checked")||a.classList.contains("scanning")){a.classList.remove("checked","scanning","solved"),p.innerHTML=m,d.forEach(f=>{f.textContent=""}),i.textContent="",r.textContent="Check the work";return}if(j()){h();return}a.classList.add("scanning"),l=setTimeout(()=>{a.classList.remove("scanning"),h()},520)}),a}var te=`
<svg class="vx-svg" viewBox="0 0 680 384" role="img" aria-labelledby="vx-t vx-d">
  <title id="vx-t">Side-view schematic of the intake</title>
  <desc id="vx-d">A pin lies on the field in front of the robot. Two drums wrapped in rubber bands sit one above the other at the front. A curved guide plate rises from behind the drums to the scoring mechanism near the top of the robot.</desc>
  <defs>
    <marker id="vx-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="vx-path-head" /></marker>
    <marker id="vx-spin" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" class="vx-spin-head" /></marker>
  </defs>

  <!-- field -->
  <line class="vx-floor" x1="16" y1="346" x2="664" y2="346" />

  <!-- chassis, wheels and the tower the intake hangs from -->
  <rect class="vx-frame" x="206" y="292" width="430" height="20" rx="3" />
  <g class="vx-holes">${Array.from({length:17},(a,r)=>`<circle cx="${222+r*25}" cy="302" r="3" />`).join("")}</g>
  <circle class="vx-wheel" cx="262" cy="324" r="21" /><circle class="vx-hub" cx="262" cy="324" r="5" />
  <circle class="vx-wheel" cx="588" cy="324" r="21" /><circle class="vx-hub" cx="588" cy="324" r="5" />
  <rect class="vx-frame" x="226" y="84" width="18" height="210" rx="2" />
  <g class="vx-holes">${Array.from({length:8},(a,r)=>`<circle cx="235" cy="${102+r*24}" r="3" />`).join("")}</g>

  <!-- side plate carrying the drums -->
  <path class="vx-plate" d="M228 214 L150 228 Q100 236 100 262 L100 330 Q100 340 112 340 L228 340 Z" />

  <!-- guide plate: from just behind the drums up to the scoring mechanism -->
  <path class="vx-guide" d="M176 318 C 226 312, 262 262, 300 198 S 336 142, 348 134" />
  <circle class="vx-bolt" cx="214" cy="306" r="3.2" /><circle class="vx-bolt" cx="268" cy="250" r="3.2" /><circle class="vx-bolt" cx="318" cy="172" r="3.2" />

  <!-- scoring mechanism -->
  <g class="vx-score">
    <rect x="336" y="70" width="150" height="72" rx="8" />
    <path d="M486 96 L540 84 M486 116 L540 128" />
    <path d="M540 84 L556 98 M540 128 L556 114" />
    <rect x="244" y="96" width="92" height="12" rx="3" class="vx-arm" />
  </g>

  <!-- the pin, lying on the field in front of the robot -->
  <g class="vx-pin">
    <rect x="30" y="322" width="52" height="23" rx="11" />
    <line x1="44" y1="322" x2="44" y2="345" /><line x1="68" y1="322" x2="68" y2="345" />
  </g>

  <!-- drums wrapped in rubber bands; arrows show how they spin -->
  <g class="vx-drum">
    <circle cx="138" cy="270" r="26" class="vx-band" />
    <circle cx="138" cy="270" r="17" class="vx-core" />
    <circle cx="138" cy="270" r="4" class="vx-axle" />
    <path class="vx-spin" d="M170 248 A 38 38 0 0 0 106 248" marker-end="url(#vx-spin)" />
  </g>
  <g class="vx-drum">
    <circle cx="134" cy="326" r="17" class="vx-band" />
    <circle cx="134" cy="326" r="10" class="vx-core" />
    <circle cx="134" cy="326" r="3.5" class="vx-axle" />
    <path class="vx-spin" d="M110 310 A 28 28 0 0 1 160 312" marker-end="url(#vx-spin)" />
  </g>

  <!-- the route a pin takes, shown by the toggle -->
  <g class="vx-route">
    <path id="vx-route" class="vx-path" d="M56 334 C 92 334, 108 302, 136 300 C 160 298, 172 308, 184 312 C 232 306, 264 258, 300 198 S 334 146, 352 132 L 384 108" marker-end="url(#vx-arrow)" />
    <g class="vx-ghost"><rect x="-22" y="-10" width="44" height="20" rx="10" /></g>
  </g>

  <!-- numbered callouts (the legend below the drawing names them); a larger set for narrow windows -->
  <g class="vx-leaders" aria-hidden="true"><path d="M90 262 L 113 268 M 90 262 L 119 318" /></g>
  ${[{cls:"vx-callouts",r:12,dy:4.5},{cls:"vx-callouts big",r:19,dy:8}].map(({cls:a,r,dy:i})=>`
  <g class="${a}" aria-hidden="true">
    ${[[36,302,1],[84,260,2],[296,268,3],[411,54+(r-12),4]].map(([d,p,m])=>`<g transform="translate(${d} ${p})"><circle r="${r}" /><text y="${i}">${m}</text></g>`).join("")}
  </g>`).join("")}
  <g class="vx-labels" aria-hidden="true">
    <text x="54" y="292">Pin</text>
    <text x="16" y="206">Rubber-band drums</text>
    <text x="314" y="272">Guide plate</text>
    <text x="429" y="58">Scoring mechanism</text>
    <text class="vx-small" x="664" y="368" text-anchor="end">Field tile</text>
  </g>
  <g class="vx-orient" aria-hidden="true">
    <text x="16" y="30">SIDE VIEW</text>
    <text x="16" y="50">\u2190 front of robot</text>
  </g>
</svg>`;function W(){let a=H("figure",{class:"vis vx"});a.innerHTML=`
    <div class="vx-stage">${te}</div>
    <div class="vx-controls">
      <button type="button" class="btn btn-dark vx-toggle">
        Play intake
      </button>
      <input class="vx-progress" type="range" aria-label="Pin position" value="0" max="100">
    </div>
    <ol class="vx-legend">
      <li><span><b>Pin</b> on the field, in front of the robot.</span></li>
      <li><span><b>Rubber-band drums</b>, wide and stacked. They spin toward each other and grip the pin.</span></li>
      <li><span><b>Guide plate</b>, curved, behind the drums.</span></li>
      <li><span><b>Scoring mechanism</b>, where the pin ends up.</span></li>
    </ol>
    <figcaption class="vis-caption">Drag the slider to follow the pin. Diagram drawn to illustrate the motion.</figcaption>`;let r=a.querySelector(".vx-toggle"),i=a.querySelector(".vx-progress"),d=a.querySelector("#vx-route"),p=a.querySelector(".vx-ghost"),m=d.getTotalLength(),l=[...a.querySelectorAll(".vx-legend li")],h=0;a.classList.add("path-on");function f(c){let x=c*m,M=d.getPointAtLength(x),S=d.getPointAtLength(x-1),u=d.getPointAtLength(x+1),L=Math.atan2(u.y-S.y,u.x-S.x)*180/Math.PI;p.setAttribute("transform","translate("+M.x+" "+M.y+") rotate("+L+")"),i.value=Math.round(c*100);let b=c<.12?0:c<.32?1:c<.87?2:3;l.forEach(($,A)=>$.classList.toggle("active",A===b)),i.setAttribute("aria-valuetext",i.value+"% \xB7 "+l[b].querySelector("b").textContent)}function w(){cancelAnimationFrame(h),h=0,r.textContent=j()?"Next stage":i.value==="100"?"Replay intake":"Play intake"}return i.oninput=()=>{f(i.value/100),w()},r.onclick=()=>{if(h)return w();let c=i.value==="100"?0:i.value/100;if(j()){f(i.value==="100"?0:[.2,.6,1].find(S=>S>c)),r.textContent=i.value==="100"?"Restart":"Next stage";return}let x=performance.now();r.textContent="Pause";function M(S){let u=Math.min(1,c+Math.max(0,S-x)/4200);f(u),u===1?w():h=requestAnimationFrame(M)}h=requestAnimationFrame(M)},f(0),w(),a.stop=()=>cancelAnimationFrame(h),a}function _(){let a=H("figure",{class:"vis market"});a.innerHTML=`
    <div class="terminal">
      <div class="market-head">Sample portfolio <span>20 trading days</span></div>
      <div class="quote"><output></output><span></span></div>
      <svg viewBox="0 0 500 170" role="img" aria-label="Sample portfolio value over twenty days">
        <defs><linearGradient id="wash" x2="0" y2="1">
          <stop stop-color="#a5d6b6" stop-opacity=".45"/><stop offset="1" stop-color="#a5d6b6" stop-opacity="0"/>
        </linearGradient></defs>
        <path d="M0 20H500M0 85H500M0 150H500" stroke="#ffffff20"/>
        <path class="area" fill="url(#wash)"/>
        <path class="trend" pathLength="1" stroke="#b6e2cc" stroke-width="3" fill="none"/>
        <path class="cursor" stroke="white" stroke-dasharray="4 4"/>
        <circle r="6" fill="white" stroke="#8152ee" stroke-width="3"/>
      </svg>
      <input type="range" min="1" max="20" value="13" aria-label="Trading day">
      <div class="market-head"><span>Day 1</span><strong></strong><span>Day 20</span></div>
    </div>
    <p class="insight" aria-live="polite"></p>
    <figcaption class="vis-caption">Illustrative data. Move the slider to compare your return with the drop from the highest value so far.</figcaption>`;let r=[100,104,103,108,107,111,106,109,107,113,112,117,109,111,116,119,117,123,121,126],i=r.map((h,f)=>[8+f*484/19,150-(h-100)*5]),d="M"+i.join(" L"),p=h=>a.querySelector(h);p(".area").setAttribute("d",d+" V170 H8 Z"),p(".trend").setAttribute("d",d);let m=p("input");function l(){let h=Number(m.value),[f,w]=i[h-1],c=r[h-1],x=Math.max(...r.slice(0,h));p("circle").setAttribute("cx",f),p("circle").setAttribute("cy",w),p(".cursor").setAttribute("d","M"+f+" 0 V170"),p("strong").textContent="Day "+h,p("output").textContent="$"+c+".00",p(".quote span").textContent="+"+(c-100)+"% since day 1",p(".insight").textContent=c===x?h===1?"You started with $100.":"New high. The portfolio has no drawdown today.":"You\u2019re up "+(c-100)+"% overall, but "+((1-c/x)*100).toFixed(1)+"% below the $"+x+" peak. That drop is called drawdown."}return m.oninput=l,l(),a}var k=(a,r=document)=>r.querySelector(a),q=document.documentElement,T=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,ae=360,se=180,ne={ext:'<path d="M8 16 16 8M9.5 8H16v6.5" />',down:'<path d="M12 4.5v11M7 11l5 5 5-5M5 19.5h14" />'},z=(a,r="ico")=>`<svg class="${r}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ne[a]||""}</svg>`,o=a=>String(a).replace(/[&<>"']/g,r=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[r]),D='<span class="sr"> (opens in a new tab)</span>';function Y(a,r){let i=Object.assign(Object.create(null),Object.fromEntries(r.filter(e=>!e.href).map(e=>[e.id,e]))),d=e=>document.getElementById(`file-${e}`),p=()=>[...document.querySelectorAll("[data-id]")],m=k("#win-layer"),l=k("#win"),h=k("#win-file"),f=k("#win-title"),w=k("#win-body"),c=k("#win-content"),x=k("#win-close"),M=k("main"),S=k(".skip"),u=null,L=null,b=null,$=!1,A=!1;function Z(e){let t=e.visual;if(!t)return null;if(t.type==="market")return _();if(t.type==="mathscan-demo")return V();if(t.type==="vex-schematic")return W();let n=document.createElement("figure");if(t.type==="note"){n.className="vis note",n.setAttribute("aria-label",`A note from ${e.title.replace(/^About\s+/,"")}`),n.innerHTML=`<div class="paper">${(e.note||[]).map(v=>`<p>${o(v)}</p>`).join("")}<p class="sig" aria-hidden="true">Atharv</p></div>`;let s=document.createElement("div");s.className="note-after",s.innerHTML=`
        <p class="note-contact">
          ${a.email?`<a href="mailto:${o(a.email)}">${o(a.email)}</a>`:""}
          ${a.links.map(v=>`<a href="${o(v.href)}" target="_blank" rel="noopener">${o(v.label)}${D}</a>`).join("")}
        </p>`;let g=document.createElement("div");return g.className="vis",g.append(n,s),g}if(t.type==="image"){n.className=`vis image${t.frame?" framed":""}`;let s=`<img src="${o(t.src)}" alt="${o(t.alt||"")}" width="${t.width||""}" height="${t.height||""}" decoding="async">`;return n.innerHTML=(t.frame?`<div class="browser"><div class="browser-bar" aria-hidden="true"><i></i><i></i><i></i><span>${o(t.frame.url||"")}</span></div>${s}</div>`:s)+(t.caption?`<figcaption class="vis-caption">${o(t.caption)}</figcaption>`:""),n}return t.type==="timeline"?(n.className="vis timeline",n.setAttribute("aria-label",t.label||"Timeline"),n.innerHTML=`<ol>${(t.items||[]).map(s=>`
        <li${s.now?' class="now"':""}>
          <p class="tl-when">${o(s.when)}</p>
          <div class="tl-body">
            <p class="tl-role">${o(s.role)}${s.org?`<span class="sr">,</span> <span class="tl-org">${o(s.org)}</span>`:""}</p>
            ${s.text?`<p class="tl-text">${o(s.text)}</p>`:""}
          </div>
        </li>`).join("")}</ol>`,n):t.type==="flow"?(n.className="vis flow",n.setAttribute("aria-label",[t.title||"Method",t.results?.length?t.resultsTitle||"Results":""].filter(Boolean).join(" and ")),n.innerHTML=`
        <h3 class="vis-kicker">${o(t.title||"Method")}</h3>
        <ol class="flow-steps">${(t.steps||[]).map(s=>`<li><span>${o(s)}</span></li>`).join("")}</ol>
        ${t.results?.length?`<h3 class="vis-kicker">${o(t.resultsTitle||"Results")}</h3>
        <ul class="flow-results">${t.results.map(s=>`<li><b>${o(s.value)}</b><span>${o(s.label)}</span></li>`).join("")}</ul>`:""}
        ${t.caption?`<figcaption class="vis-caption">${o(t.caption)}</figcaption>`:""}`,n):t.type==="document"?(n.className="vis document",n.innerHTML=`
        <div class="doc-pages">${(t.pages||[]).map((s,g)=>`
          <a class="doc-page" href="${o(t.pdf)}" target="_blank" rel="noopener">
            <img src="${o(s)}" alt="${o(t.alt?`${t.alt}${t.pages.length>1?`, page ${g+1}`:""}`:"")}" width="${t.width||""}" height="${t.height||""}" decoding="async">
            <span class="sr">Open the PDF${D}</span>
          </a>`).join("")}</div>
        ${t.caption?`<figcaption class="vis-caption">${o(t.caption)}</figcaption>`:""}`,n):null}function J(e){h.textContent=e.name,f.textContent=e.title,x.setAttribute("aria-label",`Close ${e.title}`);let t=[];e.subtitle&&t.push(`<p class="win-sub">${o(e.subtitle)}</p>`),e.description&&t.push(`<p class="win-desc">${o(e.description)}</p>`),e.facts?.length&&t.push(`<ul class="win-facts" aria-label="Facts">${e.facts.map(v=>`<li>${o(v)}</li>`).join("")}</ul>`),c.innerHTML=t.join("");let n=Z(e);if(n&&c.append(n),e.links?.length){let v=document.createElement("p");v.className="win-links",v.innerHTML=e.links.map((y,ee)=>{let G=ee===0?"btn btn-dark":"btn btn-light";return y.download?`<a class="${G}" href="${o(y.href)}" download>${o(y.label)} ${z("down")}</a>`:`<a class="${G}" href="${o(y.href)}" target="_blank" rel="noopener">${o(y.label)} ${z("ext")}${D}</a>`}).join(""),c.append(v)}let s=["mathscan","vex","quantifyai"],g=s.indexOf(e.id);if(g!==-1){h.textContent="Project 0"+(g+1)+" / 03";let v=i[s[(g+1)%s.length]],y=document.createElement("button");y.className="next-demo",y.innerHTML="<span>Next project</span>"+o(v.name)+" \u2192",y.onclick=()=>I(v.id,{from:L}),c.append(y)}l.dataset.project=e.id}function U(){c.querySelectorAll(".vis").forEach(e=>e.stop?.()),c.innerHTML="",delete l.dataset.project}function P(e){"inert"in HTMLElement.prototype&&(M.inert=e,S.inert=e)}function F(e){let t=d(e)?.closest(".panel")?.querySelector(".illustration"),n=l.getBoundingClientRect();if(!t||!n.width)return"scale(0.9)";let s=t.getBoundingClientRect(),g=Math.max(.64,Math.min(.9,s.width/n.width)),v=s.left+s.width/2-(n.left+n.width/2),y=s.top+s.height/2-(n.top+n.height/2);return`translate(${(v*.42).toFixed(1)}px, ${(y*.42).toFixed(1)}px) scale(${g.toFixed(3)})`}function E(){b&&(b.onfinish=null,b.cancel(),b=null)}function R(e,t){e?.classList.toggle("selected",t)}function I(e,{from:t=null,push:n=!0}={}){let s=i[e];if(!s)return;if(u===e&&!m.hidden&&!l.dataset.closing){f.focus({preventScroll:!0});return}let g=!!u&&!m.hidden;g&&N({restoreFocus:!1,keepHistory:!0}),E(),J(s),u=e,L=t||d(e),m.hidden=!1,w.scrollTop=0,q.classList.add("win-open"),P(!0);let v=d(e);R(v,!0),location.hash!==`#${e}`&&(n&&!g&&!$?(history.pushState({desk:e},"",`#${e}`),$=!0):history.replaceState($?{desk:e}:null,"",`#${e}`)),f.focus({preventScroll:!0});let y=()=>{b=null,R(v,!1)};T()?b=l.animate([{opacity:0},{opacity:1}],{duration:120,easing:"linear"}):b=l.animate([{transform:F(e),opacity:0},{opacity:1,offset:.4},{transform:"none",opacity:1}],{duration:ae,easing:"cubic-bezier(0.2, 0.8, 0.2, 1)"}),b.onfinish=y}function N({restoreFocus:e=!0,keepHistory:t=!1}={}){E(),delete l.dataset.closing;let n=u,s=n&&d(n);u=null,m.hidden=!0,q.classList.remove("win-open"),P(!1),U(),p().forEach(g=>g.classList.remove("selected")),t||($?($=!1,A=!0,history.back()):location.hash&&history.replaceState(null,"",location.pathname+location.search)),e&&(L&&document.contains(L)?L:s)?.focus({preventScroll:!0}),L=null,s&&!T()&&(s.classList.remove("landed"),s.offsetWidth,s.classList.add("landed"))}function C({keepHistory:e=!1}={}){if(!u||m.hidden||l.dataset.closing)return;let t=getComputedStyle(l),n={transform:t.transform==="none"?"none":t.transform,opacity:t.opacity};E(),l.dataset.closing="1";let s=T()?[{opacity:n.opacity},{opacity:0}]:[n,{opacity:n.opacity,offset:.55},{transform:F(u),opacity:0}];b=l.animate(s,{duration:T()?100:se,easing:"cubic-bezier(0.4, 0, 0.7, 0.2)",fill:"forwards"}),b.onfinish=()=>N({keepHistory:e})}for(let e of p())e.onclick=()=>I(e.dataset.id,{from:e});k("#win-scrim").onclick=()=>C(),x.onclick=()=>C(),document.addEventListener("keydown",e=>{if(e.key==="Escape"){u&&!m.hidden&&(e.preventDefault(),C());return}if(e.key!=="Tab"||!u||m.hidden)return;let t=[...l.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(g=>g.getClientRects().length);if(!t.length)return;let n=t[0],s=t[t.length-1];e.shiftKey&&document.activeElement===n?(e.preventDefault(),s.focus()):!e.shiftKey&&document.activeElement===s?(e.preventDefault(),n.focus()):l.contains(document.activeElement)||(e.preventDefault(),n.focus())});let B=()=>{p().forEach(e=>e.classList.toggle("selected",!!u&&e.dataset.id===u&&!!b&&!l.dataset.closing))};addEventListener("pagehide",B),addEventListener("pageshow",e=>{e.persisted&&(B(),u&&!m.hidden&&f.focus({preventScroll:!0}))});function O(e){if(A&&(A=!1,!location.hash))return;let t=location.hash.slice(1);i[t]?(u!==t||l.dataset.closing)&&(I(t,{push:!1}),$=e||history.state?.desk===t):u&&($=!1,C({keepHistory:!0}))}window.addEventListener("hashchange",()=>O(!0)),i[location.hash.slice(1)]&&requestAnimationFrame(()=>O(!1)),q.classList.add("ready")}var Q=[{id:"mathscan",name:"MathScan AI",title:"MathScan AI",description:"I built an iOS app that reads a photographed math worksheet with OCR, then uses an LLM to give step-by-step feedback on the work. It earned second place at a science fair.",facts:["iOS app","OCR + LLM","2nd place, science fair"],visual:{type:"mathscan-demo"},links:[{label:"View on the App Store",href:"https://apps.apple.com/us/app/mathscan-checker/id6756082984"}]},{id:"vex",name:"VEX Robotics",title:"VEX Robotics",description:"I build competition robots in VEX Robotics. Here is how the intake works: two wide drums wrapped in rubber bands spin toward each other, grab a pin and draw it inward, then a guide plate steers it toward the scoring mechanism.",facts:["Competition robot","Intake design","Rubber-band drums + guide plate"],visual:{type:"vex-schematic"},links:[{label:"Open robot CAD in Onshape",href:"https://cad.onshape.com/documents/4364b8ee2a4e39a6e95e1ddc/w/2f383d06d295422c8dde923e/e/a4f5572ab46818ae01dbeaca"}]},{id:"quantifyai",name:"QuantifyAI",title:"QuantifyAI",description:"I built QuantifyAI solo: a free stock-research site for first-time investors. It pulls live quotes and price history from Yahoo Finance, scores risk with volatility, Sharpe ratio and max drawdown, and has GPT-4o mini explain it all in plain English. It won first place in the Education category at a Minorities in STEM hackathon.",facts:["Solo build","1st place, Education","Minorities in STEM hackathon","Next.js + GPT-4o mini"],visual:{type:"market"},links:[{label:"Launch project",href:"https://quantifyai-by-as.netlify.app"}]},{id:"about",name:"About Atharv",title:"About Atharv",note:["Hi, I\u2019m Atharv, a high school freshman.","I\u2019ve been coding in Python since 2022. I built MathScan AI, an app that reads a photo of a math worksheet and explains, step by step, where the work went wrong.","Right now I\u2019m most interested in computer vision, AI agents and robotics: software that can see, plan and move real hardware."],facts:["Freshman","Python since 2022","Robotics"],visual:{type:"note"}}];var X=[{id:"experience",name:"Work Experience",title:"Work Experience",description:"From August through November 2026, I worked part-time on AI-agent reliability at Moonshot Computer (YC). Alongside school I build my own software, lead project teams and present my research.",facts:["Former part-time software engineer","Aug\u2013Nov 2026","AI-agent reliability"],visual:{type:"timeline",label:"Roles, newest first",items:[{when:"Aug\u2013Nov 2026",role:"Part-time software engineer",org:"Moonshot Computer (YC)"},{when:"Now",role:"Independent software developer",now:!0,text:"I design, build and maintain my own software projects in AI, finance and data science, from research and planning through deployment and iteration."},{when:"Now",role:"Contributor",org:"FinanceMeta",now:!0,text:"Developing financial-literacy project ideas and member engagement."},{when:"Present",role:"Competitor",org:"Hackathons",now:!0,text:"I build financial data tools under time pressure and pitch them to technical judges. I built QuantifyAI solo and won 1st place in Education at a Minorities in STEM hackathon."},{when:"2023 \u2013 26",role:"Team leader",org:"Data science teams",text:"I led multi-person data science and finance projects from concept to final presentation, with stand-ups, shared goals and short progress reports."},{when:"2023 \u2013 26",role:"Public speaker",text:"I presented data-driven financial research to panels of educators, peers and community stakeholders, and walked audiences without a technical background through portfolio optimizers and ML models with story-driven demos."}]}},{id:"earnings-study",name:"Earnings-Call Study",title:"Does Deviation from Prior Earnings-Call Language Predict Stock Returns?",subtitle:"A TF-IDF Pilot Study on SEC EDGAR Transcripts",description:"I tested whether a change in a company\u2019s own earnings-call language from one year to the next is associated with its later stock returns, using verbatim transcripts from SEC EDGAR.",facts:["Sole author","Zenodo, Aug 2026","Major revision, NHSJS"],visual:{type:"flow",title:"How it works",steps:["Scrape verbatim Exhibit 99 earnings-call transcripts from SEC EDGAR: 24 firms, 358 firm-quarters, 2018\u20132024","Turn each call into a TF-IDF vector","Measure how far each call has moved from the same firm\u2019s call a year earlier (cosine similarity)","Build a long-short portfolio on that deviation","Test its returns against the Fama-French five factors plus momentum"],resultsTitle:"What it found",results:[{value:"1.27% a month",label:"long-short return against the factors (t = 0.88): economically large, statistically null"},{value:"6% a month",label:"the smallest effect the test could detect, so the null is a detection limit, not a rejection"}],caption:"Revised after peer review to narrow the claim, add a sentiment benchmark and expand to 30 verified references."},links:[{label:"Read the preprint",href:"https://doi.org/10.5281/zenodo.21875292"}]},{id:"injection-sok",name:"Prompt-Injection SoK",title:"SoK: Prompt Injection Attacks and Defenses in Large Language Model Systems",description:"I\u2019m the lead author of a systematization of knowledge on prompt-injection attacks against large language model systems, and the defenses against them. It is in progress.",facts:["Lead author","In progress","Language model security"],links:[{label:"Experiment code",href:"https://github.com/Atharv-Sharma06/v5"}]},{id:"resume",name:"R\xE9sum\xE9",title:"R\xE9sum\xE9",description:"My r\xE9sum\xE9 on one page: research, projects, experience, skills and awards.",facts:["One page","PDF"],visual:{type:"document",pages:["assets/resume/page-1.webp"],pdf:"resume.pdf",alt:"Atharv Sharma\u2019s r\xE9sum\xE9",width:1224,height:1584,caption:"Click the page to open the PDF."},links:[{label:"Open the PDF",href:"resume.pdf"},{label:"Download",href:"resume.pdf",download:!0}]}];var K={links:[{label:"GitHub",href:"https://github.com/Atharv-Sharma06"},{label:"LinkedIn",href:"https://www.linkedin.com/in/atharv-sharma-150232408"}],email:"atharv.eck@gmail.com"};Y(K,[...Q,...X]);
