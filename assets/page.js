var A=(e,t={},r="")=>{let s=document.createElement(e);for(let[n,c]of Object.entries(t))s.setAttribute(n,c);return r&&(s.innerHTML=r),s},M=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;function q(){let e=A("figure",{class:"vis ms"});e.innerHTML=`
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
    <figcaption class="vis-caption">This sample uses a built-in answer key.</figcaption>`;let t=e.querySelector(".ms-check"),r=e.querySelector(".ms-result"),s=[...e.querySelectorAll(".ms-note")],n=e.querySelector(".ms-final .hand"),c=n.innerHTML,l=0;e.stop=()=>clearTimeout(l);let a=()=>{s[0].innerHTML='<span class="ok">\u2713</span> copied',s[1].innerHTML='<span class="ok">\u2713</span> \u22125 both sides',s[2].innerHTML='<span class="bad">\u2717</span> check'},i=()=>{e.classList.add("checked"),r.innerHTML=`
      <p class="ms-verdict"><b>Can you fix step 3?</b> Divide both sides by 3.</p>
      <div class="answers"><button> x = 4 </button><button> x = 5 </button><button> x = 6 </button></div>
      <p class="ms-proof"></p>`,r.querySelectorAll("button").forEach((o,d)=>{o.onclick=()=>{let u=d+4,h=u===5;r.querySelector(".ms-proof").textContent=h?"Correct! 3 \xD7 5 + 5 = 20.":"3 \xD7 "+u+" + 5 = "+(3*u+5)+". Try again to get 20.",h&&(e.classList.add("solved"),r.querySelector(".ms-proof").insertAdjacentHTML("afterbegin",'<svg class="correction-check" viewBox="0 0 24 24" width="23" height="23" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" opacity=".13"/><path d="m6.7 12.3 3.4 3.5 7.2-7.6" pathLength="1" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>'),s[2].textContent="\u2713 corrected",n.innerHTML=c.replace("x = 3","x = 5"),n.querySelector(".ms-underline").remove(),r.querySelector(".ms-verdict").textContent="All three steps check out.",r.querySelector(".answers").hidden=!0,t.focus({preventScroll:!0}))}}),t.textContent="Reset the sample",r.scrollIntoView({block:"nearest",behavior:M()?"instant":"smooth"})};return t.addEventListener("click",()=>{if(clearTimeout(l),e.classList.contains("checked")||e.classList.contains("scanning")){e.classList.remove("checked","scanning","solved"),n.innerHTML=c,s.forEach(o=>{o.textContent=""}),r.textContent="",t.textContent="Check the work";return}if(a(),M()){i();return}e.classList.add("scanning"),l=setTimeout(()=>{e.classList.remove("scanning"),i()},460)}),e}var N=`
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
  ${[{cls:"vx-callouts",r:12,dy:4.5},{cls:"vx-callouts big",r:19,dy:8}].map(({cls:e,r:t,dy:r})=>`
  <g class="${e}" aria-hidden="true">
    ${[[36,302,1],[84,260,2],[296,268,3],[411,54+(t-12),4]].map(([s,n,c])=>`<g transform="translate(${s} ${n})"><circle r="${t}" /><text y="${r}">${c}</text></g>`).join("")}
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
</svg>`;function C(){let e=A("figure",{class:"vis market"});e.innerHTML=`
    <div class="terminal">
      <div class="market-head">Sample portfolio <strong></strong></div>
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
      <div class="market-head"><span>Day 1</span><span>Day 20</span></div>
    </div>
    <p class="insight" aria-live="polite"></p>
    <figcaption class="vis-caption">Illustrative data. Move the slider to compare your return with the drop from the highest value so far.</figcaption>`;let t=[100,104,103,108,107,111,106,109,107,113,112,117,109,111,116,119,117,123,121,126],r=t.map((a,i)=>[8+i*484/19,150-(a-100)*5]),s="M"+r.join(" L"),n=a=>e.querySelector(a);n(".area").setAttribute("d",s+" V170 H8 Z"),n(".trend").setAttribute("d",s);let c=n("input");function l(){let a=Number(c.value),[i,o]=r[a-1],d=t[a-1],u=Math.max(...t.slice(0,a));n("circle").setAttribute("cx",i),n("circle").setAttribute("cy",o),n(".cursor").setAttribute("d","M"+i+" 0 V170"),n("output").textContent="$"+d+".00",n("strong").textContent="Day "+a+" of 20",n(".quote span").textContent="+"+(d-100)+"% since day 1",n(".insight").textContent=d===u?a===1?"You started with $100.":"New high. The portfolio has no drawdown today.":"You\u2019re up "+(d-100)+"% overall, but "+((1-d/u)*100).toFixed(1)+"% below the $"+u+" peak. That drop is called drawdown."}return c.oninput=l,l(),e}var b=[36,-21],P=e=>Math.min(1,Math.max(0,e)),k=new WeakMap,R=e=>{if(!k.has(e)){let t=e.querySelector(".vd-route");k.set(e,{route:t,length:t.getTotalLength(),pin:e.querySelector(".vd-pin"),drums:["up","low"].map(r=>{let s=e.querySelector(`.vd-roll.${r}`),[n,c,l,a]=s.dataset.drum.split(" ").map(Number);return{cx:n,cy:c,r:l,n:a,way:r==="up"?-1:1,bands:s.querySelector(".vd-bands"),face:e.querySelector(`.vd-drum.${r}`)}})})}return k.get(e)},D=({cx:e,cy:t,r,n:s},n)=>{let c="";for(let l=0;l<s;l++){let a=n+l/s*2*Math.PI,i=Math.cos(a),o=Math.sin(a);i*b[0]+o*b[1]>-4&&(c+=`M${(e+i*(r-3.5)).toFixed(1)} ${(t+o*(r-3.5)).toFixed(1)}l${b}`)}return c};function I(e,t,r=t){let{route:s,length:n,pin:c,drums:l}=R(e),a=t*n,i=s.getPointAtLength(a),o=s.getPointAtLength(Math.max(0,a-1)),d=s.getPointAtLength(Math.min(n,a+1));c.style.transform=`translate(${i.x.toFixed(1)}px, ${i.y.toFixed(1)}px) rotate(${Math.atan2(d.y-o.y,d.x-o.x).toFixed(3)}rad)`;for(let u of l){let h=u.way*r*n/u.r;u.face.style.transform=`rotate(${h.toFixed(3)}rad)`,u.bands.setAttribute("d",D(u,h))}return e.style.setProperty("--open",(1-P((t-.9)/.1)).toFixed(3)),e.dataset.at=t.toFixed(4),i.x}function E(e,t=0){let r=e.querySelector(".intake-run button"),s=e.querySelector(".intake-run input"),n=[...e.querySelectorAll(".intake-stages li")],c=e.querySelector("[role=status]"),l=matchMedia("(prefers-reduced-motion: reduce)"),a=0,i=0,o=-1,d=(p,v)=>{i=p;let f=I(e,p),g=f<190?0:f<430?1:f<690?2:3,L=n[g].querySelector("b").textContent;s.value=Math.round(p*100),s.setAttribute("aria-valuetext",`${s.value}%, ${L}`),g!==o&&(o=g,n.forEach((y,S)=>{y.classList.toggle("now",S===g),S===g?y.setAttribute("aria-current","step"):y.removeAttribute("aria-current")}),c.textContent=v?`${g+1} of ${n.length}: ${L}`:"")},u=()=>{cancelAnimationFrame(a),a=0},h=()=>{u(),r.textContent=l.matches?i>=1?"Start again":"Next stage":i>=1?"Replay intake":"Play intake"},x=()=>{if(a)return h();let p=i>=1?0:i;if(l.matches)return d(i>=1?0:[.28,.6,1].find(g=>g>p+.001),!0),h();r.textContent="Pause";let v=performance.now(),f=g=>{d(Math.min(1,p+Math.max(0,g-v)/4200),!0),i>=1?h():a=requestAnimationFrame(f)};a=requestAnimationFrame(f)},m=()=>{d(s.value/100),h()};return r.addEventListener("click",x),s.addEventListener("input",m),d(t),h(),()=>{u(),r.removeEventListener("click",x),s.removeEventListener("input",m)}}var j={mathscan:q,market:C},T=(e,t,r)=>{if(t==="intake")return E(e,r);let s=j[t]();return e.replaceChildren(s),()=>{s.stop?.(),s.remove()}};function $(){let e=document.querySelector("#menu"),t=document.querySelector("#menu-open"),r=document.documentElement;t.addEventListener("click",()=>{e.showModal(),r.style.overflow="hidden"}),document.querySelector("#menu-close").addEventListener("click",()=>e.close()),e.addEventListener("close",()=>{r.style.overflow=""}),e.addEventListener("click",s=>{s.target.closest("a")&&e.close()}),addEventListener("resize",()=>{e.open&&getComputedStyle(t).display==="none"&&e.close()})}function F(e,t,r){let s=t||document.documentElement,n=t||window,c=0,l=null,a=location.hash.slice(1),i=()=>{c=0;let x=t?t.getBoundingClientRect().top:0,m=(v,f)=>v.getBoundingClientRect().top>x+f,p=e.findLast(v=>!m(v,180));s.scrollTop>0&&s.scrollTop>=s.scrollHeight-s.clientHeight-2&&(p=e.find(v=>v.id===a&&m(v,80))||e.at(-1)),p!==l&&r((l=p)?.id)},o=()=>{c||=requestAnimationFrame(i)},d=x=>{let m=x.target.closest?.(".rail a");m&&(a=m.hash.slice(1),o())},u=()=>{a=""},h=[[n,"scroll",o],[window,"resize",o],[document,"click",d],[n,"wheel",u],[n,"touchmove",u]];for(let[x,m,p]of h)x.addEventListener(m,p,{passive:!0});return i(),()=>{cancelAnimationFrame(c);for(let[x,m,p]of h)x.removeEventListener(m,p)}}function H(e=()=>{}){let t=document.documentElement,r=document.querySelector("#theme"),s=matchMedia("(prefers-color-scheme: dark)"),n=matchMedia("(forced-colors: active)"),c=null,l=()=>{if(n.matches)return null;try{return localStorage.getItem("portfolio-theme")}catch{return c}},a=o=>{t.classList.add("switching"),t.dataset.theme=o?"dark":"light",r.setAttribute("aria-pressed",String(o));for(let d of document.querySelectorAll("meta[name=theme-color]"))d.content=o?"#0f1516":"#eceeea";e(o),requestAnimationFrame(()=>requestAnimationFrame(()=>t.classList.remove("switching")))};r.addEventListener("click",()=>{let o=t.dataset.theme!=="dark";c=o?"dark":"light";try{localStorage.setItem("portfolio-theme",c)}catch{}a(o),matchMedia("(prefers-reduced-motion: reduce)").matches||r.querySelector(o?".sun":".moon").animate([{transform:"rotate(-75deg) scale(.4)",opacity:0},{transform:"none",opacity:1}],{duration:480,easing:"cubic-bezier(.2,.75,.2,1)"})});let i=()=>{let o=l()||(s.matches?"dark":"light");o!==t.dataset.theme&&a(o==="dark")};s.addEventListener("change",i),n.addEventListener("change",i),addEventListener("pageshow",o=>{o.persisted&&i()}),a(t.dataset.theme==="dark")}addEventListener("load",()=>setTimeout(()=>{history.scrollRestoration="auto"}),{once:!0});H();$();for(let e of document.querySelectorAll("[data-demo]"))T(e,e.dataset.demo);var B=[...document.querySelectorAll(".rail a")];F([...document.querySelectorAll(".part")],null,e=>{for(let t of B)t.hash===`#${e}`?t.setAttribute("aria-current","true"):t.removeAttribute("aria-current")});var w=document.documentElement;CSS.supports("animation-timeline: scroll()")||addEventListener("scroll",()=>{w.style.setProperty("--read",(scrollY/Math.max(1,w.scrollHeight-innerHeight)).toFixed(4))},{passive:!0});w.ready=!0;
