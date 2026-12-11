(function () {
  "use strict";

  const STORAGE_KEY = "itenai-social-discount";
  const CONFIG_KEY = "itenai-social-discount-config";
  const API_URL = window.SOCIAL_DISCOUNT_API_URL || "/api/social-discounts";

  if (!document.querySelector('link[href="./css/social-discounts.css"]')) {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "./css/social-discounts.css";
    document.head.appendChild(stylesheet);
  }

  const DEFAULT_CONFIG = {
    categories: [
      { id: "standard", name: "Стандартна вартість", percent: 0 },
      { id: "active_military_children", name: "Діти чинних військовослужбовців", percent: 15 },
      { id: "veteran_children", name: "Діти ветеранів та УБД", percent: 15 },
      { id: "fallen_children", name: "Діти загиблих захисників України", percent: 30 },
      { id: "missing_children", name: "Діти зниклих безвісти захисників", percent: 30 },
      { id: "captured_children", name: "Діти полонених захисників", percent: 30 },
      { id: "idp_children", name: "Діти ВПО", percent: 15 },
      { id: "large_family_children", name: "Діти з багатодітних родин", percent: 15 },
      { id: "disabled_children", name: "Діти з інвалідністю", percent: 15 },
      { id: "orphans", name: "Діти-сироти", percent: 30 },
      { id: "second_child", name: "Друга дитина з одної родини", percent: 10 },
      { id: "third_plus_child", name: "Третя та наступні діти з родини", percent: 20 }
    ],
    courses: {
      "index.html": { id: "it-school", name: "Навчання в ItEnAi School", basePackagePrice: 10800, lessonCount: 24 },
      "game_develop.html": { id: "game-develop", name: "Розробка ігор", basePackagePrice: 4799, lessonCount: 24 },
      "bloging.html": { id: "bloging", name: "Блогінг для дітей", basePackagePrice: 3599, lessonCount: 24 },
      "python-dlya-ditey.html": { id: "python", name: "Python для дітей", basePackagePrice: 3999, lessonCount: 24 },
      "roblox-studio-dlya-ditey.html": { id: "roblox", name: "Roblox Studio для дітей", basePackagePrice: 3799, lessonCount: 24 },
      "it-school-for-kids.html": { id: "it-school-kids", name: "Онлайн IT-школа для дітей", basePackagePrice: 4999, lessonCount: 24 },
      "AI_new.html": { id: "ai", name: "Курс штучного інтелекту", basePackagePrice: 3999, lessonCount: 24 },
      "3D-modeling_new.html": { id: "3d-modeling", name: "3D-моделювання для дітей", basePackagePrice: 4999, lessonCount: 24 },
      "ai.html": { id: "ai", name: "Курс штучного інтелекту", basePackagePrice: 3999, lessonCount: 24 },
      "3Dmodeling.html": { id: "3d-modeling", name: "3D-моделювання для дітей", basePackagePrice: 4999, lessonCount: 24 },
      "3D-modeling.html": { id: "3d-modeling", name: "3D-моделювання для дітей", basePackagePrice: 4999, lessonCount: 24 }
    }
  };

  let config = DEFAULT_CONFIG;
  let currentCourse = null;
  let proposal = null;

  const pathName = window.location.pathname.split("/").pop() || "index.html";
  const formatMoney = (value) =>
    new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 0 }).format(Math.round(value)) + " грн";

  function mergeConfig(saved, fallback) {
    if (!saved || typeof saved !== "object") return fallback;
    return {
      categories: Array.isArray(saved.categories) && saved.categories.length ? saved.categories : fallback.categories,
      courses: saved.courses && typeof saved.courses === "object" ? { ...fallback.courses, ...saved.courses } : fallback.courses
    };
  }

  function getStoredCategoryId() {
    try {
      return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}").categoryId || "standard";
    } catch (_) {
      return "standard";
    }
  }

  function saveStoredCategory(categoryId) {
    const stored = { categoryId };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  }

  function buildMarkup(isPricingWidget) {
    const title = isPricingWidget ? "Програма підтримки ItEnAi School" : "ItEnAi Support";
    const description = isPricingWidget
      ? "Якщо ваша родина має право на пільгу, оберіть свою категорію й дізнайтеся вартість пакета занять зі знижкою."
      : currentCourse.name;
    return `
      <section class="social-discount" data-social-discount aria-labelledby="social-discount-title">
        <button class="social-discount__toggle" type="button" aria-expanded="false" aria-controls="social-discount-panel">
          <span class="social-discount__brand"><span class="social-discount__flag" aria-hidden="true">🇺🇦</span><span><strong id="social-discount-title">${title}</strong><small>${description}</small></span></span>
          <span class="social-discount__toggle-action">
            ${isPricingWidget ? '<span class="social-discount__cta-open">Дізнатися свою знижку</span><span class="social-discount__cta-close">Згорнути фільтр</span>' : ""}
            <span class="social-discount__chevron" aria-hidden="true">⌄</span>
          </span>
        </button>
        <div class="social-discount__panel" id="social-discount-panel" hidden>
          ${isPricingWidget ? "" : '<p class="social-discount__intro">Маєте право на пільгову знижку? Дізнайтеся свою персональну вартість навчання.</p>'}
          <label class="social-discount__label" for="social-discount-category">Оберіть свою пільгову категорію</label>
          <select class="social-discount__select" id="social-discount-category">
            ${config.categories.map((category) => `<option value="${category.id}">${category.name} — ${category.percent}%</option>`).join("")}
          </select>
          <button class="social-discount__reset" type="button">Скинути вибір</button>
          <div class="social-discount__results" aria-live="polite">
            <div class="social-discount__metrics">
              <div><span>Стандартна ціна заняття в пакеті</span><strong data-standard-lesson></strong></div>
              <div><span>Пільгова ціна заняття в пакеті</span><strong class="social-discount__highlight" data-discount-lesson></strong></div>
              <div><span>Соціальна знижка</span><strong class="social-discount__saving" data-discount-percent></strong></div>
              <div><span>Стандартна ціна пакета</span><strong data-standard-package></strong></div>
              <div><span>Пільговий пакет</span><strong class="social-discount__highlight" data-discount-package></strong></div>
              <div><span>Економія</span><strong class="social-discount__saving" data-saving></strong></div>
              <div><span>Кількість занять у пакеті</span><strong data-lesson-count></strong></div>
            </div>
          </div>
          <div class="social-discount__actions">
            <button class="social-discount__primary" type="button" data-save-proposal>Зберегти за собою персональну пропозицію</button>
            <button class="social-discount__secondary" type="button" data-enroll>Записатися на курс</button>
          </div>
          <p class="social-discount__note">Без передоплати та фінансових зобов’язань. Пільгова вартість діє після підтвердження відповідного статусу.</p>
        </div>
      </section>`;
  }

  function calculate(categoryId) {
    const category = config.categories.find((item) => item.id === categoryId) || config.categories[0];
    if (currentCourse.lessonCount < 24) return null;
    const standardPackage = Number(currentCourse.basePackagePrice);
    const promotionalPackage = Number(currentCourse.promotionalPackagePrice || standardPackage);
    const discountPackage = Math.round(standardPackage * (1 - category.percent / 100));
    const finalPackage = Math.min(promotionalPackage, discountPackage);
    const actualPercent = standardPackage ? Math.round((1 - finalPackage / standardPackage) * 100) : 0;
    return {
      courseId: currentCourse.id,
      courseName: currentCourse.name,
      lessonCount: currentCourse.lessonCount,
      categoryId: category.id,
      categoryName: category.name,
      discountPercent: actualPercent,
      standardPackage,
      standardLesson: standardPackage / currentCourse.lessonCount,
      personalPackage: finalPackage,
      personalLesson: finalPackage / currentCourse.lessonCount,
      saving: standardPackage - finalPackage,
      confirmationStatus: "needs_verification"
    };
  }

  function animateValue(element, text) {
    if (!element) return;
    element.animate ? element.animate([{ opacity: 0.35, transform: "translateY(3px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 180 }) : null;
    element.textContent = text;
  }

  function updateResults(categoryId) {
    const root = document.querySelector("[data-social-discount]");
    if (!root) return;
    const result = calculate(categoryId);
    if (!result) {
      root.querySelector("[data-discount-package]").textContent = "Пакет менше 24 уроків";
      return;
    }
    proposal = result;
    animateValue(root.querySelector("[data-standard-lesson]"), formatMoney(result.standardLesson));
    animateValue(root.querySelector("[data-discount-lesson]"), formatMoney(result.personalLesson));
    animateValue(root.querySelector("[data-discount-percent]"), result.discountPercent + "%");
    animateValue(root.querySelector("[data-standard-package]"), formatMoney(result.standardPackage));
    animateValue(root.querySelector("[data-discount-package]"), formatMoney(result.personalPackage));
    animateValue(root.querySelector("[data-saving]"), formatMoney(result.saving));
    animateValue(root.querySelector("[data-lesson-count]"), String(result.lessonCount));
  }

  function openExistingApplication() {
    const modal = document.querySelector("[data-modal]");
    if (modal) modal.classList.remove("is-hidden");
    const form = document.querySelector("#contactForm");
    if (form && proposal) {
      const fields = {
        course_id: proposal.courseId,
        course_name: proposal.courseName,
        lesson_count: proposal.lessonCount,
        social_category: proposal.categoryName,
        discount_percent: proposal.discountPercent,
        standard_price: proposal.standardPackage,
        personal_price: proposal.personalPackage,
        saving: proposal.saving,
        confirmation_status: proposal.confirmationStatus
      };
      Object.entries(fields).forEach(([name, value]) => {
        let input = form.querySelector('[name="' + name + '"]');
        if (!input) {
          input = document.createElement("input");
          input.type = "hidden";
          input.name = name;
          form.appendChild(input);
        }
        input.value = value;
      });
      const text = form.querySelector('[name="user_text"], textarea');
      if (text && !text.value) {
        text.value = `${proposal.courseName}. Пакет: ${proposal.lessonCount} занять. Пільгова категорія: ${proposal.categoryName}. Знижка: ${proposal.discountPercent}%. Персональна вартість: ${formatMoney(proposal.personalPackage)}. Економія: ${formatMoney(proposal.saving)}.`;
      }
    } else {
      document.querySelector("[data-social-discount]")?.scrollIntoView({ behavior: "smooth" });
    }
  }

  function saveProposal() {
    if (!proposal) updateResults(document.querySelector("#social-discount-category")?.value || "standard");
    if (!proposal) return;
    sessionStorage.setItem(CONFIG_KEY, JSON.stringify(proposal));
    const button = document.querySelector("[data-save-proposal]");
    if (button) {
      button.textContent = "Пропозицію збережено";
      button.disabled = true;
    }
    openExistingApplication();
  }

  function mount() {
    currentCourse = config.courses[pathName];
    if (!currentCourse) return;
    const existing = document.querySelector("[data-social-discount]");
    if (existing) return;
    const target = document.querySelector("[data-social-discount-host]");
    const host = target || document.createElement("div");
    host.classList.add("social-discount-host");
    host.innerHTML = buildMarkup(Boolean(target));
    if (!target) {
      const pricing = document.querySelector("[data-course-pricing], #pricing, .pricing");
      const main = document.querySelector("main");
      const form = document.querySelector("#form, [data-modal]");
      const footer = document.querySelector("footer");
      if (pricing) pricing.before(host);
      else if (form) form.before(host);
      else if (main) main.appendChild(host);
      else if (footer) footer.before(host);
      else document.body.appendChild(host);
    }

    const root = host.querySelector("[data-social-discount]");
    const toggle = root.querySelector(".social-discount__toggle");
    const panel = root.querySelector(".social-discount__panel");
    const select = root.querySelector("#social-discount-category");
    const reset = root.querySelector(".social-discount__reset");
    const savedCategoryId = getStoredCategoryId();
    if (config.categories.some((item) => item.id === savedCategoryId)) select.value = savedCategoryId;

    toggle.addEventListener("click", () => {
      const isOpen = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!isOpen));
      if (isOpen) {
        panel.classList.remove("is-open");
        window.setTimeout(() => {
          if (toggle.getAttribute("aria-expanded") === "false") panel.hidden = true;
        }, 220);
      } else {
        panel.hidden = false;
        requestAnimationFrame(() => {
          if (toggle.getAttribute("aria-expanded") === "true") panel.classList.add("is-open");
        });
      }
    });

    select.addEventListener("change", () => {
      saveStoredCategory(select.value);
      updateResults(select.value);
      const button = root.querySelector("[data-save-proposal]");
      if (button) { button.textContent = "Зберегти за собою персональну пропозицію"; button.disabled = false; }
    });
    reset.addEventListener("click", () => {
      select.value = "standard";
      saveStoredCategory("standard");
      updateResults("standard");
    });
    root.querySelector("[data-save-proposal]").addEventListener("click", saveProposal);
    root.querySelector("[data-enroll]").addEventListener("click", openExistingApplication);
    updateResults(select.value);
  }

  function loadConfig() {
    let localOverride = null;
    try { localOverride = JSON.parse(localStorage.getItem(CONFIG_KEY) || "null"); } catch (_) {}
    if (localOverride) config = mergeConfig(localOverride, DEFAULT_CONFIG);

    fetch(API_URL, { headers: { Accept: "application/json" } })
      .then((response) => response.ok ? response.json() : null)
      .then((serverConfig) => {
        if (serverConfig) {
          config = mergeConfig(serverConfig, config);
          mount();
        } else if (!document.querySelector("[data-social-discount]")) {
          mount();
        }
      })
      .catch(() => mount());
  }

  window.SocialDiscountSelector = {
    getProposal: () => proposal,
    getConfig: () => config,
    reset: () => {
      saveStoredCategory("standard");
      const select = document.querySelector("#social-discount-category");
      if (select) select.value = "standard";
      updateResults("standard");
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadConfig);
  } else {
    loadConfig();
  }
})();
