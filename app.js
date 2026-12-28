// Harvard CV Generator v2.0 - Application State & UI Logic
// 100% client-side, zero private data embedded.

const STORAGE_KEY = 'harvard_cv_generator_v2';

function createEmptyData() {
    return {
        nombre: "",
        contacto: {
            telefono_codigo: "+57",
            telefono: "",
            direccion: { es: "", en: "" },
            email: "",
            linkedin: "",
            github: "",
            portfolio: ""
        },
        resumen: { es: "", en: "" },
        educacion: [],
        experiencia: [],
        proyectos: [],
        habilidades: { es: "", en: "" },
        idiomas: { es: "", en: "" },
        certificaciones: { es: "", en: "" },
        publicaciones: { es: "", en: "" }
    };
}

function createSampleData() {
    return {
        nombre: "Alex Rivera",
        contacto: {
            telefono_codigo: "+1",
            telefono: "555 019-2834",
            direccion: { es: "Austin, TX", en: "Austin, TX" },
            email: "alex.rivera@example.com",
            linkedin: "linkedin.com/in/example",
            github: "github.com/example",
            portfolio: "example.dev"
        },
        resumen: {
            es: "Ingeniero Civil con experiencia en análisis estructural, infraestructura vial y automatización de flujos de ingeniería con Python y herramientas web.",
            en: "Civil Engineer with experience in structural analysis, transportation infrastructure, and engineering workflow automation using Python and web tools."
        },
        educacion: [
            {
                institucion: { es: "Universidad Estatal", en: "State University" },
                lugar: { es: "Austin, TX", en: "Austin, TX" },
                titulo: { es: "Ingeniero Civil", en: "B.S. in Civil Engineering" },
                fecha_inicio: "2018-08-01",
                fecha_fin: "2022-05-15",
                es_presente: false,
                detalles: { es: "Énfasis en Estructuras", en: "Structural Engineering Concentration" }
            }
        ],
        experiencia: [
            {
                empresa: { es: "Acme Engineering Group", en: "Acme Engineering Group" },
                lugar: { es: "Austin, TX", en: "Austin, TX" },
                puesto: { es: "Ingeniero Civil Estructural", en: "Structural Civil Engineer" },
                fecha_inicio: "2022-06-01",
                fecha_fin: "",
                es_presente: true,
                logros: {
                    es: "Diseñé muros de contención, cimentaciones y puentes de concreto reforzado.\nAutomaticé reportes de cantidades en Python reduciendo tiempos de revisión en un 40%.",
                    en: "Designed retaining walls, foundations, and reinforced concrete bridges.\nAutomated quantity takeoff reports in Python, reducing review times by 40%."
                }
            }
        ],
        proyectos: [
            {
                nombre: { es: "BeamCheck Web — Calculadora Estructural", en: "BeamCheck Web — Structural Calculator" },
                tecnologias: { es: "Python, JavaScript, HTML/CSS", en: "Python, JavaScript, HTML/CSS" },
                url: "github.com/example/beamcheck",
                fecha: { es: "2024 - Presente", en: "2024 - Present" },
                logros: {
                    es: "Aplicación web interactiva para verificación preliminar de vigas y generación de memorias.",
                    en: "Interactive web app for preliminary beam checks and calculation reports."
                }
            }
        ],
        habilidades: {
            es: "Software: ETABS, SAP2000, AutoCAD, Revit, Civil 3D, Excel\nProgramación: Python, JavaScript, Git, SQL\nNormativas: ACI 318, AISC 360, ASCE 7, AASHTO LRFD",
            en: "Software: ETABS, SAP2000, AutoCAD, Revit, Civil 3D, Excel\nProgramming: Python, JavaScript, Git, SQL\nCodes: ACI 318, AISC 360, ASCE 7, AASHTO LRFD"
        },
        idiomas: {
            es: "Español (Nativo), Inglés (Avanzado)",
            en: "Spanish (Native), English (Fluent)"
        },
        certificaciones: { es: "", en: "" },
        publicaciones: { es: "", en: "" }
    };
}

let cvData = createEmptyData();
let locks = {};
let currentSection = 'personal';
let currentPreviewLang = 'es';
let previewDensity = 'compact';
let filterShortExp = false;
let currentBlobUrl = null;
let refreshTimer = null;

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s ease';
        setTimeout(() => el.remove(), 260);
    }, 2600);
}

function escapeHtml(val) {
    return String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function normalizeData(raw) {
    const base = createEmptyData();
    if (!raw || typeof raw !== 'object') return base;
    return {
        ...base,
        ...raw,
        contacto: {
            ...base.contacto,
            ...(raw.contacto || {}),
            direccion: typeof raw.contacto?.direccion === 'object' && raw.contacto?.direccion !== null
                ? { es: raw.contacto.direccion.es || "", en: raw.contacto.direccion.en || "" }
                : { es: raw.contacto?.direccion || "", en: "" }
        },
        resumen: { ...base.resumen, ...(raw.resumen || {}) },
        habilidades: { ...base.habilidades, ...(raw.habilidades || {}) },
        idiomas: { ...base.idiomas, ...(raw.idiomas || {}) },
        certificaciones: { ...base.certificaciones, ...(raw.certificaciones || {}) },
        publicaciones: { ...base.publicaciones, ...(raw.publicaciones || {}) },
        educacion: Array.isArray(raw.educacion) ? raw.educacion : [],
        experiencia: Array.isArray(raw.experiencia) ? raw.experiencia : [],
        proyectos: Array.isArray(raw.proyectos) ? raw.proyectos : []
    };
}

function saveToLocalStorage() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...cvData, _locks: locks }));
        const badge = document.getElementById('local-save-status');
        if (badge) {
            badge.textContent = 'Saved locally';
            badge.classList.remove('opacity-0');
        }
    } catch (e) {
        // Ignore storage quota errors silently
    }
}

function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (parsed._locks && typeof parsed._locks === 'object') {
            locks = parsed._locks;
            delete parsed._locks;
        }
        cvData = normalizeData(parsed);
        return true;
    } catch (e) {
        return false;
    }
}

function isFieldLocked(id) {
    return locks[id] === true;
}

function toggleLock(id) {
    locks[id] = !isFieldLocked(id);
    saveToLocalStorage();
    renderSection();
}

function setAllLocks(locked) {
    const keys = new Set(Object.keys(locks));
    const scalarIds = [
        'f_name', 'f_phone', 'f_email', 'f_location_es', 'f_location_en',
        'f_linkedin', 'f_github', 'f_portfolio', 'f_sum_es', 'f_sum_en',
        'f_skill_es', 'f_skill_en', 'f_idiomas_es', 'f_idiomas_en',
        'f_cert_es', 'f_cert_en', 'f_pub_es', 'f_pub_en'
    ];
    scalarIds.forEach(k => keys.add(k));
    cvData.experiencia.forEach((_, i) => keys.add(`exp_${i}`));
    cvData.proyectos.forEach((_, i) => keys.add(`proj_${i}`));
    cvData.educacion.forEach((_, i) => keys.add(`edu_${i}`));
    keys.forEach(k => { locks[k] = locked; });
    saveToLocalStorage();
    renderSection();
    showToast(locked ? 'All fields locked' : 'All fields unlocked');
}

function showSection(section) {
    currentSection = section;
    document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
    const nav = document.getElementById(`nav-${section}`);
    if (nav) nav.classList.add('active');

    const titles = {
        personal: "Profile & Contact",
        summary: "Professional Summary",
        experience: "Work Experience",
        projects: "Projects & Portfolio",
        education: "Education",
        skills: "Skills, Languages & Extras",
        experience_calc: "Experience Calculator"
    };
    const titleEl = document.getElementById('section-title');
    if (titleEl) titleEl.textContent = titles[section] || 'CV';
    renderSection();
}

function renderField(label, id, value, onInputCode, options = {}) {
    const {
        isTextarea = false,
        heightClass = "h-24",
        type = "text",
        placeholder = "",
        parentLocked = false
    } = options;

    const locked = parentLocked || isFieldLocked(id);
    const lockIcon = locked ? 'lock' : 'unlock';
    const bgClass = locked ? 'bg-slate-50 text-slate-500 border-slate-200' : 'bg-white text-slate-900';
    const btnClass = locked ? 'text-slate-400' : 'text-slate-300 hover:text-slate-700 hover:bg-slate-100';

    const control = isTextarea
        ? `<textarea id="${id}" placeholder="${escapeHtml(placeholder)}" oninput="${onInputCode}" class="input-field pr-10 resize-y ${heightClass} ${bgClass}" ${locked ? 'readonly' : ''}>${escapeHtml(value)}</textarea>`
        : `<input type="${type}" id="${id}" placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(value)}" oninput="${onInputCode}" class="input-field pr-10 ${bgClass}" ${locked ? 'readonly' : ''}>`;

    const lockBtn = parentLocked
        ? `<span class="absolute right-2 top-2 p-1.5 text-slate-300" title="Block locked"><i data-lucide="lock" class="w-4 h-4"></i></span>`
        : `<button type="button" onclick="toggleLock('${id}')" class="absolute right-2 top-2 p-1.5 rounded-md transition ${btnClass}" title="${locked ? 'Unlock field' : 'Lock field'}"><i data-lucide="${lockIcon}" class="w-4 h-4"></i></button>`;

    return `
        <div>
            <label class="label-text" for="${id}">${label}</label>
            <div class="relative">
                ${control}
                ${lockBtn}
            </div>
        </div>
    `;
}

function renderCardHeader(sectionKey, idx, total, titleText, isLocked) {
    const lockIcon = isLocked ? 'lock' : 'unlock';
    const upDisabled = idx === 0 ? 'opacity-30 pointer-events-none' : '';
    const downDisabled = idx === total - 1 ? 'opacity-30 pointer-events-none' : '';

    return `
        <div class="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <span class="text-sm font-semibold text-slate-800 truncate pr-4">${escapeHtml(titleText)}</span>
            <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" onclick="moveArrayItem('${sectionKey}', ${idx}, -1)" class="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition ${upDisabled}" title="Move up">
                    <i data-lucide="arrow-up" class="w-4 h-4"></i>
                </button>
                <button type="button" onclick="moveArrayItem('${sectionKey}', ${idx}, 1)" class="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition ${downDisabled}" title="Move down">
                    <i data-lucide="arrow-down" class="w-4 h-4"></i>
                </button>
                <button type="button" onclick="toggleLock('${sectionKey === 'experiencia' ? 'exp' : sectionKey === 'proyectos' ? 'proj' : 'edu'}_${idx}')" class="p-1.5 rounded-md bg-slate-50 hover:bg-slate-100 text-slate-500 transition" title="${isLocked ? 'Unlock card' : 'Lock card'}">
                    <i data-lucide="${lockIcon}" class="w-4 h-4"></i>
                </button>
                ${isLocked ? '' : `<button type="button" onclick="removeArrayItem('${sectionKey}', ${idx})" class="p-1.5 rounded-md bg-red-50 hover:bg-red-100 text-red-500 transition" title="Delete card"><i data-lucide="trash-2" class="w-4 h-4"></i></button>`}
            </div>
        </div>
    `;
}

function renderSection() {
    const container = document.getElementById('form-container');
    if (!container) return;

    if (currentSection === 'personal') {
        const phoneLocked = isFieldLocked('f_phone');
        container.innerHTML = `
            <div class="max-w-3xl space-y-5">
                <div class="card space-y-4">
                    ${renderField("Full Name / Nombre completo", "f_name", cvData.nombre, "updateData('nombre', this.value)", { placeholder: "e.g. Jane Doe" })}
                    <div>
                        <label class="label-text">Phone / Teléfono</label>
                        <div class="flex gap-2 relative">
                            <select onchange="updateNested('contacto', 'telefono_codigo', this.value)" class="input-field w-36 ${phoneLocked ? 'bg-slate-50 text-slate-500' : 'bg-white text-slate-900'}" ${phoneLocked ? 'disabled' : ''}>
                                ${["", "+1", "+34", "+51", "+52", "+54", "+56", "+57", "+58", "+593"].map(code => {
                                    const label = code === "" ? "Code" : code;
                                    return `<option value="${code}" ${(cvData.contacto.telefono_codigo || "") === code ? 'selected' : ''}>${label}</option>`;
                                }).join('')}
                            </select>
                            <input type="text" placeholder="Number" value="${escapeHtml(cvData.contacto.telefono)}" oninput="updateNested('contacto', 'telefono', this.value)" class="input-field flex-1 pr-10 ${phoneLocked ? 'bg-slate-50 text-slate-500' : 'bg-white text-slate-900'}" ${phoneLocked ? 'readonly' : ''}>
                            <button type="button" onclick="toggleLock('f_phone')" title="${phoneLocked ? 'Unlock field' : 'Lock field'}" aria-label="${phoneLocked ? 'Unlock phone field' : 'Lock phone field'}" class="absolute right-2 top-2 p-1.5 rounded-md transition ${phoneLocked ? 'text-slate-400' : 'text-slate-300 hover:text-slate-700 hover:bg-slate-100'}">
                                <i data-lucide="${phoneLocked ? 'lock' : 'unlock'}" class="w-4 h-4"></i>
                            </button>
                        </div>
                    </div>
                    ${renderField("Email", "f_email", cvData.contacto.email, "updateNested('contacto', 'email', this.value)", { placeholder: "name@example.com" })}
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        ${renderField("Location (ES)", "f_location_es", cvData.contacto.direccion?.es || "", "updateBilingualNested('contacto', 'direccion', 'es', this.value)", { placeholder: "Ciudad, País" })}
                        ${renderField("Location (EN)", "f_location_en", cvData.contacto.direccion?.en || "", "updateBilingualNested('contacto', 'direccion', 'en', this.value)", { placeholder: "City, Country" })}
                    </div>
                </div>
                <div class="card space-y-4">
                    <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400">Links</h3>
                    ${renderField("LinkedIn", "f_linkedin", cvData.contacto.linkedin, "updateNested('contacto', 'linkedin', this.value)", { placeholder: "linkedin.com/in/username" })}
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        ${renderField("GitHub", "f_github", cvData.contacto.github, "updateNested('contacto', 'github', this.value)", { placeholder: "github.com/username" })}
                        ${renderField("Portfolio / Website", "f_portfolio", cvData.contacto.portfolio, "updateNested('contacto', 'portfolio', this.value)", { placeholder: "yourwebsite.com" })}
                    </div>
                </div>
            </div>
        `;
    } else if (currentSection === 'summary') {
        container.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full max-w-5xl">
                <div class="card flex flex-col">
                    ${renderField("Summary (ES)", "f_sum_es", cvData.resumen.es, "updateBilingual('resumen', 'es', this.value)", { isTextarea: true, heightClass: "h-64", placeholder: "Resumen profesional en español..." })}
                </div>
                <div class="card flex flex-col">
                    ${renderField("Summary (EN)", "f_sum_en", cvData.resumen.en, "updateBilingual('resumen', 'en', this.value)", { isTextarea: true, heightClass: "h-64", placeholder: "Professional summary in English..." })}
                </div>
            </div>
        `;
    } else if (currentSection === 'experience') {
        let html = `
            <div class="flex flex-wrap items-center justify-between gap-3 mb-5 max-w-4xl">
                <label class="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                    <input type="checkbox" ${filterShortExp ? 'checked' : ''} onchange="toggleShortExpFilter(this.checked)" class="rounded border-slate-300 text-slate-900">
                    Hide entries shorter than 90 days in PDF
                </label>
                <button type="button" onclick="addArrayItem('experiencia')" class="btn-primary px-4 py-2 inline-flex items-center gap-2">
                    <i data-lucide="plus" class="w-4 h-4"></i> Add Experience
                </button>
            </div>
            <div class="max-w-4xl">
        `;

        cvData.experiencia.forEach((exp, idx) => {
            const locked = isFieldLocked(`exp_${idx}`);
            const title = (exp.puesto?.es || exp.puesto?.en || exp.empresa?.es || `Experience #${idx + 1}`);
            html += `<div class="card">`;
            html += renderCardHeader('experiencia', idx, cvData.experiencia.length, title, locked);
            html += `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${renderField("Job Title (ES)", `exp_p_es_${idx}`, exp.puesto?.es || "", `updateArrayItem('experiencia', ${idx}, 'puesto', 'es', this.value)`, { parentLocked: locked })}
                    ${renderField("Job Title (EN)", `exp_p_en_${idx}`, exp.puesto?.en || "", `updateArrayItem('experiencia', ${idx}, 'puesto', 'en', this.value)`, { parentLocked: locked })}
                    ${renderField("Company (ES)", `exp_c_es_${idx}`, exp.empresa?.es || "", `updateArrayItem('experiencia', ${idx}, 'empresa', 'es', this.value)`, { parentLocked: locked })}
                    ${renderField("Company (EN)", `exp_c_en_${idx}`, exp.empresa?.en || "", `updateArrayItem('experiencia', ${idx}, 'empresa', 'en', this.value)`, { parentLocked: locked })}
                    ${renderField("Start Date (YYYY-MM-DD)", `exp_d1_${idx}`, exp.fecha_inicio || "", `updateArrayRoot('experiencia', ${idx}, 'fecha_inicio', this.value)`, { parentLocked: locked, placeholder: "2024-01-15" })}
                    <div>
                        ${renderField("End Date (YYYY-MM-DD)", `exp_d2_${idx}`, exp.fecha_fin || "", `updateArrayRoot('experiencia', ${idx}, 'fecha_fin', this.value)`, { parentLocked: locked || Boolean(exp.es_presente), placeholder: "2025-12-01" })}
                        <label class="inline-flex items-center gap-2 text-xs text-slate-500 mt-1.5 cursor-pointer">
                            <input type="checkbox" ${exp.es_presente ? 'checked' : ''} ${locked ? 'disabled' : ''} onchange="updateArrayRoot('experiencia', ${idx}, 'es_presente', this.checked); renderSection();" class="rounded border-slate-300">
                            Present / Actual
                        </label>
                    </div>
                    ${renderField("Location (ES)", `exp_l_es_${idx}`, exp.lugar?.es || "", `updateArrayItem('experiencia', ${idx}, 'lugar', 'es', this.value)`, { parentLocked: locked })}
                    ${renderField("Location (EN)", `exp_l_en_${idx}`, exp.lugar?.en || "", `updateArrayItem('experiencia', ${idx}, 'lugar', 'en', this.value)`, { parentLocked: locked })}
                    <div class="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                        ${renderField("Achievements (ES — one bullet per line)", `exp_logros_es_${idx}`, exp.logros?.es || "", `updateArrayItem('experiencia', ${idx}, 'logros', 'es', this.value)`, { isTextarea: true, heightClass: "h-28", parentLocked: locked })}
                        ${renderField("Achievements (EN — one bullet per line)", `exp_logros_en_${idx}`, exp.logros?.en || "", `updateArrayItem('experiencia', ${idx}, 'logros', 'en', this.value)`, { isTextarea: true, heightClass: "h-28", parentLocked: locked })}
                    </div>
                </div>
            </div>`;
        });

        if (cvData.experiencia.length === 0) {
            html += `<div class="card text-center py-12 text-slate-400 text-sm">No experience entries yet. Click <strong>Add Experience</strong> or <strong>Load Sample</strong>.</div>`;
        }
        html += `</div>`;
        container.innerHTML = html;
    } else if (currentSection === 'projects') {
        let html = `
            <div class="flex items-center justify-end mb-5 max-w-4xl">
                <button type="button" onclick="addArrayItem('proyectos')" class="btn-primary px-4 py-2 inline-flex items-center gap-2">
                    <i data-lucide="plus" class="w-4 h-4"></i> Add Project
                </button>
            </div>
            <div class="max-w-4xl">
        `;

        cvData.proyectos.forEach((proj, idx) => {
            const locked = isFieldLocked(`proj_${idx}`);
            const title = (proj.nombre?.es || proj.nombre?.en || `Project #${idx + 1}`);
            html += `<div class="card">`;
            html += renderCardHeader('proyectos', idx, cvData.proyectos.length, title, locked);
            html += `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${renderField("Project Name (ES)", `proj_n_es_${idx}`, proj.nombre?.es || "", `updateArrayItem('proyectos', ${idx}, 'nombre', 'es', this.value)`, { parentLocked: locked })}
                    ${renderField("Project Name (EN)", `proj_n_en_${idx}`, proj.nombre?.en || "", `updateArrayItem('proyectos', ${idx}, 'nombre', 'en', this.value)`, { parentLocked: locked })}
                    ${renderField("Tech Stack (ES)", `proj_t_es_${idx}`, proj.tecnologias?.es || "", `updateArrayItem('proyectos', ${idx}, 'tecnologias', 'es', this.value)`, { parentLocked: locked, placeholder: "Python, React, ..." })}
                    ${renderField("Tech Stack (EN)", `proj_t_en_${idx}`, proj.tecnologias?.en || "", `updateArrayItem('proyectos', ${idx}, 'tecnologias', 'en', this.value)`, { parentLocked: locked, placeholder: "Python, React, ..." })}
                    <div class="md:col-span-2">
                        ${renderField("URL / Repository (optional)", `proj_url_${idx}`, proj.url || "", `updateArrayRoot('proyectos', ${idx}, 'url', this.value)`, { parentLocked: locked, placeholder: "github.com/username/repo" })}
                    </div>
                    ${renderField("Date / Period (ES)", `proj_f_es_${idx}`, proj.fecha?.es || "", `updateArrayItem('proyectos', ${idx}, 'fecha', 'es', this.value)`, { parentLocked: locked, placeholder: "2025 - Presente" })}
                    ${renderField("Date / Period (EN)", `proj_f_en_${idx}`, proj.fecha?.en || "", `updateArrayItem('proyectos', ${idx}, 'fecha', 'en', this.value)`, { parentLocked: locked, placeholder: "2025 - Present" })}
                    <div class="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                        ${renderField("Highlights (ES — one bullet per line)", `proj_logros_es_${idx}`, proj.logros?.es || "", `updateArrayItem('proyectos', ${idx}, 'logros', 'es', this.value)`, { isTextarea: true, heightClass: "h-28", parentLocked: locked })}
                        ${renderField("Highlights (EN — one bullet per line)", `proj_logros_en_${idx}`, proj.logros?.en || "", `updateArrayItem('proyectos', ${idx}, 'logros', 'en', this.value)`, { isTextarea: true, heightClass: "h-28", parentLocked: locked })}
                    </div>
                </div>
            </div>`;
        });

        if (cvData.proyectos.length === 0) {
            html += `<div class="card text-center py-12 text-slate-400 text-sm">No projects added yet.</div>`;
        }
        html += `</div>`;
        container.innerHTML = html;
    } else if (currentSection === 'education') {
        let html = `
            <div class="flex items-center justify-end mb-5 max-w-4xl">
                <button type="button" onclick="addArrayItem('educacion')" class="btn-primary px-4 py-2 inline-flex items-center gap-2">
                    <i data-lucide="plus" class="w-4 h-4"></i> Add Education
                </button>
            </div>
            <div class="max-w-4xl">
        `;

        cvData.educacion.forEach((ed, idx) => {
            const locked = isFieldLocked(`edu_${idx}`);
            const title = (ed.titulo?.es || ed.titulo?.en || ed.institucion?.es || `Education #${idx + 1}`);
            html += `<div class="card">`;
            html += renderCardHeader('educacion', idx, cvData.educacion.length, title, locked);
            html += `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${renderField("Degree (ES)", `edu_t_es_${idx}`, ed.titulo?.es || "", `updateArrayItem('educacion', ${idx}, 'titulo', 'es', this.value)`, { parentLocked: locked })}
                    ${renderField("Degree (EN)", `edu_t_en_${idx}`, ed.titulo?.en || "", `updateArrayItem('educacion', ${idx}, 'titulo', 'en', this.value)`, { parentLocked: locked })}
                    ${renderField("Institution (ES)", `edu_i_es_${idx}`, ed.institucion?.es || "", `updateArrayItem('educacion', ${idx}, 'institucion', 'es', this.value)`, { parentLocked: locked })}
                    ${renderField("Institution (EN)", `edu_i_en_${idx}`, ed.institucion?.en || "", `updateArrayItem('educacion', ${idx}, 'institucion', 'en', this.value)`, { parentLocked: locked })}
                    ${renderField("Start Date (optional)", `edu_d1_${idx}`, ed.fecha_inicio || "", `updateArrayRoot('educacion', ${idx}, 'fecha_inicio', this.value)`, { parentLocked: locked, placeholder: "YYYY-MM-DD" })}
                    <div>
                        ${renderField("End / Graduation Date", `edu_d2_${idx}`, ed.fecha_fin || "", `updateArrayRoot('educacion', ${idx}, 'fecha_fin', this.value)`, { parentLocked: locked || Boolean(ed.es_presente), placeholder: "YYYY-MM-DD" })}
                        <label class="inline-flex items-center gap-2 text-xs text-slate-500 mt-1.5 cursor-pointer">
                            <input type="checkbox" ${ed.es_presente ? 'checked' : ''} ${locked ? 'disabled' : ''} onchange="updateArrayRoot('educacion', ${idx}, 'es_presente', this.checked); renderSection();" class="rounded border-slate-300">
                            Present / In progress
                        </label>
                    </div>
                    ${renderField("Location (ES)", `edu_l_es_${idx}`, ed.lugar?.es || "", `updateArrayItem('educacion', ${idx}, 'lugar', 'es', this.value)`, { parentLocked: locked })}
                    ${renderField("Location (EN)", `edu_l_en_${idx}`, ed.lugar?.en || "", `updateArrayItem('educacion', ${idx}, 'lugar', 'en', this.value)`, { parentLocked: locked })}
                    <div class="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                        ${renderField("Details (ES — one bullet per line)", `edu_det_es_${idx}`, ed.detalles?.es || "", `updateArrayItem('educacion', ${idx}, 'detalles', 'es', this.value)`, { isTextarea: true, heightClass: "h-20", parentLocked: locked })}
                        ${renderField("Details (EN — one bullet per line)", `edu_det_en_${idx}`, ed.detalles?.en || "", `updateArrayItem('educacion', ${idx}, 'detalles', 'en', this.value)`, { isTextarea: true, heightClass: "h-20", parentLocked: locked })}
                    </div>
                </div>
            </div>`;
        });

        if (cvData.educacion.length === 0) {
            html += `<div class="card text-center py-12 text-slate-400 text-sm">No education entries yet.</div>`;
        }
        html += `</div>`;
        container.innerHTML = html;
    } else if (currentSection === 'skills') {
        container.innerHTML = `
            <div class="space-y-5 max-w-5xl">
                <div class="card grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${renderField("Skills (ES — Category: items per line)", "f_skill_es", cvData.habilidades.es, "updateBilingual('habilidades', 'es', this.value)", { isTextarea: true, heightClass: "h-44" })}
                    ${renderField("Skills (EN — Category: items per line)", "f_skill_en", cvData.habilidades.en, "updateBilingual('habilidades', 'en', this.value)", { isTextarea: true, heightClass: "h-44" })}
                </div>
                <div class="card grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${renderField("Languages (ES)", "f_idiomas_es", cvData.idiomas.es, "updateBilingual('idiomas', 'es', this.value)", { isTextarea: true, heightClass: "h-20" })}
                    ${renderField("Languages (EN)", "f_idiomas_en", cvData.idiomas.en, "updateBilingual('idiomas', 'en', this.value)", { isTextarea: true, heightClass: "h-20" })}
                </div>
                <div class="card grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${renderField("Certifications (ES — one per line)", "f_cert_es", cvData.certificaciones.es, "updateBilingual('certificaciones', 'es', this.value)", { isTextarea: true, heightClass: "h-24" })}
                    ${renderField("Certifications (EN — one per line)", "f_cert_en", cvData.certificaciones.en, "updateBilingual('certificaciones', 'en', this.value)", { isTextarea: true, heightClass: "h-24" })}
                </div>
                <div class="card grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${renderField("Publications (ES — one per line)", "f_pub_es", cvData.publicaciones.es, "updateBilingual('publicaciones', 'es', this.value)", { isTextarea: true, heightClass: "h-24" })}
                    ${renderField("Publications (EN — one per line)", "f_pub_en", cvData.publicaciones.en, "updateBilingual('publicaciones', 'en', this.value)", { isTextarea: true, heightClass: "h-24" })}
                </div>
            </div>
        `;
    } else if (currentSection === 'experience_calc') {
        let totalDays = 0;
        const rows = cvData.experiencia.map(exp => {
            const days = window.computeDurationDays(exp.fecha_inicio, exp.fecha_fin, exp.es_presente);
            totalDays += days;
            const role = exp.puesto?.es || exp.puesto?.en || '-';
            const company = exp.empresa?.es || exp.empresa?.en || '-';
            const endLabel = exp.es_presente || !exp.fecha_fin ? 'Present' : exp.fecha_fin;
            return `
                <tr class="border-b border-slate-100 hover:bg-slate-50">
                    <td class="py-3 px-3 text-sm font-medium text-slate-900">${escapeHtml(role)}</td>
                    <td class="py-3 px-3 text-sm text-slate-600">${escapeHtml(company)}</td>
                    <td class="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">${escapeHtml(exp.fecha_inicio || '-')} &rarr; ${escapeHtml(endLabel)}</td>
                    <td class="py-3 px-3 text-sm font-semibold text-slate-900 text-right">${days}</td>
                    <td class="py-3 px-3 text-sm text-slate-600 text-right">${(days / 30.4375).toFixed(1)}</td>
                    <td class="py-3 px-3 text-sm text-slate-600 text-right">${(days / 365.25).toFixed(2)}</td>
                </tr>
            `;
        }).join('');

        container.innerHTML = `
            <div class="card max-w-4xl overflow-x-auto">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-400">
                            <th class="py-2.5 px-3">Role</th>
                            <th class="py-2.5 px-3">Company</th>
                            <th class="py-2.5 px-3">Dates</th>
                            <th class="py-2.5 px-3 text-right">Days</th>
                            <th class="py-2.5 px-3 text-right">Months</th>
                            <th class="py-2.5 px-3 text-right">Years</th>
                        </tr>
                    </thead>
                    <tbody>${rows || `<tr><td colspan="6" class="py-8 text-center text-sm text-slate-400">No experience entries.</td></tr>`}</tbody>
                    <tfoot>
                        <tr class="bg-slate-50 border-t-2 border-slate-200 font-bold text-slate-900">
                            <td colspan="3" class="py-3 px-3 text-right text-xs uppercase tracking-wider">Total Experience</td>
                            <td class="py-3 px-3 text-right">${totalDays}</td>
                            <td class="py-3 px-3 text-right">${(totalDays / 30.4375).toFixed(1)}</td>
                            <td class="py-3 px-3 text-right">${(totalDays / 365.25).toFixed(2)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        `;
    }

    if (window.lucide) window.lucide.createIcons();
}

function updateData(key, value) {
    cvData[key] = value;
    queueRefresh();
}

function updateNested(parent, key, value) {
    if (!cvData[parent]) cvData[parent] = {};
    cvData[parent][key] = value;
    queueRefresh();
}

function updateBilingualNested(parent, key, lang, value) {
    if (!cvData[parent]) cvData[parent] = {};
    if (typeof cvData[parent][key] !== 'object' || cvData[parent][key] === null) {
        cvData[parent][key] = { es: "", en: "" };
    }
    cvData[parent][key][lang] = value;
    queueRefresh();
}

function updateBilingual(key, lang, value) {
    if (!cvData[key]) cvData[key] = { es: "", en: "" };
    cvData[key][lang] = value;
    queueRefresh();
}

function updateArrayRoot(section, idx, key, value) {
    cvData[section][idx][key] = value;
    queueRefresh();
}

function updateArrayItem(section, idx, key, lang, value) {
    if (!cvData[section][idx][key]) cvData[section][idx][key] = { es: "", en: "" };
    cvData[section][idx][key][lang] = value;
    queueRefresh();
}

function addArrayItem(section) {
    if (section === 'experiencia') {
        cvData.experiencia.unshift({
            puesto: { es: "", en: "" },
            empresa: { es: "", en: "" },
            lugar: { es: "", en: "" },
            logros: { es: "", en: "" },
            fecha_inicio: "",
            fecha_fin: "",
            es_presente: false
        });
    } else if (section === 'proyectos') {
        cvData.proyectos.unshift({
            nombre: { es: "", en: "" },
            tecnologias: { es: "", en: "" },
            url: "",
            fecha: { es: "", en: "" },
            logros: { es: "", en: "" }
        });
    } else if (section === 'educacion') {
        cvData.educacion.unshift({
            titulo: { es: "", en: "" },
            institucion: { es: "", en: "" },
            lugar: { es: "", en: "" },
            detalles: { es: "", en: "" },
            fecha_inicio: "",
            fecha_fin: "",
            es_presente: false
        });
    }
    saveToLocalStorage();
    renderSection();
    queueRefresh();
}

function removeArrayItem(section, idx) {
    cvData[section].splice(idx, 1);
    saveToLocalStorage();
    renderSection();
    queueRefresh();
    showToast('Entry removed');
}

function moveArrayItem(section, idx, dir) {
    const arr = cvData[section];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    saveToLocalStorage();
    renderSection();
    queueRefresh();
}

function toggleShortExpFilter(checked) {
    filterShortExp = checked;
    refreshPreview();
}

function setPreviewLang(lang) {
    currentPreviewLang = lang;
    const esBtn = document.getElementById('btn-preview-es');
    const enBtn = document.getElementById('btn-preview-en');
    const active = "px-2.5 py-1 text-xs font-semibold rounded-md transition shadow-sm bg-white text-slate-900";
    const idle = "px-2.5 py-1 text-xs font-semibold rounded-md transition text-slate-500 hover:text-slate-800";
    if (esBtn) esBtn.className = lang === 'es' ? active : idle;
    if (enBtn) enBtn.className = lang === 'en' ? active : idle;
    refreshPreview();
}

function setDensity(mode) {
    previewDensity = mode;
    const cBtn = document.getElementById('btn-density-compact');
    const sBtn = document.getElementById('btn-density-standard');
    const active = "px-2.5 py-1 text-xs font-semibold rounded-md transition shadow-sm bg-white text-slate-900";
    const idle = "px-2.5 py-1 text-xs font-semibold rounded-md transition text-slate-500 hover:text-slate-800";
    if (cBtn) cBtn.className = mode === 'compact' ? active : idle;
    if (sBtn) sBtn.className = mode === 'standard' ? active : idle;
    refreshPreview();
}

function queueRefresh() {
    saveToLocalStorage();
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refreshPreview, 350);
}

function refreshPreview() {
    const result = window.buildHarvardPdf(cvData, currentPreviewLang, {
        density: previewDensity,
        filterShortExp
    });
    if (!result) return;

    const { doc, pageCount } = result;
    const badge = document.getElementById('page-count-badge');
    if (badge) {
        badge.textContent = pageCount === 1 ? '1 page' : `${pageCount} pages`;
        badge.className = pageCount === 1
            ? 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700'
            : 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800';
    }

    const blob = doc.output('blob');
    if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
    currentBlobUrl = URL.createObjectURL(blob);

    const viewer = document.getElementById('pdf-viewer');
    const placeholder = document.getElementById('pdf-placeholder');
    if (viewer) {
        viewer.src = `${currentBlobUrl}#toolbar=0&navpanes=0`;
        viewer.classList.remove('opacity-0');
    }
    if (placeholder) placeholder.classList.add('hidden');
}

function exportPDF(lang) {
    if (lang === 'ambos') {
        exportPDF('es');
        setTimeout(() => exportPDF('en'), 150);
        return;
    }
    const result = window.buildHarvardPdf(cvData, lang, {
        density: previewDensity,
        filterShortExp
    });
    if (!result) {
        showToast('PDF engine not loaded. Check your internet connection.', 'error');
        return;
    }
    const initials = (cvData.nombre || '')
        .split(/\s+/)
        .filter(Boolean)
        .map(w => w[0].toLowerCase())
        .join('');
    const useDate = document.getElementById('chk-date-prefix')?.checked;
    const datePrefix = useDate ? `${new Date().toISOString().slice(0, 10)}_` : '';
    const filename = `${datePrefix}cv_${lang}${initials ? '_' + initials : ''}.pdf`;
    result.doc.save(filename);
    showToast(`Exported ${filename}`);
}

function saveJSON() {
    const payload = { ...cvData, _locks: locks };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cv_data.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded cv_data.json');
}

function handleJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const parsed = JSON.parse(e.target.result);
            locks = (parsed._locks && typeof parsed._locks === 'object') ? parsed._locks : {};
            delete parsed._locks;
            cvData = normalizeData(parsed);
            saveToLocalStorage();
            renderSection();
            refreshPreview();
            showToast(`Loaded ${file.name}`);
        } catch (err) {
            showToast('Invalid JSON file: ' + err.message, 'error');
        }
    };
    reader.readAsText(file);
}

function loadJSON(event) {
    const file = event.target.files?.[0];
    handleJsonFile(file);
    event.target.value = '';
}

function loadSample() {
    cvData = createSampleData();
    locks = {};
    saveToLocalStorage();
    renderSection();
    refreshPreview();
    showToast('Sample CV loaded');
}

function clearAllData() {
    if (!confirm('Clear all CV fields from the browser? Export your JSON first if needed.')) return;
    cvData = createEmptyData();
    locks = {};
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    renderSection();
    refreshPreview();
    showToast('All data cleared', 'warning');
}

// Drag & Drop JSON anywhere
document.addEventListener('dragover', (e) => {
    e.preventDefault();
    document.body.classList.add('drag-over');
});
document.addEventListener('dragleave', (e) => {
    if (e.relatedTarget === null) document.body.classList.remove('drag-over');
});
document.addEventListener('drop', (e) => {
    e.preventDefault();
    document.body.classList.remove('drag-over');
    const file = e.dataTransfer?.files?.[0];
    if (file && file.name.toLowerCase().endsWith('.json')) {
        handleJsonFile(file);
    } else if (file) {
        showToast('Please drop a .json file', 'warning');
    }
});

document.addEventListener('DOMContentLoaded', () => {
    loadFromLocalStorage();
    renderSection();
    setTimeout(refreshPreview, 200);
});
