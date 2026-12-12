// Stjärnklart – interaktioner, tjänstepresentationer och mobilmeny

// Safari can restore the old scroll position after a reload even if scrollTo(0, 0)
// ran just before location.reload(). A one-use session marker makes the new
// document explicitly start at the top after the browser has finished restoring.
(() => {
  let cameFromPullRefresh = false;
  try {
    cameFromPullRefresh = sessionStorage.getItem("stjarnklart-pull-refresh") === "top";
    if (cameFromPullRefresh) sessionStorage.removeItem("stjarnklart-pull-refresh");
  } catch (_) {}

  if (!cameFromPullRefresh) return;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  const pinToTop = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  pinToTop();
  window.addEventListener("pageshow", pinToTop, { once: true });
  requestAnimationFrame(() => {
    pinToTop();
    requestAnimationFrame(pinToTop);
  });
  window.setTimeout(pinToTop, 80);
  window.setTimeout(pinToTop, 240);
})();

const year=document.getElementById("year");if(year)year.textContent=new Date().getFullYear();
const toggle=document.querySelector(".menu-toggle"),nav=document.querySelector(".main-nav");
toggle?.addEventListener("click",()=>{const open=nav.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open));});
nav?.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{nav.classList.remove("open");toggle?.setAttribute("aria-expanded","false");}));
const services={
 aura:{title:"Auraläsning / målning",symbol:"◈",body:"<p>En intuitiv auraläsning och målning är ett personligt möte där färger, symboler och intryck får ta form. Målningen kan bli en bild att återvända till och reflektera över.</p><h3>Så kan mötet gå till</h3><p>Vi börjar med en stunds samtal och låter läsningen och det kreativa uttrycket växa fram i lugn takt. Innehållet är personligt och kan variera från gång till gång.</p><p><strong>För dig som:</strong> är nyfiken på symbolik, färger, intuition och personlig reflektion.</p>"},
 chakra:{title:"Chakrabalansering med pendel",symbol:"✺",body:"<p>En chakrabalansering med pendel är en andlig och intuitiv stund med fokus på chakrasystemets symboliska betydelse och upplevelsen av balans.</p><h3>Vad händer under sessionen?</h3><p>Vi går igenom chakrapunkterna med pendel och använder arbetet som ett tillfälle till stillhet, uppmärksamhet och reflektion. Det är en komplementär, andlig upplevelse och inte medicinsk behandling.</p><p><strong>För dig som:</strong> vill utforska chakran och skapa en stund för dig själv.</p>"},
 sittning:{title:"Kontakt med andra sidan / sittning",symbol:"♧",body:"<p>En medial sittning är ett personligt möte där jag arbetar intuitivt med de intryck och budskap jag upplever. Målet är att mötet ska kännas respektfullt, varsamt och tryggt.</p><h3>Inför sittningen</h3><p>Du behöver inte förbereda särskilda frågor eller ha några förväntningar. Vi låter samtalet ta sin form och du får själv avgöra vad som känns meningsfullt.</p><p>Mediala upplevelser är personliga och kan inte garanteras.</p>"},
 arslasning:{title:"Årsläsning med kort",symbol:"✦",body:"<p>Få vägledning inför det kommande året – med klarhet, insikt och hjärtats visdom.</p><p>En årsläsning med kort ger dig en djupare förståelse för vad som väntar, vilka energier som påverkar dig och vilka möjligheter som öppnar sig under året.</p><h3>Vad du får</h3><ul><li>En personlig årsläsning med kort</li><li>Insikt i ditt liv, dina relationer, arbete och din utveckling</li><li>Råd och vägledning för att skapa balans och nå dina mål</li></ul><h3>Hur går det till?</h3><p>Du får en personlig läsning anpassad till ditt år, antingen som vägledning på distans via videosamtal eller telefon.</p><p><strong>Decembererbjudande: 444 kr</strong> <span>(ordinarie pris 695 kr).</span></p><p><strong>Erbjudandet gäller endast i december.</strong></p>"},
 kort:{title:"Medial vägledning med kort",symbol:"✦",body:"<p>Kortvägledning använder kortens bilder, symboler och teman som utgångspunkt för ett samtal och intuitiv reflektion.</p><h3>Vad kan du ta med dig?</h3><p>Vi tittar på kortens budskap och symbolik och utforskar vilka perspektiv eller frågor de väcker hos dig. Du behöver inte kunna något om kort i förväg.</p><p><strong>För dig som:</strong> vill få nya infallsvinklar, inspiration eller en stund för eftertanke.</p>"},
 djur:{title:"Djurkommunikation",symbol:"♡",body:"<p>Djurkommunikation är en intuitiv och spirituell metod där jag försöker uppmärksamma intryck, känslor och bilder i mötet med ditt djur.</p><h3>Med respekt för djuret</h3><p>Vi använder upplevelsen som ett komplement för reflektion kring relationen till djuret. Den ersätter inte veterinärundersökning, beteendeutredning eller annan professionell hjälp.</p><p>Intrycken är subjektiva och kan inte garanteras vara djurets faktiska tankar eller behov.</p>"}
};

// Årsläsningen är en säsongstjänst och visas/bokas endast under december.
(() => {
  const isDecember = new Date().getMonth() === 11;
  document.querySelectorAll("[data-december-service]").forEach(card => {
    card.style.display = isDecember ? "" : "none";
  });
  document.querySelectorAll("[data-december-only]").forEach(option => {
    if (!isDecember) option.remove();
  });
})();
const modal=document.getElementById("service-modal"),title=document.getElementById("modal-title"),body=document.getElementById("modal-body"),symbol=document.getElementById("modal-symbol");
function closeModal(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");document.body.style.overflow="";}
document.querySelectorAll("[data-open]").forEach(btn=>btn.addEventListener("click",()=>{
  const serviceKey = btn.dataset.open;
  const s = services[serviceKey];
  if(!s)return;
  title.textContent=s.title;
  body.innerHTML=s.body;

  const serviceNames = {
    aura:"Auraläsning / målning",
    chakra:"Chakrabalansering med pendel",
    sittning:"Kontakt med andra sidan / sittning",
    arslasning:"Årsläsning med kort",
    kort:"Medial vägledning med kort",
    djur:"Djurkommunikation"
  };
  const actions = modal.querySelector(".modal-actions");
  if (!actions) return;

  const bookingButton = document.createElement("button");
  bookingButton.type = "button";
  bookingButton.className = "button button-gold service-book-button";
  bookingButton.textContent = "BOKA";
  bookingButton.addEventListener("click", () => {
    const serviceName = serviceNames[serviceKey];
    const form = document.getElementById("contact-form");
    const serviceSelect = document.getElementById("contact-service");
    const serviceField = document.getElementById("contact-service-field");
    const directChoice = document.getElementById("direct-booking-choice");
    const directServiceLabel = document.getElementById("direct-booking-service");
    const contactIntro = document.getElementById("contact-intro");
    const introEyebrow = document.getElementById("contact-intro-eyebrow");
    const introTitle = document.getElementById("contact-intro-title");
    const introCopy = document.getElementById("contact-intro-copy");
    const introNote = document.getElementById("contact-intro-note");
    const serviceImage = document.getElementById("contact-service-image");
    const serviceImages = {
      aura:"assets/auralasning.PNG",
      chakra:"assets/chakra.PNG",
      sittning:"assets/Sittning.PNG",
      arslasning:"assets/kort.PNG",
      kort:"assets/kort.PNG",
      djur:"assets/djur.PNG"
    };
    const option = Array.from(serviceSelect?.options || []).find(item => item.value === serviceName);
    if (!form || !serviceSelect || !serviceField || !directChoice || !option) return;
    if (option.hasAttribute("data-december-only") && new Date().getMonth() !== 11) return;

    serviceSelect.value = serviceName;
    serviceField.hidden = true;
    directChoice.hidden = false;
    directServiceLabel.textContent = serviceName;

    // Visa tydligt vilken tjänst som bokas, med samma bild som tjänstekortet.
    if (contactIntro && introEyebrow && introTitle && introCopy && introNote && serviceImage) {
      contactIntro.classList.add("is-direct-booking");
      introEyebrow.textContent = "Du bokar följande tjänst";
      introTitle.textContent = serviceName;
      introCopy.textContent = "Fyll i dina uppgifter nedan för att skicka din bokningsförfrågan.";
      introNote.hidden = true;
      serviceImage.src = serviceImages[serviceKey] || "";
      serviceImage.alt = serviceName;
      serviceImage.hidden = false;
    }
    closeModal();
    document.getElementById("kontakt")?.scrollIntoView({behavior:"smooth",block:"start"});
    window.setTimeout(() => form.querySelector('[name="name"]')?.focus({preventScroll:true}),450);
  });
  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "button button-gold modal-action-close";
  closeButton.textContent = "Stäng";
  closeButton.addEventListener("click", closeModal);

  // Ersätt hela knappsektionen varje gång: exakt två knappar kan visas.
  actions.replaceChildren(bookingButton, closeButton);

  symbol.textContent=s.symbol;
  modal.scrollTop = 0;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden","false");
  document.body.style.overflow="hidden";
  closeButton.focus();
}));
modal?.querySelectorAll("[data-close]").forEach(el=>el.addEventListener("click",closeModal));document.addEventListener("keydown",e=>{if(e.key==="Escape"&&modal.classList.contains("open"))closeModal();});

// Mjuk, egen pull-to-refresh för Safari och andra touchwebbläsare.
// Den fångar bara nedåtdrag när sidan redan står allra högst upp.
(() => {
  if (!("ontouchstart" in window)) return;

  let startY = 0;
  let pullDistance = 0;
  let tracking = false;
  let refreshing = false;
  const threshold = 82;
  const maxPull = 118;

  const indicator = document.createElement("div");
  indicator.className = "pull-refresh-indicator";
  indicator.setAttribute("role", "status");
  indicator.setAttribute("aria-live", "polite");
  indicator.innerHTML = '<span class="pull-refresh-spinner" aria-hidden="true"></span><span class="pull-refresh-label">Dra ned för att uppdatera</span>';
  document.body.appendChild(indicator);

  const label = indicator.querySelector(".pull-refresh-label");
  const spinner = indicator.querySelector(".pull-refresh-spinner");

  function hideIndicator() {
    indicator.classList.remove("is-visible", "is-ready", "is-loading");
    indicator.style.setProperty("--pull-progress", "0");
    label.textContent = "Dra ned för att uppdatera";
  }

  document.addEventListener("touchstart", (event) => {
    if (refreshing || event.touches.length !== 1 || window.scrollY > 1) {
      tracking = false;
      return;
    }
    startY = event.touches[0].clientY;
    pullDistance = 0;
    tracking = true;
  }, { passive: true });

  document.addEventListener("touchmove", (event) => {
    if (!tracking || refreshing || event.touches.length !== 1) return;

    const distance = event.touches[0].clientY - startY;
    if (distance <= 0) {
      tracking = false;
      hideIndicator();
      return;
    }
    if (window.scrollY > 1) {
      tracking = false;
      hideIndicator();
      return;
    }

    // Stoppar Safaris egen elastiska sidneddragning medan vår gest pågår.
    event.preventDefault();
    pullDistance = Math.min(distance, maxPull);
    indicator.classList.add("is-visible");
    indicator.style.setProperty("--pull-progress", String(pullDistance / threshold));
    spinner.style.transform = "rotate(" + (pullDistance * 3) + "deg)";

    if (pullDistance >= threshold) {
      indicator.classList.add("is-ready");
      label.textContent = "Släpp för att uppdatera";
    } else {
      indicator.classList.remove("is-ready");
      label.textContent = "Dra ned för att uppdatera";
    }
  }, { passive: false });

  function finishPull() {
    if (!tracking) return;
    tracking = false;

    if (pullDistance >= threshold && !refreshing) {
      refreshing = true;
      indicator.classList.remove("is-ready");
      indicator.classList.add("is-visible", "is-loading");
      label.textContent = "Uppdaterar Stjärnklart…";
      // Ge indikatorn tid att visas innan sidan laddas om.
      window.setTimeout(() => {
        // Mark this reload so Safari cannot restore the previous scroll position.
        try {
          sessionStorage.setItem("stjarnklart-pull-refresh", "top");
        } catch (_) {}

        // Remove an old in-page anchor (#tjanster, #om, etc.) that could
        // otherwise make Safari jump back down after the document reloads.
        try {
          history.replaceState(null, "", window.location.pathname + window.location.search);
          if ("scrollRestoration" in history) history.scrollRestoration = "manual";
        } catch (_) {}

        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        window.location.reload();
      }, 420);
    } else {
      hideIndicator();
    }
  }

  document.addEventListener("touchend", finishPull, { passive: true });
  document.addEventListener("touchcancel", () => {
    tracking = false;
    if (!refreshing) hideIndicator();
  }, { passive: true });
})();


// Kontakt- och bokningsförfrågan för Stjärnklart.
// Fyll i projektets publika Supabase-URL och publishable/anon-nyckel.
// Använd aldrig service_role-nyckeln i webbläsaren.
const STJARNKLART_SUPABASE_URL = window.STJARNKLART_CONFIG?.url || "";
const STJARNKLART_SUPABASE_KEY = window.STJARNKLART_CONFIG?.publishableKey || "";

(() => {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const methodInputs = form.querySelectorAll('input[name="contact_method"]');
  const phoneField = form.querySelector(".phone-field");
  const phoneInput = form.querySelector('[name="phone"]');
  const status = document.getElementById("contact-form-status");
  const submit = form.querySelector('button[type="submit"]');

  function updateContactMethod() {
    const method = form.querySelector('input[name="contact_method"]:checked')?.value;
    const wantsPhone = method === "Telefon";
    phoneField.hidden = !wantsPhone;
    phoneInput.required = wantsPhone;
  }
  methodInputs.forEach(input => input.addEventListener("change", updateContactMethod));
  updateContactMethod();

  form.addEventListener("submit", async event => {
    event.preventDefault();
    status.classList.remove("is-error");
    status.textContent = "";
    if (form.elements.website.value.trim()) return;
    if (!form.reportValidity()) return;

    if (!STJARNKLART_SUPABASE_URL || !STJARNKLART_SUPABASE_KEY || !window.supabase?.createClient) {
      status.classList.add("is-error");
      status.textContent = "Bokningsformuläret är ännu inte anslutet. Försök gärna igen senare.";
      return;
    }

    const data = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      service: form.elements.service.value,
      message: form.elements.message.value.trim(),
      contact_method: form.elements.contact_method.value,
      phone: form.elements.phone.value.trim() || null,
      privacy_consent: form.elements.consent.checked
    };
    submit.disabled = true;
    submit.querySelector("span").textContent = "Skickar…";
    try {
      const client = window.supabase.createClient(STJARNKLART_SUPABASE_URL, STJARNKLART_SUPABASE_KEY);
      const { error } = await client.from("contact_requests").insert([data]);
      if (error) throw error;
      form.reset();
      updateContactMethod();
      status.textContent = "Tack! Din förfrågan har skickats. Cecilia återkommer så snart hon kan.";
    } catch (error) {
      console.error("Stjärnklart contact form:", error);
      status.classList.add("is-error");
      status.textContent = "Det gick inte att skicka just nu. Försök igen lite senare.";
    } finally {
      submit.disabled = false;
      submit.querySelector("span").textContent = "Skicka min förfrågan";
    }
  });
})();
