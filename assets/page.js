var y=(e,t={},a="")=>{let s=document.createElement(e);for(let[r,o]of Object.entries(t))s.setAttribute(r,o);return a&&(s.innerHTML=a),s},q=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;function b(){let e=y("figure",{class:"vis ms"});e.innerHTML=`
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
    <figcaption class="vis-caption">This sample uses a built-in answer key.</figcaption>`;let t=e.querySelector(".ms-check"),a=e.querySelector(".ms-result"),s=[...e.querySelectorAll(".ms-note")],r=e.querySelector(".ms-final .hand"),o=r.innerHTML,i=0;e.stop=()=>clearTimeout(i);let n=()=>{e.classList.add("checked"),s[0].innerHTML='<span class="ok">\u2713</span> copied',s[1].innerHTML='<span class="ok">\u2713</span> \u22125 both sides',s[2].innerHTML='<span class="bad">\u2717</span> check',a.innerHTML=`
      <p class="ms-verdict"><b>Can you fix step 3?</b> Divide both sides by 3.</p>
      <div class="answers"><button> x = 4 </button><button> x = 5 </button><button> x = 6 </button></div>
      <p class="ms-proof"></p>`,a.querySelectorAll("button").forEach((l,h)=>{l.onclick=()=>{let c=h+4,d=c===5;a.querySelector(".ms-proof").textContent=d?"Correct! 3 \xD7 5 + 5 = 20.":"3 \xD7 "+c+" + 5 = "+(3*c+5)+". Try again to get 20.",d&&(e.classList.add("solved"),a.querySelector(".ms-proof").insertAdjacentHTML("afterbegin",'<svg class="correction-check" viewBox="0 0 24 24" width="23" height="23" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".13"/><path d="m6.7 12.3 3.4 3.5 7.2-7.6" pathLength="1" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>'),s[2].textContent="\u2713 corrected",e.querySelector(".ms-final .hand").textContent="\u2192 x = 5",a.querySelector(".ms-verdict").textContent="All three steps check out.",a.querySelector(".answers").hidden=!0,t.focus({preventScroll:!0}))}}),t.textContent="Reset the sample"};return t.addEventListener("click",()=>{if(clearTimeout(i),e.classList.contains("checked")||e.classList.contains("scanning")){e.classList.remove("checked","scanning","solved"),r.innerHTML=o,s.forEach(l=>{l.textContent=""}),a.textContent="",t.textContent="Check the work";return}if(q()){n();return}e.classList.add("scanning"),i=setTimeout(()=>{e.classList.remove("scanning"),n()},520)}),e}var P=`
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
  <g class="vx-holes">${Array.from({length:17},(e,t)=>`<circle cx="${222+t*25}" cy="302" r="3" />`).join("")}</g>
  <circle class="vx-wheel" cx="262" cy="324" r="21" /><circle class="vx-hub" cx="262" cy="324" r="5" />
  <circle class="vx-wheel" cx="588" cy="324" r="21" /><circle class="vx-hub" cx="588" cy="324" r="5" />
  <rect class="vx-frame" x="226" y="84" width="18" height="210" rx="2" />
  <g class="vx-holes">${Array.from({length:8},(e,t)=>`<circle cx="235" cy="${102+t*24}" r="3" />`).join("")}</g>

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
  ${[{cls:"vx-callouts",r:12,dy:4.5},{cls:"vx-callouts big",r:19,dy:8}].map(({cls:e,r:t,dy:a})=>`
  <g class="${e}" aria-hidden="true">
    ${[[36,302,1],[84,260,2],[296,268,3],[411,54+(t-12),4]].map(([s,r,o])=>`<g transform="translate(${s} ${r})"><circle r="${t}" /><text y="${a}">${o}</text></g>`).join("")}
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
</svg>`;function k(){let e=y("figure",{class:"vis market"});e.innerHTML=`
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
    <figcaption class="vis-caption">Illustrative data. Move the slider to compare your return with the drop from the highest value so far.</figcaption>`;let t=[100,104,103,108,107,111,106,109,107,113,112,117,109,111,116,119,117,123,121,126],a=t.map((n,l)=>[8+l*484/19,150-(n-100)*5]),s="M"+a.join(" L"),r=n=>e.querySelector(n);r(".area").setAttribute("d",s+" V170 H8 Z"),r(".trend").setAttribute("d",s);let o=r("input");function i(){let n=Number(o.value),[l,h]=a[n-1],c=t[n-1],d=Math.max(...t.slice(0,n));r("circle").setAttribute("cx",l),r("circle").setAttribute("cy",h),r(".cursor").setAttribute("d","M"+l+" 0 V170"),r("strong").textContent="Day "+n,r("output").textContent="$"+c+".00",r(".quote span").textContent="+"+(c-100)+"% since day 1",r(".insight").textContent=c===d?n===1?"You started with $100.":"New high. The portfolio has no drawdown today.":"You\u2019re up "+(c-100)+"% overall, but "+((1-c/d)*100).toFixed(1)+"% below the $"+d+" peak. That drop is called drawdown."}return o.oninput=i,i(),e}function C(e,t){let a=e.querySelector(".vd-route"),s=a.getTotalLength()*.92,r=a.getPointAtLength(t*s),o=a.getPointAtLength(t*s+2);e.querySelector(".vd-pin").style.transform=`translate(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px) rotate(${Math.atan2(o.y-r.y,o.x-r.x).toFixed(3)}rad)`;for(let i of e.querySelectorAll(".vd-drum"))i.style.transform=`rotate(${(t*(i.classList.contains("low")?940:-600)).toFixed(1)}deg)`;return r.x}function w(e,t=0){let a=e.querySelector(".intake-run button"),s=e.querySelector(".intake-run input"),r=[...e.querySelectorAll(".intake-stages li")],o=matchMedia("(prefers-reduced-motion: reduce)"),i=0,n=0,l=u=>{n=u;let p=C(e,u),x=p<190?0:p<430?1:p<690?2:3;r.forEach((m,A)=>m.classList.toggle("now",A===x)),s.value=Math.round(u*100),s.style.setProperty("--at",u),s.setAttribute("aria-valuetext",`${s.value}%, ${r[x].querySelector("b").textContent}`)},h=()=>{cancelAnimationFrame(i),i=0},c=()=>{h(),a.textContent=o.matches?n>=1?"Start again":"Next stage":n>=1?"Replay intake":"Play intake"},d=()=>{if(i)return c();let u=n>=1?0:n;if(o.matches)return l(n>=1?0:[.3,.62,1].find(m=>m>u+.001)),c();a.textContent="Pause";let p=performance.now(),x=m=>{l(Math.min(1,u+Math.max(0,m-p)/4200)),n>=1?c():i=requestAnimationFrame(x)};i=requestAnimationFrame(x)},g=()=>{l(s.value/100),c()};return a.addEventListener("click",d),s.addEventListener("input",g),l(t),c(),()=>{h(),a.removeEventListener("click",d),s.removeEventListener("input",g)}}var T={mathscan:b,market:k},L=(e,t,a)=>{if(t==="intake")return w(e,a);let s=T[t]();return e.replaceChildren(s),()=>{s.stop?.(),s.remove()}};function S(e,t,a){let s=new Set,r=new IntersectionObserver(o=>{for(let n of o)s[n.isIntersecting?"add":"delete"](n.target);let i=e.find(n=>s.has(n));i&&a(i.id)},{root:t,rootMargin:"-18% 0px -60% 0px"});for(let o of e)r.observe(o);return()=>r.disconnect()}var v=document.documentElement,M=document.querySelector("#theme"),$=()=>{try{return localStorage.getItem("portfolio-theme")}catch{return null}},f=e=>{v.dataset.theme=e?"dark":"light",M.setAttribute("aria-pressed",String(e));for(let t of document.querySelectorAll("meta[name=theme-color]"))t.content=e?"#0f1516":"#eceeea"};M.addEventListener("click",()=>{let e=v.dataset.theme!=="dark";try{localStorage.setItem("portfolio-theme",e?"dark":"light")}catch{}f(e)});matchMedia("(prefers-color-scheme: dark)").addEventListener("change",e=>{$()||f(e.matches)});f(v.dataset.theme==="dark");var E=location.pathname;addEventListener("popstate",()=>{location.pathname!==E&&location.reload()});for(let e of document.querySelectorAll("[data-demo]"))L(e,e.dataset.demo);var H=[...document.querySelectorAll(".rail a")];S([...document.querySelectorAll(".part")],null,e=>{for(let t of H)t.hash===`#${e}`?t.setAttribute("aria-current","true"):t.removeAttribute("aria-current")});CSS.supports("animation-timeline: scroll()")||addEventListener("scroll",()=>{v.style.setProperty("--read",(scrollY/Math.max(1,v.scrollHeight-innerHeight)).toFixed(4))},{passive:!0});
