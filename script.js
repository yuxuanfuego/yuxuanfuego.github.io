const translations = {
  en: {
    skip: "Skip to content",
    navHome: "About",
    navPublications: "Publications",
    navProject: "Projects",
    navTurntable: "Turntable",
    bioOne: "I am an AI researcher and independent developer based in Shanghai.",
    bioTwo: "My research interests include agents and reinforcement learning.",
    bioThree:
      "My recent work explores proactive agents, robust learning under label noise, and AI for healthcare.",
    scholar: "Google Scholar",
    github: "GitHub",
    publicationsTitle: "Publications",
    projectTitle: "Projects",
    formalRefutationsDescription:
      "Dual-track Lean 4 formal paper verification, counterexample falsification, and kernel compliance auditing.",
    formalRefutationsMeta:
      "Pure Lean 4 + Mathlib · Open source (Apache-2.0) · Supported by MiniMax Fellow",
    formalRefutationsPapers: "Papers & counterexamples",
    formalRefutationsImageAlt:
      "formal-refutations dual-track Lean 4 verification and counterexample architecture",
    formalRefutationsImageLinkLabel: "View the formal-refutations project on GitHub",
    projectDescription:
      "A native clothesline for pages, files, app windows, and the things you want to return to.",
    projectMeta: "Local-first · Free and open source · macOS 14+ · Windows 10/11",
    projectView: "View project",
    projectRelease: "Latest release",
    projectImageAlt: "Hang Later desktop app with tasks hanging from a clothesline",
    projectImageLinkLabel: "View the Hang Later project on GitHub",
    pageDescription: "Yuxuan Fu is an AI researcher and independent developer based in Shanghai.",
    navigationLabel: "Primary navigation",
    languageLabel: "Language selection",
    homeLabel: "Yuxuan Fu — About",
    aboutLabel: "About Yuxuan Fu",
    portraitAlt: "Portrait image selected by Yuxuan Fu",
    turntableTitle: "Turntable",
    turntableCaption: "Beogram 4000c · Tangential Tracking · Walnut & Champagne Aluminum",
    vinylRackTitle: "Record Shelf",
    vinylRackCaption: "Drag a vinyl onto the platter, or click",
  },
  zh: {
    skip: "跳至正文",
    navHome: "关于",
    navPublications: "发表成果",
    navProject: "项目",
    navTurntable: "唱片机",
    bioOne: "我是一名常驻上海的人工智能研究者和独立开发者。",
    bioTwo: "我的研究方向包括智能体与强化学习。",
    bioThree: "我近期的工作聚焦于主动式智能体、标签噪声下的鲁棒学习，以及医疗人工智能。",
    scholar: "谷歌学术",
    github: "GitHub",
    publicationsTitle: "发表成果",
    projectTitle: "项目",
    formalRefutationsDescription:
      "基于 Lean 4 的双轨数学论文形式化验证、反例证伪与内核级合规审计引擎。",
    formalRefutationsMeta: "纯 Lean 4 + Mathlib · Apache-2.0 开源 · MiniMax Fellow 支持",
    formalRefutationsPapers: "论文与反例库",
    formalRefutationsImageAlt: "formal-refutations 双轨 Lean 4 形式化验证与反例探索架构图",
    formalRefutationsImageLinkLabel: "在 GitHub 上查看 formal-refutations 项目",
    projectDescription: "把网页、文件、App 窗口和稍后想做的事，先挂在桌面的一根晾衣绳上。",
    projectMeta: "本地优先 · 免费开源 · macOS 14+ · Windows 10/11",
    projectView: "了解项目",
    projectRelease: "下载最新版",
    projectImageAlt: "Hang Later 桌面应用，任务以纸片形式挂在晾衣绳上",
    projectImageLinkLabel: "在 GitHub 上查看 Hang Later 项目",
    pageDescription: "Yuxuan Fu 是一名常驻上海的人工智能研究者和独立开发者。",
    navigationLabel: "主导航",
    languageLabel: "语言选择",
    homeLabel: "Yuxuan Fu — 关于",
    aboutLabel: "关于 Yuxuan Fu",
    portraitAlt: "Yuxuan Fu 选用的个人图片",
    turntableTitle: "唱片机",
    turntableCaption: "Beogram 4000c · 切线循迹 · 胡桃木与香槟拉丝铝",
    vinylRackTitle: "黑胶唱片架",
    vinylRackCaption: "拖拽黑胶放到唱盘上，或点击切换",
  },
};

const languageButtons = document.querySelectorAll("[data-lang]");
const translatedElements = document.querySelectorAll("[data-i18n]");
const description = document.querySelector('meta[name="description"]');
const navigation = document.querySelector(".site-nav");
const languageSwitch = document.querySelector(".language-switch");
const siteName = document.querySelector(".site-name");
const profile = document.querySelector(".profile");
const portrait = document.querySelector(".portrait");
const formalRefutationsImage = document.querySelector('[data-project-image="formal-refutations"]');
const formalRefutationsLink = document.querySelector('[data-project-link="formal-refutations"]');
const hangLaterImage = document.querySelector('[data-project-image="hang-later"]');
const hangLaterLink = document.querySelector('[data-project-link="hang-later"]');
const navLinks = document.querySelectorAll(".nav-link");

function setActiveNav(sectionId) {
  navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.dataset.section === sectionId);
  });
}

function setLanguage(language) {
  const copy = translations[language] ?? translations.en;

  document.documentElement.lang = language;
  translatedElements.forEach((element) => {
    const key = element.dataset.i18n;
    if (copy[key]) element.textContent = copy[key];
  });

  description.setAttribute("content", copy.pageDescription);
  navigation.setAttribute("aria-label", copy.navigationLabel);
  languageSwitch.setAttribute("aria-label", copy.languageLabel);
  siteName.setAttribute("aria-label", copy.homeLabel);
  profile.setAttribute("aria-label", copy.aboutLabel);
  portrait.setAttribute("alt", copy.portraitAlt);
  formalRefutationsImage.setAttribute("alt", copy.formalRefutationsImageAlt);
  formalRefutationsLink.setAttribute("aria-label", copy.formalRefutationsImageLinkLabel);
  hangLaterImage.setAttribute("src", `assets/hang-later-${language}.png`);
  hangLaterImage.setAttribute("alt", copy.projectImageAlt);
  hangLaterLink.setAttribute("aria-label", copy.projectImageLinkLabel);

  languageButtons.forEach((button) => {
    const isActive = button.dataset.lang === language;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  window.dispatchEvent(new CustomEvent("homepage:languagechange", { detail: { language } }));
}

languageButtons.forEach((button) => {
  button.addEventListener("click", () => setLanguage(button.dataset.lang));
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => setActiveNav(link.dataset.section));
});

document.querySelectorAll('a[href="#home"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    setActiveNav("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
    history.replaceState(null, "", "#home");
  });
});
document.querySelector("#current-year").textContent = new Date().getFullYear();

setLanguage("en");
