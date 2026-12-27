// ==========================================
// DISASTERSAFE - COMPLETE MAIN JAVASCRIPT
// Community Disaster Preparedness System
// Includes interactive disaster simulations
// ==========================================

const API_BASE = "https://disastersafe-mjzb.onrender.com/api";
const $ = (id) => document.getElementById(id);

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#039;"
    })[char]);
}

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    let data = {};
    try { data = await response.json(); } catch { data = {}; }

    if (!response.ok) {
        throw new Error(data.error || data.message || `Request failed (${response.status})`);
    }
    return data;
}

function showMessage(elementId, message, success = true) {
    const element = $(elementId);
    if (!element) return;
    element.textContent = message;
    element.style.color = success ? "#16a34a" : "#dc2626";
    element.style.display = "block";
}

// ==========================================
// DASHBOARD
// ==========================================

async function loadDashboard() {
    try {
        const data = await apiRequest("/dashboard");
        const stats = data.stats || data;

        if ($("totalAlerts")) $("totalAlerts").textContent =
            stats.total_alerts ?? stats.totalAlerts ?? 0;
        if ($("totalShelters")) $("totalShelters").textContent =
            stats.verified_shelters ?? stats.total_shelters ?? 0;
        if ($("totalReports")) $("totalReports").textContent =
            stats.pending_reports ?? stats.total_reports ?? 0;
        if ($("totalGuides")) $("totalGuides").textContent =
            stats.preparedness_guides ?? stats.total_guides ?? 0;
    } catch (error) {
        console.error("Dashboard error:", error);
    }
}

// ==========================================
// EMERGENCY ALERTS
// ==========================================

async function loadAlerts() {
    const container = $("alertsContainer");
    if (!container) return;

    try {
        const data = await apiRequest("/alerts");
        const alerts = Array.isArray(data) ? data : (data.alerts || []);

        if (!alerts.length) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No active emergency alerts</h3>
                    <p>There are currently no published emergency alerts.</p>
                </div>`;
            return;
        }

        container.innerHTML = alerts.map(alert => `
            <article class="content-card alert-card">
                <div class="card-top">
                    <span class="status-badge">${escapeHTML(alert.severity || "Information")}</span>
                    <span class="card-date">${escapeHTML(alert.created_at || "")}</span>
                </div>
                <h3>${escapeHTML(alert.title || "Emergency Alert")}</h3>
                <p>${escapeHTML(alert.message || alert.description || "")}</p>
                <p><strong>Location:</strong> ${escapeHTML(
                    alert.area || alert.affected_area || alert.location || "Not specified"
                )}</p>
                ${alert.action ? `<p><strong>Safety instructions:</strong> ${escapeHTML(alert.action)}</p>` : ""}
                <p class="verification-label">${escapeHTML(alert.verification_status || "Unverified")}</p>
            </article>
        `).join("");
    } catch (error) {
        console.error("Alerts error:", error);
        container.innerHTML = `
            <div class="empty-state">
                <h3>Unable to load alerts</h3>
                <p>Please check your backend connection.</p>
            </div>`;
    }
}

// ==========================================
// PUBLIC EMERGENCY ALERT SUBMISSION
// ==========================================

const alertForm = $("alertForm");

if (alertForm) {
    alertForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const submitButton = alertForm.querySelector('button[type="submit"]');
        const payload = {
            title: $("alertTitle")?.value.trim(),
            category: $("alertCategory")?.value,
            affected_area: $("alertLocation")?.value.trim(),
            severity: $("alertSeverity")?.value,
            description: $("alertDescription")?.value.trim(),
            action: $("alertAction")?.value.trim()
        };

        const missing = [];
        if (!payload.title) missing.push("Emergency Title");
        if (!payload.category) missing.push("Emergency Category");
        if (!payload.affected_area) missing.push("Affected Location");
        if (!payload.severity) missing.push("Severity");
        if (!payload.description) missing.push("Emergency Description");

        if (missing.length) {
            showMessage("alertMessage", "Missing fields: " + missing.join(", "), false);
            return;
        }

        try {
            if (submitButton) submitButton.disabled = true;
            await apiRequest("/alerts", {
                method: "POST",
                body: JSON.stringify(payload)
            });
            showMessage("alertMessage", "Emergency alert submitted successfully!");
            alertForm.reset();
            await Promise.allSettled([loadAlerts(), loadDashboard()]);
        } catch (error) {
            console.error("Alert submission error:", error);
            showMessage("alertMessage", error.message || "Unable to submit alert. Please try again.", false);
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });
}

// ==========================================
// INTERACTIVE PREPAREDNESS GUIDES
// ==========================================

const DISASTER_SIMULATIONS = {
    flood: {
        title: "Flood Simulation",
        icon: "🌊",
        className: "sim-flood",
        description: "Watch how floodwater can rise and learn how to respond.",
        tips: [
            "Move to higher ground when flooding threatens.",
            "Never walk, swim or drive through floodwater.",
            "Stay away from rivers, drains and electrical wires.",
            "Follow evacuation instructions from local authorities."
        ]
    },
    tsunami: {
        title: "Tsunami Simulation",
        icon: "🌊",
        className: "sim-tsunami",
        description: "A tsunami can arrive as powerful surges. Move inland and uphill immediately after strong coastal shaking or an official warning.",
        tips: [
            "If you are near the coast and feel a strong or long earthquake, move to higher ground immediately.",
            "Do not go to the shore to watch the waves.",
            "Stay away until authorities issue an all-clear.",
            "Follow marked evacuation routes and official warnings."
        ]
    },
    earthquake: {
        title: "Earthquake Simulation",
        icon: "🌎",
        className: "sim-earthquake",
        description: "The scene shakes to demonstrate why you should protect yourself during ground movement.",
        tips: [
            "DROP to your hands and knees.",
            "COVER your head and neck under sturdy furniture if possible.",
            "HOLD ON until the shaking stops.",
            "Stay away from windows. Do not use elevators."
        ]
    },
    wildfire: {
        title: "Wildfire Simulation",
        icon: "🔥",
        className: "sim-wildfire",
        description: "Fire and smoke can spread quickly, especially in dry and windy conditions.",
        tips: [
            "Leave early when authorities advise evacuation.",
            "Avoid smoke; close windows and doors if sheltering indoors.",
            "Keep away from dry vegetation and active fire areas.",
            "Use official evacuation routes and follow emergency services."
        ]
    },
    fire: {
        title: "Fire Safety Simulation",
        icon: "🔥",
        className: "sim-wildfire",
        description: "Learn how to respond to a building or outdoor fire.",
        tips: [
            "Raise the alarm and leave by the safest available exit.",
            "Stay low if there is smoke.",
            "Never use elevators during a fire.",
            "Call emergency services from a safe location. Do not re-enter."
        ]
    },
    landslide: {
        title: "Landslide Simulation",
        icon: "⛰️",
        className: "sim-landslide",
        description: "A slope can fail suddenly, sending soil and rocks downhill.",
        tips: [
            "Move away from the path of a moving landslide.",
            "Watch for cracks, tilting trees, unusual sounds or sudden water changes.",
            "Avoid steep slopes during and after heavy rainfall.",
            "Follow evacuation instructions and do not return until authorities say it is safe."
        ]
    },
    cyclone: {
        title: "Cyclone Simulation",
        icon: "🌀",
        className: "sim-cyclone",
        description: "Strong winds and heavy rain can damage buildings and infrastructure.",
        tips: [
            "Stay inside a sturdy building and away from windows.",
            "Secure loose outdoor objects before conditions worsen, if safe to do so.",
            "Keep emergency supplies and a charged phone ready.",
            "Evacuate if instructed by local authorities."
        ]
    },
    storm: {
        title: "Storm Simulation",
        icon: "⛈️",
        className: "sim-cyclone",
        description: "Severe storms may bring damaging winds, lightning and heavy rain.",
        tips: [
            "Move indoors and stay away from windows.",
            "Avoid open fields, isolated trees and water during lightning.",
            "Unplug sensitive appliances if safe to do so.",
            "Wait for official all-clear information."
        ]
    },
    heatwave: {
        title: "Heatwave Simulation",
        icon: "☀️",
        className: "sim-heatwave",
        description: "Extreme heat can cause dehydration and heat illness.",
        tips: [
            "Stay in a cool or shaded place during the hottest hours.",
            "Drink water regularly; do not wait until you feel thirsty.",
            "Avoid strenuous outdoor activity during peak heat.",
            "Seek urgent medical help for confusion, fainting or suspected heatstroke."
        ]
    }
};

function getSimulationForGuide(guide) {
    const text = `${guide.title || ""} ${guide.category || ""} ${guide.description || ""} ${guide.content || ""}`.toLowerCase();
    const keys = Object.keys(DISASTER_SIMULATIONS);
    return keys.find(key => text.includes(key)) || null;
}

function addSimulationStyles() {
    if ($("disasterSimulationStyles")) return;

    const style = document.createElement("style");
    style.id = "disasterSimulationStyles";
    style.textContent = `
        .guide-card { cursor: pointer; position: relative; transition: transform .25s ease, border-color .25s ease; }
        .guide-card:hover { transform: translateY(-5px); }
        .guide-open-hint { display:block; margin-top:14px; color:#22d3ee; font-size:12px; font-weight:700; }
        .disaster-sim-overlay { position:fixed; inset:0; z-index:99999; display:flex; align-items:center; justify-content:center; padding:18px; background:rgba(2,8,20,.88); backdrop-filter:blur(10px); overflow-y:auto; }
        .disaster-sim-panel { width:min(950px,100%); max-height:94vh; overflow-y:auto; border:1px solid rgba(34,211,238,.3); border-radius:22px; background:#0b1628; color:#f8fafc; box-shadow:0 25px 90px rgba(0,0,0,.55); }
        .disaster-sim-header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:18px 22px; }
        .disaster-sim-header h2 { margin:0; font-size:clamp(20px,4vw,28px); }
        .sim-close { border:0; border-radius:10px; width:42px; height:42px; color:white; background:rgba(255,255,255,.12); font-size:25px; cursor:pointer; }
        .sim-stage { height:300px; position:relative; overflow:hidden; margin:0 18px; border-radius:16px; background:linear-gradient(#172b49,#263d54); isolation:isolate; }
        .sim-sky { position:absolute; inset:0; background:linear-gradient(#172b49 0%,#52677b 65%,#b5a88b 100%); }
        .sim-ground { position:absolute; left:0; right:0; bottom:0; height:24%; background:#465b42; }
        .sim-building { position:absolute; z-index:2; bottom:22%; left:calc(50% - 55px); width:110px; height:125px; background:#c8c4b9; border:5px solid #8e969b; clip-path:polygon(0 22%,50% 0,100% 22%,100% 100%,0 100%); }
        .sim-building:before { content:""; position:absolute; inset:35% 15% 0; background:repeating-linear-gradient(90deg,#263b52 0 22px,transparent 22px 43px),repeating-linear-gradient(0deg,transparent 0 30px,#8e969b 30px 35px); }

        .sim-water { position:absolute; z-index:3; left:0; right:0; bottom:-70%; height:75%; background:linear-gradient(#38bdf8,#075985); opacity:.9; animation:simRise 7s ease-in-out infinite alternate; }
        .sim-water:before { content:""; position:absolute; left:-10%; right:-10%; top:-13px; height:28px; border-radius:50%; background:#7dd3fc; }
        @keyframes simRise { from{transform:translateY(0)} to{transform:translateY(-85%)} }
        .sim-wave { position:absolute; z-index:4; width:150%; height:160%; left:-25%; bottom:-145%; border-radius:45% 45% 0 0; background:linear-gradient(160deg,#bae6fd,#0284c7 45%,#075985); animation:simTsunami 5s ease-in-out infinite; }
        @keyframes simTsunami { 0%,15%{transform:translateY(0) rotate(-4deg)} 55%{transform:translateY(-115%) rotate(5deg)} 75%,100%{transform:translateY(0) rotate(-4deg)} }
        .sim-crack { position:absolute; z-index:5; top:20%; left:50%; width:5px; height:70%; background:#111827; clip-path:polygon(45% 0,100% 15%,40% 32%,85% 48%,25% 66%,65% 82%,30% 100%,0 100%,35% 80%,0 65%,55% 47%,10% 30%,60% 15%); opacity:0; animation:simCrack .8s 1s forwards; }
        @keyframes simCrack { to{opacity:1; transform:scale(1.3)} }
        .sim-earthquake { animation:simShake .35s linear infinite; }
        @keyframes simShake { 0%,100%{transform:translate(0,0) rotate(0)} 25%{transform:translate(3px,-2px) rotate(.4deg)} 50%{transform:translate(-3px,2px) rotate(-.4deg)} 75%{transform:translate(2px,2px)} }
        .sim-flame { position:absolute; z-index:4; bottom:18%; width:55px; height:105px; border-radius:55% 10% 55% 55%; background:linear-gradient(#fde047,#f97316 55%,#dc2626); transform:rotate(45deg); filter:blur(.5px); animation:simFlame .7s ease-in-out infinite alternate; }
        .sim-flame:nth-child(2n){animation-delay:.3s; transform:rotate(35deg) scale(.8)}
        @keyframes simFlame { to{height:135px; transform:rotate(40deg) scale(1.08)} }
        .sim-smoke { position:absolute; z-index:3; bottom:40%; left:48%; width:75px; height:75px; border-radius:50%; background:rgba(180,190,200,.45); filter:blur(12px); animation:simSmoke 4s linear infinite; }
        @keyframes simSmoke { to{transform:translate(-35px,-180px) scale(1.8);opacity:0} }
        .sim-rock { position:absolute; z-index:4; top:-35px; width:35px; height:28px; background:#786b59; border-radius:45% 35% 50% 20%; animation:simRock 3s linear infinite; }
        @keyframes simRock { to{transform:translate(160px,340px) rotate(450deg)} }
        .sim-rain { position:absolute; inset:0; z-index:4; opacity:.6; background:repeating-linear-gradient(105deg,transparent 0 17px,rgba(186,230,253,.7) 18px 20px,transparent 21px 35px); animation:simRain .5s linear infinite; }
        @keyframes simRain { to{background-position:0 45px} }
        .sim-sun { position:absolute; top:28px; right:55px; width:75px; height:75px; border-radius:50%; background:#facc15; box-shadow:0 0 45px 20px rgba(250,204,21,.35); }
        .sim-heat { position:absolute; inset:0; background:repeating-linear-gradient(0deg,transparent 0 24px,rgba(251,191,36,.12) 25px 28px); animation:simHeat 1.4s ease-in-out infinite alternate; }
        @keyframes simHeat { to{transform:skewY(2deg) translateY(-8px);filter:blur(2px)} }
        .sim-cyclone { position:absolute; z-index:4; width:180px; height:180px; top:35px; left:calc(50% - 90px); border:15px dashed rgba(226,232,240,.75); border-radius:50%; animation:simSpin 3s linear infinite; }
        @keyframes simSpin { to{transform:rotate(360deg)} }
        .sim-caption { padding:14px 22px 4px; color:#cbd5e1; font-size:14px; line-height:1.6; }
        .sim-tips { padding:8px 22px 22px; }
        .sim-tips h3 { margin:8px 0 10px; }
        .sim-tips li { margin:8px 0; color:#dbeafe; line-height:1.5; }
        .sim-note { margin:0 22px 20px; padding:12px 14px; border-radius:10px; background:rgba(250,204,21,.1); color:#fde68a; font-size:12px; line-height:1.5; }
        @media(max-width:600px){ .sim-stage{height:230px;margin:0 10px}.disaster-sim-header{padding:14px}.sim-tips{padding:8px 16px 18px}.sim-note{margin:0 16px 16px}.sim-building{transform:scale(.8);transform-origin:bottom center} }
        @media(prefers-reduced-motion:reduce){ .disaster-sim-overlay *, .disaster-sim-overlay *:before{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important} }
    `;
    document.head.appendChild(style);
}

function openDisasterSimulation(guide) {
    const key = getSimulationForGuide(guide);
    if (!key) {
        alert("An interactive simulation is not available for this guide yet. Please read the guide details below.");
        return;
    }

    const sim = DISASTER_SIMULATIONS[key];
    const overlay = document.createElement("div");
    overlay.className = "disaster-sim-overlay";
    overlay.id = "disasterSimulationOverlay";
    overlay.innerHTML = `
        <section class="disaster-sim-panel" role="dialog" aria-modal="true" aria-labelledby="simTitle">
            <header class="disaster-sim-header">
                <h2 id="simTitle">${sim.icon} ${escapeHTML(sim.title)}</h2>
                <button class="sim-close" type="button" aria-label="Close simulation">&times;</button>
            </header>
            <div class="sim-stage ${sim.className}">
                <div class="sim-sky"></div>
                <div class="sim-ground"></div>
                ${key === "flood" ? '<div class="sim-building"></div><div class="sim-water"></div>' : ""}
                ${key === "tsunami" ? '<div class="sim-wave"></div>' : ""}
                ${key === "earthquake" ? '<div class="sim-building"></div><div class="sim-crack"></div>' : ""}
                ${key === "wildfire" || key === "fire" ? '<div class="sim-flame" style="left:18%"></div><div class="sim-flame" style="left:42%"></div><div class="sim-flame" style="left:68%"></div><div class="sim-smoke"></div>' : ""}
                ${key === "landslide" ? '<div class="sim-rock" style="left:12%"></div><div class="sim-rock" style="left:35%;animation-delay:.8s"></div><div class="sim-rock" style="left:65%;animation-delay:1.4s"></div>' : ""}
                ${key === "cyclone" || key === "storm" ? '<div class="sim-cyclone"></div><div class="sim-rain"></div>' : ""}
                ${key === "heatwave" ? '<div class="sim-sun"></div><div class="sim-heat"></div>' : ""}
            </div>
            <p class="sim-caption">${escapeHTML(sim.description)}</p>
            <div class="sim-tips">
                <h3>What should you do?</h3>
                <ul>${sim.tips.map(tip => `<li>${escapeHTML(tip)}</li>`).join("")}</ul>
            </div>
            <p class="sim-note"><strong>Safety notice:</strong> This is an educational visual simulation, not a prediction or live warning. Follow local emergency authorities. If an actual emergency is occurring, prioritize official instructions and evacuation orders.</p>
        </section>`;

    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";

    const close = () => {
        overlay.remove();
        document.body.style.overflow = "";
        document.removeEventListener("keydown", onKeyDown);
    };
    const onKeyDown = (event) => {
        if (event.key === "Escape") close();
    };

    overlay.querySelector(".sim-close").addEventListener("click", close);
    overlay.addEventListener("click", (event) => {
        if (event.target === overlay) close();
    });
    document.addEventListener("keydown", onKeyDown);
}

async function loadGuides() {
    const container = $("guidesContainer");
    if (!container) return;

    addSimulationStyles();

    try {
        const data = await apiRequest("/guides");
        const guides = Array.isArray(data) ? data : (data.guides || []);

        if (!guides.length) {
            container.innerHTML = "<p>No preparedness guides available.</p>";
            return;
        }

        container.innerHTML = guides.map((guide, index) => {
            const title = guide.title || "Safety Guide";
            const category = guide.category || "Preparedness";
            const description = guide.description || guide.content || "";
            return `
                <article class="content-card guide-card" data-guide-index="${index}" tabindex="0" role="button" aria-label="Open ${escapeHTML(title)} simulation">
                    <div class="guide-icon">📘</div>
                    <span class="guide-category">${escapeHTML(category)}</span>
                    <h3>${escapeHTML(title)}</h3>
                    <p>${escapeHTML(description)}</p>
                    <span class="guide-open-hint">▶ OPEN INTERACTIVE SIMULATION</span>
                </article>`;
        }).join("");

        // Keep guide data associated with the rendered cards without exposing it in HTML.
        container.querySelectorAll(".guide-card").forEach((card, index) => {
            const guide = guides[index];
            card.addEventListener("click", () => openDisasterSimulation(guide));
            card.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openDisasterSimulation(guide);
                }
            });
        });
    } catch (error) {
        console.error("Guides error:", error);
        container.innerHTML = "<p>Unable to load preparedness guides.</p>";
    }
}

// ==========================================
// SAFE SHELTERS
// ==========================================

async function loadShelters() {
    const container = $("sheltersContainer");
    if (!container) return;

    try {
        const data = await apiRequest("/shelters");
        const shelters = Array.isArray(data) ? data : (data.shelters || []);

        if (!shelters.length) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No verified shelters listed yet</h3>
                    <p>Safe shelter information will appear here when available.</p>
                </div>`;
            return;
        }

        container.innerHTML = shelters.map(shelter => `
            <article class="content-card shelter-card">
                <div class="guide-icon">🏠</div>
                <h3>${escapeHTML(shelter.name || "Emergency Shelter")}</h3>
                <p><strong>Location:</strong> ${escapeHTML(shelter.location || shelter.address || "Not specified")}</p>
                <p><strong>Capacity:</strong> ${escapeHTML(shelter.capacity ?? "Not specified")}</p>
                <p><strong>Status:</strong> ${escapeHTML(shelter.status || "Available")}</p>
            </article>
        `).join("");
    } catch (error) {
        console.error("Shelters error:", error);
        container.innerHTML = "<p>Unable to load shelter information.</p>";
    }
}

// ==========================================
// EMERGENCY CONTACTS
// ==========================================

async function loadContacts() {
    const container = $("contactsContainer");
    if (!container) return;

    try {
        const data = await apiRequest("/contacts");
        const contacts = Array.isArray(data) ? data : (data.contacts || []);

        if (!contacts.length) {
            container.innerHTML = "<p>No emergency contacts available.</p>";
            return;
        }

        container.innerHTML = contacts.map(contact => {
            const phone = contact.number || contact.phone || "";
            return `
                <article class="content-card contact-card">
                    <div class="guide-icon">📞</div>
                    <h3>${escapeHTML(contact.name || contact.service || "Emergency Service")}</h3>
                    <a href="tel:${escapeHTML(phone)}">${escapeHTML(phone || "Number unavailable")}</a>
                    ${contact.description ? `<p>${escapeHTML(contact.description)}</p>` : ""}
                </article>`;
        }).join("");
    } catch (error) {
        console.error("Contacts error:", error);
        container.innerHTML = "<p>Unable to load emergency contacts.</p>";
    }
}

// ==========================================
// COMMUNITY HAZARD REPORTING
// ==========================================

const reportForm = $("reportForm");

if (reportForm) {
    reportForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const submitButton = reportForm.querySelector('button[type="submit"]');
        const payload = {
            reporter_name: $("reporterName")?.value.trim() || "Anonymous",
            category: $("reportCategory")?.value,
            location: $("reportLocation")?.value.trim(),
            description: $("reportDescription")?.value.trim()
        };

        if (!payload.category || !payload.location || !payload.description) {
            showMessage("reportMessage", "Please complete all required fields.", false);
            return;
        }

        try {
            if (submitButton) submitButton.disabled = true;
            await apiRequest("/reports", {
                method: "POST",
                body: JSON.stringify(payload)
            });
            showMessage("reportMessage", "Your hazard report has been submitted successfully!");
            reportForm.reset();
            await loadDashboard();
        } catch (error) {
            console.error("Report submission error:", error);
            showMessage("reportMessage", error.message || "Unable to submit report. Please try again.", false);
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });
}

// ==========================================
// MOBILE NAVIGATION
// ==========================================

function initializeNavigation() {
    const menuToggle = $("menuToggle");
    const mainNav = $("mainNav");
    if (!menuToggle || !mainNav) return;

    menuToggle.addEventListener("click", () => {
        mainNav.classList.toggle("active");
        menuToggle.classList.toggle("active");
    });

    mainNav.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            mainNav.classList.remove("active");
            menuToggle.classList.remove("active");
        });
    });
}

// ==========================================
// SCROLL REVEAL
// ==========================================

function initializeAnimations() {
    const elements = document.querySelectorAll(
        ".section, .stat-card, .content-card, .form-card"
    );
    elements.forEach(element => element.classList.add("reveal"));

    if (!("IntersectionObserver" in window)) {
        elements.forEach(element => element.classList.add("visible"));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });

    elements.forEach(element => observer.observe(element));
}

// ==========================================
// SMOOTH SCROLLING
// ==========================================

function initializeSmoothScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        link.addEventListener("click", (event) => {
            const targetId = link.getAttribute("href");
            if (!targetId || targetId === "#") return;

            const target = document.querySelector(targetId);
            if (target) {
                event.preventDefault();
                target.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        });
    });
}

// ==========================================
// INITIALIZE DISASTERSAFE
// ==========================================

async function initializeDisasterSafe() {
    console.log("DisasterSafe initialized.");
    initializeNavigation();
    initializeAnimations();
    initializeSmoothScrolling();

    await Promise.allSettled([
        loadDashboard(),
        loadAlerts(),
        loadGuides(),
        loadShelters(),
        loadContacts()
    ]);
}

document.addEventListener("DOMContentLoaded", initializeDisasterSafe);

// =====================================================
// ADVANCED WEATHER ANALYZER
// GPS + MANUAL LOCATION + WEATHER + SCREENING GRAPH
// =====================================================

(function initializeAnalyzer() {
    const byId = (id) => document.getElementById(id);

    const form = byId("analyzerForm");
    const locationInput = byId("analyzerLocation");
    const message = byId("analyzerMessage");
    const results = byId("analyzerResults");
    const gpsButton = byId("useGPS");
    const manualButton = byId("useManual");
    const manualGroup = byId("manualLocationGroup");

    if (!form || !locationInput || !message || !results ||
        !gpsButton || !manualButton || !manualGroup) {
        console.error("Analyzer: Required HTML elements are missing.");
        return;
    }

    let coordinates = null;

    if (!byId("analyzerGraphStyles")) {
        const style = document.createElement("style");
        style.id = "analyzerGraphStyles";
        style.textContent = `
            .risk-dashboard{margin-top:25px;padding:25px;border:1px solid rgba(34,211,238,.25);border-radius:18px;background:linear-gradient(145deg,#101c32,#0b1425);color:#fff}
            .risk-subtitle{color:#aab8ca;font-size:13px;margin-bottom:25px}
            .risk-main{display:flex;align-items:center;gap:30px;flex-wrap:wrap;margin-bottom:25px}
            .risk-circle{width:155px;height:155px;border-radius:50%;display:grid;place-items:center;position:relative;background:conic-gradient(var(--risk-color) 0deg,var(--risk-color) var(--risk-angle),#263449 var(--risk-angle),#263449 360deg);flex-shrink:0}
            .risk-circle:before{content:"";position:absolute;width:125px;height:125px;border-radius:50%;background:#101c32}
            .risk-circle-content{z-index:1;text-align:center}
            .risk-percentage{font-size:35px;font-weight:800}
            .risk-level{font-size:12px;margin-top:3px;color:var(--risk-color);font-weight:700}
            .risk-details{flex:1;min-width:180px}
            .risk-details p{color:#bdc9d8;line-height:1.7;font-size:13px}
            .risk-metric{margin-top:18px}
            .risk-metric-top{display:flex;justify-content:space-between;margin-bottom:8px;font-size:13px;gap:10px}
            .risk-bar{height:9px;background:#263449;border-radius:20px;overflow:hidden}
            .risk-bar-fill{height:100%;width:0;border-radius:20px;background:var(--risk-color);transition:width 1.2s ease}
            .risk-disclaimer{margin-top:22px;padding:13px;border-radius:10px;background:rgba(255,255,255,.06);color:#aab8ca;font-size:12px;line-height:1.6}
            @media(max-width:500px){.risk-main{justify-content:center}.risk-details{width:100%}}
        `;
        document.head.appendChild(style);
    }

    function analyzerMessage(text, error = false) {
        message.textContent = text;
        message.style.color = error ? "#ff6b6b" : "#22c55e";
    }

    function number(value) {
        if (value === null || value === undefined || value === "") return null;
        const result = Number(value);
        return Number.isFinite(result) ? result : null;
    }

    manualButton.addEventListener("click", () => {
        coordinates = null;
        manualGroup.style.display = "block";
        locationInput.focus();
        analyzerMessage("Enter your city or location manually.");
    });

    gpsButton.addEventListener("click", () => {
        if (!navigator.geolocation) {
            analyzerMessage("GPS is not supported. Enter your location manually.", true);
            manualGroup.style.display = "block";
            return;
        }

        analyzerMessage("Detecting your current location...");
        navigator.geolocation.getCurrentPosition(
            (position) => {
                coordinates = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                };
                manualGroup.style.display = "none";
                analyzerMessage("GPS location detected successfully.");
            },
            (error) => {
                coordinates = null;
                manualGroup.style.display = "block";
                analyzerMessage(
                    error.code === 1
                        ? "Location permission denied. Allow GPS access or enter your location manually."
                        : "Unable to detect location. Please enter it manually.",
                    true
                );
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
        );
    });

    function calculateScreening(disaster, environment, weather) {
        const temp = number(weather.temperature_c);
        const humidity = number(weather.humidity_percent);
        const rain = number(weather.precipitation_mm ?? weather.rain_mm);
        const wind = number(weather.wind_speed_kmh);
        const gusts = number(weather.wind_gusts_kmh);

        let score = 0;
        let explanation = "";
        let available = true;

        switch (disaster.toLowerCase()) {
            case "flood":
                if (rain === null) {
                    available = false;
                    explanation = "Rainfall data is unavailable.";
                    break;
                }
                if (rain >= 50) score += 65;
                else if (rain >= 20) score += 45;
                else if (rain >= 10) score += 30;
                else if (rain > 0) score += 15;
                if (environment.toLowerCase().includes("riverbank")) score += 20;
                if (environment.toLowerCase().includes("valley")) score += 15;
                explanation = "Based on current reported rainfall and selected surroundings.";
                break;

            case "cyclone":
            case "storm": {
                if (wind === null && gusts === null) {
                    available = false;
                    explanation = "Wind data is unavailable.";
                    break;
                }
                const maxWind = Math.max(wind ?? 0, gusts ?? 0);
                if (maxWind >= 100) score = 90;
                else if (maxWind >= 75) score = 75;
                else if (maxWind >= 50) score = 55;
                else if (maxWind >= 30) score = 30;
                else score = 10;
                explanation = "Based on reported wind speed and gusts.";
                break;
            }

            case "heatwave":
                if (temp === null) {
                    available = false;
                    explanation = "Temperature data is unavailable.";
                    break;
                }
                if (temp >= 45) score = 95;
                else if (temp >= 42) score = 85;
                else if (temp >= 40) score = 70;
                else if (temp >= 37) score = 50;
                else if (temp >= 35) score = 30;
                else if (temp >= 32) score = 15;
                else score = 5;
                explanation = "Based on current air temperature, not a formal heat-health warning.";
                break;

            case "wildfire":
                if (temp === null || humidity === null || wind === null) {
                    available = false;
                    explanation = "Temperature, humidity or wind data is unavailable.";
                    break;
                }
                if (temp >= 40) score += 35;
                else if (temp >= 35) score += 25;
                else if (temp >= 30) score += 15;
                if (humidity <= 20) score += 30;
                else if (humidity <= 35) score += 20;
                else if (humidity <= 45) score += 10;
                if (wind >= 40) score += 25;
                else if (wind >= 25) score += 15;
                else if (wind >= 15) score += 8;
                if (environment.toLowerCase().includes("forest")) score += 10;
                explanation = "Based on weather conditions associated with fire spread and selected surroundings.";
                break;

            case "landslide":
                if (rain === null) {
                    available = false;
                    explanation = "Rainfall data is unavailable.";
                    break;
                }
                if (rain >= 50) score = 75;
                else if (rain >= 20) score = 55;
                else if (rain >= 10) score = 35;
                else if (rain > 0) score = 15;
                else score = 5;
                if (["valley", "hill", "slope"].some(word => environment.toLowerCase().includes(word))) score += 20;
                explanation = "Based on current rainfall and selected terrain. Soil conditions and previous rainfall are not included.";
                break;

            case "earthquake":
            case "tsunami":
                available = false;
                explanation = `${disaster} risk cannot be estimated from weather data. It requires geological, seismic or ocean-monitoring information.`;
                break;

            default:
                available = false;
                explanation = "No screening method is available for this hazard.";
        }

        score = Math.max(0, Math.min(100, Math.round(score)));
        let level = "Low";
        let color = "#22c55e";
        if (score >= 75) { level = "Critical"; color = "#ef4444"; }
        else if (score >= 50) { level = "High"; color = "#f97316"; }
        else if (score >= 25) { level = "Moderate"; color = "#eab308"; }

        return { score, level, color, explanation, available };
    }

    function displayRiskGraph(disaster, environment, weather) {
        let dashboard = byId("analyzerRiskDashboard");
        if (!dashboard) {
            dashboard = document.createElement("div");
            dashboard.id = "analyzerRiskDashboard";
            results.appendChild(dashboard);
        }

        const assessment = calculateScreening(disaster, environment, weather);

        if (!assessment.available) {
            dashboard.innerHTML = `
                <div class="risk-dashboard">
                    <h3>Disaster Risk Assessment</h3>
                    <p class="risk-subtitle">${escapeHTML(disaster)} screening</p>
                    <h2 style="color:#eab308">Assessment unavailable</h2>
                    <p class="risk-disclaimer">${escapeHTML(assessment.explanation)} Weather conditions alone cannot determine actual disaster risk. Follow official emergency information.</p>
                </div>`;
            return;
        }

        dashboard.innerHTML = `
            <div class="risk-dashboard">
                <h3>Disaster Risk Assessment</h3>
                <p class="risk-subtitle">Weather-based screening score for ${escapeHTML(disaster)}</p>
                <div class="risk-main">
                    <div class="risk-circle" id="riskCircle" style="--risk-color:${assessment.color};--risk-angle:0deg">
                        <div class="risk-circle-content">
                            <div class="risk-percentage"><span id="riskNumber">0</span>%</div>
                            <div class="risk-level">${assessment.level}</div>
                        </div>
                    </div>
                    <div class="risk-details">
                        <h2 style="color:${assessment.color}">${assessment.level} Screening Score</h2>
                        <p>${escapeHTML(assessment.explanation)}</p>
                        <p>Selected environment: <strong>${escapeHTML(environment)}</strong></p>
                    </div>
                </div>
                <div class="risk-metric">
                    <div class="risk-metric-top"><span>Screening score</span><strong>${assessment.score}/100</strong></div>
                    <div class="risk-bar"><div class="risk-bar-fill" id="riskBarFill" style="--risk-color:${assessment.color}"></div></div>
                </div>
                <div class="risk-disclaimer"><strong>Important:</strong> This is an experimental screening score, NOT the probability of a disaster, injury or survival. It uses limited current weather data and selected surroundings. It does not account for official warnings, historical rainfall, river levels, soil conditions or local infrastructure. Follow local emergency authorities.</div>
            </div>`;

        requestAnimationFrame(() => {
            const circle = byId("riskCircle");
            const numberElement = byId("riskNumber");
            const bar = byId("riskBarFill");
            if (circle) circle.style.setProperty("--risk-angle", `${assessment.score * 3.6}deg`);
            if (bar) bar.style.width = `${assessment.score}%`;

            if (numberElement) {
                const startTime = performance.now();
                const duration = 1200;
                function animate(now) {
                    const progress = Math.min((now - startTime) / duration, 1);
                    numberElement.textContent = Math.round(assessment.score * progress);
                    if (progress < 1) requestAnimationFrame(animate);
                }
                requestAnimationFrame(animate);
            }
        });
    }

    function getAnalyzerGuidance(disaster, environment, weather) {
        const tips = [];

        if (disaster === "Flood") {
            tips.push("Avoid riverbanks, flooded roads and low-lying areas. Move to higher ground if flooding occurs.");
            if (environment === "Riverbank" || environment === "Valley") {
                tips.push("Move away from water and follow official evacuation instructions.");
            }
            if (environment === "Building") {
                tips.push("If water is entering the building, move to a safer higher level if possible. Never enter floodwater.");
            }
        } else if (disaster === "Cyclone" || disaster === "Storm") {
            tips.push("Stay inside a sturdy building, away from windows. Follow official weather warnings.");
        } else if (disaster === "Heatwave") {
            tips.push("Stay in shade or a cool indoor place, drink water regularly and avoid strenuous activity during peak heat.");
            if (number(weather.temperature_c) >= 40) {
                tips.push("The reported temperature is very high. Take heat precautions and seek medical help for signs of heat illness.");
            }
        } else if (disaster === "Wildfire") {
            tips.push("Avoid smoke and follow local fire-authority instructions. Evacuate if authorities order you to.");
            if (environment === "Forest") tips.push("Do not remain in a forest during an active wildfire. Follow official evacuation routes.");
        } else if (disaster === "Landslide") {
            tips.push("Avoid steep slopes and unstable ground. Watch for cracks, falling rocks and unusual ground movement.");
        } else if (disaster === "Earthquake") {
            tips.push("During shaking, Drop, Cover and Hold On. After shaking stops, move carefully to an open area if the building is damaged.");
        } else if (disaster === "Tsunami") {
            tips.push("If you are near the coast and feel a strong or long earthquake, move inland and to higher ground immediately. Do not wait for an official warning.");
        } else {
            tips.push("Stay alert, monitor official emergency announcements and follow instructions from local authorities.");
        }

        if (number(weather.precipitation_mm ?? weather.rain_mm) > 0) {
            tips.push("Precipitation is currently reported. Be cautious around slippery surfaces and water accumulation.");
        }
        return tips.join(" ");
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const disaster = byId("analyzerDisaster").value;
        const environment = byId("analyzerEnvironment").value;

        if (!disaster || !environment) {
            analyzerMessage("Please select a disaster type and environment.", true);
            return;
        }

        const params = new URLSearchParams();
        if (coordinates) {
            params.append("latitude", coordinates.latitude);
            params.append("longitude", coordinates.longitude);
        } else {
            const location = locationInput.value.trim();
            if (!location) {
                analyzerMessage("Please enter your location or use GPS.", true);
                manualGroup.style.display = "block";
                locationInput.focus();
                return;
            }
            params.append("location", location);
        }

        const submitButton = form.querySelector('button[type="submit"]');
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Analyzing...";
        }

        analyzerMessage("Retrieving weather information...");
        results.style.display = "none";

        try {
            const response = await fetch(`${API_BASE}/analyzer/weather?${params.toString()}`);
            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.error || data.message || "Unable to retrieve weather information.");
            }

            const weather = data.weather || {};
            if (byId("analyzerResultLocation")) {
                byId("analyzerResultLocation").textContent = `${data.location || "Selected location"} | ${disaster} | ${environment}`;
            }
            if (byId("analyzerDataStatus")) {
                byId("analyzerDataStatus").textContent = data.data_status || "Weather data retrieved";
            }

            if (byId("weatherTemperature")) byId("weatherTemperature").textContent = `${weather.temperature_c ?? "--"} °C`;
            if (byId("weatherHumidity")) byId("weatherHumidity").textContent = `${weather.humidity_percent ?? "--"} %`;
            if (byId("weatherRain")) byId("weatherRain").textContent = `${weather.precipitation_mm ?? weather.rain_mm ?? "--"} mm`;
            if (byId("weatherWind")) byId("weatherWind").textContent = `${weather.wind_speed_kmh ?? "--"} km/h`;
            if (byId("weatherGusts")) byId("weatherGusts").textContent = `${weather.wind_gusts_kmh ?? "--"} km/h`;

            if (byId("analyzerGuidanceText")) {
                byId("analyzerGuidanceText").textContent = getAnalyzerGuidance(disaster, environment, weather);
            }

            displayRiskGraph(disaster, environment, weather);
            results.style.display = "block";
            analyzerMessage("Weather information retrieved successfully.");
            results.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch (error) {
            console.error("Analyzer error:", error);
            analyzerMessage(error.message || "Unable to analyze weather conditions.", true);
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Analyze Weather Conditions";
            }
        }
    });

    console.log("DisasterSafe Advanced Analyzer initialized successfully.");
})();