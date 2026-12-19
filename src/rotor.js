// Optical turntable. Project a real finite helicoidal glass ribbon about the vertical Y axis.
// There is no playback clock: the user controls the rotation entirely through page position.
export function mountRotor(shell) {
 const deck=shell.querySelector('.hx-lab'),edge=shell.querySelector('.hx-backing');
 const canvas=document.createElement('canvas'),mobile=document.createElement('canvas');
 canvas.className='hx-rotor';mobile.className='hx-edge-rotor';canvas.setAttribute('aria-hidden','true');mobile.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d'),mc=mobile.getContext('2d');if(!ctx||!mc)return()=>{};
 deck.insertBefore(canvas,deck.querySelector('.hx-engrave'));edge.appendChild(mobile);
 const label=deck.querySelector('.hx-engrave span:last-child');
 const bearing=document.createElement('canvas');bearing.setAttribute('aria-hidden','true');const ink=bearing.getContext('2d');
 // The degree label changes on practically every desktop frame. Rasterize its
 // fixed-size text instead of invalidating layout for a DOM text substitution.
 let font='',color='',axisW=0,axisH=0,canvasR=0,sized=false;
 function updateBearing(dgr,reflow){
  if(!ink)return;
  if(reflow||!sized){
   const cs=getComputedStyle(label);font=cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;color=cs.color;
   axisH=Math.max(10,parseFloat(cs.lineHeight)||15);axisW=12*(parseFloat(cs.fontSize)||10)*.7;
   bearing.style.cssText='width:'+axisW+'px;height:'+axisH+'px;display:block';const dpr=Math.min(2,devicePixelRatio||1);
   bearing.width=Math.ceil(axisW*dpr);bearing.height=Math.ceil(axisH*dpr);ink.setTransform(dpr,0,0,dpr,0,0);sized=true;
  }
  if(bearing.parentNode!==label)label.replaceChildren(bearing);
  ink.clearRect(0,0,axisW,axisH);ink.fillStyle=color;ink.font=font;ink.textBaseline='middle';ink.textAlign='right';
  if('letterSpacing'in ink)ink.letterSpacing='.75px';
  ink.fillText('AXIS / '+String(dgr).padStart(3,'0')+'°',axisW,axisH*.5);
 }
 let lastA=-99, oldW=0, oldH=0, oldDPR=0, oldCanvas, displayed=false, lastLabel='';
 const TAU=Math.PI*2,clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));const N=138,PI=Math.PI;
 const rad=[.34,.47,.54,.69,.84,1.00],coefs=rad.map((r,j)=>{const twist=(r-.34)*.33;return{r,twist}});
 const grid=Array.from({length:N+1},(_,i)=>{const t=i/N,phi=t*TAU*2.72-.73;return coefs.map(({r,twist})=>({x:Math.sin(phi+twist)*r,z:Math.cos(phi+twist)*r}));});
 const palette=new Map();
 function shade(a,k,fin){
  const n=clamp(Math.round(a*24),0,24),l=n/24,key=n+':'+k+':'+fin;if(palette.has(key))return palette.get(key);
  const lo=[[26,71,83],[32,80,88],[25,66,77],[41,84,88],[48,87,91]][k],hi=[[156,208,206],[208,237,225],[129,187,194],[182,220,210],[224,240,215]][k];
  const m=fin>0?.13:0;const c=lo.map((v,i)=>Math.round(v+(hi[i]-v)*l+m*17));const color='rgba('+c.join(',')+','+(.69+.25*l).toFixed(2)+')';palette.set(key,color);return color;
 }
 function viewport(c,ct,width,height,dpr){
  const dw=Math.ceil(width*dpr),dh=Math.ceil(height*dpr);
  if(c.width!==dw||c.height!==dh){c.width=dw;c.height=dh}ct.setTransform(dpr,0,0,dpr,0,0);ct.clearRect(0,0,width,height);
 }
 function draw(c,g,width,height,angle,small){
  const dpr=small?Math.min(2,devicePixelRatio||1):Math.min(1.35,devicePixelRatio||1);
  viewport(c,g,width,height,dpr);const cx=width*.5,cy=height*.5;
  const R=small?width*.43:canvasR,f=Math.max(900,height*4.9);
  const cp=Math.cos(angle),sp=Math.sin(angle);
  const proj=(u,v,up)=>{const X=(u*cp+v*sp)*R,Z=(v*cp-u*sp)*R,pers=f/(f-Z);return {x:cx+X*pers,y:cy+(up-Z*(small?.11:.23))*pers,z:Z/R}};
  const bins=small?52:N,range=small?Math.max(4,Math.round(height/100)):2.72;
  const points=Array.from({length:bins+1},(_,i)=>{const t=i/bins,up=(t-.5)*height*(small?1.02:1.2);
   if(!small)return grid[i].map(o=>proj(o.x,o.z,up));
   const a=t*range*TAU-.73;return [rad[0],rad[2],rad[5]].map(r=>proj(Math.sin(a+(r-.34)*.33)*r,Math.cos(a+(r-.34)*.33)*r,up));});
  const pathLine=(p,col,lw)=>{g.beginPath();for(let i=0;i<p.length;i++)i?g.lineTo(p[i].x,p[i].y):g.moveTo(p[i].x,p[i].y);g.lineWidth=lw;g.strokeStyle=col;g.stroke()};
  const shaft=()=>{const width=small?1.1:R*.075;const q=g.createLinearGradient(cx-width,0,cx+width,0);q.addColorStop(0,'rgba(90,133,141,.17)');q.addColorStop(.31,'rgba(213,236,221,.70)');q.addColorStop(.49,'rgba(125,174,169,.40)');q.addColorStop(.76,'rgba(23,65,75,.22)');q.addColorStop(.98,'rgba(180,214,209,.43)');g.fillStyle=q;g.fillRect(cx-width,0,width*2,height);};
  for(let pass=0;pass<2;pass++){
   if(pass===1)shaft();
   const surfaces=new Map(),inner=new Path2D(),outer=new Path2D();
   for(let i=0;i<bins;i++){
    const a=points[i],b=points[i+1],kmax=a.length-1;
    const front=(a[kmax].z+b[kmax].z)>0;if(pass!==Number(front))continue;
    const zz=(a[kmax].z+b[kmax].z)*.5,xx=(a[kmax].x+b[kmax].x-2*cx)/(2*R);
    const l=clamp(.31+.30*zz-.28*xx+.33*Math.pow(Math.max(0,1-Math.abs(xx+.46)),6),0,1);
    for(let j=0;j<kmax;j++){
     const color=shade(l,small?(j?3:1):j,front);
     let path=surfaces.get(color);
     if(!path){path=new Path2D();surfaces.set(color,path)}
     path.moveTo(a[j].x,a[j].y);path.lineTo(a[j+1].x,a[j+1].y);path.lineTo(b[j+1].x,b[j+1].y+.40);path.lineTo(b[j].x,b[j].y+.40);path.closePath();
    }
    if(!small){
     inner.moveTo(a[0].x,a[0].y);inner.lineTo(b[0].x,b[0].y);
     outer.moveTo(a[kmax].x,a[kmax].y);outer.lineTo(b[kmax].x,b[kmax].y)
    }
   }
   for(const [color,path] of surfaces){g.fillStyle=color;g.fill(path)}
   if(!small){
    g.lineWidth=1.05;g.strokeStyle=pass?'rgba(225,171,125,.95)':'rgba(142,157,156,.68)';g.stroke(inner);
    g.lineWidth=1.27;g.strokeStyle=pass?'rgba(223,247,231,.93)':'rgba(157,205,211,.69)';g.stroke(outer);
   }
  }
  if(!small){
   // One small copper inspection mark is physically mounted to the rotating front/back collar.
   const base=-height*.382,ring=[];for(let i=0;i<=80;i++){const th=i/80*TAU;ring.push(proj(.43*Math.sin(th),.43*Math.cos(th),base));}
   pathLine(ring,'rgba(192,224,212,.40)',.8);
   const bit=proj(.43*Math.sin(.18),.43*Math.cos(.18),base);g.beginPath();g.arc(bit.x,bit.y,bit.z>0?3.4:2.5,0,TAU);g.fillStyle=bit.z>0?'#eaa980':'#8f8e7d';g.fill();
  }
 }
 function update(ratio,isWide,isReduced,fresh){
  if(isReduced){if(displayed){shell.classList.remove('hx-turns');label.textContent='01 — 08';displayed=false;lastA=-99;lastLabel=''}return}
  const c=isWide?canvas:mobile,g=isWide?ctx:mc;const rearrange=fresh||c!==oldCanvas||!oldW||!oldH;
  let width=oldW,height=oldH;
  if(rearrange){
   height=c.clientHeight;
   if(isWide){
    canvasR=Math.min(deck.clientWidth*.31,height*.181);
    // Projection uses at most 1.07R from the axis. Keep sufficient margin
    // for the full unmodified projection, but never clear a half-empty deck.
    width=Math.min(deck.clientWidth,Math.ceil(canvasR*2.3+8));
    canvas.style.width=width+'px';canvas.style.left='50%';canvas.style.transform='translateX(-50%)';
   }else width=c.clientWidth;
  }
  if(width<1||height<1)return;
  const dpr=devicePixelRatio;
  const bearingAngle=(.078+clamp(ratio,0,1)*(isWide?2.34:1.42))*TAU;
  // The 16px mobile rail moves at most 0.16 CSS pixels from the exact projection
  // at this sampling rate. Quantizing a position (not a delta) keeps reversals exact.
  const angle=isWide?bearingAngle:Math.round(bearingAngle/.045)*.045;
  if(!isWide)c.dataset.bearing=bearingAngle.toFixed(5);
  if(!rearrange&&c===oldCanvas&&width===oldW&&height===oldH&&dpr===oldDPR&&Math.abs(angle-lastA)<.0025)return;
  oldCanvas=c;oldW=width;oldH=height;oldDPR=dpr;lastA=angle;
  draw(c,g,width,height,angle,!isWide);
  if(!displayed){shell.classList.add('hx-turns');displayed=true}
  const degrees=Math.round(angle*180/PI)%360;
  if(isWide&&(degrees!==lastLabel||rearrange||bearing.parentNode!==label)){updateBearing(degrees,rearrange);lastLabel=degrees}
  if(isWide)c.dataset.bearing=bearingAngle.toFixed(5);
 }
 return update;
}
