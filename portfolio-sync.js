import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import { db } from "./firebase-config.js?v=3";

function isSafeUrl(url) {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://")) return trimmed.length > 8 && !/\s/.test(trimmed);
  return /^[a-zA-Z0-9_./-]+$/.test(trimmed) && !trimmed.startsWith("/") && !trimmed.includes("..");
}

function isValidIconClass(cls) {
  return typeof cls === "string" && /^fa[bsrl]?\s+fa-[a-z0-9-]+$/.test(cls.trim());
}

function sortByOrder(items, labelKey = "title") {
  return [...items].sort((a, b) => {
    const oa = Number.isFinite(Number(a.order)) ? Number(a.order) : 9999;
    const ob = Number.isFinite(Number(b.order)) ? Number(b.order) : 9999;
    if (oa !== ob) return oa - ob;
    return String(a[labelKey] || "").localeCompare(String(b[labelKey] || ""));
  });
}

function applyProfile(profile) {
  if (!profile) return;

  const greetingEl = document.querySelector(".home-text .greeting");
  const nameEl = document.querySelector(".home-text .name");
  const titleEl = document.querySelector(".home-text .title");
  const descEl = document.querySelector(".home-text .description");

  if (greetingEl && profile.greeting) greetingEl.textContent = profile.greeting;
  if (nameEl && profile.name) nameEl.textContent = profile.name;
  if (titleEl && profile.title) {
    titleEl.dataset.headline = profile.title;
    titleEl.textContent = profile.title;
  }
  if (descEl && profile.description) descEl.textContent = profile.description;

  if (isSafeUrl(profile.profileImageUrl)) {
    const homeImg = document.querySelector(".home-image img");
    const aboutImg = document.querySelector(".about-image img");
    [homeImg, aboutImg].forEach((imgEl) => {
      if (!imgEl) return;
      imgEl.onerror = () => {
        if (imgEl.dataset.fallbackApplied === "1") return;
        imgEl.dataset.fallbackApplied = "1";
        imgEl.src = "profile.jpg";
      };
      imgEl.dataset.fallbackApplied = "";
      imgEl.src = profile.profileImageUrl;
    });
  }

  const aboutHeading = document.querySelector(".about-text h3");
  const aboutParas = document.querySelectorAll(".about-text > p");
  if (aboutHeading && profile.aboutHeading) aboutHeading.textContent = profile.aboutHeading;
  if (aboutParas[0] && profile.aboutBio1) aboutParas[0].textContent = profile.aboutBio1;
  if (aboutParas[1] && profile.aboutBio2) aboutParas[1].textContent = profile.aboutBio2;

  const statNumbers = document.querySelectorAll(".about-stats .stat-item h4");
  if (statNumbers[0] && profile.statsProjects) {
    statNumbers[0].classList.add("counted");
    statNumbers[0].textContent = profile.statsProjects;
  }
  if (statNumbers[1] && profile.statsTechnologies) {
    statNumbers[1].classList.add("counted");
    statNumbers[1].textContent = profile.statsTechnologies;
  }
  if (statNumbers[2] && profile.statsSatisfaction) {
    statNumbers[2].classList.add("counted");
    statNumbers[2].textContent = profile.statsSatisfaction;
  }

  if (isSafeUrl(profile.resumeUrl)) {
    const isExternal = profile.resumeUrl.trim().startsWith("https://");
    document.querySelectorAll(".resume-buttons a").forEach((link) => {
      link.href = profile.resumeUrl;
      if (isExternal) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      } else if (link.hasAttribute("download") && profile.resumeFileName) {
        link.setAttribute("download", profile.resumeFileName);
      }
    });
  }

  const contactItems = document.querySelectorAll(".contact-info .contact-item p");
  if (contactItems[0] && profile.email) contactItems[0].textContent = profile.email;
  if (contactItems[1] && profile.phone) contactItems[1].textContent = profile.phone;
  if (contactItems[2] && profile.location) contactItems[2].textContent = profile.location;

  const updateSocial = (selector, url) => {
    if (!isSafeUrl(url)) return;
    document.querySelectorAll(selector).forEach((el) => {
      el.href = url;
    });
  };
  updateSocial('.social-links a[aria-label="GitHub"], .footer-social a[aria-label="GitHub"]', profile.githubUrl);
  updateSocial('.social-links a[aria-label="LinkedIn"], .footer-social a[aria-label="LinkedIn"]', profile.linkedinUrl);
  updateSocial('.social-links a[aria-label="Instagram"], .footer-social a[aria-label="Instagram"]', profile.instagramUrl);
}

function applySkills(skills) {
  if (!Array.isArray(skills)) return;
  const grid = document.querySelector(".skills-grid");
  if (!grid) return;

  grid.replaceChildren();
  if (skills.length === 0) {
    const notice = document.createElement("p");
    notice.style.gridColumn = "1 / -1";
    notice.style.textAlign = "center";
    notice.style.color = "var(--text-light)";
    notice.textContent = "No visible skills published at the moment.";
    grid.appendChild(notice);
    return;
  }

  for (const skill of skills) {
    const card = document.createElement("div");
    card.className = "skill-card visible";

    const iconWrap = document.createElement("div");
    iconWrap.className = "skill-icon";
    const icon = document.createElement("i");
    icon.className = isValidIconClass(skill.iconClass) ? skill.iconClass : "fas fa-code";
    iconWrap.appendChild(icon);

    const h3 = document.createElement("h3");
    h3.textContent = skill.name || "";

    const bar = document.createElement("div");
    bar.className = "skill-bar";
    const progress = document.createElement("div");
    progress.className = "skill-progress";
    const pct = Math.max(0, Math.min(100, Number(skill.percentage) || 0));
    progress.style.width = `${pct}%`;
    bar.appendChild(progress);

    const p = document.createElement("p");
    p.textContent = `${pct}%`;

    card.append(iconWrap, h3, bar, p);
    grid.appendChild(card);
  }
}

function buildOverlayLink(href, iconClass, label) {
  const link = document.createElement("a");
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.className = "project-link";
  link.setAttribute("aria-label", label);
  link.title = label;
  const icon = document.createElement("i");
  icon.className = iconClass;
  link.appendChild(icon);
  return link;
}

function applyProjects(projects) {
  if (!Array.isArray(projects)) return;
  const grid = document.querySelector(".projects-grid");
  if (!grid) return;

  grid.replaceChildren();
  if (projects.length === 0) {
    const notice = document.createElement("p");
    notice.style.gridColumn = "1 / -1";
    notice.style.textAlign = "center";
    notice.style.color = "var(--text-light)";
    notice.textContent = "No published projects available right now.";
    grid.appendChild(notice);
    return;
  }

  for (const project of projects) {
    const card = document.createElement("div");
    card.className = "project-card";
    card.style.opacity = "1";
    card.style.transform = "translateY(0)";

    const imgWrap = document.createElement("div");
    imgWrap.className = "project-image";

    const img = document.createElement("img");
    img.src = isSafeUrl(project.imageUrl) ? project.imageUrl : "p1.jpg";
    img.alt = project.title || "Project thumbnail";
    img.addEventListener("error", () => {
      if (img.dataset.fallbackApplied === "1") return;
      img.dataset.fallbackApplied = "1";
      img.src = "p1.jpg";
    });

    const overlay = document.createElement("div");
    overlay.className = "project-overlay";

    const githubHref = isSafeUrl(project.githubUrl) ? project.githubUrl.trim() : "";
    const liveHref = isSafeUrl(project.liveDemoUrl) ? project.liveDemoUrl.trim() : "";
    const fallbackHref = isSafeUrl(project.projectUrl) ? project.projectUrl.trim() : "https://github.com/mohdgaliv";

    if (githubHref && liveHref && githubHref !== liveHref) {
      overlay.appendChild(buildOverlayLink(githubHref, "fab fa-github", `${project.title || "Project"} GitHub Repository`));
      overlay.appendChild(buildOverlayLink(liveHref, "fas fa-external-link-alt", `${project.title || "Project"} Live Demo`));
    } else if (githubHref) {
      overlay.appendChild(buildOverlayLink(githubHref, "fab fa-github", `${project.title || "Project"} GitHub Repository`));
    } else if (liveHref) {
      overlay.appendChild(buildOverlayLink(liveHref, "fas fa-external-link-alt", `${project.title || "Project"} Live Demo`));
    } else {
      overlay.appendChild(buildOverlayLink(fallbackHref, "fas fa-external-link-alt", `View ${project.title || "Project"}`));
    }

    imgWrap.append(img, overlay);

    const info = document.createElement("div");
    info.className = "project-info";
    const h3 = document.createElement("h3");
    h3.textContent = project.title || "";
    const p = document.createElement("p");
    p.textContent = project.shortDescription || project.description || "";

    const tags = document.createElement("div");
    tags.className = "project-tags";
    for (const t of Array.isArray(project.tags) ? project.tags : []) {
      const span = document.createElement("span");
      span.textContent = String(t);
      tags.appendChild(span);
    }

    info.append(h3, p, tags);
    card.append(imgWrap, info);
    grid.appendChild(card);
  }
}

function applyServices(services) {
  if (!Array.isArray(services)) return;
  const grid = document.querySelector(".services-grid");
  if (!grid) return;

  grid.replaceChildren();
  if (services.length === 0) {
    const notice = document.createElement("p");
    notice.style.gridColumn = "1 / -1";
    notice.style.textAlign = "center";
    notice.style.color = "var(--text-light)";
    notice.textContent = "No active services available right now.";
    grid.appendChild(notice);
    return;
  }

  for (const service of services) {
    const card = document.createElement("div");
    card.className = "service-card";
    card.style.opacity = "1";
    card.style.transform = "translateY(0)";

    const iconWrap = document.createElement("div");
    iconWrap.className = "service-icon";
    const icon = document.createElement("i");
    icon.className = isValidIconClass(service.iconClass) ? service.iconClass : "fas fa-cogs";
    iconWrap.appendChild(icon);

    const h3 = document.createElement("h3");
    h3.textContent = service.title || "";

    const p = document.createElement("p");
    p.textContent = service.description || "";

    card.append(iconWrap, h3, p);
    grid.appendChild(card);
  }
}

async function hydratePublicPortfolio() {
  try {
    const [profileSnap, skillsSnap, projectsSnap, servicesSnap] = await Promise.all([
      getDoc(doc(db, "siteConfig", "profile")),
      getDocs(collection(db, "skills")),
      getDocs(collection(db, "projects")),
      getDocs(collection(db, "services"))
    ]);

    if (profileSnap.exists()) {
      applyProfile(profileSnap.data());
    }
    if (!skillsSnap.empty) {
      const visibleSkills = sortByOrder(
        skillsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((s) => s.visible !== false),
        "name"
      );
      applySkills(visibleSkills);
    }
    if (!projectsSnap.empty) {
      const publishedProjects = sortByOrder(
        projectsSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.published !== false),
        "title"
      );
      applyProjects(publishedProjects);
    }
    if (!servicesSnap.empty) {
      const activeServices = sortByOrder(
        servicesSnap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((sv) => sv.active !== false),
        "title"
      );
      applyServices(activeServices);
    }
  } catch (err) {
    // Keep static HTML fallback silently if Firestore is empty, offline, or rules not yet deployed.
    console.warn("Portfolio sync fallback active:", err?.code || err?.message || "unavailable");
  }
}

function setupContactForm() {
  const form = document.getElementById("contactForm");
  const statusEl = document.getElementById("contactFormStatus");
  const submitBtn = document.getElementById("contactSubmitBtn");
  if (!form || !statusEl || !submitBtn) return;

  let sending = false;

  const setStatus = (msg, type) => {
    if (!msg) {
      statusEl.hidden = true;
      statusEl.textContent = "";
      statusEl.className = "form-status";
      return;
    }
    statusEl.textContent = msg;
    statusEl.className = `form-status ${type}`;
    statusEl.hidden = false;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;

    const name = document.getElementById("contactName")?.value.trim() || "";
    const email = document.getElementById("contactEmail")?.value.trim() || "";
    const subject = document.getElementById("contactSubject")?.value.trim() || "";
    const message = document.getElementById("contactMessage")?.value.trim() || "";

    if (!name || !email || !subject || !message) {
      setStatus("Please fill in all required fields.", "error");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("Please enter a valid email address.", "error");
      return;
    }

    sending = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";
    setStatus("", "");

    try {
      await addDoc(collection(db, "messages"), {
        name: name.slice(0, 100),
        email: email.slice(0, 150),
        subject: subject.slice(0, 150),
        message: message.slice(0, 2000),
        read: false,
        createdAt: serverTimestamp()
      });
      form.reset();
      setStatus("Thank you for your message! It has been saved and I will get back to you soon.", "success");
    } catch (err) {
      console.warn("Contact message submission failed:", err?.code || err?.message);
      setStatus("Unable to send message right now. Please email mohdgaliv@gmail.com directly.", "error");
    } finally {
      sending = false;
      submitBtn.disabled = false;
      submitBtn.textContent = "Send Message";
    }
  });
}

hydratePublicPortfolio();
setupContactForm();
