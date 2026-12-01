// Stjärnklart - Supabase-konfiguration.
// Publishable key är avsedd för webbläsaren. Säkerheten ska hanteras via RLS.
const SUPABASE_URL = "https://daimfxuhwloqatpmzpwf.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_s_M97rrCR54bApeYG7ESmQ_4hsFA0St";

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".main-nav");
menuToggle?.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});
nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => nav.classList.remove("open")));

const form = document.getElementById("contact-form");
const status = document.getElementById("form-status");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  status.textContent = "";
  if (!window.supabase) {
    status.textContent = "Formuläret är inte tillgängligt just nu. Försök igen senare.";
    return;
  }
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  const values = Object.fromEntries(new FormData(form).entries());
  const payload = {
    name: values.name.trim(),
    email: values.email.trim(),
    service: values.service || null,
    message: values.message.trim()
  };
  if (!payload.name || !payload.email || !payload.message) {
    status.textContent = "Fyll i namn, e-post och meddelande.";
    return;
  }
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  button.textContent = "Skickar...";
  try {
    const { error } = await client.from("contact_requests").insert(payload);
    if (error) throw error;
    status.textContent = "Tack! Din förfrågan har skickats.";
    form.reset();
  } catch (error) {
    console.error(error);
    status.textContent = "Det gick inte att skicka just nu. Försök igen senare.";
  } finally {
    button.disabled = false;
    button.innerHTML = "Skicka förfrågan <span>↗</span>";
  }
});
