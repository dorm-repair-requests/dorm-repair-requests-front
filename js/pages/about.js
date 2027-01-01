/* Interactive Team Showcase Modal for About Page */

const TEAM_MEMBERS = {
  soriya: {
    name: "Soriya Mut",
    role: "Team Lead",
    department: "DevOps & System Architecture",
    photo: "./assets/team/soriya-mut.jpg",
    tone: "is-tone-1",
    bio: "Leads technical architecture, cloud infrastructure, CI/CD deployment, and end-to-end product coordination for DormFix—making sure every dorm tenant runs reliably, securely, and fast.",
    highlights: [
      "Architected multi-tenant deployment pipeline on cloud Linux infrastructure",
      "Coordinated full-stack delivery across student, staff, manager, and platform portals",
      "Oversees system reliability, server security, and release quality assurance"
    ],
    skills: ["DevOps", "System Architecture", "Linux & Nginx", "Docker", "Team Leadership"]
  },
  somoun: {
    name: "Somoun Kea",
    role: "Engineering",
    department: "Back-end & API Architecture",
    photo: "./assets/team/somoun-kea.jpg",
    tone: "is-tone-2",
    bio: "Designs and engineers DormFix's secure REST APIs, multi-tenant database isolation, role-based access control, billing lifecycle, and payment review workflows.",
    highlights: [
      "Built strict tenant-isolated MySQL schema and Express API controllers",
      "Implemented JWT authentication, RBAC guards, and KHQR payment verification",
      "Engineered repair cost reporting, notifications, and private media uploads"
    ],
    skills: ["Back-end", "Node.js & Express", "MySQL", "REST APIs", "Security & RBAC"]
  },
  lyne: {
    name: "Ly Ne",
    role: "Engineering",
    department: "Front-end & UI / UX Design",
    photo: "./assets/team/ly-ne.jpg",
    tone: "is-tone-3",
    bio: "Crafts clean, intuitive user interfaces and interactive dashboards across DormFix—focusing on resident usability, visual clarity, and bilingual English-Khmer experiences.",
    highlights: [
      "Designed student repair submission flow and live ticket status views",
      "Built responsive dashboard interactions and bilingual UI components",
      "Focused on visual consistency, accessibility, and smooth micro-interactions"
    ],
    skills: ["Front-end", "UI / UX Design", "JavaScript", "Responsive CSS", "Bilingual UX"]
  },
  reaksmeypich: {
    name: "Sysokhreaksmey Pich",
    role: "Engineering",
    department: "Front-end & Responsive Web",
    photo: "./assets/team/reaksmeypich.jpg",
    tone: "is-tone-4",
    bio: "Develops responsive frontend workflows, interactive account and request views, and mobile-first layouts so dorm teams and residents can work smoothly on any screen.",
    highlights: [
      "Implemented responsive layouts across desktop, tablet, and mobile viewports",
      "Developed frontend request tracking, form validation, and profile interfaces",
      "Collaborated closely on cross-browser testing and interactive polish"
    ],
    skills: ["Front-end", "HTML5 & CSS3", "JavaScript", "Mobile UX", "QA Testing"]
  }
};

const memberOrder = ["soriya", "somoun", "lyne", "reaksmeypich"];
let currentIndex = 0;

function initTeamModal() {
  const modal = document.querySelector("#team-member-modal");
  const cards = document.querySelectorAll("[data-team-member]");
  if (!modal || !cards.length) return;

  const bannerEl = modal.querySelector("#tm-banner");
  const photoEl = modal.querySelector("#tm-photo");
  const roleEl = modal.querySelector("#tm-role");
  const deptEl = modal.querySelector("#tm-dept");
  const nameEl = modal.querySelector("#tm-name");
  const bioEl = modal.querySelector("#tm-bio");
  const highlightsEl = modal.querySelector("#tm-highlights");
  const skillsEl = modal.querySelector("#tm-skills");
  const counterEl = modal.querySelector("#tm-counter");
  const prevBtn = modal.querySelector("#tm-prev");
  const nextBtn = modal.querySelector("#tm-next");

  function renderMember(key) {
    const data = TEAM_MEMBERS[key];
    if (!data) return;
    currentIndex = memberOrder.indexOf(key);
    bannerEl.className = `df-tm-banner ${data.tone}`;
    photoEl.src = data.photo;
    photoEl.alt = data.name;
    roleEl.textContent = data.role;
    deptEl.textContent = data.department;
    nameEl.textContent = data.name;
    bioEl.textContent = data.bio;

    highlightsEl.replaceChildren(...data.highlights.map((item) => {
      const li = document.createElement("li");
      li.textContent = item;
      return li;
    }));

    skillsEl.replaceChildren(...data.skills.map((skill) => {
      const span = document.createElement("span");
      span.textContent = skill;
      return span;
    }));

    counterEl.textContent = `${currentIndex + 1} / ${memberOrder.length}`;
  }

  function openMember(key) {
    renderMember(key);
    if (!modal.open && typeof modal.showModal === "function") {
      modal.showModal();
    }
  }

  cards.forEach((card) => {
    const key = card.dataset.teamMember;
    card.addEventListener("click", () => openMember(key));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openMember(key);
      }
    });
  });

  prevBtn.addEventListener("click", () => {
    const nextIdx = (currentIndex - 1 + memberOrder.length) % memberOrder.length;
    renderMember(memberOrder[nextIdx]);
  });

  nextBtn.addEventListener("click", () => {
    const nextIdx = (currentIndex + 1) % memberOrder.length;
    renderMember(memberOrder[nextIdx]);
  });

  modal.querySelectorAll("[data-close-tm]").forEach((btn) => {
    btn.addEventListener("click", () => modal.close());
  });

  /* Click backdrop to close */
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });

  /* Left/Right arrow navigation while modal is open */
  modal.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") prevBtn.click();
    if (event.key === "ArrowRight") nextBtn.click();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTeamModal);
} else {
  initTeamModal();
}
