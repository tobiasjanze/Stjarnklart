(() => {
  const cfg=window.STJARNKLART_CONFIG||{};
  const login=document.getElementById("admin-login"),inbox=document.getElementById("admin-inbox"),recovery=document.getElementById("admin-recovery");
  const form=document.getElementById("admin-login-form"),loginMsg=document.getElementById("admin-login-message");
  const inboxMsg=document.getElementById("admin-inbox-message"),list=document.getElementById("admin-request-list");
  const filter=document.getElementById("admin-filter"),count=document.getElementById("admin-count");
  const say=(el,msg,error=false)=>{el.textContent=msg;el.classList.toggle("error",error);};
  const showLogin=msg=>{login.classList.remove("admin-hidden");inbox.classList.add("admin-hidden");if(msg!==undefined)say(loginMsg,msg);};
  const showInbox=()=>{login.classList.add("admin-hidden");inbox.classList.remove("admin-hidden");};
  if(!window.supabase?.createClient||!cfg.url||!cfg.publishableKey||cfg.publishableKey.startsWith("KListra_")){
    say(loginMsg,"Supabase-nyckeln saknas. Lägg in projektets publika nyckel i supabase-config.js.",true);
    form.querySelector('button[type="submit"]').disabled=true;return;
  }
  const db=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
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
    if(error){say(loginMsg,"Inloggningen misslyckades. Kontrollera e-postadress och lösenord.",true);return;}
    await checkAdmin();
  });
  document.getElementById("admin-reset-password").addEventListener("click",async()=>{
    const email=form.elements.email.value.trim();if(!email){say(loginMsg,"Skriv din e-postadress först.");form.elements.email.focus();return;}
    const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
    say(loginMsg,error?"Kunde inte skicka återställningslänken. Kontrollera Auth-inställningarna.":"Om adressen har ett konto skickas en länk för lösenordsåterställning.",!!error);
  });
  document.getElementById("admin-logout").addEventListener("click",async()=>{await db.auth.signOut();showLogin("Du är nu utloggad.");});
  document.getElementById("admin-refresh").addEventListener("click",loadRequests);filter.addEventListener("change",loadRequests);
  const recoveryForm=document.getElementById("admin-recovery-form"),recoveryMsg=document.getElementById("admin-recovery-message");
  recoveryForm.addEventListener("submit",async e=>{
    e.preventDefault();
    const p=recoveryForm.elements.password.value,c=recoveryForm.elements.confirm.value;
    if(p.length<10){say(recoveryMsg,"Välj ett lösenord med minst 10 tecken.",true);return;}
    if(p!==c){say(recoveryMsg,"Lösenorden är inte lika.",true);return;}
    const {error}=await db.auth.updateUser({password:p});
    if(error){say(recoveryMsg,"Kunde inte uppdatera lösenordet. Öppna återställningslänken igen.",true);return;}
    recoveryForm.reset();showLogin("Lösenordet är uppdaterat. Logga in med ditt nya lösenord.");
  });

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
  db.auth.getSession().then(({data})=>data.session?checkAdmin():showLogin(""));
  db.auth.onAuthStateChange((event,session)=>{if(event==="PASSWORD_RECOVERY"){login.classList.add("admin-hidden");inbox.classList.add("admin-hidden");recovery.classList.remove("admin-hidden");}else if(!session)showLogin();});
})();
