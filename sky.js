// A 28-second day. Only the sky, light and water change. The shoreline
// occludes both disks, keeping sunrise and moonrise behind the ridges.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const clamp = t => Math.max(0, Math.min(1, t));
  const palettes = [
    ['#24244f','#524b8e','#9476bb','#ec9f9d','#ffdb99','#fab4a0','#514c94'],
    ['#163960','#306695','#64b9de','#a6e0ee','#ffe5b0','#96d8e6','#3466a2'],
    ['#111333','#272952','#414577','#685f92','#ac8eb7','#6b6a9e','#20284e'],
  ].map(row => row.map(hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16))));

  function paintSky(c,w,h,t) {
    const day = t < .62;
    const a = day ? t/.62 : (t-.62)/.38;
    const lift = Math.sin(Math.PI*a);
    const light = day ? lift**3 : 0;
    const night = day ? 0 : lift**1.4;
    const x = w*(.205+.59*a), y = h*(.674-.171*lift);
    const horizon = h*331/480;
    const color = i => {
      const [dawn,noon,dark] = palettes.map(p => p[i]);
      return 'rgb('+dawn.map((v,j)=>Math.round(v+(noon[j]-v)*light+(dark[j]-v)*night)).join(',')+')';
    };
    const sky = c.createLinearGradient(0,0,0,horizon);
    [0,.53,.74,.89,1].forEach((p,i)=>sky.addColorStop(p,color(i)));
    c.fillStyle=sky;
    c.fillRect(0,0,w,horizon+1);
    function glow(px,py,r,fill) {
      const g=c.createRadialGradient(px,py,0,px,py,r);
      g.addColorStop(0,fill);
      g.addColorStop(1,fill.slice(0,7)+'00');
      c.fillStyle=g;
      c.fillRect(px-r,py-r,r*2,r*2);
    }
    const stars=1-light;
    for(let i=1;i<=Math.ceil(w/h*104);i++){
      const px=(i*.618034%1)*w, py=(i*i*.12367%1)*h*.54;
      const s=h*(.0008+.00145*(i%7)/6);
      c.globalAlpha=stars*(.52+.35*Math.sin(4*tau*t+i))*(1-py/h);
      c.fillStyle='#fff6ed';
      c.beginPath(); c.arc(px,py,s,0,tau); c.fill();
      if(i%16===0){
        c.fillRect(px-s*.42,py-4*s,s*.84,8*s);
        c.fillRect(px-4*s,py-s*.42,8*s,s*.84);
      }
    }
    // Low cloud strands drift sideways and catch the light.
    for(let i=1;i<=19;i++){
      const px=w*(i*.367%1+.06*Math.sin(tau*t+i)), py=h*(.435+.153*(i*i*.37%1));
      const span=h*(.07+.028*(i%6));
      c.globalAlpha=.09;
      const g=c.createLinearGradient(px-span,py,px+span,py);
      g.addColorStop(0,'#fff0cb00'); g.addColorStop(.5,'#fff0cb'); g.addColorStop(1,'#fff0cb00');
      c.fillStyle=g;
      c.beginPath(); c.ellipse(px,py,span,h*.003,-.014,0,tau); c.fill();
    }
    c.globalAlpha=clamp(lift*5);
    const shine=day?'#fff0b6':'#c5e7ff';
    const radius=h*(day?.045:.036);
    glow(x,y,h*.23,day?'#ffb66e85':'#b7c8ff62');
    glow(x,y,radius*2,shine+'bb');
    c.fillStyle=day?'#fff8d6':'#eff4ff';
    c.beginPath();
    if(day)c.arc(x,y,radius,0,tau);
    else {
      c.arc(x,y,radius,-1.47,.51,true);
      c.bezierCurveTo(x-radius*.32,y+radius*.75,x-radius*.63,y-radius*.36,x+radius*.1,y-radius*.995);
    }
    c.fill();
    c.globalAlpha=1;
    const lake=c.createLinearGradient(0,horizon,0,h);
    lake.addColorStop(0,color(5)); lake.addColorStop(1,color(6));
    c.fillStyle=lake;
    c.fillRect(0,horizon,w,h-horizon);
    const strength=clamp((lift-.18)*4);
    for(let i=0;i<94;i++){
      const p=(i/94)**1.3, wave=Math.sin(tau*t*16+i*1.4);
      const px=x+h*((i*.618%1-.5)*(.055+p*.11)+.009*wave);
      c.globalAlpha=strength*(1-p)*(.53+.4*wave);
      c.fillStyle=shine;
      c.fillRect(px-h*.017,horizon+p*h*.145,h*(.015+.025*(i%5)/4),h*.0028);
    }
    // The flock leaves the frame at dusk and returns after dawn.
    c.globalAlpha=day?clamp(lift*3):0;
    c.strokeStyle='#303156'; c.lineWidth=h*.0023;
    for(let i=0;i<5;i++){
      const px=w*(.76-.46*a)+h*.033*i;
      const py=h*(.522+.013*Math.abs(i-2)+.007*Math.sin(tau*t*3+i));
      const s=h*(.009+.002*(i%3)), flap=s*(.27+.38*Math.sin(tau*t*32+i));
      c.beginPath();c.moveTo(px-s,py-flap);c.quadraticCurveTo(px-s*.35,py-flap,px,py);
      c.quadraticCurveTo(px+s*.35,py-flap,px+s,py-flap);c.stroke();
    }
    c.globalAlpha=1;
    return night;
  }

  const canvas=document.getElementById('sky');
  if(!canvas || !window.matchMedia)return;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)return;
  const wrap=canvas.parentElement, motion=matchMedia('(prefers-reduced-motion: reduce)');
  const pause=document.getElementById('sun-toggle');
  const rewind=document.getElementById('sun-replay');
  let t=.083, running=!motion.matches, frame=0, previous=0, onHome=true;
  function draw(){
    const night=paintSky(ctx,canvas.width,canvas.height,t);
    wrap.style.setProperty('--shade',String(.44*night));
  }
  function resize(){
    const scale=Math.min(devicePixelRatio||1,2,2048/Math.max(1,wrap.clientWidth));
    canvas.width=Math.max(1,Math.round(wrap.clientWidth*scale));
    canvas.height=Math.max(1,Math.round(wrap.clientHeight*scale));
    draw();
  }
  function animate(now){
    if(!previous)previous=now;
    if(now-previous>=1000/32){
      t=(t+Math.min(150,now-previous)/28000)%1;
      previous=now; draw();
    }
    frame=requestAnimationFrame(animate);
  }
  function sync(){
    cancelAnimationFrame(frame); previous=0;
    const label=running?'Pause sky':'Play sky';
    pause.title=label;
    pause.setAttribute('aria-label',label);
    pause.dataset.running=String(running);
    if(running && onHome && !document.hidden)frame=requestAnimationFrame(animate);
  }
  pause.onclick=()=>{running=!running;sync();};
  rewind.onclick=()=>{t=0;running=true;draw();sync();};
  motion.addEventListener('change',()=>{running=!motion.matches;sync();});
  document.addEventListener('visibilitychange',sync);
  addEventListener('resize',resize);
  new MutationObserver(()=>{
    const active=!!document.querySelector('.welcome');
    if(active===onHome)return;
    onHome=active;
    wrap.hidden=!active;
    if(active)resize();
    sync();
  }).observe(document.getElementById('app'),{childList:true});
  resize();sync();
  wrap.classList.add('ready');
})();
