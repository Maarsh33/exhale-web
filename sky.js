// Local time by default, with a 28-second preview. Only the sky, light and water change. The shoreline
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

  function paintSky(c,w,h,t,ambient=t,tilt=0) {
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
      const px=(i*.618034%1)*w+h*.007*tilt, py=(i*i*.12367%1)*h*.54;
      const s=h*(.0008+.00145*(i%7)/6);
      c.globalAlpha=stars*(.52+.35*Math.sin(4*tau*ambient+i))*(1-py/h);
      c.fillStyle='#fff6ed';
      c.beginPath(); c.arc(px,py,s,0,tau); c.fill();
      if(i%16===0){
        c.fillRect(px-s*.42,py-4*s,s*.84,8*s);
        c.fillRect(px-4*s,py-s*.42,8*s,s*.84);
      }
    }
    // One faint meteor every 28 seconds on clear nights.
    const meteor=(ambient+.16)%1*23;
    if(night>.12 && meteor<1){
      const px=w*.73-h*.28*meteor,py=h*(.095+.13*meteor);
      c.globalAlpha=night*Math.sin(Math.PI*meteor)*.8;
      const trail=c.createLinearGradient(px,py,px+h*.1,py-h*.046);
      trail.addColorStop(0,'#f2ecff');trail.addColorStop(1,'#f2ecff00');
      c.strokeStyle=trail;c.lineWidth=h*.0025;
      c.beginPath();c.moveTo(px,py);c.lineTo(px+h*.1,py-h*.046);c.stroke();
    }
    // Low cloud strands drift sideways and catch the light.
    for(let i=1;i<=19;i++){
      const px=w*(i*.367%1+.06*Math.sin(tau*ambient*(i%2?.6:1)+i)+tilt*(i%2?.016:.03)), py=h*(.435+.153*(i*i*.37%1));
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
      const p=(i/94)**1.3, wave=Math.sin(tau*ambient*16+i*1.4);
      const px=x+h*((i*.618%1-.5)*(.055+p*.11)+.009*wave);
      c.globalAlpha=strength*(1-p)*(.53+.4*wave);
      c.fillStyle=shine;
      c.fillRect(px-h*.017,horizon+p*h*.145,h*(.015+.025*(i%5)/4),h*.0028);
    }
    for(let i=1;i<=34;i++){
      const px=w*((i*.137+.007*Math.sin(i+ambient*tau))%1);
      const py=horizon+h*(.007+.087*(i*.636%1));
      c.globalAlpha=.13+.085*Math.sin(ambient*32+i);
      c.fillStyle=shine;
      c.fillRect(px,py,h*(.014+.009*(i%4)),Math.max(.7,h*.0019));
    }
    // The flock leaves the frame at dusk and returns after dawn.
    c.globalAlpha=day?clamp(lift*3):0;
    c.strokeStyle='#303156'; c.lineWidth=h*.0023;
    for(let i=0;i<5;i++){
      const px=w*(1.15-1.4*((ambient/1.6+.31)%1))+h*.033*i;
      const py=h*(.522+.013*Math.abs(i-2)+.007*Math.sin(tau*ambient*3+i));
      const s=h*(.009+.002*(i%3)), flap=s*(.27+.38*Math.sin(tau*ambient*32+i));
      c.beginPath();c.moveTo(px-s,py-flap);c.quadraticCurveTo(px-s*.35,py-flap,px,py);
      c.quadraticCurveTo(px+s*.35,py-flap,px+s,py-flap);c.stroke();
    }
    c.globalAlpha=1;
    return night;
  }

  // Sunrise and sunset align with the visible ridges around 06:00 and
  // 18:00 local time. No location permission or astronomy API is needed.
  function localSky(date){
    const hour=date.getHours()+date.getMinutes()/60+date.getSeconds()/3600;
    if(hour<4)return .81+hour*.19/4;
    if(hour<6)return (hour-4)*.083/2;
    if(hour<18)return .083+(hour-6)*.454/12;
    if(hour<20)return .537+(hour-18)*.083/2;
    return .62+(hour-20)*.19/4;
  }

  const canvas=document.getElementById('sky');
  if(!canvas || !window.matchMedia)return;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)return;
  const wrap=canvas.parentElement, motion=matchMedia('(prefers-reduced-motion: reduce)');
  const pause=document.getElementById('sun-toggle');
  const preview=document.getElementById('sun-replay');
  let t=localSky(new Date()), running=!motion.matches, frame=0, previous=0, onHome=true;
  let previewMs=null, motionMs=0, pointer=0, tilt=0, resumeAfterPreview=running;
  function theme(date){
    const root=document.documentElement;
    const next=date.getHours()<6||date.getHours()>=19?'night':'day';
    if(root.dataset.theme!==next)root.dataset.theme=next;
  }
  function draw(){
    const night=paintSky(ctx,canvas.width,canvas.height,t,motionMs/28000,tilt);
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
      const delta=now-previous;
      motionMs+=Math.min(150,delta);
      tilt+=(pointer-tilt)*.065;
      if(previewMs!==null){
        previewMs+=delta;
        if(previewMs>=28000){endPreview();return;}
        t=previewMs/28000;
      }else{
        t=localSky(new Date());
      }
      previous=now;draw();
    }
    frame=requestAnimationFrame(animate);
  }
  function sync(){
    cancelAnimationFrame(frame);previous=0;
    const label=running?'Pause sky':'Play sky';
    pause.title=label;
    pause.setAttribute('aria-label',label);
    pause.dataset.running=String(running);
    preview.title=previewMs===null?'Preview day and night':'Return to local time';
    preview.setAttribute('aria-label',preview.title);
    preview.querySelector('span').textContent=previewMs===null?'Preview':'Local time';
    if(running&&onHome&&!document.hidden)frame=requestAnimationFrame(animate);
  }
  function endPreview(){
    previewMs=null;running=resumeAfterPreview;
    t=localSky(new Date());draw();sync();
  }
  pause.onclick=()=>{running=!running;sync();};
  preview.onclick=()=>{
    if(previewMs!==null){endPreview();return;}
    resumeAfterPreview=running;previewMs=0;t=0;running=true;draw();sync();
  };
  function refreshClock(){
    const date=new Date();
    theme(date);
    if(onHome&&previewMs===null&&(running||motion.matches)){
      t=localSky(date);draw();
    }
  }
  motion.addEventListener('change',()=>{
    previewMs=null;running=!motion.matches;tilt=pointer=0;
    refreshClock();sync();
  });
  document.addEventListener('visibilitychange',()=>{refreshClock();sync();});
  addEventListener('pageshow',()=>{refreshClock();sync();});
  addEventListener('resize',resize);
  addEventListener('pointermove',e=>{
    if(!onHome||motion.matches||!running)return;
    pointer=e.clientY<wrap.clientHeight?clamp(e.clientX/innerWidth)*2-1:0;
  },{passive:true});
  addEventListener('pointerup',()=>{pointer=0;});
  document.addEventListener('pointerleave',()=>{pointer=0;});
  new MutationObserver(()=>{
    const active=!!document.querySelector('.welcome');
    if(active===onHome)return;
    onHome=active;wrap.hidden=!active;
    if(active){refreshClock();resize();}
    sync();
  }).observe(document.getElementById('app'),{childList:true});
  setInterval(refreshClock,60000);
  refreshClock();resize();sync();
  wrap.classList.add('ready');
})();
