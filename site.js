(() => {
  const languageLinks = document.querySelectorAll("[data-language]");
  const current = document.documentElement.lang;
  const home = current === "en" && document.body.classList.contains("home-page") && window.location.pathname.endsWith("/");
  // Honor the preference saved by the previous site when returning to its root.
  // A link to a specific page or language always retains its own edition.
  try {
    const saved = localStorage.getItem("casite-lang");
    if (home && saved === "nl") {
      const target = new URL(saved + "/index.html", window.location.href);
      target.search = window.location.search;
      target.hash = window.location.hash;
      window.location.replace(target);
      return;
    }
    localStorage.setItem("casite-lang", current);
  } catch {
    // The language links also work when storage is unavailable.
  }

  // On hosts that canonicalise index.html to /, save an explicit choice before navigating.
  languageLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      try {
        localStorage.setItem("casite-lang", link.dataset.language);
      } catch {
        // Navigation needs no persistent storage.
      }
    });
  });

  function syncLocation() {
    const hash = window.location.hash;
    languageLinks.forEach((link) => { link.hash = hash; });
    const target = hash && document.getElementById(hash.slice(1));
    if (target?.dataset.movedTo) {
      window.location.replace(target.dataset.movedTo);
      return;
    }
    const fold = target && target.closest("details");
    if (fold) fold.open = true;
  }
  syncLocation();
  window.addEventListener("hashchange", syncLocation);
})();

const inquiryForm = document.querySelector("[data-inquiry]");
if (inquiryForm) {
  const submit = inquiryForm.querySelector("button");
  const status = inquiryForm.querySelector("[role=status]");
  let requestId;
  let previousInput;
  submit.disabled = false;
  inquiryForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit.disabled || !inquiryForm.reportValidity()) return;
    const fields = Object.fromEntries(new FormData(inquiryForm));
    fields.consent = inquiryForm.elements.consent.checked;
    fields.language = document.documentElement.lang;
    const inputKey = JSON.stringify(fields);
    if (previousInput !== inputKey) requestId = crypto.randomUUID();
    previousInput = inputKey;
    submit.disabled = true;
    status.textContent = inquiryForm.dataset.sending;
    try {
      const response = await fetch(inquiryForm.action, {
        method: "POST",
        headers: {"Content-Type": "application/json", "Accept": "application/json"},
        body: JSON.stringify({...fields, requestId}),
      });
      const receipt = await response.json();
      if (!response.ok || receipt.ok !== true) throw new Error("Unconfirmed");
      inquiryForm.reset();
      previousInput = null;
      status.textContent = inquiryForm.dataset.sent;
    } catch {
      status.textContent = inquiryForm.dataset.failure;
    } finally {
      submit.disabled = false;
    }
  });
}

const disclosures = document.querySelectorAll(".nav-group");
for (const group of disclosures) {
  group.addEventListener("toggle", () => {
    if (!group.open) return;
    for (const other of disclosures) {
      if (other !== group && other.closest("nav") === group.closest("nav")) other.open = false;
    }
  });
}
document.addEventListener("click", event => {
  document.querySelectorAll(".nav-group[open], .mobile-navigation[open]").forEach(group => {
    if (!group.contains(event.target)) group.open = false;
  });
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  const group = document.activeElement?.closest("details[open]");
  if (group) {
    group.open = false;
    group.querySelector("summary").focus();
  }
});


// Optional Google Analytics — no Google tag is requested before explicit opt-in.
(() => {
  const ID = "G-TKWWLB3GH2";
  const KEY = "casite.analytics-consent.v1";
  const TTL = 180 * 24 * 60 * 60 * 1000;
  const nl = document.documentElement.lang === "nl";
  const t = (en, dutch) => nl ? dutch : en;
  const path = location.pathname;
  // Do not instrument the contact form or the standalone, offline-style public demo.
  if (/\/Contact(?:\/|$)/i.test(path) || /\/optionography-demo\.html$/i.test(path)) return;
  const footer = document.querySelector(".site-foot .foot-inner") || document.querySelector(".site-foot");
  if (!footer) return;
  if (!nl && document.body.classList.contains("home-page") && path.endsWith("/")) {
    try { if (localStorage.getItem("casite-lang") === "nl") return; } catch {}
  }
  let loaded = false;
  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || "null");
      if (value && ["allow", "deny"].includes(value.choice) && Number.isFinite(value.until) && value.until > Date.now()) return value.choice;
    } catch {}
    return null;
  }
  let choice = read();
  function store(value) {
    choice = value;
    try { localStorage.setItem(KEY, JSON.stringify({choice:value, until:Date.now()+TTL})); } catch {}
  }
  function loadAnalytics() {
    if (loaded || choice !== "allow") return;
    loaded = true;
    window["ga-disable-" + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
    window.gtag("consent", "default", {analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
    window.gtag("js", new Date());
    window.gtag("config", ID, {
      allow_google_signals:false, allow_ad_personalization_signals:false,
      cookie_domain:location.hostname, cookie_path:"/costanzaasnaghi.github.io/",
      cookie_expires:15552000, cookie_update:false,
      page_location:location.origin+location.pathname,
      page_referrer:document.referrer ? document.referrer.split(/[?#]/)[0] : ""
    });
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    document.head.append(script);
  }
  function disableAnalytics() {
    window["ga-disable-" + ID] = true;
    // Remove this property's cookies at the site's configured path.
    for (const name of ["_ga", "_ga_TKWWLB3GH2"]) {
      document.cookie = name+"=; Max-Age=0; Path=/costanzaasnaghi.github.io/; Secure; SameSite=Lax";
      document.cookie = name+"=; Max-Age=0; Path=/costanzaasnaghi.github.io/; Domain="+location.hostname+"; Secure; SameSite=Lax";
    }
    if (loaded) location.reload();
  }
  window["ga-disable-" + ID] = choice !== "allow";
  const css = document.createElement("style");
  css.textContent = `
    .ca-analytics-settings{font:inherit;font-size:.82rem;color:inherit;background:transparent;border:0;text-decoration:underline;text-underline-offset:.2em;cursor:pointer;padding:.4rem 0}
    .ca-analytics-panel{position:fixed;z-index:10000;bottom:1rem;left:1rem;width:min(34rem,calc(100% - 2rem));max-height:calc(100dvh - 2rem);overflow:auto;background:var(--paper,#F4F6F0);color:var(--ink,#26332C);border:1px solid var(--forest,#243E34);box-shadow:0 6px 24px #243e3420;padding:1.1rem 1.2rem;font: .88rem/1.5 var(--text,Arial,sans-serif)}
    .ca-analytics-panel[hidden]{display:none}
    .ca-analytics-panel h2{font:600 1rem/1.3 var(--text,Arial,sans-serif);margin:0 0 .45rem}
    .ca-analytics-panel p{margin:.5rem 0}
    .ca-analytics-panel a{text-decoration:underline}
    .ca-analytics-actions{display:flex;flex-wrap:wrap;gap:.6rem;margin-top:.85rem}
    .ca-analytics-actions button{flex:1 1 10rem;border:1px solid var(--forest,#243E34);background:var(--paper,#F4F6F0);color:var(--forest,#243E34);font:600 .85rem/1.3 var(--text,Arial,sans-serif);padding:.7rem;min-height:44px;cursor:pointer}
    .ca-analytics-panel button:focus-visible,.ca-analytics-settings:focus-visible{outline:2px solid #243E34;outline-offset:3px}
    .ca-analytics-panel details{font-size:.8rem;margin-top:.6rem}
    .ca-analytics-panel summary{cursor:pointer;text-decoration:underline}
  `;
  document.head.append(css);
  const settings = document.createElement("button");
  settings.type="button";settings.className="ca-analytics-settings";
  settings.textContent=t("Analytics preferences","Analyticsvoorkeuren");
  settings.setAttribute("aria-controls","ca-analytics-panel");
  footer.append(settings);
  const panel = document.createElement("section");
  panel.id="ca-analytics-panel";panel.className="ca-analytics-panel";
  panel.setAttribute("aria-labelledby","ca-analytics-title");
  panel.innerHTML = t(
    '<h2 id="ca-analytics-title">Optional audience measurement</h2><p>With your permission, this site uses Google Analytics to measure page visits, returning browsers and engagement. Google receives usage and device information and uses analytics cookies. No advertising is enabled by this site’s tag.</p><details><summary>Privacy and cookies</summary><p>Google Analytics cookies (_ga and _ga_TKWWLB3GH2) distinguish browsers and sessions for up to 180 days. Your choice is stored locally for 180 days. Google may process data outside the EEA. See <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">how Google processes partner-site data</a>. You can withdraw permission at any time using Analytics preferences in the footer. For privacy enquiries: <a href="mailto:costanza.asnaghi@gmail.com">Costanza Asnaghi</a>.</p></details><div class="ca-analytics-actions"><button type="button" data-choice="deny">Reject analytics</button><button type="button" data-choice="allow">Accept analytics</button></div>',
    '<h2 id="ca-analytics-title">Optionele publieksmeting</h2><p>Met uw toestemming gebruikt deze site Google Analytics om paginaweergaven, terugkerende browsers en betrokkenheid te meten. Google ontvangt gebruiks- en apparaatgegevens en gebruikt analytische cookies. Deze sitetag schakelt geen advertenties in.</p><details><summary>Privacy en cookies</summary><p>Google Analytics-cookies (_ga en _ga_TKWWLB3GH2) onderscheiden browsers en sessies gedurende maximaal 180 dagen. Uw keuze wordt 180 dagen lokaal bewaard. Google kan gegevens buiten de EER verwerken. Lees <a href="https://policies.google.com/technologies/partner-sites?hl=nl" target="_blank" rel="noopener noreferrer">hoe Google gegevens van partnersites verwerkt</a>. U kunt uw toestemming altijd intrekken via Analyticsvoorkeuren onderaan de pagina. Voor privacyvragen: <a href="mailto:costanza.asnaghi@gmail.com">Costanza Asnaghi</a>.</p></details><div class="ca-analytics-actions"><button type="button" data-choice="deny">Analytics weigeren</button><button type="button" data-choice="allow">Analytics aanvaarden</button></div>'
  );
  panel.hidden = choice !== null;
  document.body.append(panel);
  settings.setAttribute("aria-expanded",String(!panel.hidden));
  settings.addEventListener("click",()=>{
    panel.hidden = !panel.hidden;
    settings.setAttribute("aria-expanded",String(!panel.hidden));
    if(!panel.hidden)panel.querySelector("button").focus();
  });
  panel.addEventListener("click",event=>{
    const button=event.target.closest("button[data-choice]");
    if(!button)return;
    store(button.dataset.choice);
    panel.hidden=true;
    settings.setAttribute("aria-expanded","false");
    settings.focus();
    if(choice==="allow")loadAnalytics();else disableAnalytics();
  });
  panel.addEventListener("keydown",event=>{
    if(event.key==="Escape"){panel.hidden=true;settings.setAttribute("aria-expanded","false");settings.focus();}
  });
  if(choice==="allow")loadAnalytics();
  else if(choice==="deny")disableAnalytics();
  window.addEventListener("storage",event=>{
    if(event.key!==KEY)return;
    const updated=read();
    if(updated!=="allow" && loaded){choice=updated;disableAnalytics();}
    else if(updated!==choice)location.reload();
  });
})();
