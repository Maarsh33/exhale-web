'use strict';
const el=id=>document.getElementById(id);
const {url,publishableKey}=window.EXHALE;
const db=/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)&&publishableKey.startsWith('sb_publishable_')
  ?supabase.createClient(url,publishableKey,{auth:{persistSession:false,detectSessionInUrl:false}}):null;
const app=el('app'), modal=el('modal');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(id,label,style='',attrs='')=>'<button type="button" data-act="'+id+'" class="'+style+'" '+attrs+'>'+label+'</button>';
const clock=date=>'<span class="clock">'+icon("time",16)+'<span data-time="'+esc(date)+'"></span></span>';
let demo=false, account=null, mode='seeker',state={},practice={},revision=0,busy=false,version='',breathing;
let installed=null,apkCheck;
const topicOptions=['Work or study','Family','Friendships','Feeling alone','Something else'];
const icons={
  talk:'M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H9l-5 4V7a3 3 0 0 1 2-3Z M8.5 10.8h.1m3.4 0h.1m3.4 0h.1',
  listen:'M3 16v-4a9 9 0 1 1 18 0v4M3 14a2 2 0 0 1 2-2h3v8H5a2 2 0 0 1-2-2ZM21 14a2 2 0 0 0-2-2h-3v8h3a2 2 0 0 0 2-2Z',
  arrow:'M4 12h16m-7-7 7 7-7 7',shield:'M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5l-8-3ZM9 12l2 2 4-5',
  play:'M9 6v12l10-6Z', up:'M12 20V4m-7 7 7-7 7 7',
  time:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM12 6v6l4 2'
};
const icon=(name,size=22)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-linecap="round" stroke-width="1.8" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
const flower='<span class="flower" aria-hidden="true">'+'<i></i>'.repeat(8)+'</span>';
const breatheTile=()=>btn('breathe',flower+'<span><b>Take a breath</b><small>1 min &nbsp;·&nbsp; Guided breathing</small></span><span class="play">'+icon('play')+'</span>','pause');
function home(){
 el('notice').innerHTML='';
 const choice=(listen)=>btn(listen?'listen':'practice',`<span class="medal">${icon(listen?'listen':'talk',29)}</span>
 <span class="choiceText"><strong>${listen?'I want to listen':'I want to talk'}</strong>
 <span>${listen?'Review a sample request.':'Share what’s on your mind.'}</span></span>${icon('arrow',24)}`,'roleCard '+(listen?'green':''));
 app.innerHTML=`<div class="welcome">
 <div class="hero"><h1>A moment <em>for you.</em></h1><p>Practice a conversation at your own pace.</p></div>
 <div class="choices">${choice(false)}${choice(true)}</div>
 ${breatheTile()}
 <div class="practiceInfo"><strong>${icon('shield',17)} Practice only &nbsp;·&nbsp; Use fictional details</strong>
 <small>Live matching is closed for safety review.</small>
 ${db?btn('signin','Pilot member sign in','textLink'):''}</div>
 </div>`;
}
function dialog(html){
 clearInterval(breathing);el('inside').innerHTML=html;if(!modal.open)modal.showModal();
}
modal.onclose=()=>{clearInterval(breathing);if(!modal.open)forgetCare();};
function status(text=''){el('status').textContent=text;}
function local(op,p){
  const d=practice, now=Date.now();
  if(d.pending && Date.parse(d.pending.expires)<=now) d.pending=null;
  if(d.chat && Date.parse(d.chat.expires)<=now) d.chat=null;
  if(op==='request'&&!d.pending&&!d.chat)d.pending={...p,id:'practice',expires:new Date(now+600000).toISOString()};
  if(op==='cancel')d.pending=null;
  if(op==='accept'&&mode==='listener'&&d.pending&&d.pending.id===p.id){
    d.chat={...d.pending,messages:[],expires:new Date(now+1800000).toISOString()};d.pending=null;
  }
  if(op==='send'&&d.chat)d.chat.messages.push({body:p.body,role:mode});
  if(['report','block','end'].includes(op)) d.chat=null;
  return {canListen:true,pending:mode==='seeker'?d.pending:null,queue:d.pending?[d.pending]:[],
   chat:d.chat?{...d.chat,role:mode,messages:d.chat.messages.map(m=>({...m,mine:m.role===mode}))}:null};
}
async function update(op='state',p={}){
 if(!demo&&!account)return;
 if(busy && op==='state')return;
 if(busy)return;
 const stamp=++revision;
 if(op!=='state')busy=true;
 if(op==='send'&&el('message'))el('message').readOnly=true;
 try{
  let data;
  if(demo)data=local(op,p);
  else{
    const result=await db.rpc('exhale_pilot',{op,payload:{...p,mode}});
    if(result.error)throw result.error;
    data=result.data;
  }
  if(revision!==stamp)return;
  state=data;
  if(state.chat)mode=state.chat.role;
  if(state.pending&&!demo)mode='seeker';
  render();
  if(op==='state'&&el('status').textContent.startsWith('Unable to sync'))status();
  if(op!=='state')status(demo&&op==='report'?'Practice complete. No report was sent.':'');
  if(op==='send'&&el('message')){el('message').value='';el('message').focus();}
 }catch{
  if(stamp===revision)status(op==='accept'?'This request is no longer available. Refresh the list.':'Unable to sync. Check your connection and try again.');
 }finally{if(stamp===revision){busy=false;if(el('message'))el('message').readOnly=false;}}
}
function render(){
 const {chat:c,pending:p,queue=[],locked,remaining}=state;
 const v=JSON.stringify([mode,demo,state]);if(v===version)return;
 version=v;
 el('notice').innerHTML='<div class="toolbar"><span>'+(demo?'Practice only · No real listener or moderator':'Free pilot · Peer support')+'</span>'+(!demo?btn('account','Account'):'')+btn('exit',demo?'Exit practice':'Sign out')+'</div>';
 const modes='<div class="modes">'+btn('seeker',icon('talk',18)+'Help seeker',mode==='seeker'?'selected':'','aria-pressed="'+(mode==='seeker')+'"')+btn('listener',icon('listen',18)+'Listener',mode==='listener'?'selected':'','aria-pressed="'+(mode==='listener')+'"')+'</div>';
 const body=html=>{app.innerHTML='<section class="panel">'+(locked||(!demo&&(p||c))?'':modes)+html+'</section>';};
 if(locked)return body('<h2>Access pending</h2><p>Your group or membership is still under review. Open Account to check access or request deletion.</p>');
 if(c){
   if(!el('messages')||el('messages').dataset.role!==mode||el('messages').dataset.session!==c.id){
    body(`<div class="row session"><h3>${mode==='listener'?'Help seeker':'Your listener'}</h3>${clock(c.expires)}${btn('end','End session','outline')}</div>
    <small>${c.mentor?'Teen and screened adult · ':''}${esc(c.topic)} · ${esc(c.note)}</small>
    <div id="messages" data-session="${esc(c.id)}" data-role="${mode}" role="log"></div>
    <form class="compose" id="send"><input aria-label="Message" id="message" name="body" placeholder="Write a message…" required maxlength="1000" autocomplete="off"><button class="primary" aria-label="Send">${icon('up')}</button></form>
    <div class="row">${btn('block','Block & leave','danger')}${btn('report','Report & leave','danger')}</div>
    ${demo?'<small>Switch roles above to see your message from the other side. Replies are never automatic.</small>':''}`);
   }
   const list=el('messages');
   const previous=list.querySelectorAll('.bubble').length;
   const last=list.lastElementChild?.textContent;
   const reveal=previous && (c.messages.length>previous||c.messages.at(-1)?.body!==last)||!previous&&c.messages.length===1;
   list.innerHTML=c.messages.map(m=>'<div class="bubble '+(m.mine?'mine':'')+'">'+esc(m.body)+'</div>').join('')||'<p>Your session has started. Say hello when you’re ready.</p>';
   if(reveal)list.lastElementChild?.classList.add('arrive');
   list.scrollTop=list.scrollHeight;
 }else if(p){
   body(`<div class="waiting">${flower}<h2>Waiting for ${p.mentor?'a screened adult':'a listener'}</h2><p>${esc(p.note)}</p>Expires in ${clock(p.expires)}
   <p>${demo?'Switch to Listener above, then select Accept to start the practice session.':'A listener must accept before the chat starts.'}</p>${btn('cancel','Cancel request','outline')}</div>${breatheTile()}`);
 }else if(mode==='listener'){
   body('<h2>Open requests</h2>'+(state.canListen?'<p>Accept only if you can give someone 30 minutes of your attention.</p>'+
   (queue.map(q=>`<article class="card"><div class="row"><strong>${q.mentor?'Teen request · ':''}${esc(q.topic)}</strong>${clock(q.expires)}</div><p>${esc(q.note)}</p>${btn('accept','Accept request'+icon('arrow',19),'primary green','data-id="'+esc(q.id)+'"')}</article>`).join('')||
   '<p>'+(demo?'Create a request in Help seeker mode first.':'No open requests. This list refreshes automatically.')+'</p>')+btn('refresh','Refresh requests','outline'):'<p>Apply to listen from Account. Your application needs approval before you see requests.</p>'));
 }else{
   body(`<h2>What’s on your mind?</h2><p>${demo?'Switch to Listener after sending to accept your own practice request.':'Eligible listeners see this short request. Do not include identifying details.'}</p>
   <form id="request">${demo?'<label class="tryMentor"><input type="checkbox" name="audience" value="mentor"> Practice a teen request to a screened adult</label>':''}${state.mentorOption?'<fieldset><legend>Who should see this request?</legend><label><input type="radio" name="audience" value="peer" checked><span>Teen peers</span></label><label><input type="radio" name="audience" value="mentor"><span>Screened adults</span></label></fieldset><small>Only your chosen group sees the note. Keep contact details private.</small>':''}<fieldset><legend>Choose a topic</legend>${topicOptions.map((t,i)=>' <label><input type="radio" name="topic" value="'+esc(t)+'" '+(i?'':'checked')+'><span>'+esc(t)+'</span></label>').join('')}</fieldset>
   <label for="note">A little context <span id="length">0/300</span></label><textarea id="note" name="note" placeholder="For example, I had a tough day at work." required maxlength="300"></textarea>
   <div class="row"><button class="primary" ${remaining===0?'disabled':''}>Send request ${icon('arrow',19)}</button><small>${demo?'Use fictional details only':remaining+' of 5 sessions left this month'}</small></div></form>`);
 }
 tick();
}
function tick(){
 for(const node of document.querySelectorAll('[data-time]')){
  const t=Math.max(0,Math.ceil((Date.parse(node.dataset.time)-Date.now())/1000));
  node.textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
 }
}
function reset(){
 if(modal.open)modal.close();forgetCare();
 revision++;busy=false;demo=false;account=null;practice={};state={};version='';mode='seeker';status();home();
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const action=b.dataset.act;
 if(['practice','listen','seeker','listener','accept'].includes(action)&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)window.navigator?.vibrate?.(8);
 if(action==='close')return modal.close();
 if(action==='android'){
   dialog('<h2>Get Exhale</h2><h3>iPhone &amp; iPad</h3><p>Open this page in Safari. Tap Share, then Add to Home Screen. Leave Open as Web App on if shown, then tap Add.</p><h3>Android</h3><div id="apk-link"><p>Checking download…</p></div><small>Free practice only. Live matching is closed.</small>');
   const slot=el('apk-link');
   if(!installed)await apkCheck;
   if(modal.open&&slot===el('apk-link'))slot.innerHTML=installed?'<a class="btn primary" download="Exhale.apk" href="./Exhale.apk">Download Android APK ↓</a><p><a href="./Exhale.apk.sha256">Verify SHA-256</a></p>':'<p>Download unavailable. Try again online or use the web app.</p>';
   return;
 }
 if(action==='how')return dialog('<h2>How it works</h2><h3>1. Choose a role</h3><p>Share a fictional request, or try listening with a sample request. No one else sees your practice conversation.</p><h3>2. Accept the request</h3><p>Switch to Listener and select Accept request. A conversation only starts when the listener agrees.</p><h3>3. Practice chatting</h3><p>Switch roles to write both sides of the conversation. You can end the 30-minute session at any time.</p>'+btn('close','Got it','primary'));
 if(action==='safety')return dialog('<h2>Privacy & safety</h2><p>Practice messages stay in this tab until you exit or reload. Use fictional details. Practice reports are not sent.</p><p>In the pilot, eligible listeners see your request. Only an accepted pair can chat. Keep names and contact details private. Blocking ends the chat and prevents future matching. Reporting also blocks the other account.</p><p>Exhale does not contact emergency services. If you are in immediate danger, contact local emergency services.</p>');
 if(action==='breathe'){
   dialog('<h2>One quiet minute</h2><div class="breath" id="phase">Breathe in</div><p>Follow the circle at a comfortable pace. Stop whenever you like.</p>');
   let t=0;breathing=setInterval(()=>{t++;if(t>=60){clearInterval(breathing);el('phase').className='';el('phase').textContent='Take your time.';}else el('phase').textContent=t%10<4?'Breathe in':'Breathe out';},1000);return;
 }
 if(action==='signin'&&db)return dialog('<h2>Pilot sign in</h2><form id="login"><p>For invited members only. Both groups are currently closed. Sign in again after a reload.</p><label for="email">Invited email address</label><input type="email" id="email" name="email" autocomplete="email" required><label for="password">Password</label><input id="password" type="password" name="password" autocomplete="current-password" required><div class="actions"><button class="primary">Sign in</button></div></form>');
 if(action==='exit'){modal.close();const signOut=!demo&&db;reset();if(signOut)await db.auth.signOut({scope:'local'});return;}
 if(action==='home'){if(!demo&&!account)home();window.scrollTo(0,0);return;}
 if(busy)return;
 if(action==='practice'||action==='listen'){
   demo=true;mode=action==='listen'?'listener':'seeker';
   if(action==='listen')local('request',{topic:'Work or study',note:'I have a presentation tomorrow and would love to talk it through.'});
   return update();
 }
 if(['listener','seeker'].includes(action)){mode=action;return update();}
 if(action==='refresh')return update();
 if(action==='accept')return update('accept',{id:b.dataset.id});
 if(action==='cancel')return update('cancel',{id:state.pending.id});
 if(action==='report')return dialog('<h2>Report & leave</h2><p>'+(demo?'Practice only. No report will be sent.':'This ends the chat and blocks future matches. Reports are not monitored in real time.')+'</p><form id="report" data-session="'+esc(state.chat.id)+'"><label for="reason">What happened?</label><textarea id="reason" name="reason" required maxlength="500"></textarea><button class="primary">Submit & leave</button></form>');
 if(['end','block'].includes(action))return update(action,{id:state.chat.id});
});
document.addEventListener('input',e=>{if(e.target.id==='note')el('length').textContent=e.target.value.length+'/300';});
document.addEventListener('submit',async e=>{
 e.preventDefault();
 const p=Object.fromEntries(new FormData(e.target)),op=e.target.id;
 if(Object.values(p).some(x=>!x.trim()))return;
 if(op==='request'){p.mentor=p.audience==='mentor';delete p.audience;}
 if(op==='login'){
   try{
     const {error}=await db.auth.signInWithPassword({email:p.email.trim(),password:p.password});
     if(error)throw error;
     modal.close();
   }catch{dialog('<p>Sign-in failed. Check your invitation details and connection.</p>');}
   return;
 }
 if(op==='send'||op==='report'){if(!state.chat||op==='report'&&state.chat.id!==e.target.dataset.session){modal.close();return;} p.id=state.chat.id;}
 modal.close();await update(op,p);
});
setInterval(tick,1000);
setInterval(()=>{if(!document.hidden&&(demo||account))update();},4000);
home();
if(db)db.auth.onAuthStateChange((event,session)=>{
 if(session?.user){if(session.user.id!==account)reset();account=session.user.id;setTimeout(()=>update(),0);}
 else if(event==='SIGNED_OUT')reset();
});
apkCheck=fetch('./Exhale.apk',{method:'HEAD',cache:'no-cache',signal:typeof globalThis.AbortSignal?.timeout==='function'?AbortSignal.timeout(8000):undefined}).then(r=>{
 if(r.ok && Number(r.headers.get('content-length'))>1000000)installed='./Exhale.apk';
}).catch(()=>{});

if(window.navigator?.serviceWorker && window.isSecureContext){
  window.navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
    .catch(()=>console.warn('Offline practice is unavailable.'));
}
