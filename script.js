const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".primary-navigation");
const searchForms = [...document.querySelectorAll(".site-search")];
const searchInputs = searchForms.map((form) => form.querySelector('input[type="search"]')).filter(Boolean);
const searchStatus = document.querySelector(".search-status");
const serviceForm = document.querySelector("#service-request");
const serviceFormStatus = document.querySelector("#service-form-status");
const serviceConfirmation = document.querySelector("#service-confirmation");
const serviceConfirmationContinue = document.querySelector("#service-confirmation-continue");
const serviceConfirmationClose = document.querySelector("#service-confirmation-close");
const backToTop = document.querySelector(".back-to-top");
const mapLoadButton = document.querySelector(".about-map-load");
let pendingServiceMailto = "";

mapLoadButton?.addEventListener("click", () => {
  const map = document.createElement("iframe");
  map.className = "about-map";
  map.src = mapLoadButton.dataset.mapSrc;
  map.title = "Mapa predajne MotocentrumKM";
  map.referrerPolicy = "no-referrer-when-downgrade";
  map.allowFullscreen = true;
  mapLoadButton.parentElement.replaceWith(map);
});

backToTop.addEventListener("click", (event) => {
  event.preventDefault();
  window.scrollTo({ top: 0, behavior: "instant" });
});

function closeNavigation() {
  menuToggle.setAttribute("aria-expanded", "false");
  navigation.classList.remove("is-open");
}

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  navigation.classList.toggle("is-open", !isExpanded);
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    closeNavigation();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeNavigation();
  }
});

function normalizeSearchText(value) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("sk");
}

function findSearchMatch(query) {
  const terms = normalizeSearchText(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return null;

  const candidates = [
    ...document.querySelectorAll(
      ".brand-product-card, .offer-brand-profile, .about-contact-card, " +
      ".team-card, .brand-card, .service-details, .advice-article, " +
      ".faq-item, .feature-copy, .page-callout, main section"
    ),
  ];

  return candidates.find((candidate) => {
    const candidateText = normalizeSearchText(candidate.textContent);
    return terms.every((term) => candidateText.includes(term));
  });
}

function findProductMatch(query) {
  const terms = normalizeSearchText(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return null;

  return [...document.querySelectorAll(".brand-product-card")].find((card) => {
    const title = normalizeSearchText(card.querySelector("h4")?.textContent || "");
    return terms.every((term) => title.includes(term));
  });
}

function searchPage(query) {
  const normalizedQuery = normalizeSearchText(query);
  const matchingSection = findSearchMatch(normalizedQuery);

  if (!matchingSection) {
    searchStatus.textContent = `Pre výraz „${query}“ sme nič nenašli.`;
    return false;
  }

  const titleElement = matchingSection.querySelector("h1, h2, h3, h4, summary, .section-label");
  const sectionName = titleElement?.textContent.trim();
  searchStatus.textContent = sectionName
    ? `Zobrazená sekcia: ${sectionName}.`
    : `Zobrazený výsledok pre výraz „${query}“.`;
  matchingSection.scrollIntoView({ behavior: "smooth", block: "center" });
  matchingSection.classList.add("search-highlight");
  window.setTimeout(() => matchingSection.classList.remove("search-highlight"), 1800);
  return true;
}

function getPageForSearch(query) {
  const text = normalizeSearchText(query);
  const pageKeywords = [
    ["ponuka.html", ["ponuka", "motocykl", "voge", "triumph", "oblecenie", "buse", "rebelhorn", "prilba", "schuberth", "vybava"]],
    ["servis.html", ["servis", "oprava", "rezervacia", "objednavka"]],
    ["poradna.html", ["poradna", "poradenie", "vyber", "otazka", "cesta"]],
    ["about.html", ["o nas", "firma", "kontakt", "adresa", "telefon", "otvaracie"]],
  ];

  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  for (const [page, keywords] of pageKeywords) {
    if (page !== currentPage && keywords.some((keyword) => text.includes(keyword))) {
      return page;
    }
  }
  return null;
}

const offerProductSearchTerms = [
  "125rs", "800 rally", "rr660s", "525 dsx touring",
  "trident 660", "tiger sport 800", "tiger 900 gt pro", "street triple 765 rs",
  "open road ii", "valtero", "santerno", "hiker iv", "vandal 2", "defender",
  "c5", "s3", "e2", "j2",
];

searchInputs.forEach((searchInput) => {
  searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim();
    if (query.length < 2) return;

    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    if (currentPage === "ponuka.html") {
      if (findProductMatch(query)) searchPage(query);
      return;
    }

    const normalizedQuery = normalizeSearchText(query);
    if (offerProductSearchTerms.some((term) => normalizedQuery.includes(term))) {
      window.location.href = `ponuka.html?q=${encodeURIComponent(query)}`;
    }
  });
});

searchForms.forEach((searchForm) => {
  const searchInput = searchForm.querySelector('input[type="search"]');
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = searchInput.value.trim();

    if (!query) {
      searchStatus.textContent = "Zadajte výraz, ktorý chcete vyhľadať.";
      searchInput.focus();
      return;
    }

    if (!searchPage(query)) {
      const targetPage = getPageForSearch(query);
      if (targetPage) {
        searchStatus.textContent = "Hľadám na príslušnej podstránke…";
        window.location.href = `${targetPage}?q=${encodeURIComponent(query)}`;
      }
    }
  });
});

const initialQuery = new URLSearchParams(window.location.search).get("q")?.trim();
if (initialQuery) {
  searchInputs.forEach((searchInput) => {
    searchInput.value = initialQuery;
  });
  window.requestAnimationFrame(() => searchPage(initialQuery));
}

serviceForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const fieldsToValidate = [...serviceForm.querySelectorAll("input, select, textarea")];
  const invalidFields = [];

  fieldsToValidate.forEach((field) => {
    let error = "";
    if (field.required && !field.value.trim()) {
      error = "Toto pole je povinné.";
    } else if (field.type === "email" && field.value && field.validity.typeMismatch) {
      error = "Zadajte platnú e-mailovú adresu, napr. meno@email.sk.";
    } else if (field.id === "customer-phone" && field.value && (
      !/^\d{9,15}$/.test(field.value)
      || (field.value.startsWith("0") && serviceForm.querySelector("#customer-phone-prefix").value !== "+39")
    )) {
      error = "Telefón zadajte ako 9 až 15 číslic; pri tejto predvoľbe bez úvodnej nuly.";
    }

    let errorElement = field.parentElement.querySelector(".field-error");
    if (!errorElement) {
      errorElement = document.createElement("span");
      errorElement.className = "field-error";
      errorElement.id = `${field.id}-error`;
      field.parentElement.append(errorElement);
    }
    errorElement.textContent = error;
    field.setAttribute("aria-invalid", String(Boolean(error)));
    field.setAttribute("aria-describedby", errorElement.id);

    if (error) {
      invalidFields.push({ field, error });
    }
  });

  if (invalidFields.length) {
    serviceFormStatus.textContent = `Skontrolujte formulár: ${invalidFields.map(({ field, error }) => `${field.labels[0].textContent} – ${error}`).join(" ")}`;
    serviceFormStatus.classList.add("is-error");
    invalidFields[0].field.focus();
    return;
  }

  const fields = [...new FormData(serviceForm).entries()]
    .filter(([label, value]) => label !== "Telefónna predvoľba" && String(value).trim())
    .map(([label, value]) => {
      const phone = label === "Telefón"
        ? `${serviceForm.querySelector("#customer-phone-prefix").value} ${value}`
        : value;
      return `${label}: ${phone}`;
    });
  const body = fields.join("\n");
  pendingServiceMailto = `mailto:motocentrumkm@gmail.com?subject=${encodeURIComponent("Žiadosť o servis motocykla")}&body=${encodeURIComponent(body)}`;

  serviceFormStatus.classList.remove("is-error");
  serviceFormStatus.textContent = "Skontrolujte dôležité upozornenie a pokračujte k e-mailu.";
  serviceConfirmation.showModal();
});

serviceConfirmationContinue?.addEventListener("click", () => {
  if (!pendingServiceMailto) {
    return;
  }

  serviceConfirmation.close();
  window.location.href = pendingServiceMailto;
  pendingServiceMailto = "";
});

serviceConfirmationClose?.addEventListener("click", () => {
  serviceConfirmation.close();
  pendingServiceMailto = "";
});

serviceConfirmation?.addEventListener("cancel", () => {
  pendingServiceMailto = "";
});

serviceForm?.querySelector("#customer-phone")?.addEventListener("input", (event) => {
  event.currentTarget.value = event.currentTarget.value.replace(/\D/g, "");
});

serviceForm?.querySelectorAll("#customer-name, #customer-surname").forEach((field) => {
  field.addEventListener("input", () => {
    field.value = field.value.replace(/[^\p{L}\s'-]/gu, "");
  });
});

document.querySelectorAll("[data-motorcycle-dialog]").forEach((button) => {
  button.addEventListener("click", () => {
    const dialog = document.getElementByById(button.dataset.motorcycleDialog);
    dialog?.showModal();
  });
});

document.querySelectorAll(".motorcycle-dialog").forEach((dialog) => {
  dialog.querySelector(".motorcycle-dialog-close")?.addEventListener("click", () => {
    dialog.close();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
});

document.querySelectorAll("[data-motorcycle-details]").forEach((button) => {
  button.addEventListener("click", () => {
    const card = document.getElementById(button.dataset.motorcycleDetails);
    const isOpen = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!isOpen));
    button.closest("figure")?.classList.toggle("is-open", !isOpen);
    if (card) card.hidden = isOpen;
  });
});

document.querySelectorAll(".motorcycle-details-close").forEach((closeButton) => {
  closeButton.addEventListener("click", () => {
    const card = closeButton.closest(".motorcycle-details-card");
    const figure = closeButton.closest("figure");
    figure?.querySelector(".motorcycle-photo-button")?.setAttribute("aria-expanded", "false");
    figure?.classList.remove("is-open");
    if (card) card.hidden = true;
  });
});
