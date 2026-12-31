'use strict';
// No persistent case cache. Authorization and expiry are checked on each RPC.
let careVersion=0;
function forgetCare(){
  careVersion++;
  modal.classList.remove('review');
  el('inside').replaceChildren();
}
function privacy(){
  dialog(`<h2>Privacy &amp; deletion</h2>
    <p>Exhale is a free peer listening pilot for Pakistan. Practice messages stay in this tab. Exit practice or reload to clear them. Web hosting can generate request logs.</p>
    <h3>Member information</h3>
    <p>Supabase in London handles email sign-in and stores membership, listener decisions, requests, chats, blocks, reports and usage. Eligible listeners see your short request. The accepted listener sees your messages. Keep names, addresses and contact details private.</p>
    <p>Reports end the session and block future matches. Assigned reviewers can see the reason you submit. Reports do not trigger an emergency response. No response team is currently assigned.</p>
    <h3>Remove my Exhale data</h3>
    <p>Sign in again with your password. Within ten minutes open Account and request deletion. Access stops immediately. A reviewer must complete removal. Open reports can delay it. This leaves the shared sign-in account, backups and copies held by other people untouched.</p>
    <p>While deletion is pending or after removal, Account offers a separate request to review sign-in removal. Optional feedback stays with the session. Closing a session does not delete its records. Retention periods and a public contact are pending. Use fictional data in practice.</p>
    ${account?btn('account','Open account','primary'):demo?btn('exit','Exit practice','outline'):db?btn('signin','Sign in','primary'):''}`);
}
function accountView(a){
 const request=a.application==='pending'?'<p>Listener application awaiting review.</p>':
   a.listener?'<p>Listener access granted for your current membership.</p>':
   !a.eligible?'<p>Eligibility review pending or access paused.</p>':
   a.application&&!a.retry?'<p>Access was declined or withdrawn. You can reapply seven days after the decision.</p>':
   '<p>Listeners agree to respect boundaries, keep conversations in Exhale and report safety concerns. Listen without diagnosing or directing. Decline requests for contact details. If a boundary is crossed, use Report & leave. Staff review training and eligibility separately.</p>'+btn('pledge','I agree · Apply to listen','outline');
 dialog('<h2>Account</h2>'+ (a.reviewer?btn('desk','Open review desk','primary'):'')+
   (a.removal?'<p>Your deletion request is queued. Access is paused until a reviewer completes removal.</p>':
   a.member?'<h3>'+esc(a.cohort==='teen'?'Teen':'Adult')+' membership</h3>'+request+
   '<h3>Privacy</h3>'+btn('privacy','Privacy &amp; deletion','outline')+btn('removeConfirm','Request deletion','danger'):
   '<p>No Exhale membership is linked to this sign-in.</p>')+
   (a.removal||!a.member?'<p>Shared sign-in is separate. Within ten minutes of password sign-in, ask the operator to review identity removal. This does not delete access to other services.</p>'+btn('identity','Request sign-in removal review','outline'):''));

}
function deskView(d){
 const action=(op,id,label,style='outline')=>btn('decision',label,style,'data-op="'+op+'" data-id="'+esc(id)+'"');
 const cards=(items,render)=>items.map(x=>`<article class="card"><small>${esc(x.cohort)} · ${esc(new Date(x.date).toLocaleString())}</small>${render(x)}</article>`).join('')||'<p>Nothing waiting here.</p>';
 modal.classList.add('review');
 dialog(`<div class="row"><h2>Review desk</h2>${btn('desk','Refresh','outline')}</div>
 <small>${esc(d.groups.join(' · '))} · Refresh for new cases. Escalation flags a case here only. Use the agreed response channel separately.</small>
 <nav class="counts" aria-label="Review queues">${[['Reports','reports'],['Listeners','listeners'],['Deletions','removals']].map(([name,id])=>btn('jump','<b>'+d[id].length+'</b>'+name,'','data-id="'+id+'"')).join('')}</nav>
 <h3 id="reports" tabindex="-1">Open reports</h3>${cards(d.reports,x=>`
   ${x.escalated?'<strong> · Escalated</strong>':''}<p>${esc(x.reason)}</p>
   <div class="caseActions">${x.escalated?'':action('escalate',x.id,'Escalate')}${action('resolve',x.id,'Resolve')}${action('suspend',x.id,'Suspend &amp; resolve','danger')}</div>`)}
 <h3 id="listeners" tabindex="-1">Listener reviews</h3>${cards(d.listeners,x=>`
   <p>${esc(x.status)} · Membership through ${esc(new Date(x.expires).toLocaleDateString())}</p><code>${esc(x.id)}</code>
   <div class="caseActions">${x.status==='approved'?action('revoke',x.id,'Withdraw approval','danger')+(x.cohort==='adult'&&d.groups.includes('teen')?(x.mentorThrough?action('mentorWithdraw',x.id,'Withdraw teen access · expires '+esc(new Date(x.mentorThrough).toLocaleDateString())):action('mentorGrant',x.id,'Review for teen requests')):''):action('approve',x.id,'Review screening','primary')+action('decline',x.id,'Decline')}</div>`)}
 <h3 id="removals" tabindex="-1">Deletion requests</h3>${cards(d.removals,x=>`
   <p><code>${esc(x.id)}</code></p>${x.hold?'<strong>On hold for an open report</strong>':action('erase',x.id,'Review deletion','danger')}`) }`);
}
async function care(op,payload={}){
 if(!db||!account||demo)return;
 const stamp=++careVersion,owner=account;
 dialog('<p role="status">Loading…</p>');
 try{
   const result=await db.rpc('exhale_casework',{op,payload});
   if(stamp!==careVersion||owner!==account||!modal.open)return;
   if(result.error)throw result.error;
   if(result.data.groups)deskView(result.data);
   else accountView(result.data);
   if(['apply','remove'].includes(op))await update();
 }catch{
   if(stamp===careVersion&&owner===account&&modal.open)
    dialog('<h2>Check your account</h2><p>We could not confirm this action. Refresh to check access and case status. Deletion requests require a password sign-in within ten minutes.</p>'+btn('account','Reload account','outline'));
 }
}
const decisionText={
 mentorGrant:'I verified youth-specific training, background screening and supervision. Authorize this adult to accept teen-selected requests until membership expiry or 30 days, whichever comes first?',
 mentorWithdraw:'End teen sessions for this listener and withdraw permission to accept teen requests?',
 approve:'I checked the membership, consent, training and screening records for this person. Standard listener access alone never permits adult access to teen requests.',
 decline:'Decline this listener application? The member can reapply in seven days.',
 revoke:'Withdraw listener access and end any active listening session?',
 escalate:'Flag this case for priority review? Contact the response lead separately.',
 resolve:'Close this case after review? The block will remain.',
 suspend:'Suspend the reported member, end active sessions and close this case?',
 erase:'Permanently erase this requested Exhale membership, associated sessions, messages and closed reports? Check any preservation requirements first. Shared sign-in remains.'
};
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const {act,op,id}=b.dataset;
 if(act==='privacy')return privacy();
 if(act==='jump')return el(id)?.focus();
 if(!account||demo)return;
 if(act==='account'||act==='desk')return care(act);
 if(act==='identity'){
   b.disabled=true;
   try{
     const {data,error}=await db.rpc('exhale_identity_review',{op:'request',payload:{confirm:'REVIEW'}});
     if(error||!data?.queued)throw Error();
     b.textContent='Review requested. Sign-in has not been deleted.';
   }catch{b.disabled=false;b.textContent='Review unconfirmed. Sign in again and retry.';}
   return;
 }
 if(act==='pledge')return care('apply',{pledge:true});
 if(act==='removeConfirm')return dialog(`<h2>Request deletion?</h2><p>This pauses Exhale access now and ends open sessions. Removal needs staff review and can be delayed by open reports. Shared sign-in and backups remain. Sign in again if more than ten minutes have passed.</p>${btn('removeNow','Confirm deletion request','danger')}${btn('account','Cancel','outline')}`);
 if(act==='removeNow')return care('remove',{confirm:'DELETE'});
 if(act==='decision'&&Object.hasOwn(decisionText,op)){
  modal.classList.remove('review');
  dialog('<h2>Confirm decision</h2><p>'+esc(decisionText[op])+'</p>'+btn('confirmDecision',op==='approve'?'I confirm · Approve':op==='erase'?'Erase permanently':'Confirm','primary','data-op="'+esc(op)+'" data-id="'+esc(id)+'"')+btn('desk','Cancel','outline'));
 }
 if(act==='confirmDecision')return care(op,{id,screened:op==='approve'||op==='mentorGrant',confirm:op==='erase'?'ERASE':null});
});
if(location.hash==='#privacy'||location.hash==='#deletion')privacy();
