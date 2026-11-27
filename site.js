(() => {
  const languageLinks = document.querySelectorAll("[data-language]");
  const current = document.documentElement.lang;
  const home = current === "en" && document.body.classList.contains("home-page") && window.location.pathname.endsWith("/");
  // Honor the preference saved by the previous site when returning to its root.
  // A link to a specific page or language always retains its own edition.
  try {
    const saved = localStorage.getItem("casite-lang");
    if (home && ["nl", "it"].includes(saved)) {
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
      if (other !== group && other.parentElement === group.parentElement) other.open = false;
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
