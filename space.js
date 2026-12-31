'use strict';
let journal='', alias='', alerts=false, ambient, urdu=false;
function stopSound(){
 if(ambient){ambient.close().catch(()=>{});ambient=null;}
}
function clearSpace(){
 journal=alias='';alerts=false;stopSound();
 document.body.classList.remove('largeText');
}
function guide(i){
 const pages=urdu?[
 ['اپنا کردار منتخب کریں','بات کریں یا کسی کی بات سنیں۔ مشق میں صرف فرضی معلومات استعمال کریں۔'],
 ['درخواست بھیجیں','سننے والا درخواست قبول کرے تو تیس منٹ کی گفتگو شروع ہوتی ہے۔ مشق کے لیے خود کردار بدلیں۔'],
 ['اپنی حفاظت کریں','نام، پتہ اور فون نمبر نہ دیں۔ آپ کسی بھی وقت گفتگو چھوڑ سکتے ہیں۔ یہ ہنگامی سروس نہیں ہے۔']
 ]:[
 ['Choose a role','Share a request or listen. Practice uses fictional details. Nobody else receives your note.'],
 ['Start a conversation','A listener accepts before the 30-minute chat begins. In practice, switch roles to accept and reply yourself.'],
 ['Keep control','Leave, block or report at any time. Keep contact details private. Exhale is peer support. It cannot respond to emergencies.']
 ];
 dialog(`<section ${urdu?'lang="ur" dir="rtl"':''}><small>${i+1} / 3</small><h2>${pages[i][0]}</h2><p>${pages[i][1]}</p>
 ${i?btn('guide'+(i-1),urdu?'واپس':'Back'):''}
 ${btn(i===2?'close':'guide'+(i+1),i===2?(urdu?'ختم':'Done'):(urdu?'اگلا':'Next'),'primary')}
 ${btn('language',urdu?'English':'اردو','textLink')}</section>`);
}
function space(){
 dialog(`<h2>My space</h2><p>Only in this page. Sign out, exit practice or reload to clear your nickname and journal. Neither is sent to a listener.</p>
 <label for="alias">Private nickname</label><input id="alias" maxlength="32" autocomplete="off" value="${esc(alias)}">
 <div class="actions">${btn('reflect','Mood & journal','primary')}${btn('breathe','Breathing & sound','outline')}</div>
 ${btn('size',document.body.classList.contains('largeText')?'Standard text':'Larger text','outline')}
 ${btn('alerts',alerts?'Turn off alerts':'Notify me when matched','outline')}
 <p id="alertInfo" role="status">Optional generic notifications while this page is running. No names or messages.</p>
 ${btn('urdu','اردو میں رہنمائی')}${btn('privacy','Privacy & deletion')}${account?btn('blocks','Show blocked count')+btn('account','Account'):''}
 <p>Block & leave prevents future matching with that person. Practice blocks end with practice.</p>`);
}
function reflect(ended=false,session=null){
 dialog(`<h2>${ended?'Session ended':'A moment to reflect'}</h2><p>${alias?esc(alias)+', ':''}how are you feeling?</p>
 <div class="actions">${['Lighter','About the same','Having a hard time'].map((s,i)=>btn('mood'+i,s,'outline')).join('')}</div>
 <p id="response" role="status">Optional. Your answer stays on this screen.</p>
 ${session?'<p>Was the listening helpful?</p>'+btn('helpful','Yes')+btn('improve','Could be better')+'<p id="feedback" role="status">Optional. Your choice is saved with this session.</p>':''}
 <label for="journal">Private journal · cleared on exit or reload</label>
 <textarea id="journal" maxlength="3000" autocomplete="off" spellcheck="false" placeholder="What would you like to remember?">${esc(journal)}</textarea>
 ${btn('eraseNote','Clear entry')}${btn('close','Done','primary')}`);
 if(session)el('feedback').dataset.session=session;
}
function afterSync(before,op){
 if(before.pending&&state.chat){
   status('Your listener is ready.');
   if(alerts&&window.Notification?.permission==='granted'){
     try{new Notification('Exhale',{body:'You have an update.',tag:'exhale'});}catch{status('Your listener is ready. Device notification unavailable.');}
   }
 }else if(before.pending&&!state.pending&&!state.chat&&op==='state'&&mode==='seeker'){
   status('The request closed without a match. You can try again when ready.');
 }
 if(before.chat&&!state.chat&&!state.locked&&['end','state'].includes(op)&&!modal.open)reflect(true,!demo&&before.chat.role==='seeker'?before.chat.id:null);
}
function quietMinute(even){
 dialog(`<h2>One quiet minute</h2><div class="breath ${even?'even':''}" id="phase">Breathe in</div>
 <p>Follow at your own pace. Stop whenever you like.</p>
 ${btn(even?'breathe':'even',even?'Try 4 in · 6 out':'Try 5 in · 5 out','outline')}
 ${btn('sound','Play soft rain','outline')}`);
 let t=0;
 breathing=setInterval(()=>{
   const phase=el('phase');
   if(!phase||++t>=60){
     clearInterval(breathing);stopSound();
     if(phase){phase.className='';phase.textContent='One minute complete.';el('inside').querySelector('[data-act="sound"]').hidden=true;}
   }else phase.textContent=t%10<(even?5:4)?'Breathe in':'Breathe out';
 },1000);
}
function rain(button){
 if(ambient){stopSound();button.textContent='Play soft rain';return;}
 try{
   ambient=new AudioContext();
   const buffer=ambient.createBuffer(1,ambient.sampleRate*5,ambient.sampleRate);
   const samples=buffer.getChannelData(0);
   let previous=0;
   for(let i=0;i<samples.length;i++)samples[i]=previous=previous*.93+(Math.random()-.5)*.035;
   const source=ambient.createBufferSource();
   source.buffer=buffer;source.loop=true;source.connect(ambient.destination);source.start();
   button.textContent='Stop rain';
 }catch{stopSound();button.textContent='Sound unavailable';}
}
modal.addEventListener('close',stopSound);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopSound();const b=modal.querySelector('[data-act="sound"]');if(b)b.textContent='Play soft rain';}});
document.addEventListener('input',e=>{
 if(e.target.id==='alias')alias=e.target.value;
 if(e.target.id==='journal')journal=e.target.value;
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]'),a=b?.dataset.act;
 if(a==='space')space();
 if(a==='reflect')reflect();
 if(a==='eraseNote')journal=el('journal').value='';
 if(a==='even')quietMinute(true);
 if(a==='sound')rain(b);
 if(a==='size'){document.body.classList.toggle('largeText');space();}
 if(a==='urdu'||a==='language'){urdu=a==='urdu'||!urdu;guide(0);}
 if(/^guide[0-2]$/.test(a))guide(Number(a.at(-1)));
 if(/^mood[0-2]$/.test(a))el('response').textContent=['What helped today?','What would feel supportive now?','Consider reaching out to someone you trust. Exhale cannot respond to emergencies.'][a.at(-1)];
 if(['helpful','improve'].includes(a)&&account){
   const result=el('feedback');
   try{
     const {error}=await db.rpc('exhale_reflection',{op:'feedback',payload:{id:result.dataset.session,helpful:a==='helpful'}});
     if(error)throw error;
     result.textContent='Thank you. Feedback saved.';
     for(const button of result.parentNode?.querySelectorAll('[data-act="helpful"],[data-act="improve"]')||[])button.disabled=true;
   }catch{result.textContent='Unable to confirm feedback.';}
 }
 if(a==='blocks'&&account){
   const {data,error}=await db.rpc('exhale_reflection',{op:'blocks',payload:{}});
   if(b.isConnected)b.textContent=error?'Count unavailable':'Blocked people: '+data.count;
 }
 if(a==='alerts'){
   if(alerts){alerts=false;return space();}
   try{
     if(await Notification.requestPermission()==='granted'&&b.isConnected&&modal.open){
       alerts=true;return space();
     }
   }catch{}
   if(el('alertInfo'))el('alertInfo').textContent='Notifications unavailable. Keep the waiting page open for updates.';
 }
});
