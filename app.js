'use strict';
const el=id=>document.getElementById(id);
const {url,publishableKey}=window.EXHALE;
const db=/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)&&publishableKey.startsWith('sb_publishable_')
  ?supabase.createClient(url,publishableKey,{auth:{persistSession:false,detectSessionInUrl:false}}):null;
const app=el('app'), modal=el('modal');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(id,label,style='',attrs='')=>'<button type="button" data-act="'+id+'" class="'+style+'" '+attrs+'>'+label+'</button>';
const clock=date=>'<span class="clock" data-time="'+esc(date)+'"></span>';
let demo=false, account=null, mode='seeker',state={},practice={},revision=0,busy=false,version='',breathing;
let installed=null,apkCheck;
const topicOptions=['Work or study','Family','Friendships','Feeling alone','Something else'];
function home(){
  el('notice').innerHTML='';
  app.innerHTML=`<div class="hero"><div><div class="tag">One-to-one peer support</div>
  <h1>A little space<br>to be <em>heard.</em></h1>
  <p class="lead">Some days you need to talk. Other days you can listen. Find a quiet moment for both, in one place.</p>
  <div class="actions">${btn('practice','Try a conversation <span>↗</span>','primary')}${btn('listen','Try being a listener','outline')}</div>
  <div class="caption">Practice mode · No signup · Fictional details only · Live matching closed pending safeguarding approval</div>
  ${db?btn('signin','Pilot member sign in →'):'<p class="caption">Live matching is closed while the pilot is under review.</p>'}</div>
  <div class="art"><img src="hills.svg" alt="Sunset over a winding river, framed by green hills"></div></div>
  <div class="features"><article><strong>01 / REACH OUT</strong><h3>Share a few words</h3><p>Choose a topic and briefly describe what’s on your mind. Leave out names and contact details.</p></article>
  <article><strong>02 / CHOOSE TO LISTEN</strong><h3>Wait for a yes</h3><p>Listeners review open requests. A conversation starts only when someone chooses to accept.</p></article>
  <article><strong>03 / TALK</strong><h3>30 minutes together</h3><p>Chat one-to-one. You can leave, block or report at any time during your session.</p></article></div>`;
}
function dialog(html){
 clearInterval(breathing);el('inside').innerHTML=html;if(!modal.open)modal.showModal();
}
modal.onclose=()=>clearInterval(breathing);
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
 el('notice').innerHTML='<div class="toolbar"><span>'+(demo?'Practice only · Play both roles. No real listener or moderator.':'Free pilot · Peer support')+'</span>'+btn('exit',demo?'Exit practice':'Sign out')+'</div>';
 const modes='<div class="modes">'+btn('seeker','Help seeker',mode==='seeker'?'selected':'')+btn('listener','Listener',mode==='listener'?'selected':'')+'</div>';
 const body=html=>{app.innerHTML='<section class="panel">'+(locked||(!demo&&(p||c))?'':modes)+html+'</section>';};
 if(locked)return body('<h2>Access pending</h2><p>Matching requires separate safeguarding approval for your group and an individual access review.</p>');
 if(c){
   if(!el('messages')||el('messages').dataset.role!==mode||el('messages').dataset.session!==c.id){
    body(`<div class="row"><h3>${mode==='listener'?'Help seeker':'Your listener'}</h3>${clock(c.expires)}${btn('end','End session','outline')}</div>
    <small>${esc(c.topic)} · ${esc(c.note)}</small>
    <div id="messages" data-session="${esc(c.id)}" data-role="${mode}" role="log"></div>
    <form class="compose" id="send"><input aria-label="Message" id="message" name="body" placeholder="Write a message…" required maxlength="1000" autocomplete="off"><button class="primary">Send</button></form>
    <div class="row">${btn('block','Block & leave','danger')}${btn('report','Report & leave','danger')}</div>
    ${demo?'<small>Switch roles above to see your message from the other side. Replies are never automatic.</small>':''}`);
   }
   const list=el('messages');list.innerHTML=c.messages.map(m=>'<div class="bubble '+(m.mine?'mine':'')+'">'+esc(m.body)+'</div>').join('')||'<p>Your session has started. Say hello when you’re ready.</p>';
   list.scrollTop=list.scrollHeight;
 }else if(p){
   body(`<div class="waiting"><div class="tag">Request pending</div><h2>Waiting for a listener</h2><p>${esc(p.note)}</p>Expires in ${clock(p.expires)}
   <p>${demo?'Switch to Listener above, then select Accept to start the practice session.':'A listener must accept before the chat starts.'}</p>${btn('cancel','Cancel request','outline')}</div>`);
 }else if(mode==='listener'){
   body('<h2>Open requests</h2>'+(state.canListen?'<p>Accept only if you can give someone 30 minutes of your attention.</p>'+
   (queue.map(q=>`<article class="card"><div class="row"><strong>${esc(q.topic)}</strong>${clock(q.expires)}</div><p>${esc(q.note)}</p>${btn('accept','Accept request','primary','data-id="'+esc(q.id)+'"')}</article>`).join('')||
   '<p>'+(demo?'Create a request in Help seeker mode first.':'No open requests. This list refreshes automatically.')+'</p>')+btn('refresh','Refresh requests','outline'):'<p>You need separate listener approval to view requests.</p>'));
 }else{
   body(`<h2>What’s on your mind?</h2><p>${demo?'Use fictional details. You can switch to Listener to accept the request yourself.':'Eligible listeners see this short request. Do not include identifying details.'}</p>
   <form id="request"><label for="topic">Topic</label><select id="topic" name="topic">${topicOptions.map(t=>'<option>'+t+'</option>').join('')}</select>
   <label for="note">A little context</label><textarea id="note" name="note" placeholder="For example, I had a tough day at work." required maxlength="300"></textarea>
   <div class="row"><button class="primary" ${remaining===0?'disabled':''}>Send request</button><small>${demo?'Practice · No real matching':remaining+' of 5 sessions left this month'}</small></div></form>`);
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
 revision++;busy=false;demo=false;account=null;practice={};state={};version='';mode='seeker';status();home();
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const action=b.dataset.act;
 if(action==='close')return modal.close();
 if(action==='android'){
   if(!installed){
     dialog('<h2>Exhale for Android</h2><p id="checking">Checking the Android download…</p>');
     await apkCheck;
     if(!modal.open||!el('checking'))return;
   }
   return dialog('<h2>Exhale for Android</h2><p>Both roles in one app. Start a request or review it as a listener.</p>'+
   (installed?'<a class="btn primary" download="Exhale.apk" href="'+installed+'">Download Android APK ↓</a><p>Practice is available. Live matching is closed. <a href="./Exhale.apk.sha256">Verify SHA-256</a></p>':'<p>The download could not be verified. Check your connection and reload, or try both roles in your browser.</p>'+btn('close','Continue on the web','outline')));
 }
 if(action==='safety')return dialog('<h2>Privacy & safety</h2><p>Practice messages stay in this tab until you exit or reload. Use fictional details. Practice reports are not sent.</p><p>In the pilot, eligible listeners see your request. Only an accepted pair can chat. Keep names and contact details private. Blocking ends the chat and prevents future matching. Reporting also blocks the other account.</p><p>Exhale does not contact emergency services. If you are in immediate danger, contact local emergency services.</p>');
 if(action==='breathe'){
   dialog('<h2>One quiet minute</h2><div class="breath" id="phase">Breathe in</div><p>Follow the circle at a comfortable pace. Stop whenever you like.</p>');
   let t=0;breathing=setInterval(()=>{t++;if(t>=60){clearInterval(breathing);el('phase').className='';el('phase').textContent='Take your time.';}else el('phase').textContent=t%10<4?'Breathe in':'Breathe out';},1000);return;
 }
 if(action==='signin'&&db)return dialog('<h2>Pilot sign in</h2><form id="login"><p>For invited members only. Both groups are currently closed. Sign in again after a reload.</p><label for="email">Invited email address</label><input type="email" id="email" name="email" autocomplete="email" required><label for="password">Password</label><input id="password" type="password" name="password" autocomplete="current-password" required><div class="actions"><button class="primary">Sign in</button></div></form>');
 if(action==='exit'){const signOut=!demo&&db;reset();if(signOut)await db.auth.signOut({scope:'local'});return;}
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
 if(action==='report')return dialog('<h2>Report & leave</h2><p>This ends the chat and blocks future matching.</p><form id="report" data-session="'+esc(state.chat.id)+'"><label for="reason">What happened?</label><textarea id="reason" name="reason" required maxlength="500"></textarea><button class="primary">Submit & leave</button></form>');
 if(['end','block'].includes(action))return update(action,{id:state.chat.id});
});
document.addEventListener('submit',async e=>{
 e.preventDefault();
 const p=Object.fromEntries(new FormData(e.target)),op=e.target.id;
 if(Object.values(p).some(x=>!x.trim()))return;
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
