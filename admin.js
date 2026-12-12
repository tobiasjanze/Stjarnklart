(() => {
  const cfg=window.STJARNKLART_CONFIG||{};
  const login=document.getElementById("admin-login"),inbox=document.getElementById("admin-inbox");
  const form=document.getElementById("admin-login-form"),loginMsg=document.getElementById("admin-login-message");
  const recovery=document.getElementById("admin-recovery"),recoveryForm=document.getElementById("admin-recovery-form"),recoveryMsg=document.getElementById("admin-recovery-message");
  const recoveryHash=new URLSearchParams(window.location.hash.replace(/^#/,''));
  const recoveryQuery=new URLSearchParams(window.location.search);
  let recoveryMode=recoveryHash.get('type')==='recovery' || recoveryQuery.get('type')==='recovery' || recoveryQuery.has('code') || recoveryQuery.has('token_hash') || (recoveryHash.has('access_token') && recoveryHash.has('refresh_token'));
  const inboxMsg=document.getElementById("admin-inbox-message"),list=document.getElementById("admin-request-list");
  const filter=document.getElementById("admin-filter"),count=document.getElementById("admin-count");
  const say=(el,msg,error=false)=>{el.textContent=msg;el.classList.toggle("error",error);};
  const showLogin=msg=>{recoveryMode=false;recovery?.classList.add("admin-hidden");login.classList.remove("admin-hidden");inbox.classList.add("admin-hidden");if(msg!==undefined)say(loginMsg,msg);};
  const showRecovery=()=>{recoveryMode=true;login.classList.add("admin-hidden");inbox.classList.add("admin-hidden");recovery.classList.remove("admin-hidden");say(recoveryMsg,"Välj ett nytt lösenord för ditt konto.");};
  const showInbox=()=>{recoveryMode=false;recovery?.classList.add("admin-hidden");login.classList.add("admin-hidden");inbox.classList.remove("admin-hidden");};
  if(!window.supabase?.createClient||!cfg.url||!cfg.publishableKey||cfg.publishableKey.startsWith("KListra_")){
    say(loginMsg,"Supabase-nyckeln saknas. Lägg in projektets publika nyckel i supabase-config.js.",true);
    form.querySelector('button[type="submit"]').disabled=true;return;
  }
  const db=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  if(recoveryMode) showRecovery();
  else if(recoveryQuery.get('mode')==='recovery') { login.classList.add('admin-hidden'); recovery.classList.remove('admin-hidden'); say(recoveryMsg,'Öppna återställningslänken från mejlet för att få en giltig session innan du väljer nytt lösenord.',true); recoveryForm.querySelector('button[type="submit"]').disabled=true; }
  async function checkAdmin(){
    const {data,error}=await db.rpc("is_stjarnklart_admin");
    if(error||data!==true){await db.auth.signOut();showLogin("Kontot saknar administratörsbehörighet. Kontakta webbplatsens administratör.");return;}
    showInbox();await loadRequests();
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();say(loginMsg,"Loggar in…");
    const btn=form.querySelector('button[type="submit"]');btn.disabled=true;
    const {error}=await db.auth.signInWithPassword({email:form.elements.email.value.trim(),password:form.elements.password.value});
    btn.disabled=false;
    if(error){
      const code=error.code||"";
      const message=(error.message||"").toLowerCase();
      if(code==="email_not_confirmed"||message.includes("email not confirmed")){
        say(loginMsg,"E-postadressen är inte bekräftad i Supabase. Kontrollera användaren under Authentication → Users.",true);
      }else if(code==="invalid_credentials"||message.includes("invalid login credentials")){
        say(loginMsg,"Supabase godkänner inte kombinationen av e-postadress och lösenord. Kontrollera att rätt användare och lösenord används. Om lösenordet är osäkert kan administratören ange ett nytt i Supabase.",true);
      }else{
        say(loginMsg,"Inloggningen kunde inte genomföras. Kontrollera Supabase-inställningarna och försök igen.",true);
      }
      console.error("Stjärnklart login error:",{code:error.code,status:error.status,message:error.message});
      return;
    }
    await checkAdmin();
  });
  recoveryForm.addEventListener("submit",async e=>{
    e.preventDefault();
    const {data:sessionData}=await db.auth.getSession();
    if(!sessionData.session){say(recoveryMsg,'Ingen giltig återställningssession hittades. Öppna den senaste återställningslänken från mejlet först.',true);return;}
    const password=recoveryForm.elements.password.value;
    const confirm=recoveryForm.elements.confirmPassword.value;
    if(password.length<8){say(recoveryMsg,"Lösenordet måste innehålla minst 8 tecken.",true);return;}
    if(password!==confirm){say(recoveryMsg,"Lösenorden stämmer inte överens.",true);return;}
    const btn=recoveryForm.querySelector('button[type="submit"]');btn.disabled=true;say(recoveryMsg,"Sparar det nya lösenordet…");
    const {error}=await db.auth.updateUser({password});btn.disabled=false;
    if(error){console.error("Stjärnklart password recovery:",error);say(recoveryMsg,"Det gick inte att spara lösenordet. Öppna den senaste återställningslänken igen och försök på nytt.",true);return;}
    await db.auth.signOut();recoveryForm.reset();showLogin("Ditt nya lösenord är sparat. Du kan nu logga in.");
  });
  document.getElementById("admin-logout").addEventListener("click",async()=>{await db.auth.signOut();showLogin("Du är nu utloggad.");});
  document.getElementById("admin-refresh").addEventListener("click",loadRequests);filter.addEventListener("change",loadRequests);

  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=txt??"";return n;};
  function render(item){
    const card=el("article","admin-request"),head=el("div","admin-request-head");
    head.append(el("h2","",item.name),el("span","admin-pill",({new:"Ny",read:"Läst",replied:"Besvarad",closed:"Avslutad"})[item.status]||item.status));card.append(head);
    const date=item.created_at?new Date(item.created_at).toLocaleString("sv-SE",{dateStyle:"medium",timeStyle:"short"}):"";
    card.append(el("p","admin-request-meta",date+(item.service?" · "+item.service:"")));
    const details=el("div","admin-request-details"),mail=el("a","",item.email||"Ingen e-post");if(item.email)mail.href="mailto:"+item.email;details.append(mail);
    if(item.phone){const tel=el("a","",item.phone);tel.href="tel:"+item.phone.replace(/[^+\d]/g,"");details.append(tel);}
    details.append(el("span","","Önskad kontakt: "+(item.contact_method||"E-post")));card.append(details);
    card.append(el("p","admin-request-message",item.message));
    const controls=el("div","admin-request-controls"),label=el("label","","Status: "),select=document.createElement("select");
    select.setAttribute("aria-label","Ändra status för "+item.name);
    [["new","Ny"],["read","Läst"],["replied","Besvarad"],["closed","Avslutad"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;o.selected=item.status===v;select.append(o);});
    select.addEventListener("change",async()=>{select.disabled=true;const {error}=await db.from("contact_requests").update({status:select.value}).eq("id",item.id);select.disabled=false;if(error)say(inboxMsg,"Kunde inte spara status.",true);else{say(inboxMsg,"Status uppdaterad.");await loadRequests();}});
    label.append(select);controls.append(label);card.append(controls);return card;
  }
  async function loadRequests(){
    say(inboxMsg,"Hämtar förfrågningar…");list.replaceChildren();
    let q=db.from("contact_requests").select("id,name,email,service,message,created_at,status,contact_method,phone").order("created_at",{ascending:false});
    if(filter.value!=="all")q=q.eq("status",filter.value);
    const {data,error}=await q;if(error){say(inboxMsg,"Kunde inte läsa förfrågningarna. Kontrollera databasens RLS-policyer.",true);return;}
    count.textContent=data.length+(data.length===1?" förfrågan":" förfrågningar");
    if(!data.length){list.append(el("p","admin-empty","Här finns inga förfrågningar ännu."));say(inboxMsg,"");return;}
    data.forEach(item=>list.append(render(item)));say(inboxMsg,"");
  }
  db.auth.onAuthStateChange((event,session)=>{
    if(event==="PASSWORD_RECOVERY" && session){recoveryMode=true;showRecovery();recoveryForm.querySelector('button[type="submit"]').disabled=false;return;}
    if(!session&&!recoveryMode&&recoveryQuery.get('mode')!=='recovery')showLogin();
  });
  db.auth.getSession().then(({data})=>{
    if(recoveryMode && data.session){showRecovery();recoveryForm.querySelector('button[type="submit"]').disabled=false;}
    else if(recoveryMode){recoveryMode=false;showLogin('Återställningslänken saknar en giltig session. Öppna den senaste länken från mejlet igen.');}
    else if(recoveryQuery.get('mode')==='recovery'){login.classList.add('admin-hidden');recovery.classList.remove('admin-hidden');recoveryForm.querySelector('button[type="submit"]').disabled=true;say(recoveryMsg,'Öppna återställningslänken från mejlet för att få en giltig session innan du väljer nytt lösenord.',true);}
    else if(data.session)checkAdmin();else showLogin('');
  });
})();
