(() => {
  "use strict";

  const cfg = window.STJARNKLART_CONFIG || {};
  const login = document.getElementById("admin-login");
  const inbox = document.getElementById("admin-inbox");
  const form = document.getElementById("admin-login-form");
  const loginMsg = document.getElementById("admin-login-message");
  const recovery = document.getElementById("admin-recovery");
  const recoveryForm = document.getElementById("admin-recovery-form");
  const recoveryMsg = document.getElementById("admin-recovery-message");
  const inboxMsg = document.getElementById("admin-inbox-message");
  const list = document.getElementById("admin-request-list");
  const viewTabs = Array.from(document.querySelectorAll(".admin-view-tab"));
  let currentView = "active";
  const count = document.getElementById("admin-count");
  const logoutButton = document.getElementById("admin-logout");
  const refreshButton = document.getElementById("admin-refresh");
  const inboxHeading = document.getElementById("admin-inbox-heading");
  const newCount = document.getElementById("admin-new-count");
  const newLabel = document.getElementById("admin-new-label");
  const readStatusLabel = document.getElementById("admin-read-status");

  const say = (element, message, isError = false) => {
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("error", isError);
  };

  const recoveryHash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const recoveryQuery = new URLSearchParams(window.location.search);
  const hasRecoveryCallback =
    recoveryHash.get("type") === "recovery" ||
    recoveryQuery.get("type") === "recovery" ||
    recoveryQuery.has("code") ||
    recoveryQuery.has("token_hash") ||
    (recoveryHash.has("access_token") && recoveryHash.has("refresh_token"));
  const recoveryLanding = recoveryQuery.get("mode") === "recovery";

  function showLogin(message) {
    recovery.classList.add("admin-hidden");
    login.classList.remove("admin-hidden");
    inbox.classList.add("admin-hidden");
    if (message !== undefined) say(loginMsg, message);
  }

  function showRecovery(message = "Välj ett nytt lösenord för ditt konto.") {
    login.classList.add("admin-hidden");
    inbox.classList.add("admin-hidden");
    recovery.classList.remove("admin-hidden");
    say(recoveryMsg, message);
  }

  function showInbox() {
    recovery.classList.add("admin-hidden");
    login.classList.add("admin-hidden");
    inbox.classList.remove("admin-hidden");
  }

  if (!login || !inbox || !form || !recovery || !recoveryForm || !list || !viewTabs.length) return;

  if (
    !window.supabase?.createClient ||
    !cfg.url ||
    !cfg.publishableKey ||
    cfg.publishableKey.startsWith("KListra_")
  ) {
    say(loginMsg, "Supabase-anslutningen saknas. Kontrollera supabase-config.js.", true);
    form.querySelector('button[type="submit"]').disabled = true;
    return;
  }

  const db = window.supabase.createClient(cfg.url, cfg.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  let authCheckPromise = null;
  let requestLoadId = 0;

  async function checkAdmin() {
    if (authCheckPromise) return authCheckPromise;
    authCheckPromise = (async () => {
      try {
        const { data, error } = await db.rpc("is_stjarnklart_admin");
        if (error || data !== true) {
          await db.auth.signOut();
          showLogin("Kontot saknar administratörsbehörighet. Kontakta webbplatsens administratör.");
          return;
        }
        showInbox();
        await loadRequests();
      } catch (error) {
        console.error("Stjärnklart admin check:", error);
        showLogin("Kunde inte kontrollera behörigheten. Kontrollera internetanslutningen och försök igen.");
      } finally {
        authCheckPromise = null;
      }
    })();
    return authCheckPromise;
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    if (button.disabled) return;
    button.disabled = true;
    say(loginMsg, "Loggar in…");

    try {
      const { error } = await db.auth.signInWithPassword({
        email: form.elements.email.value.trim(),
        password: form.elements.password.value
      });
      if (error) {
        const code = error.code || "";
        const message = (error.message || "").toLowerCase();
        if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
          say(loginMsg, "E-postadressen är inte bekräftad i Supabase. Kontrollera användaren under Authentication → Users.", true);
        } else if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
          say(loginMsg, "E-postadress eller lösenord stämmer inte. Kontrollera uppgifterna och försök igen.", true);
        } else {
          say(loginMsg, "Inloggningen kunde inte genomföras. Försök igen om en liten stund.", true);
        }
        console.error("Stjärnklart login error:", { code: error.code, status: error.status });
        return;
      }
      await checkAdmin();
    } catch (error) {
      console.error("Stjärnklart login:", error);
      say(loginMsg, "Ett anslutningsfel uppstod vid inloggningen. Försök igen.", true);
    } finally {
      button.disabled = false;
    }
  });

  recoveryForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = recoveryForm.querySelector('button[type="submit"]');
    if (button.disabled) return;

    const password = recoveryForm.elements.password.value;
    const confirmation = recoveryForm.elements.confirmPassword.value;
    if (password.length < 8) {
      say(recoveryMsg, "Lösenordet måste innehålla minst 8 tecken.", true);
      return;
    }
    if (password !== confirmation) {
      say(recoveryMsg, "Lösenorden stämmer inte överens.", true);
      return;
    }

    button.disabled = true;
    say(recoveryMsg, "Kontrollerar återställningslänken…");
    try {
      const { data, error: sessionError } = await db.auth.getSession();
      if (sessionError) throw sessionError;
      if (!data.session) {
        say(recoveryMsg, "Ingen giltig återställningssession hittades. Öppna den senaste återställningslänken från mejlet igen.", true);
        return;
      }

      say(recoveryMsg, "Sparar det nya lösenordet…");
      const { error } = await db.auth.updateUser({ password });
      if (error) throw error;

      await db.auth.signOut();
      recoveryForm.reset();
      showLogin("Ditt nya lösenord är sparat. Du kan nu logga in.");
    } catch (error) {
      console.error("Stjärnklart password recovery:", error);
      say(recoveryMsg, "Det gick inte att spara lösenordet. Kontrollera länken och försök igen.", true);
    } finally {
      button.disabled = false;
    }
  });

  async function logout(message = "Du är nu utloggad.") {
    try {
      const { error } = await db.auth.signOut();
      if (error) throw error;
      showLogin(message);
    } catch (error) {
      console.error("Stjärnklart logout:", error);
      say(inboxMsg, "Utloggningen kunde inte slutföras. Kontrollera anslutningen och försök igen.", true);
    }
  }

  logoutButton?.addEventListener("click", () => logout());
  refreshButton?.addEventListener("click", () => loadRequests());
  viewTabs.forEach(tab => tab.addEventListener("click", () => {
    currentView = tab.dataset.view;
    viewTabs.forEach(button => {
      const selected = button === tab;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    loadRequests();
  }));

  const makeElement = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value ?? "";
    return node;
  };

  function renderRequest(item) {
    const card = makeElement("article", "admin-request" + (item.status === "new" ? " is-new" : ""));
    const summary = makeElement("button", "admin-request-summary");
    summary.type = "button";
    summary.setAttribute("aria-expanded", "false");
    summary.setAttribute("aria-label", "Visa förfrågan: " + (item.service || "Kontaktförfrågan"));
    const summaryMain = makeElement("span", "admin-request-summary-main");
    summaryMain.append(
      makeElement("span", "admin-request-service", item.service || "Kontaktförfrågan"),
      makeElement("span", "admin-request-meta", item.created_at
        ? new Date(item.created_at).toLocaleString("sv-SE", { dateStyle: "medium", timeStyle: "short" })
        : "")
    );
    const summarySide = makeElement("span", "admin-request-summary-side");
    if (item.status === "new") summarySide.append(makeElement("span", "admin-pill admin-pill-new", "NY"));
    else summarySide.append(makeElement("span", "admin-pill", ({ read:"Läst", replied:"Besvarad", closed:"Avslutad" })[item.status] || "Okänd status"));
    summarySide.append(makeElement("span", "admin-expand-indicator", "Visa"));
    summary.append(summaryMain, summarySide);
    card.append(summary);

    const details = makeElement("div", "admin-request-expanded");
    details.hidden = true;
    details.append(makeElement("h2", "admin-request-person", item.name || "Namn saknas"));
    const contact = makeElement("div", "admin-request-details");
    if (item.email) {
      const mail = makeElement("a", "", item.email);
      mail.href = "mailto:" + item.email;
      contact.append(mail);
    } else contact.append(makeElement("span", "", "Ingen e-postadress"));
    if (item.phone) {
      const tel = makeElement("a", "", item.phone);
      const safePhone = item.phone.replace(/[^+\d]/g, "");
      if (safePhone) { tel.href = "tel:" + safePhone; contact.append(tel); }
    }
    contact.append(makeElement("span", "", "Önskad kontakt: " + (item.contact_method || "E-post")));
    details.append(contact);
    details.append(makeElement("p", "admin-request-message", item.message || "Inget ytterligare meddelande angivet."));
    const controls = makeElement("div", "admin-request-controls");

    if (item.status === "new") {
      const markRead = makeElement("button", "admin-mark-read", "Läst");
      markRead.type = "button";
      markRead.style.cssText = "font-size:18px!important;font-weight:700;line-height:1.2;padding:10px 18px;min-height:42px;";
      markRead.addEventListener("click", async () => {
        markRead.disabled = true;
        try {
          const { error } = await db.from("contact_requests").update({ status: "read" }).eq("id", item.id);
          if (error) throw error;
          say(inboxMsg, "Förfrågan markerad som läst.");
          await loadRequests();
        } catch (error) {
          console.error("Stjärnklart mark read:", error);
          say(inboxMsg, "Kunde inte markera förfrågan som läst. Försök igen.", true);
          markRead.disabled = false;
        }
      });
      controls.append(markRead);
    }

    const label = makeElement("label", "", "Status: ");
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Ändra status för " + (item.name || "förfrågan"));
    [["new", "Ny"], ["read", "Läst"], ["replied", "Besvarad"], ["closed", "Avslutad"]].forEach(([value, text]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = text;
      option.selected = item.status === value;
      select.append(option);
    });
    select.addEventListener("change", async () => {
      const previousStatus = item.status;
      const nextStatus = select.value;
      select.disabled = true;
      try {
        const { error } = await db.from("contact_requests").update({ status: nextStatus }).eq("id", item.id);
        if (error) throw error;
        say(inboxMsg, "Status uppdaterad.");
        await loadRequests();
      } catch (error) {
        console.error("Stjärnklart status update:", error);
        select.value = previousStatus;
        say(inboxMsg, "Kunde inte spara status. Försök igen.", true);
      } finally { select.disabled = false; }
    });
    label.append(select);
    controls.append(label);
    details.append(controls);

    summary.addEventListener("click", () => {
      const opening = details.hidden;
      details.hidden = !opening;
      summary.setAttribute("aria-expanded", String(opening));
      card.classList.toggle("is-expanded", opening);
      summary.querySelector(".admin-expand-indicator").textContent = opening ? "Dölj" : "Visa";
      // Att öppna kortet läser inte automatiskt in statusen. Administratören
      // bekräftar aktivt med knappen "Markera som läst".
    });
    card.append(details);
    return card;
  }

  async function loadRequests() {
    const currentLoadId = ++requestLoadId;
    if (refreshButton) refreshButton.disabled = true;
    say(inboxMsg, "Hämtar förfrågningar…");
    list.replaceChildren();

    try {
      const { data, error } = await db.from("contact_requests")
        .select("id,name,email,service,message,created_at,status,contact_method,phone")
        .order("created_at", { ascending: false });
      if (error) throw error;
      if (currentLoadId !== requestLoadId) return;

      const allItems = data || [];
      const unread = allItems.filter(item => item.status === "new").length;
      // Visa alltid olästa förfrågningar först i vyn "Alla förfrågningar".
      // Inom respektive grupp visas de senast inkomna först.
      const viewItems = currentView === "closed"
        ? allItems.filter(item => item.status === "closed")
        : currentView === "active"
          ? allItems.filter(item => item.status !== "closed")
          : [...allItems];

      // Olästa förfrågningar prioriteras först i Aktiva och Alla.
      // Inom varje statusgrupp visas de senast inkomna först.
      const visibleItems = viewItems.sort((a, b) => {
        if (currentView !== "closed") {
          const aIsNew = a.status === "new";
          const bIsNew = b.status === "new";
          if (aIsNew !== bIsNew) return aIsNew ? -1 : 1;
        }
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return bTime - aTime;
      });

      const viewLabels = {
        active: "Aktiva förfrågningar",
        closed: "Avslutade förfrågningar",
        all: "Totalt antal förfrågningar"
      };
      if (newCount) newCount.textContent = String(visibleItems.length);
      if (newLabel) newLabel.textContent = viewLabels[currentView] || "Förfrågningar";
      if (readStatusLabel) {
        readStatusLabel.textContent = unread > 0
          ? unread + (unread === 1
            ? " ny oläst förfrågan totalt väntar"
            : " nya olästa förfrågningar totalt väntar")
          : "Alla förfrågningar är lästa";
      }
      if (inboxHeading) {
        inboxHeading.classList.remove(
          "has-new-requests",
          "all-requests-read",
          "view-active",
          "view-closed",
          "view-all"
        );
        inboxHeading.classList.add("view-" + currentView);
      }

      count.textContent = visibleItems.length + (visibleItems.length === 1 ? " förfrågan" : " förfrågningar");
      if (!visibleItems.length) {
        list.append(makeElement("p", "admin-empty", "Här finns inga förfrågningar i den här kategorin."));
        say(inboxMsg, "");
        return;
      }
      visibleItems.forEach(item => list.append(renderRequest(item)));
      say(inboxMsg, "");
    } catch (error) {
      console.error("Stjärnklart load requests:", error);
      if (currentLoadId === requestLoadId) {
        say(inboxMsg, "Kunde inte läsa förfrågningarna. Kontrollera anslutningen och databasens behörigheter.", true);
      }
    } finally {
      if (currentLoadId === requestLoadId && refreshButton) refreshButton.disabled = false;
    }
  }

  db.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY" && session) {
      recoveryForm.querySelector('button[type="submit"]').disabled = false;
      showRecovery();
      return;
    }
    if ((event === "SIGNED_OUT" || !session) && !hasRecoveryCallback && !recoveryLanding) {
      showLogin();
    }
  });

  (async () => {
    try {
      const { data, error } = await db.auth.getSession();
      if (error) throw error;

      if (hasRecoveryCallback) {
        if (data.session) {
          recoveryForm.querySelector('button[type="submit"]').disabled = false;
          showRecovery();
        } else showLogin("Återställningslänken är ogiltig eller har gått ut. Begär en ny länk och öppna den direkt.");
        return;
      }

      if (recoveryLanding) {
        showRecovery("Öppna återställningslänken från mejlet för att få en giltig session innan du väljer nytt lösenord.");
        recoveryForm.querySelector('button[type="submit"]').disabled = true;
        return;
      }

      if (data.session) await checkAdmin();
      else showLogin("");
    } catch (error) {
      console.error("Stjärnklart session init:", error);
      showLogin("Kunde inte kontrollera inloggningen. Ladda om sidan och försök igen.");
    }
  })();
})();
