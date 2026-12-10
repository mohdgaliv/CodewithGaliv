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
import { auth, db, verifyAdminAuthorization } from "./firebase-config.js?v=2";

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
  { name: "Python", iconClass: "fab fa-python", percentage: 90, order: 1 },
  { name: "Machine Learning", iconClass: "fas fa-brain", percentage: 85, order: 2 },
  { name: "HTML", iconClass: "fab fa-html5", percentage: 95, order: 3 },
  { name: "CSS", iconClass: "fab fa-css3-alt", percentage: 90, order: 4 },
  { name: "JavaScript", iconClass: "fab fa-js", percentage: 85, order: 5 },
  { name: "Data Science", iconClass: "fas fa-database", percentage: 80, order: 6 }
];

const DEFAULT_PROJECTS = [
  {
    title: "Image Classification Model",
    description: "Deep learning model for image classification using TensorFlow and Keras",
    imageUrl: "p1.jpg",
    projectUrl: "https://github.com/mohdgaliv",
    tags: ["Python", "ML", "TensorFlow"],
    order: 1
  },
  {
    title: "Portfolio Website",
    description: "Modern and responsive portfolio website with interactive elements",
    imageUrl: "p2.jpg",
    projectUrl: "https://github.com/mohdgaliv",
    tags: ["HTML", "CSS", "JavaScript"],
    order: 2
  },
  {
    title: "Data Analysis Dashboard",
    description: "Interactive dashboard for data visualization and analysis",
    imageUrl: "p4.jpg",
    projectUrl: "https://github.com/mohdgaliv",
    tags: ["Python", "Pandas", "Plotly"],
    order: 3
  }
];

const DEFAULT_SERVICES = [
  { title: "Machine Learning", iconClass: "fas fa-robot", description: "Building intelligent ML models for prediction, classification, and data analysis to solve complex problems.", order: 1 },
  { title: "Web Development", iconClass: "fas fa-code", description: "Creating responsive and modern websites using latest web technologies and best practices.", order: 2 },
  { title: "Data Analysis", iconClass: "fas fa-chart-line", description: "Extracting valuable insights from data through comprehensive analysis and visualization.", order: 3 },
  { title: "Responsive Design", iconClass: "fas fa-mobile-alt", description: "Designing websites that work seamlessly across all devices and screen sizes.", order: 4 },
  { title: "AI Solutions", iconClass: "fas fa-brain", description: "Implementing artificial intelligence solutions to automate and optimize business processes.", order: 5 },
  { title: "Custom Solutions", iconClass: "fas fa-cogs", description: "Developing tailored solutions to meet specific business requirements and challenges.", order: 6 }
];

const state = {
  user: null,
  profile: { ...DEFAULT_PROFILE },
  skills: [],
  projects: [],
  services: [],
  messages: [],
  messageFilter: "all",
  busy: false
};

// DOM Elements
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
  skills: "Skills",
  projects: "Projects",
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

function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3800);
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
    return "Permission denied by Firebase Security Rules. Verify rules are deployed and your UID is in /admins.";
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

// Sidebar & Navigation Listeners
document.querySelectorAll(".sidebar-nav .nav-item").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.section));
});

document.querySelectorAll("[data-nav-target]").forEach((btn) => {
  btn.addEventListener("click", () => switchSection(btn.dataset.navTarget));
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

// Data Loading
async function loadProfile() {
  const snap = await getDoc(doc(db, "siteConfig", "profile"));
  state.profile = snap.exists() ? { ...DEFAULT_PROFILE, ...snap.data() } : { ...DEFAULT_PROFILE };
  renderProfileForm();
  renderResumePanel();
}

async function loadSkills() {
  const snap = await getDocs(query(collection(db, "skills"), orderBy("order", "asc")));
  state.skills = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderSkillsList();
}

async function loadProjects() {
  const snap = await getDocs(query(collection(db, "projects"), orderBy("order", "asc")));
  state.projects = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderProjectsList();
}

async function loadServices() {
  const snap = await getDocs(query(collection(db, "services"), orderBy("order", "asc")));
  state.services = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderServicesList();
}

async function loadMessages() {
  const snap = await getDocs(query(collection(db, "messages"), orderBy("createdAt", "desc")));
  state.messages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  renderMessagesList();
}

function updateKPIs() {
  document.getElementById("kpiProjects").textContent = String(state.projects.length);
  document.getElementById("kpiSkills").textContent = String(state.skills.length);
  document.getElementById("kpiServices").textContent = String(state.services.length);

  const totalMessages = state.messages.length;
  const unreadCount = state.messages.filter((m) => !m.read).length;
  document.getElementById("kpiUnreadMessages").textContent = String(totalMessages);
  const msgLabel = document.getElementById("kpiMessagesLabel");
  if (msgLabel) {
    msgLabel.textContent = `Messages (${unreadCount} unread)`;
  }
  unreadBadge.textContent = String(unreadCount);
  unreadBadge.hidden = unreadCount === 0;
}

async function loadAllData() {
  showGlobalError("");
  try {
    await Promise.all([loadProfile(), loadSkills(), loadProjects(), loadServices(), loadMessages()]);
    updateKPIs();
  } catch (err) {
    showGlobalError(formatFirebaseError(err, "loading dashboard data"));
  }
}

document.getElementById("refreshAllBtn").addEventListener("click", async () => {
  await loadAllData();
  showToast("Dashboard data refreshed.");
});

// Seed Default Portfolio Content
document.getElementById("seedDefaultsBtn").addEventListener("click", async () => {
  if (state.busy) return;
  const confirmed = await askConfirmation(
    "Import Default Portfolio Data?",
    "This will populate Firestore with your existing static profile, skills, projects, and services only for collections that are currently empty."
  );
  if (!confirmed) return;

  state.busy = true;
  const btn = document.getElementById("seedDefaultsBtn");
  btn.disabled = true;

  try {
    let seededCount = 0;

    const profSnap = await getDoc(doc(db, "siteConfig", "profile"));
    if (!profSnap.exists()) {
      await setDoc(doc(db, "siteConfig", "profile"), {
        ...DEFAULT_PROFILE,
        updatedAt: serverTimestamp()
      });
      seededCount++;
    }

    if (state.skills.length === 0) {
      for (const s of DEFAULT_SKILLS) {
        await addDoc(collection(db, "skills"), { ...s, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      seededCount += DEFAULT_SKILLS.length;
    }

    if (state.projects.length === 0) {
      for (const p of DEFAULT_PROJECTS) {
        await addDoc(collection(db, "projects"), { ...p, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      seededCount += DEFAULT_PROJECTS.length;
    }

    if (state.services.length === 0) {
      for (const sv of DEFAULT_SERVICES) {
        await addDoc(collection(db, "services"), { ...sv, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      seededCount += DEFAULT_SERVICES.length;
    }

    await loadAllData();
    showToast(seededCount > 0 ? `Imported ${seededCount} default records into Firestore.` : "All collections already contain data.");
  } catch (err) {
    showToast(formatFirebaseError(err, "seeding defaults"), "error");
  } finally {
    state.busy = false;
    btn.disabled = false;
  }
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
    // Fallback to raw trimmed string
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
    const payload = buildSavedProfileUpdatePayload({
      resumeUrl,
      resumeFileName
    });
    await setDoc(doc(db, "siteConfig", "profile"), payload);
    await loadProfile();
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
    showToast("Reverted resume to local fallback (resume.pdf.pdf).");
  } catch (err) {
    showToast(formatFirebaseError(err, "resetting resume"), "error");
  } finally {
    state.busy = false;
  }
});

// SKILLS CRUD
function resetSkillForm() {
  document.getElementById("skillEditId").value = "";
  document.getElementById("skillName").value = "";
  document.getElementById("skillPercentage").value = "";
  document.getElementById("skillIconClass").value = "";
  document.getElementById("skillOrder").value = String(state.skills.length + 1);
  document.getElementById("skillFormTitle").textContent = "Add New Skill";
  document.getElementById("cancelSkillEditBtn").hidden = true;
  updateIconPreview("skillIconClass", "skillIconPreview");
}

document.getElementById("cancelSkillEditBtn").addEventListener("click", resetSkillForm);

document.getElementById("skillForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (state.busy) return;

  const editId = document.getElementById("skillEditId").value.trim();
  const name = document.getElementById("skillName").value.trim();
  const iconClass = document.getElementById("skillIconClass").value.trim();
  const percentage = Number(document.getElementById("skillPercentage").value);
  const order = Number(document.getElementById("skillOrder").value);

  if (!name || !isValidIconClass(iconClass)) {
    showToast("Enter a valid skill name and Font Awesome class (e.g., fab fa-python).", "error");
    return;
  }
  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    showToast("Percentage must be between 0 and 100.", "error");
    return;
  }
  if (!Number.isFinite(order) || order < 0) {
    showToast("Display order must be 0 or greater.", "error");
    return;
  }

  state.busy = true;
  const btn = document.getElementById("saveSkillBtn");
  btn.disabled = true;

  try {
    if (editId) {
      await updateDoc(doc(db, "skills", editId), {
        name,
        iconClass,
        percentage,
        order,
        updatedAt: serverTimestamp()
      });
      showToast("Skill updated.");
    } else {
      await addDoc(collection(db, "skills"), {
        name,
        iconClass,
        percentage,
        order,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      showToast("Skill created.");
    }
    await loadSkills();
    updateKPIs();
    resetSkillForm();
  } catch (err) {
    showToast(formatFirebaseError(err, "saving skill"), "error");
  } finally {
    state.busy = false;
    btn.disabled = false;
  }
});

function renderSkillsList() {
  const container = document.getElementById("skillsList");
  container.replaceChildren();

  if (state.skills.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No skills stored in Firestore yet. Add one above or import defaults from Overview.";
    container.appendChild(empty);
    return;
  }

  for (const skill of state.skills) {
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

    const bar = document.createElement("div");
    bar.className = "skill-row-bar";
    const fill = document.createElement("div");
    fill.className = "skill-row-fill";
    const pct = Math.max(0, Math.min(100, Number(skill.percentage) || 0));
    fill.style.width = `${pct}%`;
    bar.appendChild(fill);

    const meta = document.createElement("div");
    meta.className = "item-meta";
    meta.textContent = `${pct}% • Order: ${skill.order ?? 0}`;

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-outline btn-sm";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      document.getElementById("skillEditId").value = skill.id;
      document.getElementById("skillName").value = skill.name || "";
      document.getElementById("skillPercentage").value = String(pct);
      document.getElementById("skillIconClass").value = skill.iconClass || "";
      document.getElementById("skillOrder").value = String(skill.order ?? 0);
      document.getElementById("skillFormTitle").textContent = `Edit Skill: ${skill.name}`;
      document.getElementById("cancelSkillEditBtn").hidden = false;
      updateIconPreview("skillIconClass", "skillIconPreview");
      document.getElementById("skillName").focus();
    });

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
        updateKPIs();
        if (document.getElementById("skillEditId").value === skill.id) resetSkillForm();
        showToast("Skill deleted.");
      } catch (err) {
        showToast(formatFirebaseError(err, "deleting skill"), "error");
      }
    });

    actions.append(editBtn, delBtn);
    body.append(title, bar, meta, actions);
    card.appendChild(body);
    container.appendChild(card);
  }
}

// PROJECTS CRUD
function resetProjectForm() {
  document.getElementById("projectEditId").value = "";
  document.getElementById("projectTitle").value = "";
  document.getElementById("projectUrl").value = "";
  document.getElementById("projectDescription").value = "";
  document.getElementById("projectTags").value = "";
  document.getElementById("projectOrder").value = String(state.projects.length + 1);
  document.getElementById("projectImageUrl").value = "";
  document.getElementById("projectImagePreview").src = "p1.jpg";
  document.getElementById("projectFormTitle").textContent = "Add New Project";
  document.getElementById("cancelProjectEditBtn").hidden = true;
}

document.getElementById("cancelProjectEditBtn").addEventListener("click", resetProjectForm);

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

document.getElementById("projectForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (state.busy) return;

  const editId = document.getElementById("projectEditId").value.trim();
  const title = document.getElementById("projectTitle").value.trim();
  const projectUrl = document.getElementById("projectUrl").value.trim();
  const description = document.getElementById("projectDescription").value.trim();
  const imageUrl = document.getElementById("projectImageUrl").value.trim();
  const order = Number(document.getElementById("projectOrder").value);
  const tags = document.getElementById("projectTags").value
    .split(",")
    .map((t) => t.trim().slice(0, 30))
    .filter(Boolean)
    .slice(0, 10);

  if (!title || !description) {
    showToast("Project title and description are required.", "error");
    return;
  }
  if (!isSafeUrl(projectUrl) || !isSafeUrl(imageUrl)) {
    showToast("Project URL and image URL must use https:// or a safe relative asset path.", "error");
    return;
  }

  state.busy = true;
  const btn = document.getElementById("saveProjectBtn");
  btn.disabled = true;

  try {
    const data = {
      title,
      description,
      imageUrl,
      projectUrl,
      tags,
      order: Number.isFinite(order) && order >= 0 ? order : 1,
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
      showToast("Project created.");
    }
    await loadProjects();
    updateKPIs();
    resetProjectForm();
  } catch (err) {
    showToast(formatFirebaseError(err, "saving project"), "error");
  } finally {
    state.busy = false;
    btn.disabled = false;
  }
});

function renderProjectsList() {
  const container = document.getElementById("projectsList");
  container.replaceChildren();

  if (state.projects.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No projects stored in Firestore yet. Add one above or import defaults from Overview.";
    container.appendChild(empty);
    return;
  }

  for (const project of state.projects) {
    const card = document.createElement("div");
    card.className = "item-card";

    const img = document.createElement("img");
    img.className = "item-thumb";
    img.alt = project.title || "Project thumbnail";
    img.src = isSafeUrl(project.imageUrl) ? project.imageUrl : "p1.jpg";

    const body = document.createElement("div");
    body.className = "item-body";

    const title = document.createElement("div");
    title.className = "item-title";
    title.textContent = project.title || "";

    const desc = document.createElement("p");
    desc.className = "item-desc";
    desc.textContent = project.description || "";

    const tagList = document.createElement("div");
    tagList.className = "tag-list";
    for (const t of Array.isArray(project.tags) ? project.tags : []) {
      const chip = document.createElement("span");
      chip.className = "tag-chip";
      chip.textContent = String(t);
      tagList.appendChild(chip);
    }

    const meta = document.createElement("div");
    meta.className = "item-meta";
    meta.textContent = `Order: ${project.order ?? 0}`;

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-outline btn-sm";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      document.getElementById("projectEditId").value = project.id;
      document.getElementById("projectTitle").value = project.title || "";
      document.getElementById("projectUrl").value = project.projectUrl || "";
      document.getElementById("projectDescription").value = project.description || "";
      document.getElementById("projectTags").value = Array.isArray(project.tags) ? project.tags.join(", ") : "";
      document.getElementById("projectOrder").value = String(project.order ?? 1);
      document.getElementById("projectImageUrl").value = project.imageUrl || "";
      document.getElementById("projectImagePreview").src = isSafeUrl(project.imageUrl) ? project.imageUrl : "p1.jpg";
      document.getElementById("projectFormTitle").textContent = `Edit Project: ${project.title}`;
      document.getElementById("cancelProjectEditBtn").hidden = false;
      document.getElementById("projectTitle").focus();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger btn-sm";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      const ok = await askConfirmation("Delete Project?", `Remove "${project.title}" permanently from Firestore?`);
      if (!ok) return;
      try {
        await deleteDoc(doc(db, "projects", project.id));
        await loadProjects();
        updateKPIs();
        if (document.getElementById("projectEditId").value === project.id) resetProjectForm();
        showToast("Project deleted.");
      } catch (err) {
        showToast(formatFirebaseError(err, "deleting project"), "error");
      }
    });

    actions.append(editBtn, delBtn);
    body.append(title, desc, tagList, meta, actions);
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
    updateKPIs();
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
    empty.textContent = "No services stored in Firestore yet. Add one above or import defaults from Overview.";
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
        updateKPIs();
        if (document.getElementById("serviceEditId").value === service.id) resetServiceForm();
        showToast("Service deleted.");
      } catch (err) {
        showToast(formatFirebaseError(err, "deleting service"), "error");
      }
    });

    actions.append(editBtn, delBtn);
    body.append(title, desc, meta, actions);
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

function formatTimestamp(ts) {
  if (!ts) return "Just now";
  const date = typeof ts.toDate === "function" ? ts.toDate() : new Date(ts);
  return Number.isNaN(date.getTime()) ? "Unknown time" : date.toLocaleString();
}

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
        updateKPIs();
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
        updateKPIs();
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
