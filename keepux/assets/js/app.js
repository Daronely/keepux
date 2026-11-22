/* ═══════════════════════════════════════════════════════════════
   Keepux — app engine (vanilla JS, no build step)
   i18n fa/en + RTL · dark/light · SPA views · REST client
   ═══════════════════════════════════════════════════════════════ */
"use strict";

/* ---------- state ---------- */
const S = {
  user: window.KBOOT?.user || null,
  csrf: window.KBOOT?.csrf || "",
  lang: window.KBOOT?.lang || "fa",
  view: "dashboard",
  viewArg: null,            // e.g. {id} for detail views
  data: { summary: null, assets: [], subs: [], reminders: [], notifs: [], docs: [] },
  unread: 0,
  cache: {},                // per-id detail cache
  filters: { assets: "all", subs: "all", docs: "all" },
  query: { assets: "", subs: "", docs: "" },
};

const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

/* ---------- i18n ---------- */
const I18N = {
  fa: {
    appName: "کیپوکس", appTag: "نگه‌دارِ چیزهای مهم",
    overview: "نمای کلی", assets: "دارایی‌های من", subs: "اشتراک‌ها", reminders: "یادآورها",
    documents: "اسناد", insights: "تحلیل‌ها", settings: "تنظیمات",
    addNew: "افزودن", addAsset: "افزودن دارایی", addSub: "افزودن اشتراک", addReminder: "افزودن یادآور", uploadDoc: "بارگذاری سند",
    login: "ورود", signup: "ساخت حساب", logout: "خروج", email: "ایمیل", password: "رمز عبور", name: "نام",
    loginTitle: "خوش آمدی", loginSub: "به حساب جارویکس وارد شو — یک حساب، همه‌ی خدمات",
    noAccount: "حساب نداری؟", haveAccount: "حساب داری؟",
    loginTo: "ورود به کیپوکس", signupTo: "ساخت حساب جارویکس",
    welcome: "سلام", welcomeSub: "این‌جا همه‌چیزِ مهمِ خودت را نگه می‌داری — دارایی‌ها، گارانتی‌ها، اشتراک‌ها و یادآورها.",
    totalAssets: "دارایی ثبت‌شده", activeSubs: "اشتراک فعال", monthlyCost: "هزینه ماهانه تکرارشونده",
    yearlyCost: "برآورد سالانه", activeWarranties: "گارانتی فعال", upcomingRenewals: "تمدیدهای نزدیک",
    upcomingExpiries: "انقضای گارانتی نزدیک", recentActivity: "فعالیت‌های اخیر", notifications: "اعلان‌ها",
    viewAll: "دیدن همه", markAllRead: "خواندن همه", noNotifs: "اعلان جدیدی نیست ✓",
    warrantyTracker: "وضعیت گارانتی", active: "فعال", expiring: "در حال اتمام", expired: "منقضی", noWarranty: "بدون گارانتی",
    repairs: "تاریخچه تعمیرات", addRepair: "ثبت تعمیر", repairDate: "تاریخ تعمیر", problem: "شرح مشکل",
    technician: "تعمیرکار / مرکز", cost: "هزینه", parts: "قطعات تعویض‌شده", repairNotes: "یادداشت",
    timeline: "خط زمانی مالکیت", purchase: "خرید", purchaseDate: "تاریخ خرید", purchasePrice: "قیمت خرید",
    currency: "ارز", seller: "فروشنده", brand: "برند", model: "مدل", serial: "شماره سریال", category: "دسته",
    description: "توضیحات", notes: "یادداشت‌ها", save: "ذخیره", cancel: "انصراف", edit: "ویرایش", del: "حذف",
    search: "جستجو…", all: "همه", back: "بازگشت", loading: "در حال بارگذاری…",
    assetDetails: "جزئیات دارایی", docVault: "گاوصندوق اسناد", uploadHere: "بارگذاری سند برای این دارایی",
    subDetails: "جزئیات اشتراک", billingCycle: "دوره پرداخت", startDate: "تاریخ شروع", nextBilling: "پرداخت بعدی",
    paymentMethod: "روش پرداخت", status: "وضعیت", website: "وب‌سایت", cancelUrl: "لینک لغو اشتراک",
    cancelNotes: "راهنمای لغو", lastUsed: "آخرین استفاده", paymentHistory: "تاریخچه پرداخت‌ها",
    priceHistory: "تاریخچه قیمت", markPaid: "ثبت پرداخت شد", actualPaid: "پرداخت واقعی", estMonthly: "معادل ماهانه (برآورد)",
    tco: "هزینه واقعی مالکیت", tcoDesc: "قیمت خرید + مجموع تعمیرات ثبت‌شده",
    myAssets: "دارایی‌های من", newAsset: "دارایی جدید", noAssets: "هنوز دارایی‌ای ثبت نکرده‌ای",
    noAssetsSub: "اولین وسیله‌ات را ثبت کن تا گارانتی و مدارکش همیشه دم‌دست باشد.",
    noSubs: "هنوز اشتراکی ثبت نکرده‌ای", noSubsSub: "اشتراک‌هایت را اضافه کن تا هیچ پرداخت پنهانی جا نماند.",
    noReminders: "یادآوری فعالی نیست", noRemindersSub: "یادآورهای خودت را بساز یا از دارایی‌ها و اشتراک‌ها بسپار به ما.",
    noDocs: "گاوصندوق اسناد خالی است", noDocsSub: "فاکتورها، کارت گارانتی و مدارک مهم را این‌جا امن نگه دار.",
    daysLeft: "روز مانده", today: "امروز", overdue: "گذشته",
    custom: "دلخواه", daily: "روزانه", weekly: "هفتگی", monthly: "ماهانه", quarterly: "سه‌ماهه", yearly: "سالانه",
    assetValue: "ارزش کل دارایی‌ها", repairTotal: "مجموع هزینه تعمیرات", spendByCat: "هزینه ماهانه بر اساس دسته",
    warrantyOverview: "نمای کلی گارانتی‌ها", upcomingCommitments: "تعهدات مالی پیش‌رو",
    trueCostTitle: "هزینه واقعی مالکیت (TCO)", trueCostDesc: "قیمت خرید به‌علاوه هزینه‌های تعمیر و نگه‌داری ثبت‌شده هر دارایی — عددی که ارزش واقعی هر وسیله را نشان می‌دهد.",
    actualVsEst: "پرداخت واقعی در برابر برآورد ماهانه",
    actualVsEstDesc: "پرداخت‌های ثبت‌شده در تاریخچه، واقعی هستند. هزینه ماهانه و سالانه صرفاً برآورد معادل برای مقایسه است و دو ارز مختلف هرگز با هم جمع نمی‌شوند.",
    perMonth: "در ماه", perYear: "در سال", multiCurrency: "چند ارز",
    theme: "پوسته", dark: "تیره", light: "روشن", language: "زبان", timezone: "منطقه زمانی",
    changePass: "تغییر رمز عبور", currentPass: "رمز فعلی", newPass: "رمز جدید", passChanged: "رمز عبور تغییر کرد ✓",
    saved: "ذخیره شد ✓", deleted: "حذف شد", error: "خطا", tryAgain: "دوباره تلاش کن",
    confirmDelete: "مطمئنی؟ این عمل قابل بازگشت نیست.",
    ecosystem: "حساب جارویکس", ecosystemDesc: "با همین یک حساب، هم در کیپوکس همه‌چیزِ مهمت را نگه می‌داری و هم رزومه‌ات را در رساکس می‌سازی و منتشر می‌کنی.",
    openResux: "رفتن به رساکس", openJarvix: "صفحه اصلی جارویکس",
    docTypes: { receipt: "فاکتور خرید", warranty: "کارت گارانتی", manual: "دستورالعمل", serial_photo: "عکس شماره سریال", invoice: "صورت‌حساب تعمیر", other: "سایر" },
    cats: { laptop: "لپ‌تاپ و کامپیوتر", phone: "گوشی موبایل", tablet: "تبلت", electronics: "لوازم الکترونیکی", appliance: "لوازم خانگی", camera: "دوربین و لوازم", vehicle: "وسیله نقلیه", furniture: "مبلمان", equipment: "تجهیزات شخصی/حرفه‌ای", other: "سایر" },
    subCats: { streaming: "پخش فیلم/موسیقی", music: "موسیقی", ai: "هوش مصنوعی", vpn: "وی‌پی‌ان", hosting: "هاست", domain: "دامنه", cloud: "فضای ابری", software: "نرم‌افزار", internet: "اینترنت", gym: "باشگاه", insurance: "بیمه", other: "سایر" },
    acts: { signup: "ثبت‌نام", login: "ورود", logout: "خروج", create: "ایجاد", update: "ویرایش", delete: "حذف", upload: "بارگذاری", pay: "پرداخت", repair_add: "ثبت تعمیر", repair_delete: "حذف تعمیر", settings_update: "به‌روزرسانی تنظیمات", password_change: "تغییر رمز" },
    ent: { asset: "دارایی", subscription: "اشتراک", reminder: "یادآور", document: "سند", user: "حساب", repair: "تعمیر" },
    warrantyEnds: "گارانتی تمام می‌شود", renewsOn: "تمدید می‌شود", docExpires: "سند منقضی می‌شود",
    noUpcoming: "چیزی در ۶۰ روز آینده نیست ✓", uploadsPrivate: "اسناد به‌صورت خصوصی ذخیره می‌شوند و فقط با حساب خودت قابل دسترسی‌اند.",
    file: "فایل", docTitle: "عنوان سند", docType: "نوع سند", linkAsset: "اتصال به دارایی", linkSub: "اتصال به اشتراک", expires: "تاریخ انقضا", optional: "اختیاری",
    preview: "پیش‌نمایش", download: "دانلود", uploadedAt: "بارگذاری‌شده",
    reminderTitle: "عنوان یادآور", eventDate: "تاریخ رویداد", kind: "نوع", kinds: { warranty: "گارانتی", renewal: "تمدید اشتراک", repair: "بازبینی تعمیر", custom: "شخصی", document: "انقضای سند" },
    notifyDays: "اعلان در", daysBefore: "روز قبل",
    priceChange: "تغییر قیمت", from: "از", to: "به",
    securityNote: "امنیت: رمزها با password_hash هش می‌شوند، کوئری‌ها prepared هستند، آپلودها private و همه‌ی داده‌ها فقط مال خودت.",
  },
  en: {
    appName: "Keepux", appTag: "keep what matters",
    overview: "Overview", assets: "My Assets", subs: "Subscriptions", reminders: "Reminders",
    documents: "Documents", insights: "Insights", settings: "Settings",
    addNew: "Add New", addAsset: "Add Asset", addSub: "Add Subscription", addReminder: "Add Reminder", uploadDoc: "Upload Document",
    login: "Log in", signup: "Sign up", logout: "Log out", email: "Email", password: "Password", name: "Name",
    loginTitle: "Welcome back", loginSub: "Sign in with your Jarvix Account — one account, all services",
    noAccount: "No account yet?", haveAccount: "Already have an account?",
    loginTo: "Log in to Keepux", signupTo: "Create a Jarvix Account",
    welcome: "Hello", welcomeSub: "Keep everything that matters here — assets, warranties, subscriptions and reminders.",
    totalAssets: "registered assets", activeSubs: "active subscriptions", monthlyCost: "monthly recurring",
    yearlyCost: "estimated yearly", activeWarranties: "active warranties", upcomingRenewals: "upcoming renewals",
    upcomingExpiries: "warranty expirations", recentActivity: "recent activity", notifications: "notifications",
    viewAll: "view all", markAllRead: "mark all read", noNotifs: "No new notifications ✓",
    warrantyTracker: "warranty tracker", active: "active", expiring: "expiring", expired: "expired", noWarranty: "no warranty",
    repairs: "repair history", addRepair: "log repair", repairDate: "repair date", problem: "problem description",
    technician: "technician / shop", cost: "cost", parts: "replaced parts", repairNotes: "notes",
    timeline: "ownership timeline", purchase: "purchased", purchaseDate: "purchase date", purchasePrice: "purchase price",
    currency: "currency", seller: "seller", brand: "brand", model: "model", serial: "serial number", category: "category",
    description: "description", notes: "notes", save: "save", cancel: "cancel", edit: "edit", del: "delete",
    search: "search…", all: "all", back: "back", loading: "loading…",
    assetDetails: "asset details", docVault: "document vault", uploadHere: "attach a document",
    subDetails: "subscription details", billingCycle: "billing cycle", startDate: "start date", nextBilling: "next billing",
    paymentMethod: "payment method", status: "status", website: "website", cancelUrl: "cancellation URL",
    cancelNotes: "cancellation notes", lastUsed: "last used", paymentHistory: "payment history",
    priceHistory: "price history", markPaid: "mark as paid", actualPaid: "actual paid", estMonthly: "monthly equivalent (est.)",
    tco: "true cost of ownership", tcoDesc: "purchase price + recorded repair costs",
    myAssets: "my assets", newAsset: "new asset", noAssets: "no assets yet",
    noAssetsSub: "register your first item to always have its warranty and documents at hand.",
    noSubs: "no subscriptions yet", noSubsSub: "add your subscriptions so no hidden payment slips away.",
    noReminders: "no active reminders", noRemindersSub: "create your own reminders or let assets and subscriptions schedule them.",
    noDocs: "vault is empty", noDocsSub: "keep receipts, warranty cards and important files here, private and safe.",
    daysLeft: "days left", today: "today", overdue: "overdue",
    custom: "custom", daily: "daily", weekly: "weekly", monthly: "monthly", quarterly: "quarterly", yearly: "yearly",
    assetValue: "total asset value", repairTotal: "total repair spend", spendByCat: "monthly spend by category",
    warrantyOverview: "warranty overview", upcomingCommitments: "upcoming commitments",
    trueCostTitle: "True Cost of Ownership",
    trueCostDesc: "purchase price plus recorded maintenance and repair costs per asset — the number that shows what each item really costs.",
    actualVsEst: "actual payments vs monthly equivalent",
    actualVsEstDesc: "Payments recorded in history are actual. Monthly and yearly figures are equivalent estimates for comparison; different currencies are never added together.",
    perMonth: "per month", perYear: "per year", multiCurrency: "multi-currency",
    theme: "theme", dark: "dark", light: "light", language: "language", timezone: "timezone",
    changePass: "change password", currentPass: "current password", newPass: "new password", passChanged: "password changed ✓",
    saved: "saved ✓", deleted: "deleted", error: "error", tryAgain: "try again",
    confirmDelete: "are you sure? this cannot be undone.",
    ecosystem: "Jarvix Account", ecosystemDesc: "With this single account you keep everything important in Keepux and build & publish your resume in Resux.",
    openResux: "open Resux", openJarvix: "Jarvixxx home",
    docTypes: { receipt: "receipt", warranty: "warranty card", manual: "manual", serial_photo: "serial photo", invoice: "repair invoice", other: "other" },
    cats: { laptop: "laptop / computer", phone: "smartphone", tablet: "tablet", electronics: "electronics", appliance: "home appliance", camera: "camera & gear", vehicle: "vehicle", furniture: "furniture", equipment: "equipment", other: "other" },
    subCats: { streaming: "streaming", music: "music", ai: "AI", vpn: "VPN", hosting: "hosting", domain: "domain", cloud: "cloud storage", software: "software license", internet: "internet", gym: "gym", insurance: "insurance", other: "other" },
    acts: { signup: "sign up", login: "log in", logout: "log out", create: "created", update: "updated", delete: "deleted", upload: "uploaded", pay: "paid", repair_add: "repair logged", repair_delete: "repair deleted", settings_update: "settings updated", password_change: "password changed" },
    ent: { asset: "asset", subscription: "subscription", reminder: "reminder", document: "document", user: "account", repair: "repair" },
    warrantyEnds: "warranty ends", renewsOn: "renews", docExpires: "document expires",
    noUpcoming: "nothing in the next 60 days ✓", uploadsPrivate: "documents are stored privately and only accessible to your account.",
    file: "file", docTitle: "document title", docType: "document type", linkAsset: "link to asset", linkSub: "link to subscription", expires: "expires on", optional: "optional",
    preview: "preview", download: "download", uploadedAt: "uploaded",
    reminderTitle: "reminder title", eventDate: "event date", kind: "kind", kinds: { warranty: "warranty", renewal: "renewal", repair: "repair check", custom: "custom", document: "document expiry" },
    notifyDays: "notify", daysBefore: "days before",
    priceChange: "price change", from: "from", to: "to",
    securityNote: "Security: passwords hashed with password_hash, prepared statements everywhere, private uploads, and every record belongs only to you.",
  },
};
const t = (k) => (I18N[S.lang] && I18N[S.lang][k]) ?? I18N.fa[k] ?? k;

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtMoney = (v, cur) => {
  const n = Number(v) || 0;
  return n.toLocaleString(S.lang === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: n % 1 ? 2 : 0 }) + " " + (cur || "");
};
const moneyMap = (obj) => obj && Object.keys(obj).length
  ? Object.entries(obj).map(([c, v]) => fmtMoney(v, c)).join(" + ") : "—";
const fmtDate = (d) => {
  if (!d) return "—";
  try { return new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString(S.lang === "fa" ? "fa-IR" : "en-US", { year: "numeric", month: "short", day: "numeric" }); }
  catch (e) { return d; }
};
const daysLeft = (d) => {
  if (!d) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const target = new Date(d + "T00:00:00");
  return Math.round((target - today) / 86400000);
};
const relTime = (iso) => {
  if (!iso) return "";
  const s = (Date.now() - new Date(iso.replace(" ", "T") + "Z").getTime()) / 1000;
  if (s < 60) return S.lang === "fa" ? "همین حالا" : "just now";
  if (s < 3600) return Math.floor(s / 60) + (S.lang === "fa" ? " دقیقه پیش" : "m ago");
  if (s < 86400) return Math.floor(s / 3600) + (S.lang === "fa" ? " ساعت پیش" : "h ago");
  return Math.floor(s / 86400) + (S.lang === "fa" ? " روز پیش" : "d ago");
};

const CAT_ICONS = { laptop: "💻", phone: "📱", tablet: "📲", electronics: "🔌", appliance: "🧺", camera: "📷", vehicle: "🚗", furniture: "🛋️", equipment: "🎛️", other: "📦" };
const SUB_ICONS = { streaming: "🎬", music: "🎵", ai: "🤖", vpn: "🔒", hosting: "🖥️", domain: "🌐", cloud: "☁️", software: "💿", internet: "📡", gym: "🏋️", insurance: "🛡️", other: "🔁" };
const CUR = ["USD", "EUR", "IRR", "GBP", "TRY", "AED", "CAD", "AUD"];

/* ---------- API client ---------- */
async function api(endpoint, body, isForm) {
  const opt = {
    method: "POST",
    credentials: "same-origin",
    headers: { "X-CSRF-Token": S.csrf },
  };
  if (isForm) { opt.body = body; }
  else {
    opt.headers["Content-Type"] = "application/json";
    opt.body = JSON.stringify(body || {});
  }
  const r = await fetch("api/" + endpoint, opt);
  let j = null;
  try { j = await r.json(); } catch (e) { throw new Error("bad response"); }
  if (r.status === 401 && S.user) { S.user = null; render(); throw new Error("session expired"); }
  if (!j.ok) throw new Error(j.error || "error");
  return j;
}
async function tryApi(endpoint, body, isForm) {
  try { return await api(endpoint, body, isForm); }
  catch (e) { toast(e.message, "err"); throw e; }
}

/* ---------- toasts ---------- */
function toast(msg, kind) {
  const el = document.createElement("div");
  el.className = "toast " + (kind || "ok");
  el.innerHTML = `<span>${esc(msg)}</span><button class="t-close" aria-label="close">✕</button>`;
  el.querySelector(".t-close").onclick = () => el.remove();
  $("#toasts").appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

/* ---------- language / theme ---------- */
function applyLang(lang) {
  S.lang = lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  document.cookie = `jx3_lang=${lang}; path=/; domain=.jx3.ir; max-age=31536000; samesite=lax`;
  render();
}
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  if (S.user) api("auth.php", { action: "update", theme }).catch(() => {});
}

/* ---------- routing ---------- */
function go(view, arg) {
  S.view = view; S.viewArg = arg || null;
  history.replaceState(null, "", "#" + view + (arg ? "/" + arg.id : ""));
  render();
  const c = $("#content"); if (c) c.scrollIntoView({ block: "start" });
}
function routeFromHash() {
  const h = (location.hash || "").replace(/^#/, "").split("/");
  const views = ["dashboard", "assets", "asset", "subs", "sub", "reminders", "docs", "insights", "settings"];
  if (views.includes(h[0])) { S.view = h[0]; S.viewArg = h[1] ? { id: parseInt(h[1], 10) } : null; }
}

/* ═══════════════ RENDER ROOT ═══════════════ */
function render() {
  const root = $("#root");
  if (!S.user) { root.innerHTML = authScreen(); bindAuth(); return; }
  root.innerHTML = `
  <div class="app">
    <aside class="sidebar" id="sidebar">
      <div class="brand">
        <span class="logo">${LOGO}</span>
        <div><b>${t("appName")}</b><small>${t("appTag")}</small></div>
      </div>
      <div class="nav-section">${S.lang === "fa" ? "منو" : "menu"}</div>
      <button class="nav-item ${S.view === "dashboard" ? "active" : ""}" data-go="dashboard">${ICONS.overview}<span>${t("overview")}</span></button>
      <button class="nav-item ${["assets", "asset"].includes(S.view) ? "active" : ""}" data-go="assets">${ICONS.box}<span>${t("assets")}</span></button>
      <button class="nav-item ${["subs", "sub"].includes(S.view) ? "active" : ""}" data-go="subs">${ICONS.sub}<span>${t("subs")}</span></button>
      <button class="nav-item ${S.view === "reminders" ? "active" : ""}" data-go="reminders">${ICONS.bell}<span>${t("reminders")}</span><span class="n-badge" id="navRemBadge" style="display:none"></span></button>
      <button class="nav-item ${S.view === "docs" ? "active" : ""}" data-go="docs">${ICONS.folder}<span>${t("documents")}</span></button>
      <button class="nav-item ${S.view === "insights" ? "active" : ""}" data-go="insights">${ICONS.chart}<span>${t("insights")}</span></button>
      <div class="nav-section">${t("settings")}</div>
      <button class="nav-item ${S.view === "settings" ? "active" : ""}" data-go="settings">${ICONS.gear}<span>${t("settings")}</span></button>
      <div class="side-foot">
        <div class="user-chip">
          <span class="avatar">${esc((S.user.name || "?")[0].toUpperCase())}</span>
          <div><b>${esc(S.user.name)}</b><span>${esc(S.user.email)}</span></div>
        </div>
        <button class="nav-item" id="logoutBtn">${ICONS.out}<span>${t("logout")}</span></button>
      </div>
    </aside>

    <div class="main">
      <header class="topbar">
        <button class="icon-btn burger" id="burger" aria-label="menu">${ICONS.menu}</button>
        <div><h2 id="pageTitle"></h2><div class="crumb" id="pageCrumb">keepux.jx3.ir</div></div>
        <div class="top-actions">
          <button class="icon-btn" id="langBtn" title="FA / EN" style="width:auto;padding:0 12px;font-weight:700;font-size:.78rem">${S.lang === "fa" ? "EN" : "فا"}</button>
          <button class="icon-btn" id="themeBtn" title="theme">${document.documentElement.dataset.theme === "dark" ? ICONS.sun : ICONS.moon}</button>
          <button class="icon-btn" id="notifBtn" title="${t("notifications")}">${ICONS.bell}<span class="dot" id="notifDot" style="display:${S.unread ? "" : "none"}"></span></button>
        </div>
      </header>
      <main class="content" id="content"></main>
    </div>
  </div>

  <div class="fab-wrap" id="fabWrap">
    <div class="fab-menu">
      <button class="fab-item" data-add="asset"><span class="fi">💻</span>${t("addAsset")}</button>
      <button class="fab-item" data-add="sub"><span class="fi">🔁</span>${t("addSub")}</button>
      <button class="fab-item" data-add="reminder"><span class="fi">⏰</span>${t("addReminder")}</button>
      <button class="fab-item" data-add="doc"><span class="fi">📎</span>${t("uploadDoc")}</button>
    </div>
    <button class="fab" id="fabBtn" aria-label="${t("addNew")}">${ICONS.plus}</button>
  </div>`;

  $$(".nav-item[data-go]").forEach(b => b.onclick = () => { go(b.dataset.go); closeDrawer(); });
  $("#logoutBtn").onclick = async () => {
    try { await api("auth.php", { action: "logout" }); } catch (e) {}
    S.user = null; S.data = { summary: null, assets: [], subs: [], reminders: [], notifs: [], docs: [] };
    render();
  };
  $("#langBtn").onclick = () => applyLang(S.lang === "fa" ? "en" : "fa");
  $("#themeBtn").onclick = () => applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  $("#notifBtn").onclick = toggleNotifPanel;
  $("#burger").onclick = () => $("#sidebar").classList.toggle("open");
  const fw = $("#fabWrap");
  $("#fabBtn").onclick = () => fw.classList.toggle("open");
  document.addEventListener("click", (e) => {
    if (!fw.contains(e.target)) fw.classList.remove("open");
  }, { once: false });
  $$(".fab-item").forEach(b => b.onclick = () => { fw.classList.remove("open"); openModal(b.dataset.add); });

  renderView();
  refreshNotifBadge();
}

function closeDrawer() { const s = $("#sidebar"); if (s) s.classList.remove("open"); }

/* ---------- notifications panel ---------- */
async function refreshNotifBadge() {
  try {
    const j = await api("reminders.php", { action: "notifs" });
    S.unread = j.unread;
    S.data.notifs = j.notifications;
    const dot = $("#notifDot"); if (dot) dot.style.display = S.unread ? "" : "none";
    const badge = $("#navRemBadge");
    if (badge) { badge.style.display = S.unread ? "" : "none"; badge.textContent = S.unread > 99 ? "99+" : S.unread; }
  } catch (e) { /* silent */ }
}

function toggleNotifPanel() {
  const existing = $("#notifPanel");
  if (existing) { existing.remove(); return; }
  const panel = document.createElement("div");
  panel.className = "notif-panel"; panel.id = "notifPanel";
  const items = S.data.notifs || [];
  panel.innerHTML = `
    <div class="np-head"><b>${t("notifications")}</b><button class="btn btn-ghost btn-sm" id="markAllRead">${t("markAllRead")}</button></div>
    ${items.length === 0 ? `<div style="padding:26px;text-align:center;color:var(--ink-3)">${t("noNotifs")}</div>` : ""}
    ${items.map(n => `
      <div class="np-item ${n.is_read == 0 ? "unread" : ""}" data-nid="${n.id}">
        <span class="n-ico">${notifIcon(n.kind)}</span>
        <div><b>${esc(notifTitle(n))}</b><p>${esc(n.body || "")} · ${n.event_date ? fmtDate(n.event_date) : relTime(n.created_at)}</p></div>
      </div>`).join("")}`;
  document.body.appendChild(panel);
  $("#markAllRead").onclick = async () => {
    await api("reminders.php", { action: "notif_read_all" }).catch(() => {});
    panel.remove(); refreshNotifBadge();
  };
  $$(".np-item", panel).forEach(el => el.onclick = async () => {
    await api("reminders.php", { action: "notif_read", id: parseInt(el.dataset.nid, 10) }).catch(() => {});
    el.classList.remove("unread"); refreshNotifBadge();
  });
}
function notifIcon(kind) {
  return { warranty: "🛡️", renewal: "🔁", repair: "🔧", custom: "⏰", document: "📎" }[kind] || "🔔";
}
function notifTitle(n) {
  if ((n.title || "").startsWith("warranty_expires: ")) return t("warrantyEnds") + " — " + n.title.slice(19);
  if ((n.title || "").startsWith("renews: ")) return t("renewsOn") + " — " + n.title.slice(8);
  if ((n.title || "").startsWith("doc_expires: ")) return t("docExpires") + " — " + n.title.slice(13);
  return n.title;
}

/* ═══════════════ VIEWS ═══════════════ */
function renderView() {
  const c = $("#content");
  const titles = { dashboard: t("overview"), assets: t("assets"), asset: t("assetDetails"), subs: t("subs"), sub: t("subDetails"), reminders: t("reminders"), docs: t("documents"), insights: t("insights"), settings: t("settings") };
  $("#pageTitle").textContent = titles[S.view] || t("appName");

  switch (S.view) {
    case "dashboard": return viewDashboard(c);
    case "assets": return viewAssets(c);
    case "asset": return viewAssetDetail(c, S.viewArg?.id);
    case "subs": return viewSubs(c);
    case "sub": return viewSubDetail(c, S.viewArg?.id);
    case "reminders": return viewReminders(c);
    case "docs": return viewDocs(c);
    case "insights": return viewInsights(c);
    case "settings": return viewSettings(c);
  }
}

/* ---------- DASHBOARD ---------- */
async function viewDashboard(c) {
  c.innerHTML = `<div class="skeleton" style="height:120px"></div><div class="skeleton" style="height:220px;margin-top:16px"></div>`;
  let s;
  try { s = (await api("dashboard.php", { action: "summary" })).summary; }
  catch (e) { c.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
  S.data.summary = s;

  const upcomingList = (arr, dateKey) => arr.map(x => {
    const dl = daysLeft(x[dateKey]);
    const urgent = dl <= 7;
    return `<div class="item-row" data-open="${x.id}">
      <span class="i-ico">${dateKey === "next_billing" ? "🔁" : "🛡️"}</span>
      <div class="i-main"><b>${esc(x.name)}</b><span>${dateKey === "next_billing" ? t("renewsOn") : t("warrantyEnds")} · ${fmtDate(x[dateKey])}</span></div>
      <div class="i-end"><span class="badge ${urgent ? "b-danger" : "b-warn"}">${dl === 0 ? t("today") : dl + " " + t("daysLeft")}</span></div>
    </div>`;
  }).join("") || `<div style="padding:18px;color:var(--ink-3);text-align:center">${t("noUpcoming")}</div>`;

  c.innerHTML = `
  <div class="page-head">
    <div><h1>${t("welcome")}, ${esc(S.user.name)} 👋</h1><p>${t("welcomeSub")}</p></div>
    <div style="display:flex;gap:10px">
      <button class="btn btn-primary" data-add="asset">${ICONS.plus2}${t("addAsset")}</button>
      <button class="btn btn-ghost" data-add="sub">${t("addSub")}</button>
    </div>
  </div>

  <div class="grid g-stats">
    ${statCard("💻", t("totalAssets"), String(s.asset_count))}
    ${statCard("🔁", t("activeSubs"), String(s.active_subs))}
    ${statCard("📅", t("monthlyCost"), moneyMap(s.monthly_cost), true)}
    ${statCard("🗓️", t("yearlyCost"), moneyMap(s.yearly_cost), true)}
    ${statCard("🛡️", t("activeWarranties"), String(s.warranty.active + s.warranty.expiring), s.warranty.expiring ? `+${s.warranty.expiring} ${t("expiring")}` : "")}
    ${statCard("📁", t("documents"), String((S.data.docs || []).length))}
  </div>

  <div class="grid g-2" style="margin-top:16px">
    <div class="card">
      <div class="sec-title" style="margin-top:0">${dateIcon} ${t("upcomingRenewals")}</div>
      ${upcomingList(s.upcoming_renewals, "next_billing")}
    </div>
    <div class="card">
      <div class="sec-title" style="margin-top:0">🛡️ ${t("upcomingExpiries")}</div>
      ${upcomingList(s.upcoming_warranties, "warranty_end")}
    </div>
  </div>

  <div class="grid g-2" style="margin-top:16px">
    <div class="card">
      <div class="sec-title" style="margin-top:0">🧾 ${t("spendByCat")}</div>
      ${barChart(catSpend(s.spend_by_cat))}
    </div>
    <div class="card">
      <div class="sec-title" style="margin-top:0">🕒 ${t("recentActivity")}</div>
      ${activityList(s.activity)}
    </div>
  </div>`;

  bindOpenRows("subs", "s");
  bindOpenRows("assets", "a");
  bindAddButtons(c);
  refreshNotifBadge();
}
const dateIcon = "📅";
function statCard(ico, label, num, isMoney, trend) {
  return `<div class="card stat-card card-hover">
    <div class="s-ico">${ico}</div>
    <div class="s-num">${num}</div>
    <div class="s-lbl">${label}</div>
    ${trend ? `<div class="s-trend">${esc(trend)}</div>` : ""}
  </div>`;
}
function catSpend(map) {
  const out = [];
  for (const [cat, curs] of Object.entries(map || {})) {
    const label = (I18N[S.lang].subCats[cat] || cat) + " (" + Object.keys(curs).join(",") + ")";
    out.push({ label, val: Math.max(...Object.values(curs)), txt: moneyMap(curs) });
  }
  return out.sort((a, b) => b.val - a.val).slice(0, 6);
}
function barChart(rows) {
  if (!rows.length) return `<div style="padding:20px;color:var(--ink-3);text-align:center">${t("noUpcoming")}</div>`;
  const max = Math.max(...rows.map(r => r.val));
  return `<div class="chart-wrap">${rows.map(r => `
    <div class="bar-row">
      <span class="b-lbl">${esc(r.label)}</span>
      <div class="b-track"><div class="b-fill" style="width:${(r.val / max) * 100}%"></div></div>
      <span class="b-val">${esc(r.txt || fmtMoney(r.val, ""))}</span>
    </div>`).join("")}</div>`;
}
function activityList(rows) {
  if (!rows || !rows.length) return `<div style="padding:20px;color:var(--ink-3);text-align:center">—</div>`;
  return `<div style="display:flex;flex-direction:column;gap:4px">${rows.map(a => `
    <div style="display:flex;gap:10px;align-items:center;padding:8px 4px;border-bottom:1px solid var(--border)">
      <span style="font-size:1.05rem">${actIcon(a.action)}</span>
      <div style="flex:1;min-width:0"><b style="font-size:.85rem">${esc(I18N[S.lang].acts[a.action] || a.action)}</b>
      <span style="font-size:.78rem;color:var(--ink-3)"> ${esc(I18N[S.lang].ent[a.entity] || "")}${a.detail ? " · " + esc(a.detail) : ""}</span></div>
      <span style="font-size:.72rem;color:var(--ink-3);white-space:nowrap">${relTime(a.created_at)}</span>
    </div>`).join("")}</div>`;
}
function actIcon(a) {
  return { create: "✨", update: "✏️", delete: "🗑️", upload: "📎", login: "👋", signup: "🎉", pay: "💳", repair_add: "🔧", password_change: "🔑", settings_update: "⚙️", logout: "🚪", repair_delete: "🗑️" }[a] || "•";
}
function bindOpenRows(listKey, kind) {
  $$(`.item-row[data-open]`).forEach(el => {
    el.onclick = () => go(kind === "s" ? "sub" : "asset", { id: parseInt(el.dataset.open, 10) });
  });
}
function bindAddButtons(scope) {
  $$("[data-add]", scope || document).forEach(b => b.onclick = () => openModal(b.dataset.add));
}

/* ---------- ASSETS LIST ---------- */
async function viewAssets(c) {
  c.innerHTML = `<div class="skeleton" style="height:300px"></div>`;
  let rows;
  try { rows = (await api("assets.php", { action: "list" })).assets; }
  catch (e) { c.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
  S.data.assets = rows;

  const filtered = () => {
    const q = S.query.assets.toLowerCase();
    return rows.filter(a =>
      (S.filters.assets === "all" || a.warranty_status === S.filters.assets) &&
      (!q || (a.name + " " + a.brand + " " + a.model + " " + a.serial_number).toLowerCase().includes(q))
    );
  };

  c.innerHTML = `
  <div class="page-head">
    <div><h1>${t("myAssets")}</h1><p>${rows.length} ${t("totalAssets")}</p></div>
    <button class="btn btn-primary" data-add="asset">${ICONS.plus2}${t("addAsset")}</button>
  </div>
  <div class="list-head">
    <div class="search">${ICONS.search}<input class="inp" id="assetQ" placeholder="${t("search")}" value="${esc(S.query.assets)}"></div>
    <div class="seg" id="assetFilter">
      ${["all", "active", "expiring", "expired", "none"].map(f => `<button data-f="${f}" class="${S.filters.assets === f ? "on" : ""}">${f === "all" ? t("all") : t(f === "none" ? "noWarranty" : f)}</button>`).join("")}
    </div>
  </div>
  <div id="assetList"></div>`;

  const draw = () => {
    const list = filtered();
    $("#assetList").innerHTML = list.length ? list.map(a => `
      <div class="item-row" data-id="${a.id}">
        <span class="i-ico">${CAT_ICONS[a.category] || "📦"}</span>
        <div class="i-main">
          <b>${esc(a.name)}</b>
          <span>${esc([a.brand, a.model].filter(Boolean).join(" · ") || I18N[S.lang].cats[a.category] || "")}</span>
        </div>
        <div class="i-end">
          <span class="i-price">${a.purchase_price != null ? fmtMoney(a.purchase_price, a.currency) : ""}</span>
          <span class="badge ${warrantyBadge(a.warranty_status)}">${t(a.warranty_status === "none" ? "noWarranty" : a.warranty_status)}</span>
          <span class="i-date">${a.warranty_end ? fmtDate(a.warranty_end) : ""}</span>
        </div>
      </div>`).join("")
      : emptyState("📦", t("noAssets"), t("noAssetsSub"), "asset");
    $$("#assetList .item-row").forEach(el => el.onclick = () => go("asset", { id: parseInt(el.dataset.id, 10) }));
    const emptyBtn = $("#assetList .empty .btn"); if (emptyBtn) emptyBtn.onclick = () => openModal("asset");
  };
  draw();

  $("#assetQ").oninput = (e) => { S.query.assets = e.target.value; draw(); };
  $$("#assetFilter button").forEach(b => b.onclick = () => {
    S.filters.assets = b.dataset.f;
    $$("#assetFilter button").forEach(x => x.classList.toggle("on", x === b));
    draw();
  });
  bindAddButtons(c);
}
function warrantyBadge(st) {
  return { active: "b-active", expiring: "b-expiring", expired: "b-cancelled", none: "b-none" }[st] || "b-none";
}
function emptyState(ico, title, sub, addAction) {
  return `<div class="empty"><div class="e-ico">${ico}</div><b>${esc(title)}</b><p>${esc(sub)}</p>
  ${addAction ? `<button class="btn btn-primary" data-add="${addAction}">${t("addNew")}</button>` : ""}</div>`;
}

/* ---------- ASSET DETAIL ---------- */
async function viewAssetDetail(c, id) {
  c.innerHTML = `<button class="btn btn-ghost btn-sm" onclick="history.back()">${S.lang === "fa" ? "→ " : "← "}${t("back")}</button><div class="skeleton" style="height:300px;margin-top:14px"></div>`;
  let a;
  try { a = (await api("assets.php", { action: "get", id })).asset; }
  catch (e) { c.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }

  const repairsTotal = (a.repairs || []).reduce((s, r) => s + (Number(r.cost) || 0), 0);
  const repairSum = (a.repairs || []).length ? fmtMoney(repairsTotal, a.repairs[0].currency) : "—";

  c.innerHTML = `
  <button class="btn btn-ghost btn-sm" id="backBtn">${S.lang === "fa" ? "→ " : "← "}${t("back")}</button>
  <div class="card" style="margin-top:14px">
    <div class="detail-hero">
      <div class="d-ico">${CAT_ICONS[a.category] || "📦"}</div>
      <div style="flex:1;min-width:220px">
        <h1 style="font-size:1.4rem">${esc(a.name)}</h1>
        <p style="color:var(--ink-3);font-size:.88rem">${esc([a.brand, a.model].filter(Boolean).join(" · ") || I18N[S.lang].cats[a.category])}</p>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          <span class="badge ${warrantyBadge(a.warranty_status)}">${t(a.warranty_status === "none" ? "noWarranty" : a.warranty_status)}${a.warranty_end ? " · " + fmtDate(a.warranty_end) : ""}</span>
          ${a.status !== "owned" ? `<span class="badge b-cancelled">${a.status}</span>` : ""}
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" data-edit-asset="${a.id}">${ICONS.edit}${t("edit")}</button>
        <button class="btn btn-danger btn-sm" data-del-asset="${a.id}">${ICONS.trash}${t("del")}</button>
      </div>
    </div>
  </div>

  <div class="grid g-2" style="margin-top:16px">
    <div class="card">
      <div class="sec-title" style="margin-top:0">🧾 ${t("purchase")}</div>
      <div class="kv">
        ${kv(t("purchaseDate"), fmtDate(a.purchase_date))}
        ${kv(t("purchasePrice"), a.purchase_price != null ? fmtMoney(a.purchase_price, a.currency) : "—")}
        ${kv(t("seller"), a.seller || "—")}
        ${kv(t("serial"), a.serial_number || "—")}
      </div>
      <div class="sec-title">🛡️ ${t("warrantyTracker")}</div>
      <div class="kv">
        ${kv(S.lang === "fa" ? "شروع گارانتی" : "warranty start", fmtDate(a.warranty_start))}
        ${kv(S.lang === "fa" ? "پایان گارانتی" : "warranty end", fmtDate(a.warranty_end))}
      </div>
      ${a.description ? `<div class="sec-title">📝 ${t("description")}</div><p style="font-size:.88rem;color:var(--ink-2);white-space:pre-wrap">${esc(a.description)}</p>` : ""}
      ${a.notes ? `<div class="sec-title">🗒️ ${t("notes")}</div><p style="font-size:.88rem;color:var(--ink-2);white-space:pre-wrap">${esc(a.notes)}</p>` : ""}
    </div>

    <div class="card">
      <div class="sec-title" style="margin-top:0">🔧 ${t("repairs")} <button class="btn btn-ghost btn-sm" style="margin-inline-start:auto" data-add-repair="${a.id}">${ICONS.plus2}${t("addRepair")}</button></div>
      ${(a.repairs || []).length ? a.repairs.map(r => `
        <div class="item-row" style="cursor:default">
          <span class="i-ico">🔧</span>
          <div class="i-main"><b>${esc(r.problem)}</b><span>${fmtDate(r.repair_date)}${r.technician ? " · " + esc(r.technician) : ""}${r.parts ? " · " + esc(r.parts) : ""}</span></div>
          <div class="i-end">
            <span class="i-price">${r.cost != null ? fmtMoney(r.cost, r.currency) : ""}</span>
            <button class="icon-btn" style="width:32px;height:32px" data-del-repair="${r.id}" title="${t("del")}">${ICONS.trash}</button>
          </div>
        </div>`).join("") : `<div style="padding:14px;color:var(--ink-3);text-align:center;font-size:.86rem">—</div>`}
      <div class="sec-title">💰 ${t("tco")}</div>
      <p style="font-size:.85rem;color:var(--ink-3)">${t("tcoDesc")}</p>
      <div style="display:flex;gap:22px;margin-top:10px;flex-wrap:wrap">
        <div><div class="kv"><span class="k">${t("purchasePrice")}</span><span class="v"><b>${a.purchase_price != null ? fmtMoney(a.purchase_price, a.currency) : "—"}</b></span></div></div>
        <div><div class="kv"><span class="k">${t("repairTotal")}</span><span class="v"><b>${repairSum}</b></span></div></div>
        <div><div class="kv"><span class="k">${t("tco")}</span><span class="v"><b style="color:var(--teal)">${a.purchase_price != null ? fmtMoney((Number(a.purchase_price) || 0) + repairsTotal, a.currency) : repairSum}</b></span></div></div>
      </div>
    </div>
  </div>

  <div class="grid g-2" style="margin-top:16px">
    <div class="card">
      <div class="sec-title" style="margin-top:0">📎 ${t("docVault")} <button class="btn btn-ghost btn-sm" style="margin-inline-start:auto" data-add-doc-asset="${a.id}">${ICONS.plus2}${t("uploadHere")}</button></div>
      ${(a.documents || []).length ? a.documents.map(d => docRow(d, "a")).join("") : `<div style="padding:14px;color:var(--ink-3);text-align:center;font-size:.86rem">—</div>`}
      <p style="font-size:.74rem;color:var(--ink-3);margin-top:10px">🔒 ${t("uploadsPrivate")}</p>
    </div>

    <div class="card">
      <div class="sec-title" style="margin-top:0">📜 ${t("timeline")}</div>
      ${assetTimeline(a)}
    </div>
  </div>`;

  $("#backBtn").onclick = () => go("assets");
  $(`[data-edit-asset]`).onclick = () => openModal("asset", a);
  $(`[data-del-asset]`).onclick = async () => {
    if (!confirm(t("confirmDelete"))) return;
    try { await tryApi("assets.php", { action: "delete", id: a.id }); toast(t("deleted")); go("assets"); }
    catch (e) {}
  };
  const addRep = $(`[data-add-repair]`);
  if (addRep) addRep.onclick = () => openModal("repair", { asset_id: a.id });
  $$(`[data-del-repair]`).forEach(b => b.onclick = async () => {
    if (!confirm(t("confirmDelete"))) return;
    try { await tryApi("assets.php", { action: "repair_delete", id: b.dataset.delRepair }); toast(t("deleted")); viewAssetDetail(c, a.id); }
    catch (e) {}
  });
  const addDoc = $(`[data-add-doc-asset]`);
  if (addDoc) addDoc.onclick = () => openModal("doc", { asset_id: a.id });
  bindDocRows(c);
}
function kv(k, v) { return `<div><span class="k">${esc(k)}</span><br><span class="v">${esc(v)}</span></div>`; }

function assetTimeline(a) {
  const ev = [];
  if (a.purchase_date) ev.push({ d: a.purchase_date, title: t("purchase") + " — " + (a.purchase_price != null ? fmtMoney(a.purchase_price, a.currency) : ""), body: a.seller || "", cls: "" });
  if (a.warranty_start) ev.push({ d: a.warranty_start, title: S.lang === "fa" ? "شروع گارانتی" : "warranty started", body: "", cls: "tl-teal" });
  if (a.warranty_end) ev.push({ d: a.warranty_end, title: S.lang === "fa" ? "پایان گارانتی" : "warranty ended", body: "", cls: daysLeft(a.warranty_end) < 0 ? "tl-danger" : "tl-warn" });
  (a.repairs || []).forEach(r => ev.push({ d: r.repair_date, title: "🔧 " + r.problem, body: [r.technician, r.cost != null ? fmtMoney(r.cost, r.currency) : ""].filter(Boolean).join(" · "), cls: "tl-warn" }));
  ev.sort((x, y) => (x.d < y.d ? 1 : -1));
  if (!ev.length) return `<div style="padding:14px;color:var(--ink-3);text-align:center;font-size:.86rem">—</div>`;
  return `<div class="timeline">${ev.map(e => `
    <div class="tl-item ${e.cls}"><span class="tl-date">${fmtDate(e.d)}</span><b>${esc(e.title)}</b>${e.body ? `<p>${esc(e.body)}</p>` : ""}</div>`).join("")}</div>`;
}

/* ---------- SUBSCRIPTIONS LIST ---------- */
async function viewSubs(c) {
  c.innerHTML = `<div class="skeleton" style="height:300px"></div>`;
  let rows;
  try { rows = (await api("subscriptions.php", { action: "list" })).subscriptions; }
  catch (e) { c.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
  S.data.subs = rows;

  const monthly = {};
  rows.filter(s => s.status === "active").forEach(s => {
    const cur = s.currency.toUpperCase();
    monthly[cur] = (monthly[cur] || 0) + (Number(s.monthly_cost) || 0);
  });

  const filtered = () => {
    const q = S.query.subs.toLowerCase();
    return rows.filter(s =>
      (S.filters.subs === "all" || s.status === S.filters.subs) &&
      (!q || (s.name + " " + s.category).toLowerCase().includes(q))
    );
  };

  c.innerHTML = `
  <div class="page-head">
    <div><h1>${t("subs")}</h1><p>${rows.filter(s => s.status === "active").length} ${t("activeSubs")} · ${t("monthlyCost")}: <b>${moneyMap(Object.fromEntries(Object.entries(monthly).map(([k, v]) => [k, Math.round(v * 100) / 100])))}</b></p></div>
    <button class="btn btn-primary" data-add="sub">${ICONS.plus2}${t("addSub")}</button>
  </div>
  <div class="list-head">
    <div class="search">${ICONS.search}<input class="inp" id="subQ" placeholder="${t("search")}" value="${esc(S.query.subs)}"></div>
    <div class="seg" id="subFilter">
      ${["all", "active", "paused", "cancelled", "expired"].map(f => `<button data-f="${f}" class="${S.filters.subs === f ? "on" : ""}">${f === "all" ? t("all") : t(f === "cancelled" ? "cancelled" : f)}</button>`).join("")}
    </div>
  </div>
  <div id="subList"></div>`;

  const draw = () => {
    const list = filtered();
    $("#subList").innerHTML = list.length ? list.map(s => {
      const dl = s.next_billing ? daysLeft(s.next_billing) : null;
      return `<div class="item-row" data-id="${s.id}">
        <span class="i-ico">${SUB_ICONS[s.category] || "🔁"}</span>
        <div class="i-main">
          <b>${esc(s.name)}</b>
          <span>${esc(I18N[S.lang].subCats[s.category] || s.category)} · ${t(s.billing_cycle)}${s.billing_cycle === "custom" && s.custom_days ? ` (${s.custom_days}d)` : ""}</span>
        </div>
        <div class="i-end">
          <span class="i-price">${fmtMoney(s.price, s.currency)}</span>
          <span class="badge b-${s.status}">${s.status}</span>
          ${s.status === "active" && dl != null ? `<span class="badge ${dl <= 3 ? "b-danger" : dl <= 7 ? "b-warn" : "b-info"}">${dl <= 0 ? t("overdue") : dl + "d"}</span>` : ""}
          <span class="i-date">${s.next_billing ? fmtDate(s.next_billing) : ""}</span>
        </div>
      </div>`;
    }).join("") : emptyState("🔁", t("noSubs"), t("noSubsSub"), "sub");
    $$("#subList .item-row").forEach(el => el.onclick = () => go("sub", { id: parseInt(el.dataset.id, 10) }));
  };
  draw();

  $("#subQ").oninput = (e) => { S.query.subs = e.target.value; draw(); };
  $$("#subFilter button").forEach(b => b.onclick = () => {
    S.filters.subs = b.dataset.f;
    $$("#subFilter button").forEach(x => x.classList.toggle("on", x === b));
    draw();
  });
  bindAddButtons(c);
}

/* ---------- SUBSCRIPTION DETAIL ---------- */
async function viewSubDetail(c, id) {
  c.innerHTML = `<button class="btn btn-ghost btn-sm">${S.lang === "fa" ? "→ " : "← "}${t("back")}</button><div class="skeleton" style="height:300px;margin-top:14px"></div>`;
  let s;
  try { s = (await api("subscriptions.php", { action: "get", id })).subscription; }
  catch (e) { c.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }

  const totalPaid = (s.payments || []).reduce((x, p) => x + (Number(p.amount) || 0), 0);

  c.innerHTML = `
  <button class="btn btn-ghost btn-sm" id="backBtn">${S.lang === "fa" ? "→ " : "← "}${t("back")}</button>
  <div class="card" style="margin-top:14px">
    <div class="detail-hero">
      <div class="d-ico">${SUB_ICONS[s.category] || "🔁"}</div>
      <div style="flex:1;min-width:220px">
        <h1 style="font-size:1.4rem">${esc(s.name)}</h1>
        <p style="color:var(--ink-3);font-size:.88rem">${esc(I18N[S.lang].subCats[s.category] || s.category)}</p>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          <span class="badge b-${s.status}">${s.status}</span>
          ${s.next_billing ? `<span class="badge b-info">${t("nextBilling")}: ${fmtDate(s.next_billing)}</span>` : ""}
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${s.status === "active" ? `<button class="btn btn-teal btn-sm" id="payBtn">💳 ${t("markPaid")}</button>` : ""}
        ${s.website ? `<a class="btn btn-ghost btn-sm" href="${esc(s.website)}" target="_blank" rel="noopener">${S.lang === "fa" ? "وب‌سایت ↗" : "website ↗"}</a>` : ""}
        <button class="btn btn-ghost btn-sm" data-edit-sub="${s.id}">${ICONS.edit}${t("edit")}</button>
        <button class="btn btn-danger btn-sm" data-del-sub="${s.id}">${ICONS.trash}${t("del")}</button>
      </div>
    </div>
  </div>

  <div class="grid g-stats" style="margin-top:16px">
    <div class="card stat-card"><div class="s-ico">💵</div><div class="s-num">${fmtMoney(s.price, s.currency)}</div><div class="s-lbl">${t(s.billing_cycle)}${s.billing_cycle === "custom" && s.custom_days ? ` · ${s.custom_days} ${S.lang === "fa" ? "روزه" : "days"}` : ""}</div></div>
    <div class="card stat-card"><div class="s-ico">📅</div><div class="s-num">${fmtMoney(s.monthly_cost, s.currency)}</div><div class="s-lbl">${t("estMonthly")}</div></div>
    <div class="card stat-card"><div class="s-ico">🗓️</div><div class="s-num">${fmtMoney(s.yearly_cost, s.currency)}</div><div class="s-lbl">${S.lang === "fa" ? "معادل سالانه (برآورد)" : "yearly equivalent (est.)"}</div></div>
    <div class="card stat-card"><div class="s-ico">🧾</div><div class="s-num">${fmtMoney(totalPaid, s.currency)}</div><div class="s-lbl">${t("actualPaid")} (${(s.payments || []).length})</div></div>
  </div>

  <div class="grid g-2" style="margin-top:16px">
    <div class="card">
      <div class="sec-title" style="margin-top:0">📋 ${t("subDetails")}</div>
      <div class="kv">
        ${kv(t("startDate"), fmtDate(s.start_date))}
        ${kv(t("nextBilling"), fmtDate(s.next_billing))}
        ${kv(t("billingCycle"), t(s.billing_cycle))}
        ${kv(t("paymentMethod"), s.payment_method || "—")}
        ${kv(t("lastUsed"), fmtDate(s.last_used))}
        ${kv(t("cancelUrl"), s.cancel_url ? "" : "—")}
      </div>
      ${s.cancel_url ? `<a href="${esc(s.cancel_url)}" target="_blank" rel="noopener" style="font-size:.82rem;word-break:break-all">${esc(s.cancel_url)} ↗</a>` : ""}
      ${s.cancel_notes ? `<p style="font-size:.8rem;color:var(--ink-3);margin-top:8px">${esc(s.cancel_notes)}</p>` : ""}
      ${s.description ? `<div class="sec-title">📝 ${t("description")}</div><p style="font-size:.86rem;color:var(--ink-2);white-space:pre-wrap">${esc(s.description)}</p>` : ""}
      ${s.notes ? `<div class="sec-title">🗒️ ${t("notes")}</div><p style="font-size:.86rem;color:var(--ink-2);white-space:pre-wrap">${esc(s.notes)}</p>` : ""}
    </div>

    <div>
      <div class="card">
        <div class="sec-title" style="margin-top:0">🧾 ${t("paymentHistory")}</div>
        ${(s.payments || []).length ? s.payments.slice(0, 12).map(p => `
          <div class="item-row" style="cursor:default">
            <span class="i-ico">💳</span>
            <div class="i-main"><b>${fmtDate(p.paid_at)}</b><span>${esc(p.note || "")}</span></div>
            <div class="i-end"><span class="i-price">${fmtMoney(p.amount, p.currency)}</span>
            <button class="icon-btn" style="width:32px;height:32px" data-unpay="${p.id}">${ICONS.trash}</button></div>
          </div>`).join("") : `<div style="padding:14px;color:var(--ink-3);text-align:center;font-size:.86rem">—</div>`}
      </div>
      ${(s.price_changes || []).length ? `
      <div class="card" style="margin-top:16px">
        <div class="sec-title" style="margin-top:0">📈 ${t("priceHistory")}</div>
        ${s.price_changes.map(pc => `
          <div style="display:flex;align-items:center;gap:10px;padding:8px 2px;border-bottom:1px solid var(--border);font-size:.85rem">
            <span style="color:var(--ink-3)">${fmtDate((pc.changed_at || "").slice(0, 10))}</span>
            <span>${t("from")} <b>${fmtMoney(pc.old_price, pc.currency)}</b> ${t("to")} <b style="color:${Number(pc.new_price) > Number(pc.old_price) ? "var(--danger)" : "var(--ok)"}">${fmtMoney(pc.new_price, pc.currency)}</b></span>
          </div>`).join("")}
      </div>` : ""}
      ${(s.documents || []).length ? `
      <div class="card" style="margin-top:16px">
        <div class="sec-title" style="margin-top:0">📎 ${t("docVault")} <button class="btn btn-ghost btn-sm" style="margin-inline-start:auto" data-add-doc-sub="${s.id}">${ICONS.plus2}${t("uploadHere")}</button></div>
        ${s.documents.map(d => docRow(d, "s")).join("")}
      </div>` : ""}
    </div>
  </div>`;

  $("#backBtn").onclick = () => go("subs");
  const pay = $("#payBtn");
  if (pay) pay.onclick = async () => {
    try { await tryApi("subscriptions.php", { action: "pay", id: s.id }); toast(t("saved")); viewSubDetail(c, id); }
    catch (e) {}
  };
  $(`[data-edit-sub]`).onclick = () => openModal("sub", s);
  $(`[data-del-sub]`).onclick = async () => {
    if (!confirm(t("confirmDelete"))) return;
    try { await tryApi("subscriptions.php", { action: "delete", id: s.id }); toast(t("deleted")); go("subs"); }
    catch (e) {}
  };
  const addDoc = $(`[data-add-doc-sub]`);
  if (addDoc) addDoc.onclick = () => openModal("doc", { subscription_id: s.id });
  $$("[data-unpay]").forEach(b => b.onclick = async () => {
    if (!confirm(t("confirmDelete"))) return;
    try { await tryApi("subscriptions.php", { action: "unpay", payment_id: b.dataset.unpay }); toast(t("deleted")); viewSubDetail(c, id); }
    catch (e) {}
  });
  bindDocRows(c);
}

/* ---------- REMINDERS ---------- */
async function viewReminders(c) {
  c.innerHTML = `<div class="skeleton" style="height:300px"></div>`;
  let rows;
  try { rows = (await api("reminders.php", { action: "list" })).reminders; }
  catch (e) { c.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
  S.data.reminders = rows;

  const open = rows.filter(r => !Number(r.is_done));
  const done = rows.filter(r => Number(r.is_done));

  const row = (r) => {
    const dl = daysLeft(r.event_date);
    const badge = Number(r.is_done)
      ? `<span class="badge b-cancelled">✓ ${S.lang === "fa" ? "انجام‌شده" : "done"}</span>`
      : dl < 0 ? `<span class="badge b-danger">${t("overdue")}</span>`
      : dl === 0 ? `<span class="badge b-warn">${t("today")}</span>`
      : `<span class="badge ${dl <= 3 ? "b-danger" : dl <= 7 ? "b-warn" : "b-info"}">${dl} ${t("daysLeft")}</span>`;
    return `<div class="item-row" style="cursor:default;${Number(r.is_done) ? "opacity:.55" : ""}">
      <span class="i-ico">${notifIcon(r.kind)}</span>
      <div class="i-main"><b>${esc(reminderTitle(r))}</b><span>${t("kinds")[r.kind] || r.kind} · ${fmtDate(r.event_date)}</span></div>
      <div class="i-end">${badge}
        <button class="icon-btn" style="width:32px;height:32px" data-done="${r.id}" title="${Number(r.is_done) ? (S.lang === "fa" ? "بازگشایی" : "reopen") : "✓"}">${Number(r.is_done) ? "↩" : "✓"}</button>
        <button class="icon-btn" style="width:32px;height:32px" data-del-rem="${r.id}" title="${t("del")}">${ICONS.trash}</button>
      </div>
    </div>`;
  };

  c.innerHTML = `
  <div class="page-head">
    <div><h1>${t("reminders")}</h1><p>${open.length} ${S.lang === "fa" ? "یادآور فعال" : "active"}</p></div>
    <button class="btn btn-primary" data-add="reminder">${ICONS.plus2}${t("addReminder")}</button>
  </div>
  ${open.length ? open.map(row).join("") : emptyState("⏰", t("noReminders"), t("noRemindersSub"), "reminder")}
  ${done.length ? `<div class="sec-title">✓ ${S.lang === "fa" ? "انجام‌شده‌ها" : "completed"}</div>${done.slice(0, 15).map(row).join("")}` : ""}`;

  $$("[data-done]").forEach(b => b.onclick = async () => {
    const id = parseInt(b.dataset.done, 10);
    const cur = rows.find(r => r.id == id);
    try { await tryApi("reminders.php", { action: "done", id, done: Number(cur.is_done) ? 0 : 1 }); viewReminders(c); }
    catch (e) {}
  });
  $$("[data-del-rem]").forEach(b => b.onclick = async () => {
    if (!confirm(t("confirmDelete"))) return;
    try { await tryApi("reminders.php", { action: "delete", id: parseInt(b.dataset.delRem, 10) }); toast(t("deleted")); viewReminders(c); }
    catch (e) {}
  });
  bindAddButtons(c);
}
function reminderTitle(r) {
  if ((r.title || "").startsWith("warranty_expires: ")) return t("warrantyEnds") + " — " + r.title.slice(19);
  if ((r.title || "").startsWith("renews: ")) return t("renewsOn") + " — " + r.title.slice(8);
  if ((r.title || "").startsWith("doc_expires: ")) return t("docExpires") + " — " + r.title.slice(13);
  return r.title;
}

/* ---------- DOCUMENTS ---------- */
async function viewDocs(c) {
  c.innerHTML = `<div class="skeleton" style="height:300px"></div>`;
  let rows;
  try { rows = (await api("documents.php", { action: "list" })).documents; }
  catch (e) { c.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }
  S.data.docs = rows;

  const filtered = () => {
    const q = S.query.docs.toLowerCase();
    return rows.filter(d =>
      (S.filters.docs === "all" || d.doc_type === S.filters.docs) &&
      (!q || (d.title + " " + d.orig_name).toLowerCase().includes(q))
    );
  };
  const size = (b) => b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.ceil(b / 1024) + " KB";

  c.innerHTML = `
  <div class="page-head">
    <div><h1>${t("documents")}</h1><p>${rows.length} ${S.lang === "fa" ? "سند" : "documents"} · 🔒 ${t("uploadsPrivate")}</p></div>
    <button class="btn btn-primary" data-add="doc">${ICONS.plus2}${t("uploadDoc")}</button>
  </div>
  <div class="list-head">
    <div class="search">${ICONS.search}<input class="inp" id="docQ" placeholder="${t("search")}" value="${esc(S.query.docs)}"></div>
    <div class="seg" id="docFilter">
      ${["all", ...Object.keys(I18N[S.lang].docTypes)].map(f => `<button data-f="${f}" class="${S.filters.docs === f ? "on" : ""}">${f === "all" ? t("all") : t("docTypes")[f]}</button>`).join("")}
    </div>
  </div>
  <div id="docList"></div>`;

  const draw = () => {
    const list = filtered();
    $("#docList").innerHTML = list.length ? list.map(d => docRow(d, "list")).join("")
      : emptyState("📁", t("noDocs"), t("noDocsSub"), "doc");
    bindDocRows($("#docList"));
    $$("#docList [data-del-doc]").forEach(b => b.onclick = async () => {
      if (!confirm(t("confirmDelete"))) return;
      try { await tryApi("documents.php", { action: "delete", id: parseInt(b.dataset.delDoc, 10) }); toast(t("deleted")); viewDocs(c); }
      catch (e) {}
    });
  };
  draw();
  $("#docQ").oninput = (e) => { S.query.docs = e.target.value; draw(); };
  $$("#docFilter button").forEach(b => b.onclick = () => {
    S.filters.docs = b.dataset.f;
    $$("#docFilter button").forEach(x => x.classList.toggle("on", x === b));
    draw();
  });
  bindAddButtons(c);
}
function docRow(d, mode) {
  const linked = d.asset_name ? "💻 " + esc(d.asset_name) : d.sub_name ? "🔁 " + esc(d.sub_name) : "";
  const ico = d.mime === "application/pdf" ? "📕" : "🖼️";
  return `<div class="item-row" data-doc="${d.id}">
    <span class="i-ico">${ico}</span>
    <div class="i-main">
      <b>${esc(d.title || d.orig_name)}</b>
      <span>${t("docTypes")[d.doc_type] || d.doc_type}${linked ? " · " + linked : ""} · ${Math.ceil(d.size / 1024)} KB</span>
    </div>
    <div class="i-end">
      ${d.expires ? `<span class="badge ${daysLeft(d.expires) < 0 ? "b-cancelled" : "b-warn"}">${fmtDate(d.expires)}</span>` : ""}
      <span class="i-date">${fmtDate((d.created_at || "").slice(0, 10))}</span>
      ${mode === "list" ? `<button class="icon-btn" style="width:32px;height:32px" data-del-doc="${d.id}">${ICONS.trash}</button>` : ""}
    </div>
  </div>`;
}
function bindDocRows(scope) {
  $$("[data-doc]", scope || document).forEach(el => {
    el.onclick = (e) => {
      if (e.target.closest("[data-del-doc]")) return;
      window.open("api/documents.php?id=" + el.dataset.doc, "_blank");
    };
  });
}

/* ---------- INSIGHTS ---------- */
async function viewInsights(c) {
  c.innerHTML = `<div class="skeleton" style="height:300px"></div>`;
  let s;
  try { s = (await api("dashboard.php", { action: "summary" })).summary; }
  catch (e) { c.innerHTML = `<div class="card">${esc(e.message)}</div>`; return; }

  const wRows = [
    { label: t("active"), val: s.warranty.active, color: "var(--ok)" },
    { label: t("expiring"), val: s.warranty.expiring, color: "var(--warn)" },
    { label: t("expired"), val: s.warranty.expired, color: "var(--danger)" },
    { label: t("noWarranty"), val: s.warranty.none, color: "var(--ink-3)" },
  ];
  const wTotal = wRows.reduce((x, r) => x + r.val, 0) || 1;

  // donut for warranty
  let acc = 0; const R = 58, C = 2 * Math.PI * R;
  const arcs = wRows.filter(r => r.val > 0).map(r => {
    const frac = r.val / wTotal, dash = (frac * C);
    const seg = `<circle r="${R}" cx="74" cy="74" fill="none" stroke="${r.color}" stroke-width="16" stroke-dasharray="${dash - 2} ${C - dash + 2}" stroke-dashoffset="${-acc * C}" transform="rotate(-90 74 74)"></circle>`;
    acc += frac; return seg;
  }).join("");

  c.innerHTML = `
  <div class="page-head"><div><h1>${t("insights")}</h1><p>${t("welcomeSub")}</p></div></div>

  <div class="grid g-stats">
    ${statCard("💼", t("assetValue"), moneyMap(s.asset_value), true)}
    ${statCard("🔧", t("repairTotal"), moneyMap(s.repair_total), true)}
    ${statCard("📅", t("monthlyCost"), moneyMap(s.monthly_cost), true)}
    ${statCard("🗓️", t("yearlyCost"), moneyMap(s.yearly_cost), true)}
  </div>

  <div class="grid g-2" style="margin-top:16px">
    <div class="card">
      <div class="sec-title" style="margin-top:0">💰 ${t("trueCostTitle")}</div>
      <p style="font-size:.85rem;color:var(--ink-3);margin-bottom:14px">${t("trueCostDesc")}</p>
      ${tcoTable(s.tco)}
    </div>
    <div class="card">
      <div class="sec-title" style="margin-top:0">🛡️ ${t("warrantyOverview")}</div>
      <div class="donut">
        <svg viewBox="0 0 148 148">${arcs}<text x="74" y="70" text-anchor="middle" fill="var(--ink)" font-size="26" font-weight="700">${wTotal}</text><text x="74" y="92" text-anchor="middle" fill="var(--ink-3)" font-size="11">${S.lang === "fa" ? "دارایی" : "assets"}</text></svg>
        <div class="d-legend">${wRows.map(r => `<span><i style="background:${r.color}"></i>${r.label} — <b>${r.val}</b></span>`).join("")}</div>
      </div>
    </div>
  </div>

  <div class="grid g-2" style="margin-top:16px">
    <div class="card">
      <div class="sec-title" style="margin-top:0">🧾 ${t("spendByCat")}</div>
      ${barChart(catSpend(s.spend_by_cat))}
      <div class="sec-title">💼 ${t("assetValue")} — ${S.lang === "fa" ? "بر اساس دسته" : "by category"}</div>
      ${barChart(catSpend(s.asset_by_cat))}
    </div>
    <div class="card">
      <div class="sec-title" style="margin-top:0">⚖️ ${t("actualVsEst")}</div>
      <p style="font-size:.82rem;color:var(--ink-3)">${t("actualVsEstDesc")}</p>
      <div class="kv" style="margin-top:16px">
        <div><span class="k">${t("monthlyCost")} (${t("estMonthly")})</span><br><span class="v"><b>${moneyMap(s.monthly_cost)}</b> ${t("perMonth")}</span></div>
        <div><span class="k">${t("yearlyCost")}</span><br><span class="v"><b>${moneyMap(s.yearly_cost)}</b> ${t("perYear")}</span></div>
      </div>
      ${(s.price_changes || []).length ? `<div class="sec-title">📈 ${t("priceHistory")}</div>
      ${s.price_changes.map(pc => `<div style="display:flex;align-items:center;gap:10px;padding:7px 2px;border-bottom:1px solid var(--border);font-size:.84rem">
        <b>${esc(pc.sub_name)}</b>
        <span style="margin-inline-start:auto;color:var(--ink-3)">${fmtDate((pc.changed_at || "").slice(0, 10))}</span>
        <span>${fmtMoney(pc.old_price, pc.currency)} → <b style="color:${Number(pc.new_price) > Number(pc.old_price) ? "var(--danger)" : "var(--ok)"}">${fmtMoney(pc.new_price, pc.currency)}</b></span>
      </div>`).join("")}` : ""}
    </div>
  </div>

  <div class="card" style="margin-top:16px">
    <div class="sec-title" style="margin-top:0">📅 ${t("upcomingCommitments")}</div>
    ${(s.upcoming_renewals || []).length || (s.upcoming_warranties || []).length ?
      [...(s.upcoming_renewals || []).map(x => ({ n: x.name, d: x.next_billing, p: x.price, c: x.currency, k: "🔁" })),
       ...(s.upcoming_warranties || []).map(x => ({ n: x.name, d: x.warranty_end, k: "🛡️" }))]
        .sort((a, b) => (a.d < b.d ? -1 : 1))
        .map(x => `<div class="item-row" style="cursor:default">
          <span class="i-ico">${x.k}</span>
          <div class="i-main"><b>${esc(x.n)}</b><span>${fmtDate(x.d)}</span></div>
          <div class="i-end"><span class="badge ${daysLeft(x.d) <= 7 ? "b-danger" : "b-warn"}">${daysLeft(x.d)} ${t("daysLeft")}</span>${x.p != null ? `<span class="i-price">${fmtMoney(x.p, x.c)}</span>` : ""}</div>
        </div>`).join("")
      : `<div style="padding:18px;color:var(--ink-3);text-align:center">${t("noUpcoming")}</div>`}
  </div>`;
}
function tcoTable(tco) {
  const rows = Object.values(tco || {});
  if (!rows.length) return `<div style="padding:18px;color:var(--ink-3);text-align:center">—</div>`;
  return `<div style="display:flex;flex-direction:column;gap:8px">${rows.map(r => {
    const total = (Number(r.purchase) || 0) + (Number(r.repairs) || 0);
    return `<div style="display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:10px 12px;background:var(--surface-2);border-radius:12px">
      <b style="font-size:.88rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.name)}</b>
      <b style="color:var(--teal);font-variant-numeric:tabular-nums">${fmtMoney(total, r.cur)}</b>
      <span style="font-size:.75rem;color:var(--ink-3);grid-column:1/-1">${t("purchasePrice")}: ${r.purchase ? fmtMoney(r.purchase, r.cur) : "—"} · ${t("repairTotal")}: ${r.repairs ? fmtMoney(r.repairs, r.cur) : "—"}</span>
    </div>`;
  }).join("")}</div>`;
}

/* ---------- SETTINGS ---------- */
async function viewSettings(c) {
  const u = S.user;
  c.innerHTML = `
  <div class="page-head"><div><h1>${t("settings")}</h1></div></div>
  <div class="grid g-2">
    <div class="card">
      <div class="sec-title" style="margin-top:0">👤 ${S.lang === "fa" ? "حساب" : "account"}</div>
      <div class="field"><label>${t("name")}</label><input class="inp" id="setName" value="${esc(u.name)}" maxlength="120"></div>
      <div class="field"><label>${t("email")}</label><input class="inp" value="${esc(u.email)}" disabled dir="ltr"></div>
      <div class="form-grid">
        <div class="field"><label>${t("language")}</label>
          <select class="inp" id="setLang"><option value="fa" ${S.lang === "fa" ? "selected" : ""}>فارسی</option><option value="en" ${S.lang === "en" ? "selected" : ""}>English</option></select>
        </div>
        <div class="field"><label>${t("theme")}</label>
          <select class="inp" id="setTheme"><option value="dark" ${document.documentElement.dataset.theme === "dark" ? "selected" : ""}>${t("dark")}</option><option value="light" ${document.documentElement.dataset.theme === "light" ? "selected" : ""}>${t("light")}</option></select>
        </div>
      </div>
      <div class="field"><label>${t("timezone")}</label>
        <select class="inp" id="setTz">${["Asia/Tehran","UTC","Europe/Berlin","Europe/London","America/New_York","America/Los_Angeles","Asia/Dubai","Asia/Singapore"].map(z => `<option ${u.timezone === z ? "selected" : ""}>${z}</option>`).join("")}</select>
      </div>
      <button class="btn btn-primary" id="saveSettings">${t("save")}</button>
    </div>
    <div>
      <div class="card">
        <div class="sec-title" style="margin-top:0">🔐 ${t("changePass")}</div>
        <div class="field"><label>${t("currentPass")}</label><input class="inp" type="password" id="oldPass" autocomplete="current-password"></div>
        <div class="field"><label>${t("newPass")}</label><input class="inp" type="password" id="newPass" autocomplete="new-password" minlength="8"></div>
        <button class="btn btn-primary" id="savePass">${t("save")}</button>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="sec-title" style="margin-top:0">🛡️ ${S.lang === "fa" ? "امنیت و حریم خصوصی" : "security & privacy"}</div>
        <p style="font-size:.84rem;color:var(--ink-2)">${t("securityNote")}</p>
        <div class="sec-title">🌐 ${t("ecosystem")}</div>
        <p style="font-size:.84rem;color:var(--ink-2);margin-bottom:12px">${t("ecosystemDesc")}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn btn-ghost btn-sm" href="https://resux.jx3.ir/" target="_blank" rel="noopener">${t("openResux")} ↗</a>
          <a class="btn btn-ghost btn-sm" href="https://jx3.ir/" target="_blank" rel="noopener">${t("openJarvix")} ↗</a>
        </div>
      </div>
    </div>
  </div>`;

  $("#saveSettings").onclick = async () => {
    try {
      const j = await tryApi("auth.php", {
        action: "update",
        name: $("#setName").value,
        lang: $("#setLang").value,
        theme: $("#setTheme").value,
        timezone: $("#setTz").value,
      });
      S.user = j.user; toast(t("saved"));
      applyTheme(j.user.theme);
      if (j.user.lang !== S.lang) applyLang(j.user.lang); else render();
    } catch (e) {}
  };
  $("#savePass").onclick = async () => {
    try {
      await tryApi("auth.php", { action: "password", old_password: $("#oldPass").value, new_password: $("#newPass").value });
      toast(t("passChanged")); $("#oldPass").value = ""; $("#newPass").value = "";
    } catch (e) {}
  };
}

/* ═══════════════ AUTH SCREEN ═══════════════ */
function authScreen() {
  return `
  <div class="auth-wrap">
    <div class="card auth-card">
      <div class="a-logo">${LOGO}</div>
      <h1>${t("appName")}</h1>
      <div class="a-sub">${S.lang === "fa" ? "همه‌چیزِ مهمِ خودت، همیشه دم‌دست." : "Everything you own. Everything you pay for. Nothing you forget."}</div>
      <div class="auth-tabs">
        <button id="tabLogin" class="on">${t("login")}</button>
        <button id="tabSignup">${t("signup")}</button>
      </div>
      <form id="authForm" novalidate>
        <div class="field" id="fName" style="display:none"><label>${t("name")}</label>
          <input class="inp" id="auName" autocomplete="name" maxlength="120" dir="auto"></div>
        <div class="field"><label>${t("email")}</label>
          <input class="inp" id="auEmail" type="email" autocomplete="email" dir="ltr" style="text-align:${S.lang === "fa" ? "end" : "start"};unicode-bidi:plaintext"></div>
        <div class="field"><label>${t("password")}</label>
          <input class="inp" id="auPass" type="password" autocomplete="current-password" minlength="8" dir="ltr" style="text-align:${S.lang === "fa" ? "end" : "start"};unicode-bidi:plaintext">
          <span class="hint" id="passHint" style="display:none">${S.lang === "fa" ? "حداقل ۸ کاراکتر" : "at least 8 characters"}</span>
        </div>
        <button class="btn btn-primary" type="submit" style="width:100%;margin-top:6px" id="authSubmit">${t("loginTo")}</button>
        <p class="f-err" id="authErr" style="margin-top:10px;text-align:center"></p>
      </form>
      <div class="auth-ecosystem">
        <b>${t("ecosystem")}</b> — ${t("ecosystemDesc")}<br>
        <a href="https://jx3.ir/" target="_blank" rel="noopener">jx3.ir</a> ·
        <a href="https://resux.jx3.ir/" target="_blank" rel="noopener">resux.jx3.ir</a> ·
        <a href="https://keepux.jx3.ir/" target="_blank" rel="noopener">keepux.jx3.ir</a>
      </div>
      <div style="display:flex;justify-content:center;gap:8px;margin-top:16px">
        <button class="btn btn-ghost btn-sm" id="authLang">${S.lang === "fa" ? "English" : "فارسی"}</button>
      </div>
    </div>
  </div>`;
}

function bindAuth() {
  let mode = "login";
  const swap = (m) => {
    mode = m;
    $("#tabLogin").classList.toggle("on", m === "login");
    $("#tabSignup").classList.toggle("on", m === "signup");
    $("#fName").style.display = m === "signup" ? "" : "none";
    $("#passHint").style.display = m === "signup" ? "" : "none";
    $("#authSubmit").textContent = m === "signup" ? t("signupTo") : t("loginTo");
    $("#authErr").textContent = "";
  };
  $("#tabLogin").onclick = () => swap("login");
  $("#tabSignup").onclick = () => swap("signup");
  $("#authLang").onclick = () => applyLang(S.lang === "fa" ? "en" : "fa");

  $("#authForm").onsubmit = async (e) => {
    e.preventDefault();
    const email = $("#auEmail").value.trim();
    const pass = $("#auPass").value;
    if (!email || !pass) { $("#authErr").textContent = S.lang === "fa" ? "ایمیل و رمز را وارد کن" : "enter email and password"; return; }
    if (mode === "signup" && $("#auName").value.trim().length < 1) { $("#authErr").textContent = S.lang === "fa" ? "نامت را بنویس" : "enter your name"; return; }
    const btn = $("#authSubmit");
    btn.disabled = true; btn.textContent = "…";
    try {
      const body = mode === "signup"
        ? { action: "signup", email, password: pass, name: $("#auName").value.trim() }
        : { action: "login", email, password: pass };
      const j = await api("auth.php", body);
      S.user = j.user; S.csrf = j.csrf;
      toast(S.lang === "fa" ? "خوش آمدی " + S.user.name + " 🎉" : "welcome, " + S.user.name + " 🎉");
      applyTheme(S.user.theme || "dark");
      if ((S.user.lang || "fa") !== S.lang) applyLang(S.user.lang);
      else { S.view = "dashboard"; render(); }
    } catch (err) {
      $("#authErr").textContent = err.message;
      btn.disabled = false; btn.textContent = mode === "signup" ? t("signupTo") : t("loginTo");
    }
  };
}

/* ═══════════════ MODALS (add/edit forms) ═══════════════ */
function closeModal() { const m = $("#modalBack"); if (m) m.remove(); }
function modalShell(title, bodyHtml, footHtml) {
  closeModal();
  const back = document.createElement("div");
  back.className = "modal-back"; back.id = "modalBack";
  back.innerHTML = `<div class="modal" role="dialog" aria-modal="true">
    <div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" id="mClose" style="width:34px;height:34px">✕</button></div>
    <div class="modal-body">${bodyHtml}</div>
    <div class="modal-foot">${footHtml}</div>
  </div>`;
  document.body.appendChild(back);
  back.onclick = (e) => { if (e.target === back) closeModal(); };
  $("#mClose").onclick = closeModal;
  document.onkeydown = (e) => { if (e.key === "Escape") closeModal(); };
}

function selOpts(arr, cur) { return arr.map(x => `<option value="${x}" ${x === cur ? "selected" : ""}>${x}</option>`).join(""); }
function catOpts(map, cur) { return Object.entries(map).map(([k, v]) => `<option value="${k}" ${k === cur ? "selected" : ""}>${v}</option>`).join(""); }

async function openModal(kind, edit) {
  const L = I18N[S.lang];
  if (kind === "asset") {
    const a = edit || {};
    modalShell(edit ? t("edit") + " — " + a.name : t("addAsset"), `
      <form id="mForm">
        <div class="form-grid">
          <div class="field full"><label>${t("name")} *</label><input class="inp" id="f_name" required maxlength="190" value="${esc(a.name || "")}" dir="auto"></div>
          <div class="field"><label>${t("category")}</label><select class="inp" id="f_category">${catOpts(L.cats, a.category || "laptop")}</select></div>
          <div class="field"><label>${t("brand")}</label><input class="inp" id="f_brand" maxlength="120" value="${esc(a.brand || "")}" dir="auto"></div>
          <div class="field"><label>${t("model")}</label><input class="inp" id="f_model" maxlength="190" value="${esc(a.model || "")}" dir="auto"></div>
          <div class="field"><label>${t("serial")}</label><input class="inp" id="f_serial" maxlength="190" value="${esc(a.serial_number || "")}" dir="ltr"></div>
          <div class="field"><label>${t("purchaseDate")}</label><input class="inp" type="date" id="f_purchase_date" value="${esc(a.purchase_date || "")}"></div>
          <div class="field"><label>${t("purchasePrice")}</label><input class="inp" type="number" step="0.01" min="0" id="f_purchase_price" value="${a.purchase_price ?? ""}" dir="ltr"></div>
          <div class="field"><label>${t("currency")}</label><select class="inp" id="f_currency">${selOpts(CUR, a.currency || "USD")}</select></div>
          <div class="field"><label>${t("seller")}</label><input class="inp" id="f_seller" maxlength="190" value="${esc(a.seller || "")}" dir="auto"></div>
          <div class="field"><label>${S.lang === "fa" ? "شروع گارانتی" : "warranty start"}</label><input class="inp" type="date" id="f_warranty_start" value="${esc(a.warranty_start || "")}"></div>
          <div class="field"><label>${S.lang === "fa" ? "پایان گارانتی" : "warranty end"}</label><input class="inp" type="date" id="f_warranty_end" value="${esc(a.warranty_end || "")}"></div>
          <div class="field"><label>${t("status")}</label><select class="inp" id="f_status">${["owned", "sold", "lost", "scrapped"].map(x => `<option value="${x}" ${x === (a.status || "owned") ? "selected" : ""}>${x}</option>`).join("")}</select></div>
          <div class="field full"><label>${t("description")}</label><textarea class="inp" id="f_description" maxlength="5000">${esc(a.description || "")}</textarea></div>
          <div class="field full"><label>${t("notes")}</label><textarea class="inp" id="f_notes" maxlength="5000">${esc(a.notes || "")}</textarea></div>
        </div>
      </form>`,
      `<button class="btn btn-ghost" id="mCancel">${t("cancel")}</button><button class="btn btn-primary" id="mSave">${t("save")}</button>`);
    $("#mCancel").onclick = closeModal;
    $("#mSave").onclick = async () => {
      const body = {
        action: edit ? "update" : "create",
        id: a.id,
        name: $("#f_name").value, category: $("#f_category").value,
        brand: $("#f_brand").value, model: $("#f_model").value, serial_number: $("#f_serial").value,
        purchase_date: $("#f_purchase_date").value || null,
        purchase_price: $("#f_purchase_price").value || null,
        currency: $("#f_currency").value, seller: $("#f_seller").value,
        warranty_start: $("#f_warranty_start").value || null,
        warranty_end: $("#f_warranty_end").value || null,
        status: $("#f_status").value,
        description: $("#f_description").value, notes: $("#f_notes").value,
      };
      if (!body.name) { toast(S.lang === "fa" ? "نام را وارد کن" : "name is required", "err"); return; }
      try {
        await tryApi("assets.php", body);
        toast(t("saved")); closeModal();
        if (S.view === "asset") viewAssetDetail($("#content"), a.id); else renderView();
      } catch (e) {}
    };
  }

  else if (kind === "sub") {
    const s = edit || {};
    modalShell(edit ? t("edit") + " — " + s.name : t("addSub"), `
      <form id="mForm">
        <div class="form-grid">
          <div class="field full"><label>${t("name")} *</label><input class="inp" id="f_name" required maxlength="190" value="${esc(s.name || "")}" dir="auto" placeholder="Netflix, Spotify, …"></div>
          <div class="field"><label>${t("category")}</label><select class="inp" id="f_category">${catOpts(L.subCats, s.category || "streaming")}</select></div>
          <div class="field"><label>${t("price")} *</label><input class="inp" type="number" step="0.01" min="0" id="f_price" required value="${s.price ?? ""}" dir="ltr"></div>
          <div class="field"><label>${t("currency")}</label><select class="inp" id="f_currency">${selOpts(CUR, s.currency || "USD")}</select></div>
          <div class="field"><label>${t("billingCycle")}</label><select class="inp" id="f_billing_cycle">${["monthly", "yearly", "weekly", "daily", "quarterly", "custom"].map(c => `<option value="${c}" ${c === (s.billing_cycle || "monthly") ? "selected" : ""}>${t(c)}</option>`).join("")}</select></div>
          <div class="field" id="customDaysWrap" style="display:none"><label>${t("custom")} (${S.lang === "fa" ? "روز" : "days"})</label><input class="inp" type="number" min="1" max="3650" id="f_custom_days" value="${s.custom_days || 30}" dir="ltr"></div>
          <div class="field"><label>${t("startDate")} *</label><input class="inp" type="date" id="f_start_date" required value="${esc(s.start_date || new Date().toISOString().slice(0, 10))}"></div>
          <div class="field"><label>${t("nextBilling")} (${t("optional")})</label><input class="inp" type="date" id="f_next_billing" value="${esc(s.next_billing || "")}"></div>
          <div class="field"><label>${t("paymentMethod")}</label><input class="inp" id="f_payment_method" maxlength="60" value="${esc(s.payment_method || "")}" dir="auto" placeholder="Visa, PayPal, …"></div>
          <div class="field"><label>${t("status")}</label><select class="inp" id="f_status">${["active", "paused", "cancelled", "expired"].map(x => `<option value="${x}" ${x === (s.status || "active") ? "selected" : ""}>${x}</option>`).join("")}</select></div>
          <div class="field"><label>${t("website")}</label><input class="inp" id="f_website" maxlength="255" value="${esc(s.website || "")}" dir="ltr" placeholder="netflix.com"></div>
          <div class="field"><label>${t("cancelUrl")}</label><input class="inp" id="f_cancel_url" maxlength="255" value="${esc(s.cancel_url || "")}" dir="ltr"></div>
          <div class="field"><label>${t("lastUsed")}</label><input class="inp" type="date" id="f_last_used" value="${esc(s.last_used || "")}"></div>
          <div class="field full"><label>${t("cancelNotes")}</label><textarea class="inp" id="f_cancel_notes" maxlength="500">${esc(s.cancel_notes || "")}</textarea></div>
          <div class="field full"><label>${t("description")}</label><textarea class="inp" id="f_description" maxlength="5000">${esc(s.description || "")}</textarea></div>
          <div class="field full"><label>${t("notes")}</label><textarea class="inp" id="f_notes" maxlength="5000">${esc(s.notes || "")}</textarea></div>
        </div>
      </form>`,
      `<button class="btn btn-ghost" id="mCancel">${t("cancel")}</button><button class="btn btn-primary" id="mSave">${t("save")}</button>`);
    const cycSel = $("#f_billing_cycle");
    const syncCustom = () => { $("#customDaysWrap").style.display = cycSel.value === "custom" ? "" : "none"; };
    cycSel.onchange = syncCustom; syncCustom();
    $("#mCancel").onclick = closeModal;
    $("#mSave").onclick = async () => {
      const body = {
        action: edit ? "update" : "create",
        id: s.id,
        name: $("#f_name").value, category: $("#f_category").value,
        price: $("#f_price").value || 0, currency: $("#f_currency").value,
        billing_cycle: cycSel.value, custom_days: $("#f_custom_days").value || null,
        start_date: $("#f_start_date").value || null, next_billing: $("#f_next_billing").value || null,
        payment_method: $("#f_payment_method").value, status: $("#f_status").value,
        website: $("#f_website").value, cancel_url: $("#f_cancel_url").value,
        cancel_notes: $("#f_cancel_notes").value,
        description: $("#f_description").value, notes: $("#f_notes").value,
        last_used: $("#f_last_used").value || null,
      };
      if (!body.name || !body.start_date) { toast(S.lang === "fa" ? "نام و تاریخ شروع الزامی است" : "name and start date are required", "err"); return; }
      try {
        await tryApi("subscriptions.php", body);
        toast(t("saved")); closeModal();
        if (S.view === "sub") viewSubDetail($("#content"), s.id); else renderView();
      } catch (e) {}
    };
  }

  else if (kind === "reminder") {
    modalShell(t("addReminder"), `
      <div class="form-grid">
        <div class="field full"><label>${t("reminderTitle")} *</label><input class="inp" id="f_title" required maxlength="190" dir="auto"></div>
        <div class="field"><label>${t("kind")}</label><select class="inp" id="f_kind">${Object.entries(L.kinds).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
        <div class="field"><label>${t("eventDate")} *</label><input class="inp" type="date" id="f_event_date" required></div>
        <div class="field full"><label>${t("notifyDays")}</label>
          <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:.85rem">
            ${["30", "14", "7", "3", "1", "0"].map((d, i) => `<label style="display:flex;align-items:center;gap:6px"><input type="checkbox" class="r-off" value="${d}" ${i > 0 ? "checked" : "checked"}>${d === "0" ? t("today") : d + " " + t("daysBefore")}</label>`).join("")}
          </div>
        </div>
      </div>`,
      `<button class="btn btn-ghost" id="mCancel">${t("cancel")}</button><button class="btn btn-primary" id="mSave">${t("save")}</button>`);
    $("#mCancel").onclick = closeModal;
    $("#mSave").onclick = async () => {
      const offs = $$(".r-off").filter(c => c.checked).map(c => c.value).join(",");
      try {
        await tryApi("reminders.php", {
          action: "create", title: $("#f_title").value, kind: $("#f_kind").value,
          event_date: $("#f_event_date").value, offsets_days: offs || "30,14,7,3,1,0",
        });
        toast(t("saved")); closeModal(); renderView();
      } catch (e) {}
    };
  }

  else if (kind === "doc") {
    // need assets+subs lists for linking
    let assets = [], subs = [];
    try {
      [assets, subs] = await Promise.all([
        api("assets.php", { action: "list" }).then(r => r.assets),
        api("subscriptions.php", { action: "list" }).then(r => r.subscriptions),
      ]);
    } catch (e) {}
    const pre = edit || {};
    modalShell(t("uploadDoc"), `
      <form id="mForm">
        <div class="field"><label>${t("file")} (PDF · JPG · PNG · WEBP · ≤ 8MB) *</label>
          <input class="inp" type="file" id="f_file" accept=".pdf,.jpg,.jpeg,.png,.webp" required></div>
        <div class="field"><label>${t("docTitle")}</label><input class="inp" id="f_title" maxlength="190" dir="auto" placeholder="${t("optional")}"></div>
        <div class="form-grid">
          <div class="field"><label>${t("docType")}</label><select class="inp" id="f_doc_type">${catOpts(L.docTypes, "receipt")}</select></div>
          <div class="field"><label>${t("expires")}</label><input class="inp" type="date" id="f_expires"></div>
          ${pre.asset_id ? `<input type="hidden" id="f_asset_id" value="${pre.asset_id}">` : `
          <div class="field"><label>${t("linkAsset")}</label><select class="inp" id="f_asset_id"><option value="">—</option>${assets.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join("")}</select></div>`}
          ${pre.subscription_id ? `<input type="hidden" id="f_subscription_id" value="${pre.subscription_id}">` : `
          <div class="field"><label>${t("linkSub")}</label><select class="inp" id="f_subscription_id"><option value="">—</option>${subs.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join("")}</select></div>`}
        </div>
        <p style="font-size:.74rem;color:var(--ink-3)">🔒 ${t("uploadsPrivate")}</p>
      </form>`,
      `<button class="btn btn-ghost" id="mCancel">${t("cancel")}</button><button class="btn btn-primary" id="mSave">${ICONS.up}${t("uploadDoc")}</button>`);
    $("#mCancel").onclick = closeModal;
    $("#mSave").onclick = async () => {
      const f = $("#f_file").files[0];
      if (!f) { toast(S.lang === "fa" ? "فایل را انتخاب کن" : "choose a file", "err"); return; }
      const fd = new FormData();
      fd.append("action", "upload");
      fd.append("file", f);
      fd.append("title", $("#f_title").value);
      fd.append("doc_type", $("#f_doc_type").value);
      fd.append("expires", $("#f_expires").value);
      const ai = $("#f_asset_id"); if (ai) fd.append("asset_id", ai.value);
      const si = $("#f_subscription_id"); if (si) fd.append("subscription_id", si.value);
      const btn = $("#mSave"); btn.disabled = true; btn.textContent = "…";
      try {
        await tryApi("documents.php", fd, true);
        toast(t("saved")); closeModal(); renderView();
      } catch (e) { btn.disabled = false; btn.textContent = t("uploadDoc"); }
    };
  }

  else if (kind === "repair") {
    const pre = edit || {};
    modalShell(t("addRepair"), `
      <div class="form-grid">
        <div class="field full"><label>${t("problem")} *</label><input class="inp" id="f_problem" required maxlength="500" dir="auto"></div>
        <div class="field"><label>${t("repairDate")}</label><input class="inp" type="date" id="f_repair_date" value="${new Date().toISOString().slice(0, 10)}"></div>
        <div class="field"><label>${t("technician")}</label><input class="inp" id="f_technician" maxlength="190" dir="auto"></div>
        <div class="field"><label>${t("cost")}</label><input class="inp" type="number" step="0.01" min="0" id="f_cost" dir="ltr"></div>
        <div class="field"><label>${t("currency")}</label><select class="inp" id="f_currency">${selOpts(CUR, "USD")}</select></div>
        <div class="field full"><label>${t("parts")}</label><input class="inp" id="f_parts" maxlength="500" dir="auto"></div>
        <div class="field full"><label>${t("repairNotes")}</label><textarea class="inp" id="f_notes" maxlength="2000"></textarea></div>
        <div class="field full"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="f_remind" checked> ${S.lang === "fa" ? "یادآور بازبینی بعد از تعمیر بساز" : "create a follow-up reminder"}</label></div>
      </div>`,
      `<button class="btn btn-ghost" id="mCancel">${t("cancel")}</button><button class="btn btn-primary" id="mSave">${t("save")}</button>`);
    $("#mCancel").onclick = closeModal;
    $("#mSave").onclick = async () => {
      try {
        await tryApi("assets.php", {
          action: "repair_add", asset_id: pre.asset_id,
          problem: $("#f_problem").value, repair_date: $("#f_repair_date").value || null,
          technician: $("#f_technician").value, cost: $("#f_cost").value || null,
          currency: $("#f_currency").value, parts: $("#f_parts").value, notes: $("#f_notes").value,
          remind_check: $("#f_remind").checked ? 1 : 0,
        });
        toast(t("saved")); closeModal(); renderView();
      } catch (e) {}
    };
  }
}

/* ═══════════════ ICONS + BOOT ═══════════════ */
const ICONS = {
  overview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/></svg>',
  sub: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9"/><path d="M21 3v6h-6"/><path d="M12 7v5l3 3"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3v18h18"/><path d="M7 14l4-4 3 3 6-6"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  out: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  plus2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" style="width:15px;height:15px"><path d="M12 5v14M5 12h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></svg>',
};
const LOGO = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4v5c0 4.6-3.2 7.4-8 9-4.8-1.6-8-4.4-8-9V7l8-4z"/><path d="M9 12l2 2 4-4" stroke="#bfeee6"/></svg>';

/* boot */
routeFromHash();
render();
window.addEventListener("hashchange", () => { routeFromHash(); if (S.user) render(); });
