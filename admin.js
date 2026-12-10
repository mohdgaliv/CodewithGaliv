import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import { auth, db, verifyAdminAuthorization } from "./firebase-config.js?v=3";

const DEFAULT_PROFILE = {
  greeting: "Hi, I'm",
  name: "Mohd Galiv",
  title: "Machine Learning Developer",
  description: "Passionate about creating intelligent solutions through Machine Learning and Web Development. Transforming data into insights and ideas into reality.",
  aboutHeading: "Machine Learning Enthusiast & Web Developer",
  aboutBio1: "Hello! I'm Mohd Galiv, a dedicated Machine Learning developer with a passion for creating intelligent and efficient solutions. I specialize in building machine learning models and developing modern web applications.",
  aboutBio2: "With expertise in Python, HTML, CSS, and JavaScript, I bridge the gap between data science and web development to create impactful digital experiences. My goal is to leverage technology to solve real-world problems and make a positive impact.",
  statsProjects: "10+",
  statsTechnologies: "5+",
  statsSatisfaction: "100%",
  profileImageUrl: "profile.jpg",
  resumeUrl: "resume.pdf.pdf",
  resumeFileName: "resume.pdf.pdf",
  email: "mohdgaliv@gmail.com",
  phone: "+91 7818899093",
  location: "Sambhal, UP, India",
  githubUrl: "https://github.com/mohdgaliv",
  linkedinUrl: "https://www.linkedin.com/in/mohd-galiv-gazi-457674370",
  instagramUrl: "https://www.instagram.com/galiv.tech101"
};

const DEFAULT_SKILLS = [
  { id: "default-python", name: "Python", category: "Programming", iconClass: "fab fa-python", percentage: 90, order: 1, visible: true },
  { id: "default-machine-learning", name: "Machine Learning", category: "AI/ML", iconClass: "fas fa-brain", percentage: 85, order: 2, visible: true },
  { id: "default-html", name: "HTML", category: "Web Development", iconClass: "fab fa-html5", percentage: 95, order: 3, visible: true },
  { id: "default-css", name: "CSS", category: "Web Development", iconClass: "fab fa-css3-alt", percentage: 90, order: 4, visible: true },
  { id: "default-javascript", name: "JavaScript", category: "Programming", iconClass: "fab fa-js", percentage: 85, order: 5, visible: true },
  { id: "default-data-science", name: "Data Science", category: "AI/ML", iconClass: "fas fa-database", percentage: 80, order: 6, visible: true }
];

const DEFAULT_PROJECTS = [
  {
    id: "default-image-classification-model",
    title: "Image Classification Model",
    description: "Deep learning model for image classification using TensorFlow and Keras",
    shortDescription: "Deep learning model for image classification using TensorFlow and Keras",
    detailedDescription: "Deep learning model for image classification using TensorFlow and Keras.",
    imageUrl: "p1.jpg",
    screenshotUrls: [],
    projectUrl: "https://github.com/mohdgaliv",
    githubUrl: "https://github.com/mohdgaliv",
    liveDemoUrl: "",
    tags: ["Python", "ML", "TensorFlow"],
    category: "AI / Machine Learning",
    featured: true,
    status: "Completed",
    published: true,
    order: 1
  },
  {
    id: "default-portfolio-website",
    title: "Portfolio Website",
    description: "Modern and responsive portfolio website with interactive elements",
    shortDescription: "Modern and responsive portfolio website with interactive elements",
    detailedDescription: "Modern and responsive portfolio website with interactive elements.",
    imageUrl: "p2.jpg",
    screenshotUrls: [],
    projectUrl: "https://github.com/mohdgaliv",
    githubUrl: "https://github.com/mohdgaliv",
    liveDemoUrl: "",
    tags: ["HTML", "CSS", "JavaScript"],
    category: "Web Development",
    featured: true,
    status: "Completed",
    published: true,
    order: 2
  },
  {
    id: "default-data-analysis-dashboard",
    title: "Data Analysis Dashboard",
    description: "Interactive dashboard for data visualization and analysis",
    shortDescription: "Interactive dashboard for data visualization and analysis",
    detailedDescription: "Interactive dashboard for data visualization and analysis.",
    imageUrl: "p4.jpg",
    screenshotUrls: [],
    projectUrl: "https://github.com/mohdgaliv",
    githubUrl: "https://github.com/mohdgaliv",
    liveDemoUrl: "",
    tags: ["Python", "Pandas", "Plotly"],
    category: "Data Science",
    featured: true,
    status: "Completed",
    published: true,
    order: 3
  }
];

const DEFAULT_SERVICES = [
  { id: "default-service-machine-learning", title: "Machine Learning", iconClass: "fas fa-robot", description: "Building intelligent ML models for prediction, classification, and data analysis to solve complex problems.", order: 1, active: true },
  { id: "default-service-web-development", title: "Web Development", iconClass: "fas fa-code", description: "Creating responsive and modern websites using latest web technologies and best practices.", order: 2, active: true },
  { id: "default-service-data-analysis", title: "Data Analysis", iconClass: "fas fa-chart-line", description: "Extracting valuable insights from data through comprehensive analysis and visualization.", order: 3, active: true },
  { id: "default-service-responsive-design", title: "Responsive Design", iconClass: "fas fa-mobile-alt", description: "Designing websites that work seamlessly across all devices and screen sizes.", order: 4, active: true },
  { id: "default-service-ai-solutions", title: "AI Solutions", iconClass: "fas fa-brain", description: "Implementing artificial intelligence solutions to automate and optimize business processes.", order: 5, active: true },
  { id: "default-service-custom-solutions", title: "Custom Solutions", iconClass: "fas fa-cogs", description: "Developing tailored solutions to meet specific business requirements and challenges.", order: 6, active: true }
];

const PROJECTS_PAGE_SIZE = 6;

const state = {
  user: null,
  profile: { ...DEFAULT_PROFILE },
  hasProfileDoc: false,
  cmsMeta: {
    profileMigrated: false,
    skillsMigrated: false,
    projectsMigrated: false,
    servicesMigrated: false
  },
  skills: [],
  projects: [],
  services: [],
  messages: [],
  migrationConflicts: [],
  messageFilter: "all",
  projectSearch: "",
  projectCategory: "all",
  projectStatus: "all",
  projectSort: "order",
  projectView: "cards",
  projectPage: 1,
  projectTagsDraft: [],
  skillSearch: "",
  skillCategory: "all",
  skillVisibility: "all",
  busy: false
};

// DOM References
const authGate = document.getElementById("authGate");
const adminShell = document.getElementById("adminShell");
const adminSidebar = document.getElementById("adminSidebar");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");
const openSidebarBtn = document.getElementById("openSidebarBtn");
const closeSidebarBtn = document.getElementById("closeSidebarBtn");
const pageHeading = document.getElementById("pageHeading");
const adminEmailDisplay = document.getElementById("adminEmailDisplay");
const adminUidStatus = document.getElementById("adminUidStatus");
const logoutBtn = document.getElementById("logoutBtn");
const globalAlert = document.getElementById("globalAlert");
const globalAlertText = document.getElementById("globalAlertText");
const unreadBadge = document.getElementById("unreadBadge");

const SECTION_TITLES = {
  overview: "Overview",
  profile: "Profile & About",
  skills: "Skills Management",
  projects: "Projects Management",
  services: "Services",
  resume: "Resume",
  messages: "Messages",
  settings: "Settings"
};

function isSafeUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://")) return trimmed.length > 8 && !/\s/.test(trimmed);
  return /^[a-zA-Z0-9_./-]+$/.test(trimmed) && !trimmed.startsWith("/") && !trimmed.includes("..");
}

function isValidIconClass(cls) {
  return typeof cls === "string" && /^fa[bsrl]?\s+fa-[a-z0-9-]+$/.test(cls.trim());
}

function toMillis(ts) {
  if (!ts) return 0;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (typeof ts.toDate === "function") return ts.toDate().getTime();
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? 0 : d.getTime();
}

function formatTimestamp(ts) {
  if (!ts) return "Not recorded";
  const date = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
  return Number.isNaN(date.getTime()) ? "Unknown time" : date.toLocaleString();
}

function sortByOrderAsc(items, labelKey = "title") {
  return [...items].sort((a, b) => {
    const oa = Number.isFinite(Number(a.order)) ? Number(a.order) : 9999;
    const ob = Number.isFinite(Number(b.order)) ? Number(b.order) : 9999;
    if (oa !== ob) return oa - ob;
    return String(a[labelKey] || "").localeCompare(String(b[labelKey] || ""));
  });
}

function normalizeText(str) {
  return String(str || "").trim().toLowerCase();
}

function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function showGlobalError(message) {
  if (!message) {
    globalAlert.hidden = true;
    globalAlertText.textContent = "";
    return;
  }
  globalAlertText.textContent = message;
  globalAlert.hidden = false;
}

function formatFirebaseError(err, operation) {
  const code = err?.code || "";
  console.error(`Admin [${operation}] error:`, code || err?.message || err);
  if (code === "permission-denied") {
    return "Permission denied by Firestore Security Rules. Publish the updated firestore.rules in Firebase Console and verify your UID is in /admins.";
  }
  if (code === "unavailable") {
    return "Firebase service temporarily unavailable. Check your network connection.";
  }
  return err?.message || `Failed to complete ${operation}.`;
}

function askConfirmation(title, message) {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirmModal");
    const titleEl = document.getElementById("confirmModalTitle");
    const msgEl = document.getElementById("confirmModalMessage");
    const cancelBtn = document.getElementById("confirmCancelBtn");
    const proceedBtn = document.getElementById("confirmProceedBtn");

    titleEl.textContent = title;
    msgEl.textContent = message;
    modal.hidden = false;

    const cleanup = (result) => {
      modal.hidden = true;
      cancelBtn.removeEventListener("click", onCancel);
      proceedBtn.removeEventListener("click", onProceed);
      resolve(result);
    };

    const onCancel = () => cleanup(false);
    const onProceed = () => cleanup(true);

    cancelBtn.addEventListener("click", onCancel);
    proceedBtn.addEventListener("click", onProceed);
  });
}

function switchSection(sectionKey) {
  document.querySelectorAll(".admin-panel").forEach((panel) => {
    panel.hidden = panel.id !== `panel-${sectionKey}`;
  });
  document.querySelectorAll(".sidebar-nav .nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === sectionKey);
  });
  pageHeading.textContent = SECTION_TITLES[sectionKey] || "Dashboard";
  adminSidebar.classList.remove("open");
  sidebarBackdrop.classList.remove("open");
}

function updateIconPreview(inputId, previewId) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  if (!input || !preview) return;
  preview.replaceChildren();
  const val = input.value.trim();
  if (isValidIconClass(val)) {
    const icon = document.createElement("i");
    icon.className = val;
    preview.appendChild(icon);
  }
}

// Navigation Listeners
document.querySelectorAll(".sidebar-nav .nav-item").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.section));
});

document.querySelectorAll("[data-nav-target]").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.navTarget));
});

document.getElementById("quickAddProjectBtn").addEventListener("click", () => {
  switchSection("projects");
  openProjectModal();
});

document.getElementById("quickAddSkillBtn").addEventListener("click", () => {
  switchSection("skills");
  openSkillModal();
});

openSidebarBtn.addEventListener("click", () => {
  adminSidebar.classList.add("open");
  sidebarBackdrop.classList.add("open");
});

const closeSidebar = () => {
  adminSidebar.classList.remove("open");
  sidebarBackdrop.classList.remove("open");
};
closeSidebarBtn.addEventListener("click", closeSidebar);
sidebarBackdrop.addEventListener("click", closeSidebar);

document.querySelectorAll(".icon-presets").forEach((group) => {
  const targetId = group.dataset.target;
  const previewId = group.dataset.preview;
  group.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(targetId);
      if (target) {
        target.value = btn.dataset.icon;
        updateIconPreview(targetId, previewId);
      }
    });
  });
});

document.getElementById("skillIconClass").addEventListener("input", () => {
  updateIconPreview("skillIconClass", "skillIconPreview");
});
document.getElementById("serviceIconClass").addEventListener("input", () => {
  updateIconPreview("serviceIconClass", "serviceIconPreview");
});

async function handleLogout() {
  await signOut(auth);
  window.location.replace("admin-login.html");
}

logoutBtn.addEventListener("click", handleLogout);
document.getElementById("settingsLogoutBtn").addEventListener("click", handleLogout);

// DATA LOADING (Client-side sorting so docs without `order` never get excluded)
async function loadProfile() {
  const snap = await getDoc(doc(db, "siteConfig", "profile"));
  state.hasProfileDoc = snap.exists();
  state.profile = snap.exists() ? { ...DEFAULT_PROFILE, ...snap.data() } : { ...DEFAULT_PROFILE };
  renderProfileForm();
  renderResumePanel();
}

async function loadCmsMeta() {
  try {
    const snap = await getDoc(doc(db, "siteConfig", "cmsMeta"));
    if (snap.exists()) {
      state.cmsMeta = {
        profileMigrated: false,
        skillsMigrated: false,
        projectsMigrated: false,
        servicesMigrated: false,
        ...snap.data()
      };
    }
  } catch (err) {
    console.warn("Unable to read siteConfig/cmsMeta:", err?.code || err?.message);
  }
}

async function loadSkills() {
  const snap = await getDocs(collection(db, "skills"));
  state.skills = sortByOrderAsc(
    snap.docs.map((d) => ({ id: d.id, ...d.data() })),
    "name"
  );
  populateSkillCategoryFilter();
  renderSkillsList();
}

async function loadProjects() {
  const snap = await getDocs(collection(db, "projects"));
  state.projects = sortByOrderAsc(
    snap.docs.map((d) => ({ id: d.id, ...d.data() })),
    "title"
  );
  populateProjectCategoryFilter();
  renderProjectsList();
}

async function loadServices() {
  const snap = await getDocs(collection(db, "services"));
  state.services = sortByOrderAsc(
    snap.docs.map((d) => ({ id: d.id, ...d.data() })),
    "title"
  );
  renderServicesList();
}

async function loadMessages() {
  const snap = await getDocs(query(collection(db, "messages"), orderBy("createdAt", "desc")));
  state.messages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderMessagesList();
}

// IDEMPOTENT MIGRATION & CONFLICT DETECTION
function detectStaticConflicts() {
  const conflicts = [];

  for (const defProj of DEFAULT_PROJECTS) {
    const byId = state.projects.find((p) => p.id === defProj.id);
    if (byId) continue;

    const byTitle = state.projects.find((p) => normalizeText(p.title) === normalizeText(defProj.title));
    if (byTitle) {
      const sameDesc = normalizeText(byTitle.shortDescription || byTitle.description) === normalizeText(defProj.shortDescription);
      const sameImg = String(byTitle.imageUrl || "").trim() === defProj.imageUrl;
      if (!sameDesc || !sameImg) {
        conflicts.push({
          key: `project:${defProj.id}`,
          type: "project",
          defaultItem: defProj,
          existingItem: byTitle
        });
      }
    }
  }

  for (const defSkill of DEFAULT_SKILLS) {
    const byId = state.skills.find((s) => s.id === defSkill.id);
    if (byId) continue;

    const byName = state.skills.find((s) => normalizeText(s.name) === normalizeText(defSkill.name));
    if (byName && Number(byName.percentage) !== defSkill.percentage) {
      conflicts.push({
        key: `skill:${defSkill.id}`,
        type: "skill",
        defaultItem: defSkill,
        existingItem: byName
      });
    }
  }

  state.migrationConflicts = conflicts;
}

async function runIdempotentMigration({ scopes = ["profile", "skills", "projects", "services"], autoOnly = false } = {}) {
  let createdCount = 0;
  const metaUpdate = {};

  if (scopes.includes("profile") && (!autoOnly || !state.cmsMeta.profileMigrated)) {
    if (!state.hasProfileDoc) {
      await setDoc(doc(db, "siteConfig", "profile"), {
        ...DEFAULT_PROFILE,
        updatedAt: serverTimestamp()
      });
      createdCount++;
    }
    metaUpdate.profileMigrated = true;
  }

  if (scopes.includes("skills") && (!autoOnly || !state.cmsMeta.skillsMigrated)) {
    for (const defSkill of DEFAULT_SKILLS) {
      const existsById = state.skills.some((s) => s.id === defSkill.id);
      const existsByName = state.skills.some((s) => normalizeText(s.name) === normalizeText(defSkill.name));
      if (!existsById && !existsByName) {
        const { id, ...fields } = defSkill;
        await setDoc(doc(db, "skills", id), {
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        createdCount++;
      }
    }
    metaUpdate.skillsMigrated = true;
  }

  if (scopes.includes("projects") && (!autoOnly || !state.cmsMeta.projectsMigrated)) {
    for (const defProj of DEFAULT_PROJECTS) {
      const existsById = state.projects.some((p) => p.id === defProj.id);
      const existsByTitle = state.projects.some((p) => normalizeText(p.title) === normalizeText(defProj.title));
      if (!existsById && !existsByTitle) {
        const { id, ...fields } = defProj;
        await setDoc(doc(db, "projects", id), {
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        createdCount++;
      }
    }
    metaUpdate.projectsMigrated = true;
  }

  if (scopes.includes("services") && (!autoOnly || !state.cmsMeta.servicesMigrated)) {
    for (const defService of DEFAULT_SERVICES) {
      const existsById = state.services.some((sv) => sv.id === defService.id);
      const existsByTitle = state.services.some((sv) => normalizeText(sv.title) === normalizeText(defService.title));
      if (!existsById && !existsByTitle) {
        const { id, ...fields } = defService;
        await setDoc(doc(db, "services", id), {
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        createdCount++;
      }
    }
    metaUpdate.servicesMigrated = true;
  }

  if (Object.keys(metaUpdate).length > 0) {
    try {
      await setDoc(
        doc(db, "siteConfig", "cmsMeta"),
        {
          ...state.cmsMeta,
          ...metaUpdate,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
      state.cmsMeta = { ...state.cmsMeta, ...metaUpdate };
    } catch (err) {
      console.warn("Unable to update siteConfig/cmsMeta:", err?.code || err?.message);
    }
  }

  return createdCount;
}

function renderConflictBoxes() {
  const overviewBox = document.getElementById("migrationConflictBox");
  const projectBanner = document.getElementById("projectMigrationConflictBanner");

  if (state.migrationConflicts.length === 0) {
    overviewBox.hidden = true;
    overviewBox.replaceChildren();
    projectBanner.hidden = true;
    projectBanner.replaceChildren();
    return;
  }

  overviewBox.hidden = false;
  overviewBox.replaceChildren();

  const header = document.createElement("p");
  header.style.fontWeight = "700";
  header.style.fontSize = "0.9rem";
  header.textContent = `Detected ${state.migrationConflicts.length} static/Firestore mismatch(es). Both records are preserved until you choose:`;
  overviewBox.appendChild(header);

  for (const conflict of state.migrationConflicts) {
    const item = document.createElement("div");
    item.className = "conflict-item";

    const title = document.createElement("div");
    title.style.fontWeight = "700";
    title.textContent = `${conflict.type.toUpperCase()}: "${conflict.defaultItem.title || conflict.defaultItem.name}"`;

    const desc = document.createElement("p");
    desc.style.margin = "0.25rem 0 0.6rem";
    desc.textContent = `Existing Firestore doc (${conflict.existingItem.id}) differs from static HTML baseline (${conflict.defaultItem.id}). Neither was overwritten.`;

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "0.5rem";
    actions.style.flexWrap = "wrap";

    const keepBtn = document.createElement("button");
    keepBtn.type = "button";
    keepBtn.className = "btn btn-secondary btn-sm";
    keepBtn.textContent = "Keep Existing Only";
    keepBtn.addEventListener("click", () => {
      state.migrationConflicts = state.migrationConflicts.filter((c) => c.key !== conflict.key);
      renderConflictBoxes();
      showToast("Preserved existing Firestore record.");
    });

    const importBothBtn = document.createElement("button");
    importBothBtn.type = "button";
    importBothBtn.className = "btn btn-outline btn-sm";
    importBothBtn.textContent = "Import Static Copy Separately";
    importBothBtn.addEventListener("click", async () => {
      try {
        const col = conflict.type === "project" ? "projects" : "skills";
        const { id, ...fields } = conflict.defaultItem;
        await setDoc(doc(db, col, id), {
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        await loadAllData({ skipAutoMigration: true });
        showToast("Imported static copy as a separate document.");
      } catch (err) {
        showToast(formatFirebaseError(err, "importing static copy"), "error");
      }
    });

    actions.append(keepBtn, importBothBtn);
    item.append(title, desc, actions);
    overviewBox.appendChild(item);
  }

  const projectConflicts = state.migrationConflicts.filter((c) => c.type === "project");
  if (projectConflicts.length > 0) {
    projectBanner.hidden = false;
    projectBanner.replaceChildren();
    const icon = document.createElement("i");
    icon.className = "fas fa-triangle-exclamation";
    const span = document.createElement("span");
    span.textContent = `${projectConflicts.length} static project(s) differed from existing Firestore records with matching titles; both were preserved safely. Resolve in Overview -> Portfolio Sync.`;
    projectBanner.append(icon, span);
  } else {
    projectBanner.hidden = true;
  }
}

// OVERVIEW METRICS, GLOBAL SEARCH & ACTIVITY
function updateOverviewDashboard() {
  const totalProjects = state.projects.length;
  const publishedProjects = state.projects.filter((p) => p.published !== false).length;
  const draftProjects = totalProjects - publishedProjects;
  const visibleSkills = state.skills.filter((s) => s.visible !== false).length;
  const activeServices = state.services.filter((sv) => sv.active !== false).length;
  const totalMessages = state.messages.length;
  const unreadMessages = state.messages.filter((m) => !m.read).length;

  document.getElementById("kpiTotalProjects").textContent = String(totalProjects);
  document.getElementById("kpiProjectsMeta").textContent = `Projects (${draftProjects} draft)`;
  document.getElementById("kpiPublishedProjects").textContent = String(publishedProjects);
  document.getElementById("kpiSkills").textContent = String(state.skills.length);
  document.getElementById("kpiSkillsMeta").textContent = `Skills (${visibleSkills} visible)`;
  document.getElementById("kpiServices").textContent = String(state.services.length);
  document.getElementById("kpiServicesMeta").textContent = `Services (${activeServices} active)`;
  document.getElementById("kpiUnreadMessages").textContent = String(unreadMessages);
  document.getElementById("kpiMessagesLabel").textContent = `Unread (${totalMessages} total)`;

  const resumeUrl = isSafeUrl(state.profile.resumeUrl) ? state.profile.resumeUrl : "resume.pdf.pdf";
  const isCustomHttps = resumeUrl.startsWith("https://");
  document.getElementById("kpiResumeStatus").textContent = isCustomHttps ? "HTTPS PDF" : "Local PDF";
  document.getElementById("kpiResumeName").textContent = state.profile.resumeFileName || deriveLabelFromUrl(resumeUrl);

  unreadBadge.textContent = String(unreadMessages);
  unreadBadge.hidden = unreadMessages === 0;

  const missingProjects = DEFAULT_PROJECTS.filter(
    (dp) => !state.projects.some((p) => p.id === dp.id || normalizeText(p.title) === normalizeText(dp.title))
  ).length;
  const missingSkills = DEFAULT_SKILLS.filter(
    (ds) => !state.skills.some((s) => s.id === ds.id || normalizeText(s.name) === normalizeText(ds.name))
  ).length;
  const missingServices = DEFAULT_SERVICES.filter(
    (dv) => !state.services.some((sv) => sv.id === dv.id || normalizeText(sv.title) === normalizeText(dv.title))
  ).length;

  const summary = document.getElementById("migrationStatusSummary");
  if (!state.hasProfileDoc || missingProjects > 0 || missingSkills > 0 || missingServices > 0) {
    summary.textContent = `Unmigrated static items available: ${state.hasProfileDoc ? 0 : 1} profile, ${missingProjects} project(s), ${missingSkills} skill(s), ${missingServices} service(s). Click Sync below to import missing items without touching existing records.`;
  } else {
    summary.textContent = `All ${DEFAULT_PROJECTS.length} static portfolio projects, ${DEFAULT_SKILLS.length} skills, ${DEFAULT_SERVICES.length} services, and profile settings are synced in Firestore.`;
  }

  renderRecentActivity();
  renderConflictBoxes();
}

function renderRecentActivity() {
  const container = document.getElementById("recentActivityList");
  container.replaceChildren();

  const entries = [];
  for (const p of state.projects) {
    const ms = Math.max(toMillis(p.updatedAt), toMillis(p.createdAt));
    if (ms) {
      entries.push({
        label: `Project: ${p.title}`,
        sub: p.published === false ? "Draft" : p.status || "Completed",
        ms,
        ts: p.updatedAt || p.createdAt,
        action: () => {
          switchSection("projects");
          openProjectModal(p);
        }
      });
    }
  }
  for (const s of state.skills) {
    const ms = Math.max(toMillis(s.updatedAt), toMillis(s.createdAt));
    if (ms) {
      entries.push({
        label: `Skill: ${s.name}`,
        sub: `${s.percentage ?? 0}%${s.visible === false ? " (Hidden)" : ""}`,
        ms,
        ts: s.updatedAt || s.createdAt,
        action: () => {
          switchSection("skills");
          openSkillModal(s);
        }
      });
    }
  }
  for (const sv of state.services) {
    const ms = Math.max(toMillis(sv.updatedAt), toMillis(sv.createdAt));
    if (ms) {
      entries.push({
        label: `Service: ${sv.title}`,
        sub: sv.active === false ? "Inactive" : "Active",
        ms,
        ts: sv.updatedAt || sv.createdAt,
        action: () => switchSection("services")
      });
    }
  }
  for (const m of state.messages) {
    const ms = toMillis(m.createdAt);
    if (ms) {
      entries.push({
        label: `Message from ${m.name}`,
        sub: m.read ? "Read" : "Unread",
        ms,
        ts: m.createdAt,
        action: () => switchSection("messages")
      });
    }
  }

  entries.sort((a, b) => b.ms - a.ms);
  const top = entries.slice(0, 6);

  if (top.length === 0) {
    const empty = document.createElement("p");
    empty.className = "field-hint";
    empty.textContent = "No recent timestamps recorded yet. Updates to projects, skills, or messages will appear here.";
    container.appendChild(empty);
    return;
  }

  for (const entry of top) {
    const row = document.createElement("div");
    row.className = "activity-item";
    row.style.cursor = "pointer";
    row.addEventListener("click", entry.action);

    const left = document.createElement("div");
    const title = document.createElement("div");
    title.className = "activity-title";
    title.textContent = entry.label;
    const sub = document.createElement("div");
    sub.className = "field-hint";
    sub.textContent = entry.sub;
    left.append(title, sub);

    const right = document.createElement("div");
    right.className = "activity-meta";
    right.textContent = formatTimestamp(entry.ts);

    row.append(left, right);
    container.appendChild(row);
  }
}

document.getElementById("overviewSearchInput").addEventListener("input", (e) => {
  const q = normalizeText(e.target.value);
  const resultsEl = document.getElementById("overviewSearchResults");
  resultsEl.replaceChildren();

  if (!q) {
    resultsEl.hidden = true;
    return;
  }

  const matches = [];
  for (const p of state.projects) {
    const hay = normalizeText(`${p.title} ${p.shortDescription || p.description} ${p.category} ${(p.tags || []).join(" ")}`);
    if (hay.includes(q)) {
      matches.push({
        type: "Project",
        title: p.title,
        meta: p.published === false ? "Draft" : "Published",
        onClick: () => {
          switchSection("projects");
          openProjectModal(p);
        }
      });
    }
  }
  for (const s of state.skills) {
    const hay = normalizeText(`${s.name} ${s.category}`);
    if (hay.includes(q)) {
      matches.push({
        type: "Skill",
        title: s.name,
        meta: `${s.percentage ?? 0}%`,
        onClick: () => {
          switchSection("skills");
          openSkillModal(s);
        }
      });
    }
  }
  for (const sv of state.services) {
    const hay = normalizeText(`${sv.title} ${sv.description}`);
    if (hay.includes(q)) {
      matches.push({
        type: "Service",
        title: sv.title,
        meta: sv.active === false ? "Inactive" : "Active",
        onClick: () => switchSection("services")
      });
    }
  }
  for (const m of state.messages) {
    const hay = normalizeText(`${m.name} ${m.email} ${m.subject} ${m.message}`);
    if (hay.includes(q)) {
      matches.push({
        type: "Message",
        title: `${m.subject || "(No subject)"} — ${m.name}`,
        meta: m.read ? "Read" : "Unread",
        onClick: () => switchSection("messages")
      });
    }
  }

  resultsEl.hidden = false;
  if (matches.length === 0) {
    const none = document.createElement("p");
    none.className = "field-hint";
    none.textContent = "No matching CMS records found.";
    resultsEl.appendChild(none);
    return;
  }

  for (const match of matches.slice(0, 8)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "search-result-btn";
    btn.addEventListener("click", match.onClick);

    const left = document.createElement("span");
    left.textContent = `[${match.type}] ${match.title}`;
    const right = document.createElement("span");
    right.className = "status-badge badge-neutral";
    right.textContent = match.meta;
    btn.append(left, right);
    resultsEl.appendChild(btn);
  }
});

async function loadAllData({ skipAutoMigration = false } = {}) {
  showGlobalError("");
  try {
    await Promise.all([loadCmsMeta(), loadProfile(), loadSkills(), loadProjects(), loadServices(), loadMessages()]);

    if (
      !skipAutoMigration
      && (
        !state.cmsMeta.profileMigrated
        || !state.cmsMeta.skillsMigrated
        || !state.cmsMeta.projectsMigrated
        || !state.cmsMeta.servicesMigrated
      )
    ) {
      const migrated = await runIdempotentMigration({ autoOnly: true });
      if (migrated > 0) {
        await Promise.all([loadProfile(), loadSkills(), loadProjects(), loadServices()]);
        showToast(`Synced ${migrated} existing static portfolio item(s) to Firestore.`);
      }
    }

    detectStaticConflicts();
    updateOverviewDashboard();
  } catch (err) {
    showGlobalError(formatFirebaseError(err, "loading dashboard data"));
  }
}

document.getElementById("refreshAllBtn").addEventListener("click", async () => {
  await loadAllData({ skipAutoMigration: true });
  showToast("Dashboard data refreshed.");
});

async function handleSyncAction(scopes, buttonEl, label) {
  if (state.busy) return;
  state.busy = true;
  if (buttonEl) buttonEl.disabled = true;
  try {
    const created = await runIdempotentMigration({ scopes, autoOnly: false });
    await loadAllData({ skipAutoMigration: true });
    showToast(
      created > 0
        ? `Imported ${created} missing ${label} into Firestore.`
        : `All static ${label} are already synced in Firestore.`
    );
  } catch (err) {
    showToast(formatFirebaseError(err, `syncing ${label}`), "error");
  } finally {
    state.busy = false;
    if (buttonEl) buttonEl.disabled = false;
  }
}

document.getElementById("seedDefaultsBtn").addEventListener("click", (e) => {
  handleSyncAction(["profile", "skills", "projects", "services"], e.currentTarget, "portfolio records");
});

document.getElementById("syncProjectsBtn").addEventListener("click", (e) => {
  handleSyncAction(["projects"], e.currentTarget, "static projects");
});

document.getElementById("syncSkillsBtn").addEventListener("click", (e) => {
  handleSyncAction(["skills"], e.currentTarget, "static skills");
});

// PROFILE & RESUME
function renderProfileForm() {
  const p = state.profile;
  document.getElementById("profGreeting").value = p.greeting || "";
  document.getElementById("profName").value = p.name || "";
  document.getElementById("profTitle").value = p.title || "";
  document.getElementById("profDescription").value = p.description || "";
  document.getElementById("profAboutHeading").value = p.aboutHeading || "";
  document.getElementById("profAboutBio1").value = p.aboutBio1 || "";
  document.getElementById("profAboutBio2").value = p.aboutBio2 || "";
  document.getElementById("profStatProjects").value = p.statsProjects || "";
  document.getElementById("profStatTech").value = p.statsTechnologies || "";
  document.getElementById("profStatSatisfaction").value = p.statsSatisfaction || "";
  document.getElementById("profEmail").value = p.email || "";
  document.getElementById("profPhone").value = p.phone || "";
  document.getElementById("profLocation").value = p.location || "";
  document.getElementById("profGithub").value = p.githubUrl || "";
  document.getElementById("profLinkedin").value = p.linkedinUrl || "";
  document.getElementById("profInstagram").value = p.instagramUrl || "";
  const profileUrl = isSafeUrl(p.profileImageUrl) ? p.profileImageUrl : "profile.jpg";
  document.getElementById("profImageUrl").value = p.profileImageUrl || "profile.jpg";
  document.getElementById("profileImagePreview").src = profileUrl;
}

function buildProfilePayloadFromForm(overrides = {}) {
  const payload = {
    greeting: document.getElementById("profGreeting").value.trim(),
    name: document.getElementById("profName").value.trim(),
    title: document.getElementById("profTitle").value.trim(),
    description: document.getElementById("profDescription").value.trim(),
    aboutHeading: document.getElementById("profAboutHeading").value.trim(),
    aboutBio1: document.getElementById("profAboutBio1").value.trim(),
    aboutBio2: document.getElementById("profAboutBio2").value.trim(),
    statsProjects: document.getElementById("profStatProjects").value.trim(),
    statsTechnologies: document.getElementById("profStatTech").value.trim(),
    statsSatisfaction: document.getElementById("profStatSatisfaction").value.trim(),
    email: document.getElementById("profEmail").value.trim(),
    phone: document.getElementById("profPhone").value.trim(),
    location: document.getElementById("profLocation").value.trim(),
    githubUrl: document.getElementById("profGithub").value.trim(),
    linkedinUrl: document.getElementById("profLinkedin").value.trim(),
    instagramUrl: document.getElementById("profInstagram").value.trim(),
    profileImageUrl: document.getElementById("profImageUrl").value.trim() || "profile.jpg",
    resumeUrl: state.profile.resumeUrl || "resume.pdf.pdf",
    resumeFileName: state.profile.resumeFileName || "resume.pdf.pdf",
    ...overrides,
    updatedAt: serverTimestamp()
  };

  const urlFields = ["githubUrl", "linkedinUrl", "instagramUrl", "profileImageUrl", "resumeUrl"];
  for (const field of urlFields) {
    if (payload[field] && !isSafeUrl(payload[field])) {
      throw new Error(`Invalid URL in ${field}. Use https:// or a safe relative asset path.`);
    }
  }
  return payload;
}

document.getElementById("profileForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (state.busy) return;
  state.busy = true;
  const btn = document.getElementById("saveProfileBtn");
  btn.disabled = true;

  try {
    const payload = buildProfilePayloadFromForm();
    await setDoc(doc(db, "siteConfig", "profile"), payload);
    await loadProfile();
    updateOverviewDashboard();
    showToast("Profile updated successfully.");
  } catch (err) {
    showToast(formatFirebaseError(err, "saving profile"), "error");
  } finally {
    state.busy = false;
    btn.disabled = false;
  }
});

document.getElementById("profImageUrl").addEventListener("input", (e) => {
  const val = e.target.value.trim();
  const preview = document.getElementById("profileImagePreview");
  preview.dataset.fallbackApplied = "";
  preview.src = isSafeUrl(val) ? val : "profile.jpg";
});

document.getElementById("profileImagePreview").addEventListener("error", (e) => {
  if (e.currentTarget.dataset.fallbackApplied === "1") return;
  e.currentTarget.dataset.fallbackApplied = "1";
  e.currentTarget.src = "profile.jpg";
});

function buildSavedProfileUpdatePayload(overrides = {}) {
  const base = { ...DEFAULT_PROFILE, ...state.profile, ...overrides };
  return {
    greeting: String(base.greeting || DEFAULT_PROFILE.greeting).trim(),
    name: String(base.name || DEFAULT_PROFILE.name).trim(),
    title: String(base.title || DEFAULT_PROFILE.title).trim(),
    description: String(base.description || DEFAULT_PROFILE.description).trim(),
    aboutHeading: String(base.aboutHeading || DEFAULT_PROFILE.aboutHeading).trim(),
    aboutBio1: String(base.aboutBio1 || DEFAULT_PROFILE.aboutBio1).trim(),
    aboutBio2: String(base.aboutBio2 || DEFAULT_PROFILE.aboutBio2).trim(),
    statsProjects: String(base.statsProjects || DEFAULT_PROFILE.statsProjects).trim(),
    statsTechnologies: String(base.statsTechnologies || DEFAULT_PROFILE.statsTechnologies).trim(),
    statsSatisfaction: String(base.statsSatisfaction || DEFAULT_PROFILE.statsSatisfaction).trim(),
    profileImageUrl: String(base.profileImageUrl || "profile.jpg").trim(),
    resumeUrl: String(base.resumeUrl || "resume.pdf.pdf").trim(),
    resumeFileName: String(base.resumeFileName || "resume.pdf.pdf").trim(),
    email: String(base.email || DEFAULT_PROFILE.email).trim(),
    phone: String(base.phone || DEFAULT_PROFILE.phone).trim(),
    location: String(base.location || DEFAULT_PROFILE.location).trim(),
    githubUrl: String(base.githubUrl || "").trim(),
    linkedinUrl: String(base.linkedinUrl || "").trim(),
    instagramUrl: String(base.instagramUrl || "").trim(),
    updatedAt: serverTimestamp()
  };
}

function deriveLabelFromUrl(url) {
  if (!url) return "resume.pdf.pdf";
  try {
    if (url.startsWith("https://")) {
      const parsed = new URL(url);
      const segment = parsed.pathname.split("/").filter(Boolean).pop();
      return (segment || parsed.hostname).slice(0, 160);
    }
  } catch {
    // fallback
  }
  return url.slice(0, 160);
}

function renderResumePanel() {
  const url = isSafeUrl(state.profile.resumeUrl) ? state.profile.resumeUrl : "resume.pdf.pdf";
  const name = state.profile.resumeFileName || deriveLabelFromUrl(url);
  document.getElementById("currentResumeName").textContent = name;
  document.getElementById("viewResumeLink").href = url;
  document.getElementById("resumeUrlInput").value = url;
  document.getElementById("resumeFileNameInput").value = state.profile.resumeFileName || "";
}

document.getElementById("resumeForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (state.busy) return;

  const resumeUrl = document.getElementById("resumeUrlInput").value.trim();
  const customLabel = document.getElementById("resumeFileNameInput").value.trim();

  if (!isSafeUrl(resumeUrl)) {
    showToast("Resume URL must use https:// or a safe local asset path (e.g., resume.pdf.pdf).", "error");
    return;
  }

  state.busy = true;
  const btn = document.getElementById("saveResumeBtn");
  btn.disabled = true;

  try {
    const resumeFileName = (customLabel || deriveLabelFromUrl(resumeUrl)).slice(0, 160);
    const payload = buildSavedProfileUpdatePayload({ resumeUrl, resumeFileName });
    await setDoc(doc(db, "siteConfig", "profile"), payload);
    await loadProfile();
    updateOverviewDashboard();
    showToast("Resume URL saved and published.");
  } catch (err) {
    showToast(formatFirebaseError(err, "saving resume URL"), "error");
  } finally {
    state.busy = false;
    btn.disabled = false;
  }
});

document.getElementById("resetResumeBtn").addEventListener("click", async () => {
  if (state.busy) return;
  const confirmed = await askConfirmation(
    "Revert to Local Fallback Resume?",
    "This updates the active resume link in Firestore back to the bundled local file resume.pdf.pdf."
  );
  if (!confirmed) return;

  state.busy = true;
  try {
    const payload = buildSavedProfileUpdatePayload({
      resumeUrl: "resume.pdf.pdf",
      resumeFileName: "resume.pdf.pdf"
    });
    await setDoc(doc(db, "siteConfig", "profile"), payload);
    await loadProfile();
    updateOverviewDashboard();
    showToast("Reverted resume to local fallback (resume.pdf.pdf).");
  } catch (err) {
    showToast(formatFirebaseError(err, "resetting resume"), "error");
  } finally {
    state.busy = false;
  }
});

// SKILLS MANAGEMENT (Modal, Search/Filter, Inline Reorder, Visibility Toggle)
function populateSkillCategoryFilter() {
  const select = document.getElementById("skillCategoryFilter");
  const current = select.value;
  const categories = [...new Set(state.skills.map((s) => (s.category || "Uncategorized").trim()).filter(Boolean))].sort();
  select.replaceChildren();

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All Categories";
  select.appendChild(allOpt);

  for (const cat of categories) {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  }
  select.value = categories.includes(current) ? current : "all";
  state.skillCategory = select.value;
}

function openSkillModal(skill = null) {
  const modal = document.getElementById("skillModal");
  if (skill) {
    document.getElementById("skillModalTitle").textContent = `Edit Skill: ${skill.name}`;
    document.getElementById("skillEditId").value = skill.id;
    document.getElementById("skillName").value = skill.name || "";
    document.getElementById("skillCategory").value = skill.category || "Programming";
    document.getElementById("skillPercentage").value = String(skill.percentage ?? 80);
    document.getElementById("skillOrder").value = String(skill.order ?? 1);
    document.getElementById("skillIconClass").value = skill.iconClass || "fas fa-code";
    document.getElementById("skillVisible").checked = skill.visible !== false;
  } else {
    document.getElementById("skillModalTitle").textContent = "Add New Skill";
    document.getElementById("skillEditId").value = "";
    document.getElementById("skillName").value = "";
    document.getElementById("skillCategory").value = "Programming";
    document.getElementById("skillPercentage").value = "85";
    const maxOrder = state.skills.reduce((max, s) => Math.max(max, Number(s.order) || 0), 0);
    document.getElementById("skillOrder").value = String(maxOrder + 1);
    document.getElementById("skillIconClass").value = "fas fa-code";
    document.getElementById("skillVisible").checked = true;
  }
  updateIconPreview("skillIconClass", "skillIconPreview");
  modal.hidden = false;
  document.getElementById("skillName").focus();
}

function closeSkillModal() {
  document.getElementById("skillModal").hidden = true;
}

document.getElementById("openAddSkillBtn").addEventListener("click", () => openSkillModal(null));
document.getElementById("skillsEmptyAddBtn").addEventListener("click", () => openSkillModal(null));
document.getElementById("closeSkillModalBtn").addEventListener("click", closeSkillModal);
document.getElementById("cancelSkillModalBtn").addEventListener("click", closeSkillModal);
document.getElementById("skillModal").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) closeSkillModal();
});

document.getElementById("skillSearchInput").addEventListener("input", (e) => {
  state.skillSearch = e.target.value;
  renderSkillsList();
});
document.getElementById("skillCategoryFilter").addEventListener("change", (e) => {
  state.skillCategory = e.target.value;
  renderSkillsList();
});
document.getElementById("skillVisibilityFilter").addEventListener("change", (e) => {
  state.skillVisibility = e.target.value;
  renderSkillsList();
});

document.getElementById("skillForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (state.busy) return;

  const editId = document.getElementById("skillEditId").value.trim();
  const name = document.getElementById("skillName").value.trim();
  const category = document.getElementById("skillCategory").value.trim() || "General";
  const iconClass = document.getElementById("skillIconClass").value.trim();
  const percentage = Number(document.getElementById("skillPercentage").value);
  const order = Number(document.getElementById("skillOrder").value);
  const visible = document.getElementById("skillVisible").checked;

  if (!name || !isValidIconClass(iconClass)) {
    showToast("Enter a valid skill name and Font Awesome class (e.g., fab fa-python).", "error");
    return;
  }
  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    showToast("Percentage must be between 0 and 100.", "error");
    return;
  }
  if (!Number.isFinite(order) || order < 0 || order > 10000) {
    showToast("Display order must be between 0 and 10000.", "error");
    return;
  }

  state.busy = true;
  const btn = document.getElementById("saveSkillBtn");
  btn.disabled = true;

  try {
    const data = {
      name,
      category,
      iconClass,
      percentage,
      order,
      visible,
      updatedAt: serverTimestamp()
    };

    if (editId) {
      await updateDoc(doc(db, "skills", editId), data);
      showToast("Skill updated.");
    } else {
      await addDoc(collection(db, "skills"), {
        ...data,
        createdAt: serverTimestamp()
      });
      showToast("Skill added.");
    }

    closeSkillModal();
    await loadSkills();
    detectStaticConflicts();
    updateOverviewDashboard();
  } catch (err) {
    showToast(formatFirebaseError(err, "saving skill"), "error");
  } finally {
    state.busy = false;
    btn.disabled = false;
  }
});

async function moveSkillOrder(skillIndex, direction) {
  if (state.busy) return;
  const targetIndex = skillIndex + direction;
  if (targetIndex < 0 || targetIndex >= state.skills.length) return;

  const currentSkill = state.skills[skillIndex];
  const neighborSkill = state.skills[targetIndex];
  let orderA = Number(neighborSkill.order ?? targetIndex + 1);
  let orderB = Number(currentSkill.order ?? skillIndex + 1);
  if (orderA === orderB) {
    orderA = targetIndex + 1;
    orderB = skillIndex + 1;
  }

  state.busy = true;
  try {
    await Promise.all([
      updateDoc(doc(db, "skills", currentSkill.id), { order: orderA, updatedAt: serverTimestamp() }),
      updateDoc(doc(db, "skills", neighborSkill.id), { order: orderB, updatedAt: serverTimestamp() })
    ]);
    await loadSkills();
    updateOverviewDashboard();
    showToast("Skill order updated.");
  } catch (err) {
    showToast(formatFirebaseError(err, "reordering skills"), "error");
  } finally {
    state.busy = false;
  }
}

function renderSkillsList() {
  const container = document.getElementById("skillsList");
  const emptyEl = document.getElementById("skillsEmptyState");
  const summaryEl = document.getElementById("skillsSummaryText");
  container.replaceChildren();

  const visibleCount = state.skills.filter((s) => s.visible !== false).length;
  summaryEl.textContent = `${state.skills.length} total skill(s) • ${visibleCount} visible on public site`;

  const search = normalizeText(state.skillSearch);
  const filtered = state.skills.filter((skill) => {
    const cat = (skill.category || "Uncategorized").trim();
    if (state.skillCategory !== "all" && cat !== state.skillCategory) return false;
    if (state.skillVisibility === "visible" && skill.visible === false) return false;
    if (state.skillVisibility === "hidden" && skill.visible !== false) return false;
    if (search && !normalizeText(`${skill.name} ${cat}`).includes(search)) return false;
    return true;
  });

  if (filtered.length === 0) {
    emptyEl.hidden = false;
    return;
  }
  emptyEl.hidden = true;

  for (const skill of filtered) {
    const fullIndex = state.skills.findIndex((s) => s.id === skill.id);
    const card = document.createElement("div");
    card.className = "item-card";

    const body = document.createElement("div");
    body.className = "item-body";

    const title = document.createElement("div");
    title.className = "item-title";
    const icon = document.createElement("i");
    icon.className = isValidIconClass(skill.iconClass) ? skill.iconClass : "fas fa-code";
    icon.style.marginRight = "0.45rem";
    icon.style.color = "var(--primary)";
    title.appendChild(icon);
    title.appendChild(document.createTextNode(skill.name || ""));

    const badges = document.createElement("div");
    badges.className = "badge-row";

    const catBadge = document.createElement("span");
    catBadge.className = "status-badge badge-neutral";
    catBadge.textContent = skill.category || "General";

    const visBadge = document.createElement("span");
    const isVis = skill.visible !== false;
    visBadge.className = `status-badge ${isVis ? "badge-published" : "badge-hidden"}`;
    visBadge.textContent = isVis ? "Visible" : "Hidden";

    badges.append(catBadge, visBadge);

    const bar = document.createElement("div");
    bar.className = "skill-row-bar";
    const fill = document.createElement("div");
    fill.className = "skill-row-fill";
    const pct = Math.max(0, Math.min(100, Number(skill.percentage) || 0));
    fill.style.width = `${pct}%`;
    bar.appendChild(fill);

    const meta = document.createElement("div");
    meta.className = "item-meta";
    meta.textContent = `${pct}% Proficiency • Order: ${skill.order ?? 0}`;

    const actions = document.createElement("div");
    actions.className = "item-actions";
    actions.style.flexWrap = "wrap";

    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn btn-secondary btn-sm";
    upBtn.title = "Move Up";
    upBtn.disabled = fullIndex <= 0;
    upBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
    upBtn.addEventListener("click", () => moveSkillOrder(fullIndex, -1));

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn btn-secondary btn-sm";
    downBtn.title = "Move Down";
    downBtn.disabled = fullIndex >= state.skills.length - 1;
    downBtn.innerHTML = '<i class="fas fa-arrow-down"></i>';
    downBtn.addEventListener("click", () => moveSkillOrder(fullIndex, 1));

    const visBtn = document.createElement("button");
    visBtn.type = "button";
    visBtn.className = "btn btn-outline btn-sm";
    visBtn.textContent = isVis ? "Hide" : "Show";
    visBtn.addEventListener("click", async () => {
      try {
        await updateDoc(doc(db, "skills", skill.id), {
          visible: !isVis,
          updatedAt: serverTimestamp()
        });
        await loadSkills();
        updateOverviewDashboard();
        showToast(isVis ? "Skill hidden from public site." : "Skill visible on public site.");
      } catch (err) {
        showToast(formatFirebaseError(err, "toggling skill visibility"), "error");
      }
    });

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-outline btn-sm";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => openSkillModal(skill));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger btn-sm";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      const ok = await askConfirmation("Delete Skill?", `Remove "${skill.name}" permanently from Firestore?`);
      if (!ok) return;
      try {
        await deleteDoc(doc(db, "skills", skill.id));
        await loadSkills();
        detectStaticConflicts();
        updateOverviewDashboard();
        showToast("Skill deleted.");
      } catch (err) {
        showToast(formatFirebaseError(err, "deleting skill"), "error");
      }
    });

    actions.append(upBtn, downBtn, visBtn, editBtn, delBtn);
    body.append(title, badges, bar, meta, actions);
    card.appendChild(body);
    container.appendChild(card);
  }
}

// PROJECTS MANAGEMENT (Dedicated Modal, Tag Editor, Screenshots, Search/Filter/Sort/View Toggle, Pagination)
function populateProjectCategoryFilter() {
  const select = document.getElementById("projectCategoryFilter");
  const current = select.value;
  const categories = [...new Set(state.projects.map((p) => (p.category || "Uncategorized").trim()).filter(Boolean))].sort();
  select.replaceChildren();

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All Categories";
  select.appendChild(allOpt);

  for (const cat of categories) {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  }
  select.value = categories.includes(current) ? current : "all";
  state.projectCategory = select.value;
}

function renderProjectTagsEditor() {
  const chipsContainer = document.getElementById("projectTagsChips");
  chipsContainer.replaceChildren();

  for (const tag of state.projectTagsDraft) {
    const chip = document.createElement("span");
    chip.className = "editable-tag-chip";
    chip.appendChild(document.createTextNode(tag));

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.setAttribute("aria-label", `Remove tag ${tag}`);
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", () => {
      state.projectTagsDraft = state.projectTagsDraft.filter((t) => t !== tag);
      renderProjectTagsEditor();
    });

    chip.appendChild(removeBtn);
    chipsContainer.appendChild(chip);
  }
}

function addProjectTagFromInput() {
  const input = document.getElementById("projectTagInput");
  const rawValues = input.value
    .split(",")
    .map((t) => t.trim().slice(0, 30))
    .filter(Boolean);

  if (rawValues.length === 0) return;

  for (const tag of rawValues) {
    if (state.projectTagsDraft.length >= 10) {
      showToast("Maximum of 10 technology tags per project.", "error");
      break;
    }
    if (!state.projectTagsDraft.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
      state.projectTagsDraft.push(tag);
    }
  }
  input.value = "";
  renderProjectTagsEditor();
}

document.getElementById("addProjectTagBtn").addEventListener("click", addProjectTagFromInput);
document.getElementById("projectTagInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === ",") {
    e.preventDefault();
    addProjectTagFromInput();
  }
});

function parseScreenshotUrls(rawText) {
  return String(rawText || "")
    .split(/[\n,]+/)
    .map((u) => u.trim())
    .filter(Boolean)
    .slice(0, 6);
}

function updateProjectScreenshotsPreview() {
  const urls = parseScreenshotUrls(document.getElementById("projectScreenshotUrls").value).filter(isSafeUrl);
  const strip = document.getElementById("projectScreenshotsPreview");
  strip.replaceChildren();

  if (urls.length === 0) {
    strip.hidden = true;
    return;
  }

  strip.hidden = false;
  for (const url of urls) {
    const img = document.createElement("img");
    img.className = "screenshot-mini";
    img.src = url;
    img.alt = "Screenshot preview";
    img.addEventListener("error", () => {
      img.style.opacity = "0.35";
    });
    strip.appendChild(img);
  }
}

document.getElementById("projectScreenshotUrls").addEventListener("input", updateProjectScreenshotsPreview);

document.getElementById("projectImageUrl").addEventListener("input", (e) => {
  const val = e.target.value.trim();
  const preview = document.getElementById("projectImagePreview");
  preview.dataset.fallbackApplied = "";
  preview.src = isSafeUrl(val) ? val : "p1.jpg";
});

document.getElementById("projectImagePreview").addEventListener("error", (e) => {
  if (e.currentTarget.dataset.fallbackApplied === "1") return;
  e.currentTarget.dataset.fallbackApplied = "1";
  e.currentTarget.src = "p1.jpg";
});

function openProjectModal(project = null) {
  const modal = document.getElementById("projectModal");
  const metaBox = document.getElementById("projectMetaInfo");

  if (project) {
    document.getElementById("projectModalTitle").textContent = `Edit Project: ${project.title || "Untitled"}`;
    document.getElementById("projectEditId").value = project.id;
    document.getElementById("projectTitle").value = project.title || "";
    document.getElementById("projectCategory").value = project.category || "Web Development";
    document.getElementById("projectStatus").value = project.status === "In Progress" ? "In Progress" : "Completed";
    document.getElementById("projectOrder").value = String(project.order ?? 1);
    document.getElementById("projectShortDescription").value = project.shortDescription || project.description || "";
    document.getElementById("projectDetailedDescription").value = project.detailedDescription || "";
    document.getElementById("projectGithubUrl").value = project.githubUrl || (String(project.projectUrl || "").includes("github.com") ? project.projectUrl : "");
    document.getElementById("projectLiveDemoUrl").value = project.liveDemoUrl || (!String(project.projectUrl || "").includes("github.com") ? (project.projectUrl || "") : "");
    document.getElementById("projectImageUrl").value = project.imageUrl || "p1.jpg";
    document.getElementById("projectImagePreview").src = isSafeUrl(project.imageUrl) ? project.imageUrl : "p1.jpg";
    document.getElementById("projectScreenshotUrls").value = Array.isArray(project.screenshotUrls) ? project.screenshotUrls.join("\n") : "";
    document.getElementById("projectPublished").checked = project.published !== false;
    document.getElementById("projectFeatured").checked = Boolean(project.featured);
    state.projectTagsDraft = Array.isArray(project.tags) ? [...project.tags].slice(0, 10) : [];

    metaBox.hidden = false;
    metaBox.textContent = `Document ID: ${project.id} • Created: ${formatTimestamp(project.createdAt)} • Last Updated: ${formatTimestamp(project.updatedAt)}`;
  } else {
    document.getElementById("projectModalTitle").textContent = "Add New Project";
    document.getElementById("projectEditId").value = "";
    document.getElementById("projectTitle").value = "";
    document.getElementById("projectCategory").value = "Web Development";
    document.getElementById("projectStatus").value = "Completed";
    const maxOrder = state.projects.reduce((max, p) => Math.max(max, Number(p.order) || 0), 0);
    document.getElementById("projectOrder").value = String(maxOrder + 1);
    document.getElementById("projectShortDescription").value = "";
    document.getElementById("projectDetailedDescription").value = "";
    document.getElementById("projectGithubUrl").value = "";
    document.getElementById("projectLiveDemoUrl").value = "";
    document.getElementById("projectImageUrl").value = "";
    document.getElementById("projectImagePreview").src = "p1.jpg";
    document.getElementById("projectScreenshotUrls").value = "";
    document.getElementById("projectPublished").checked = true;
    document.getElementById("projectFeatured").checked = false;
    state.projectTagsDraft = [];
    metaBox.hidden = true;
  }

  document.getElementById("projectTagInput").value = "";
  renderProjectTagsEditor();
  updateProjectScreenshotsPreview();
  modal.hidden = false;
  document.getElementById("projectTitle").focus();
}

function closeProjectModal() {
  document.getElementById("projectModal").hidden = true;
}

document.getElementById("openAddProjectBtn").addEventListener("click", () => openProjectModal(null));
document.getElementById("projectsEmptyAddBtn").addEventListener("click", () => openProjectModal(null));
document.getElementById("closeProjectModalBtn").addEventListener("click", closeProjectModal);
document.getElementById("cancelProjectModalBtn").addEventListener("click", closeProjectModal);
document.getElementById("projectModal").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) closeProjectModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!document.getElementById("projectModal").hidden) closeProjectModal();
    if (!document.getElementById("skillModal").hidden) closeSkillModal();
  }
});

document.getElementById("projectSearchInput").addEventListener("input", (e) => {
  state.projectSearch = e.target.value;
  state.projectPage = 1;
  renderProjectsList();
});

document.getElementById("projectCategoryFilter").addEventListener("change", (e) => {
  state.projectCategory = e.target.value;
  state.projectPage = 1;
  renderProjectsList();
});

document.getElementById("projectStatusFilter").addEventListener("change", (e) => {
  state.projectStatus = e.target.value;
  state.projectPage = 1;
  renderProjectsList();
});

document.getElementById("projectSortSelect").addEventListener("change", (e) => {
  state.projectSort = e.target.value;
  state.projectPage = 1;
  renderProjectsList();
});

document.getElementById("projectViewCardsBtn").addEventListener("click", () => {
  state.projectView = "cards";
  document.getElementById("projectViewCardsBtn").classList.add("active");
  document.getElementById("projectViewTableBtn").classList.remove("active");
  renderProjectsList();
});

document.getElementById("projectViewTableBtn").addEventListener("click", () => {
  state.projectView = "table";
  document.getElementById("projectViewTableBtn").classList.add("active");
  document.getElementById("projectViewCardsBtn").classList.remove("active");
  renderProjectsList();
});

document.getElementById("projectsEmptyResetBtn").addEventListener("click", () => {
  state.projectSearch = "";
  state.projectCategory = "all";
  state.projectStatus = "all";
  state.projectPage = 1;
  document.getElementById("projectSearchInput").value = "";
  document.getElementById("projectCategoryFilter").value = "all";
  document.getElementById("projectStatusFilter").value = "all";
  renderProjectsList();
});

document.getElementById("projectsPrevBtn").addEventListener("click", () => {
  if (state.projectPage > 1) {
    state.projectPage--;
    renderProjectsList();
  }
});

document.getElementById("projectsNextBtn").addEventListener("click", () => {
  state.projectPage++;
  renderProjectsList();
});

document.getElementById("projectForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (state.busy) return;

  // Flush any tag left in the tag input before saving
  if (document.getElementById("projectTagInput").value.trim()) {
    addProjectTagFromInput();
  }

  const editId = document.getElementById("projectEditId").value.trim();
  const title = document.getElementById("projectTitle").value.trim();
  const category = document.getElementById("projectCategory").value.trim() || "General";
  const status = document.getElementById("projectStatus").value === "In Progress" ? "In Progress" : "Completed";
  const order = Number(document.getElementById("projectOrder").value);
  const shortDescription = document.getElementById("projectShortDescription").value.trim();
  const detailedDescription = document.getElementById("projectDetailedDescription").value.trim();
  const githubUrl = document.getElementById("projectGithubUrl").value.trim();
  const liveDemoUrl = document.getElementById("projectLiveDemoUrl").value.trim();
  const imageUrl = document.getElementById("projectImageUrl").value.trim();
  const screenshotUrls = parseScreenshotUrls(document.getElementById("projectScreenshotUrls").value);
  const published = document.getElementById("projectPublished").checked;
  const featured = document.getElementById("projectFeatured").checked;
  const tags = [...state.projectTagsDraft].slice(0, 10);

  if (!title || !shortDescription) {
    showToast("Project title and short summary are required.", "error");
    return;
  }
  if (!isSafeUrl(imageUrl)) {
    showToast("Cover image URL must use https:// or a safe relative asset path (e.g., p1.jpg).", "error");
    return;
  }
  if (githubUrl && !isSafeUrl(githubUrl)) {
    showToast("GitHub URL must be a valid https:// URL.", "error");
    return;
  }
  if (liveDemoUrl && !isSafeUrl(liveDemoUrl)) {
    showToast("Live Demo URL must be a valid https:// URL.", "error");
    return;
  }
  const projectUrl = liveDemoUrl || githubUrl;
  if (!projectUrl || !isSafeUrl(projectUrl)) {
    showToast("Provide at least one valid GitHub URL or Live Demo URL.", "error");
    return;
  }
  for (const sUrl of screenshotUrls) {
    if (!isSafeUrl(sUrl)) {
      showToast(`Invalid screenshot URL: ${sUrl}`, "error");
      return;
    }
  }
  if (!Number.isFinite(order) || order < 0 || order > 10000) {
    showToast("Display order must be between 0 and 10000.", "error");
    return;
  }

  state.busy = true;
  const btn = document.getElementById("saveProjectBtn");
  btn.disabled = true;

  try {
    const data = {
      title,
      description: shortDescription,
      shortDescription,
      detailedDescription,
      imageUrl,
      screenshotUrls,
      projectUrl,
      githubUrl,
      liveDemoUrl,
      tags,
      category,
      featured,
      status,
      published,
      order,
      updatedAt: serverTimestamp()
    };

    if (editId) {
      await updateDoc(doc(db, "projects", editId), data);
      showToast("Project updated.");
    } else {
      await addDoc(collection(db, "projects"), {
        ...data,
        createdAt: serverTimestamp()
      });
      showToast("New project created.");
    }

    closeProjectModal();
    await loadProjects();
    detectStaticConflicts();
    updateOverviewDashboard();
  } catch (err) {
    showToast(formatFirebaseError(err, "saving project"), "error");
  } finally {
    state.busy = false;
    btn.disabled = false;
  }
});

function getFilteredAndSortedProjects() {
  const search = normalizeText(state.projectSearch);
  const list = state.projects.filter((project) => {
    const cat = (project.category || "Uncategorized").trim();
    if (state.projectCategory !== "all" && cat !== state.projectCategory) return false;

    const isPub = project.published !== false;
    const isFeat = Boolean(project.featured);
    const projStatus = project.status || "Completed";

    if (state.projectStatus === "published" && !isPub) return false;
    if (state.projectStatus === "draft" && isPub) return false;
    if (state.projectStatus === "featured" && !isFeat) return false;
    if ((state.projectStatus === "Completed" || state.projectStatus === "In Progress") && projStatus !== state.projectStatus) {
      return false;
    }

    if (search) {
      const hay = normalizeText(
        `${project.title} ${project.shortDescription || project.description} ${project.detailedDescription || ""} ${cat} ${(project.tags || []).join(" ")}`
      );
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  if (state.projectSort === "newest") {
    return list.sort((a, b) => Math.max(toMillis(b.updatedAt), toMillis(b.createdAt)) - Math.max(toMillis(a.updatedAt), toMillis(a.createdAt)));
  }
  if (state.projectSort === "oldest") {
    return list.sort((a, b) => Math.max(toMillis(a.createdAt), toMillis(a.updatedAt)) - Math.max(toMillis(b.createdAt), toMillis(b.updatedAt)));
  }
  if (state.projectSort === "title") {
    return list.sort((a, b) => String(a.title || "").localeCompare(String(b.title || "")));
  }
  return sortByOrderAsc(list, "title");
}

async function toggleProjectField(project, field, value, successMsg) {
  if (state.busy) return;
  state.busy = true;
  try {
    await updateDoc(doc(db, "projects", project.id), {
      [field]: value,
      updatedAt: serverTimestamp()
    });
    await loadProjects();
    updateOverviewDashboard();
    showToast(successMsg);
  } catch (err) {
    showToast(formatFirebaseError(err, `updating project ${field}`), "error");
  } finally {
    state.busy = false;
  }
}

async function deleteProjectRecord(project) {
  const ok = await askConfirmation("Delete Project?", `Remove "${project.title}" permanently from Firestore?`);
  if (!ok) return;
  try {
    await deleteDoc(doc(db, "projects", project.id));
    await loadProjects();
    detectStaticConflicts();
    updateOverviewDashboard();
    showToast("Project deleted.");
  } catch (err) {
    showToast(formatFirebaseError(err, "deleting project"), "error");
  }
}

function buildProjectBadges(project) {
  const wrap = document.createElement("div");
  wrap.className = "badge-row";

  const isPub = project.published !== false;
  const pubBadge = document.createElement("span");
  pubBadge.className = `status-badge ${isPub ? "badge-published" : "badge-draft"}`;
  pubBadge.textContent = isPub ? "Published" : "Draft";
  wrap.appendChild(pubBadge);

  if (project.featured) {
    const featBadge = document.createElement("span");
    featBadge.className = "status-badge badge-featured";
    featBadge.textContent = "Featured";
    wrap.appendChild(featBadge);
  }

  const statusText = project.status === "In Progress" ? "In Progress" : "Completed";
  const stBadge = document.createElement("span");
  stBadge.className = `status-badge ${statusText === "In Progress" ? "badge-progress" : "badge-completed"}`;
  stBadge.textContent = statusText;
  wrap.appendChild(stBadge);

  if (project.category) {
    const catBadge = document.createElement("span");
    catBadge.className = "status-badge badge-neutral";
    catBadge.textContent = project.category;
    wrap.appendChild(catBadge);
  }

  return wrap;
}

function renderProjectsList() {
  const container = document.getElementById("projectsList");
  const emptyState = document.getElementById("projectsEmptyState");
  const emptyText = document.getElementById("projectsEmptyText");
  const resetBtn = document.getElementById("projectsEmptyResetBtn");
  const paginationEl = document.getElementById("projectsPagination");
  const summaryEl = document.getElementById("projectsSummaryText");

  const pubCount = state.projects.filter((p) => p.published !== false).length;
  summaryEl.textContent = `${state.projects.length} total project(s) • ${pubCount} published • ${state.projects.length - pubCount} draft`;

  container.replaceChildren();
  const filtered = getFilteredAndSortedProjects();

  if (filtered.length === 0) {
    container.className = "";
    emptyState.hidden = false;
    paginationEl.hidden = true;
    const hasFilter = Boolean(state.projectSearch || state.projectCategory !== "all" || state.projectStatus !== "all");
    emptyText.textContent = hasFilter
      ? "No projects match your current search or filters."
      : "No projects stored in Firestore yet. Click '+ Add New Project' or 'Sync Static Projects'.";
    resetBtn.hidden = !hasFilter;
    return;
  }

  emptyState.hidden = true;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PROJECTS_PAGE_SIZE));
  if (state.projectPage > totalPages) state.projectPage = totalPages;
  const startIdx = (state.projectPage - 1) * PROJECTS_PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PROJECTS_PAGE_SIZE);

  paginationEl.hidden = filtered.length <= PROJECTS_PAGE_SIZE && state.projectPage === 1;
  document.getElementById("projectsPaginationInfo").textContent = `Showing ${startIdx + 1}–${startIdx + pageItems.length} of ${filtered.length} project(s)`;
  document.getElementById("projectsPageInfo").textContent = `Page ${state.projectPage} of ${totalPages}`;
  document.getElementById("projectsPrevBtn").disabled = state.projectPage <= 1;
  document.getElementById("projectsNextBtn").disabled = state.projectPage >= totalPages;

  if (state.projectView === "table") {
    container.className = "cms-table-wrap";
    const table = document.createElement("table");
    table.className = "cms-table";
    table.innerHTML = `
      <thead>
        <tr>
          <th>Cover</th>
          <th>Project</th>
          <th>Status &amp; Category</th>
          <th>Tags</th>
          <th>Order</th>
          <th>Actions</th>
        </tr>
      </thead>
    `;
    const tbody = document.createElement("tbody");

    for (const project of pageItems) {
      const tr = document.createElement("tr");

      const tdImg = document.createElement("td");
      const thumb = document.createElement("img");
      thumb.className = "table-thumb";
      thumb.src = isSafeUrl(project.imageUrl) ? project.imageUrl : "p1.jpg";
      thumb.alt = project.title || "Thumbnail";
      tdImg.appendChild(thumb);

      const tdInfo = document.createElement("td");
      const titleDiv = document.createElement("div");
      titleDiv.style.fontWeight = "700";
      titleDiv.textContent = project.title || "";
      const summaryDiv = document.createElement("div");
      summaryDiv.className = "field-hint";
      summaryDiv.textContent = project.shortDescription || project.description || "";
      tdInfo.append(titleDiv, summaryDiv);

      const tdBadges = document.createElement("td");
      tdBadges.appendChild(buildProjectBadges(project));

      const tdTags = document.createElement("td");
      const tagWrap = document.createElement("div");
      tagWrap.className = "tag-list";
      for (const t of Array.isArray(project.tags) ? project.tags : []) {
        const chip = document.createElement("span");
        chip.className = "tag-chip";
        chip.textContent = String(t);
        tagWrap.appendChild(chip);
      }
      tdTags.appendChild(tagWrap);

      const tdOrder = document.createElement("td");
      tdOrder.textContent = String(project.order ?? 0);

      const tdActions = document.createElement("td");
      const actions = document.createElement("div");
      actions.style.display = "flex";
      actions.style.gap = "0.4rem";
      actions.style.flexWrap = "wrap";

      const isPub = project.published !== false;
      const pubBtn = document.createElement("button");
      pubBtn.type = "button";
      pubBtn.className = "btn btn-secondary btn-sm";
      pubBtn.textContent = isPub ? "Unpublish" : "Publish";
      pubBtn.addEventListener("click", () => toggleProjectField(project, "published", !isPub, isPub ? "Moved project to Draft." : "Project published."));

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-outline btn-sm";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => openProjectModal(project));

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => deleteProjectRecord(project));

      actions.append(editBtn, pubBtn, delBtn);
      tdActions.appendChild(actions);

      tr.append(tdImg, tdInfo, tdBadges, tdTags, tdOrder, tdActions);
      tbody.appendChild(tr);
    }

    table.appendChild(tbody);
    container.appendChild(table);
    return;
  }

  container.className = "item-grid";
  for (const project of pageItems) {
    const card = document.createElement("div");
    card.className = "item-card";

    const img = document.createElement("img");
    img.className = "item-thumb";
    img.alt = project.title || "Project thumbnail";
    img.src = isSafeUrl(project.imageUrl) ? project.imageUrl : "p1.jpg";
    img.addEventListener("error", () => {
      if (img.dataset.fallbackApplied === "1") return;
      img.dataset.fallbackApplied = "1";
      img.src = "p1.jpg";
    });

    const body = document.createElement("div");
    body.className = "item-body";

    const title = document.createElement("div");
    title.className = "item-title";
    title.textContent = project.title || "";

    const badges = buildProjectBadges(project);

    const desc = document.createElement("p");
    desc.className = "item-desc";
    desc.textContent = project.shortDescription || project.description || "";

    const tagList = document.createElement("div");
    tagList.className = "tag-list";
    for (const t of Array.isArray(project.tags) ? project.tags : []) {
      const chip = document.createElement("span");
      chip.className = "tag-chip";
      chip.textContent = String(t);
      tagList.appendChild(chip);
    }

    const linksMeta = document.createElement("div");
    linksMeta.className = "item-meta";
    const gh = isSafeUrl(project.githubUrl) ? project.githubUrl : (String(project.projectUrl || "").includes("github.com") ? project.projectUrl : "");
    const demo = isSafeUrl(project.liveDemoUrl) ? project.liveDemoUrl : (!String(project.projectUrl || "").includes("github.com") ? (project.projectUrl || "") : "");
    linksMeta.textContent = `Order: ${project.order ?? 0}${gh ? " • GitHub" : ""}${demo ? " • Live Demo" : ""}`;

    const actions = document.createElement("div");
    actions.className = "item-actions";
    actions.style.flexWrap = "wrap";

    const isPub = project.published !== false;
    const pubBtn = document.createElement("button");
    pubBtn.type = "button";
    pubBtn.className = "btn btn-secondary btn-sm";
    pubBtn.textContent = isPub ? "Set Draft" : "Publish";
    pubBtn.addEventListener("click", () => toggleProjectField(project, "published", !isPub, isPub ? "Moved project to Draft." : "Project published."));

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-outline btn-sm";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => openProjectModal(project));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger btn-sm";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => deleteProjectRecord(project));

    actions.append(editBtn, pubBtn, delBtn);
    body.append(title, badges, desc, tagList, linksMeta, actions);
    card.append(img, body);
    container.appendChild(card);
  }
}

// SERVICES CRUD
function resetServiceForm() {
  document.getElementById("serviceEditId").value = "";
  document.getElementById("serviceTitle").value = "";
  document.getElementById("serviceIconClass").value = "";
  document.getElementById("serviceDescription").value = "";
  document.getElementById("serviceOrder").value = String(state.services.length + 1);
  document.getElementById("serviceActive").checked = true;
  document.getElementById("serviceFormTitle").textContent = "Add New Service";
  document.getElementById("cancelServiceEditBtn").hidden = true;
  updateIconPreview("serviceIconClass", "serviceIconPreview");
}

document.getElementById("cancelServiceEditBtn").addEventListener("click", resetServiceForm);

document.getElementById("serviceForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (state.busy) return;

  const editId = document.getElementById("serviceEditId").value.trim();
  const title = document.getElementById("serviceTitle").value.trim();
  const iconClass = document.getElementById("serviceIconClass").value.trim();
  const description = document.getElementById("serviceDescription").value.trim();
  const order = Number(document.getElementById("serviceOrder").value);
  const active = document.getElementById("serviceActive").checked;

  if (!title || !description || !isValidIconClass(iconClass)) {
    showToast("Valid title, description, and Font Awesome icon class are required.", "error");
    return;
  }

  state.busy = true;
  const btn = document.getElementById("saveServiceBtn");
  btn.disabled = true;

  try {
    const data = {
      title,
      iconClass,
      description,
      order: Number.isFinite(order) && order >= 0 ? order : 1,
      active,
      updatedAt: serverTimestamp()
    };

    if (editId) {
      await updateDoc(doc(db, "services", editId), data);
      showToast("Service updated.");
    } else {
      await addDoc(collection(db, "services"), { ...data, createdAt: serverTimestamp() });
      showToast("Service created.");
    }
    await loadServices();
    updateOverviewDashboard();
    resetServiceForm();
  } catch (err) {
    showToast(formatFirebaseError(err, "saving service"), "error");
  } finally {
    state.busy = false;
    btn.disabled = false;
  }
});

function renderServicesList() {
  const container = document.getElementById("servicesList");
  container.replaceChildren();

  if (state.services.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No services stored in Firestore yet. Add one above or sync static defaults from Overview.";
    container.appendChild(empty);
    return;
  }

  for (const service of state.services) {
    const card = document.createElement("div");
    card.className = "item-card";

    const body = document.createElement("div");
    body.className = "item-body";

    const title = document.createElement("div");
    title.className = "item-title";
    const icon = document.createElement("i");
    icon.className = isValidIconClass(service.iconClass) ? service.iconClass : "fas fa-cogs";
    icon.style.marginRight = "0.45rem";
    icon.style.color = "var(--primary)";
    title.appendChild(icon);
    title.appendChild(document.createTextNode(service.title || ""));

    const badgeRow = document.createElement("div");
    badgeRow.className = "badge-row";
    const activeBadge = document.createElement("span");
    const isAct = service.active !== false;
    activeBadge.className = `status-badge ${isAct ? "badge-published" : "badge-hidden"}`;
    activeBadge.textContent = isAct ? "Active" : "Hidden";
    badgeRow.appendChild(activeBadge);

    const desc = document.createElement("p");
    desc.className = "item-desc";
    desc.textContent = service.description || "";

    const meta = document.createElement("div");
    meta.className = "item-meta";
    meta.textContent = `Order: ${service.order ?? 0}`;

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-outline btn-sm";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      document.getElementById("serviceEditId").value = service.id;
      document.getElementById("serviceTitle").value = service.title || "";
      document.getElementById("serviceIconClass").value = service.iconClass || "";
      document.getElementById("serviceDescription").value = service.description || "";
      document.getElementById("serviceOrder").value = String(service.order ?? 1);
      document.getElementById("serviceActive").checked = service.active !== false;
      document.getElementById("serviceFormTitle").textContent = `Edit Service: ${service.title}`;
      document.getElementById("cancelServiceEditBtn").hidden = false;
      updateIconPreview("serviceIconClass", "serviceIconPreview");
      document.getElementById("serviceTitle").focus();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger btn-sm";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      const ok = await askConfirmation("Delete Service?", `Remove "${service.title}" permanently from Firestore?`);
      if (!ok) return;
      try {
        await deleteDoc(doc(db, "services", service.id));
        await loadServices();
        updateOverviewDashboard();
        if (document.getElementById("serviceEditId").value === service.id) resetServiceForm();
        showToast("Service deleted.");
      } catch (err) {
        showToast(formatFirebaseError(err, "deleting service"), "error");
      }
    });

    actions.append(editBtn, delBtn);
    body.append(title, badgeRow, desc, meta, actions);
    card.appendChild(body);
    container.appendChild(card);
  }
}

// MESSAGES MANAGEMENT
document.querySelectorAll(".filter-tab[data-msg-filter]").forEach((tab) => {
  tab.addEventListener("click", () => {
    state.messageFilter = tab.dataset.msgFilter;
    document.querySelectorAll(".filter-tab[data-msg-filter]").forEach((t) => {
      t.classList.toggle("active", t === tab);
    });
    renderMessagesList();
  });
});

function renderMessagesList() {
  const container = document.getElementById("messagesList");
  container.replaceChildren();

  const filtered = state.messages.filter((m) => {
    if (state.messageFilter === "unread") return !m.read;
    if (state.messageFilter === "read") return Boolean(m.read);
    return true;
  });

  if (filtered.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No contact messages in this view.";
    container.appendChild(empty);
    return;
  }

  for (const msg of filtered) {
    const card = document.createElement("div");
    card.className = `message-card${msg.read ? "" : " unread"}`;

    const top = document.createElement("div");
    top.className = "message-top";

    const left = document.createElement("div");
    const subj = document.createElement("div");
    subj.className = "message-subject";
    subj.textContent = msg.subject || "(No subject)";

    const sender = document.createElement("div");
    sender.className = "message-sender";
    sender.appendChild(document.createTextNode(`${msg.name || "Visitor"} (`));
    const mailLink = document.createElement("a");
    mailLink.href = `mailto:${encodeURIComponent(msg.email || "")}`;
    mailLink.textContent = msg.email || "";
    sender.appendChild(mailLink);
    sender.appendChild(document.createTextNode(`) • ${formatTimestamp(msg.createdAt)}`));
    left.append(subj, sender);

    const statusTag = document.createElement("span");
    statusTag.className = "tag-chip";
    statusTag.textContent = msg.read ? "Read" : "Unread";

    top.append(left, statusTag);

    const body = document.createElement("div");
    body.className = "message-body";
    body.textContent = msg.message || "";

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "btn btn-outline btn-sm";
    toggleBtn.textContent = msg.read ? "Mark Unread" : "Mark Read";
    toggleBtn.addEventListener("click", async () => {
      try {
        await updateDoc(doc(db, "messages", msg.id), { read: !msg.read });
        await loadMessages();
        updateOverviewDashboard();
        showToast(msg.read ? "Marked as unread." : "Marked as read.");
      } catch (err) {
        showToast(formatFirebaseError(err, "updating message"), "error");
      }
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger btn-sm";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      const ok = await askConfirmation("Delete Message?", `Delete message from "${msg.name}" permanently?`);
      if (!ok) return;
      try {
        await deleteDoc(doc(db, "messages", msg.id));
        await loadMessages();
        updateOverviewDashboard();
        showToast("Message deleted.");
      } catch (err) {
        showToast(formatFirebaseError(err, "deleting message"), "error");
      }
    });

    actions.append(toggleBtn, delBtn);
    card.append(top, body, actions);
    container.appendChild(card);
  }
}

// AUTH GUARD
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.replace("admin-login.html");
    return;
  }

  try {
    const authResult = await verifyAdminAuthorization(user);
    if (!authResult.authorized) {
      await signOut(auth).catch(() => {});
      const reason = encodeURIComponent(authResult.reason || "unauthorized");
      window.location.replace(`admin-login.html?reason=${reason}`);
      return;
    }

    state.user = user;
    adminEmailDisplay.textContent = user.email || "Admin";
    adminUidStatus.textContent = `UID: ${user.uid}`;
    const settingsEmail = document.getElementById("settingsEmail");
    const settingsUid = document.getElementById("settingsUid");
    if (settingsEmail) settingsEmail.value = user.email || "";
    if (settingsUid) settingsUid.value = user.uid || "";
    authGate.hidden = true;
    adminShell.hidden = false;

    await loadAllData();
  } catch (err) {
    console.error("Admin auth guard failed:", err?.code || err?.message);
    await signOut(auth).catch(() => {});
    window.location.replace("admin-login.html?reason=unauthorized");
  }
});
