'use strict';
// Shared identity service. Enable only on a dedicated project after operator review.
const registrationOpen = false;
const recoveryReady = false;
const authTitles = {join:'Create account',signin:'Sign in',forgot:'Forgot password?',verify:'Verify email',recover:'Choose a new password'};
function memberPage(step,email='',message=''){
 let remembered='';
 try{remembered=localStorage.getItem('exhale-email')||'';}catch{}
 if(!email&&step==='signin')email=remembered;
 const join=step==='join', code=['verify','recover'].includes(step);
 const password=!['forgot','verify'].includes(step);
 const blocked=join&&!registrationOpen || step==='forgot'&&!recoveryReady;
 const field=(label,name,type,auto,attrs='')=>`<label for="${name}">${label}</label><input id="${name}" name="${name}" type="${type}" autocomplete="${auto}" required ${attrs}>`;
 dialog(`<div class="member">
 <div class="actions">${btn('join','Create account',join?'primary':'outline')}${btn('signin','Sign in',step==='signin'?'primary':'outline')}</div>
 <h2>${authTitles[step]}</h2>
 <p>Live matching is closed. Listener access requires a separate review.</p>
 ${blocked?join?'<p>Registration is closed during the pilot. No personal details are needed to practise.</p>':'<p>Self-service recovery is not available on the shared sign-in service. Contact the person who invited you. Never share your password or a verification code.</p>':
 `<form id="memberForm" data-step="${step}">
 ${field('Email','email','email','email','value="'+esc(email)+'"')}
 ${code?field('Code from your email','token','text','one-time-code','inputmode="numeric" pattern="[0-9]{6,10}"'):''}
 ${password?field(step==='recover'?'New password':'Password','password','password',step==='signin'?'current-password':'new-password',step==='signin'?'':'minlength="12" placeholder="At least 12 characters"')+btn('showPassword','Show password','textLink'):''}
 ${join||step==='recover'?field('Confirm password','confirm','password','new-password'):''}
 ${join?`<label><input type="checkbox" required> I am 18 or older and agree to the published terms and privacy policy.</label>${btn('privacy','Review privacy & deletion')}`:''}
 ${step==='signin'?'<label><input id="rememberEmail" type="checkbox" '+(remembered?'checked':'')+'> Remember email on this device</label><small>Only on a private device. Reloading signs you out.</small>':''}
 <p role="status" id="memberHint">${esc(message)}</p>
 <button class="primary">${({forgot:'Send reset code',recover:'Update password',verify:'Verify email'})[step]||authTitles[step]}</button></form>`}
 ${step==='signin'?btn('forgot','Forgot password?','textLink'):''}
 ${step==='join'&&registrationOpen?btn('verify','Already have a code?'):''}
 ${step==='forgot'&&recoveryReady?btn('recover','Enter reset code'):''}
 ${btn('close','Continue without an account','textLink')}</div>`);
}
async function submitMember(form){
 const step=form.dataset.step, p=Object.fromEntries(new FormData(form));
 const hint=form.querySelector('#memberHint'), submit=form.querySelector('.primary');
 if(submit.disabled)return;
 if(p.confirm!==undefined&&p.confirm!==p.password){hint.textContent='Passwords must match.';return;}
 const email=p.email.trim(), password=p.password;
 submit.disabled=true;
 hint.textContent='Please wait…';
 let temp;
 const check=result=>{if(result.error)throw result.error;return result.data;};
 const next=(s,m)=>{if(form.isConnected&&modal.open)memberPage(s,email,m);};
 try{
   if(step==='signin'){
     const remember=form.querySelector('#rememberEmail').checked;
     check(await db.auth.signInWithPassword({email,password}));
     try{if(remember)localStorage.setItem('exhale-email',email);else localStorage.removeItem('exhale-email');}catch{}
     return;
   }
   // Never give a recovery or verification session access to the main client.
   temp=supabase.createClient(url,publishableKey,{auth:{storageKey:'exhale-onboarding',persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}).auth;
   if(step==='join'&&registrationOpen){
     const data=check(await temp.signUp({email,password}));
     if(data.session)throw Error('Email confirmation required');
     next('verify','Check your inbox for a code. If already registered, sign in.');
   }else if(step==='forgot'&&recoveryReady){
     check(await temp.resetPasswordForEmail(email));
     next('recover','If eligible, you will receive a code by email.');
   }else if(step==='recover'&&recoveryReady||step==='verify'&&registrationOpen){
     check(await temp.verifyOtp({email,token:p.token.trim(),type:step==='recover'?'recovery':'signup'}));
     if(step==='recover')check(await temp.updateUser({password}));
     next('signin',step==='recover'?'Password updated. Sign in again.':'Email verified. Sign in to continue.');
   }
 }catch{
   hint.textContent=step==='signin'?'Check your email, password and connection. Try again or choose Forgot password.':'Unable to complete this step. Check your details, code and connection.';
 }finally{
   submit.disabled=false;
   if(temp)await temp.signOut({scope:'local'}).catch(()=>{});
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]'), a=b?.dataset.act;
 if(!account&&!demo&&db&&Object.hasOwn(authTitles,a))memberPage(a,el('email')?.value);
 if(e.target.id==='rememberEmail'&&!e.target.checked){
   try{localStorage.removeItem('exhale-email');}catch{}
 }
 if(a==='showPassword'){
   const show=el('password').type==='password';
   for(const input of document.querySelectorAll('#password,#confirm'))input.type=show?'text':'password';
   b.textContent=show?'Hide password':'Show password';
 }
});
