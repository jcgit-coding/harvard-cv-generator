// Harvard CV Generator v2.0 - Client-side PDF engine (jsPDF)
// Zero external backend required. Supports ES/EN, Standard (11 pt) and Compact (10 pt) density.

window.CV_TRANSLATIONS = {
    es: {
        resumen: "Resumen Profesional",
        educacion: "Educación",
        experiencia: "Experiencia",
        proyectos: "Proyectos y Portafolio",
        habilidades: "Habilidades",
        certificaciones: "Certificaciones",
        idiomas: "Idiomas",
        publicaciones: "Publicaciones",
        presente: "Presente",
        meses: [
            "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
            "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
        ]
    },
    en: {
        resumen: "Professional Summary",
        educacion: "Education",
        experiencia: "Experience",
        proyectos: "Projects & Portfolio",
        habilidades: "Skills",
        certificaciones: "Certifications",
        idiomas: "Languages",
        publicaciones: "Publications",
        presente: "Present",
        meses: [
            "January", "February", "March", "April", "May", "June",
            "July", "August", "September", "October", "November", "December"
        ]
    }
};

function formatCvDate(dateStr, lang, isPresent) {
    const t = window.CV_TRANSLATIONS[lang] || window.CV_TRANSLATIONS.es;
    if (isPresent) return t.presente;
    if (!dateStr) return "";
    const parts = String(dateStr).split('-');
    if (parts.length >= 2 && parts[0].length === 4) {
        const year = parts[0];
        const monthIdx = parseInt(parts[1], 10) - 1;
        if (monthIdx >= 0 && monthIdx <= 11) {
            return `${t.meses[monthIdx]} ${year}`;
        }
    }
    return String(dateStr);
}

function getLangValue(field, lang) {
    if (field && typeof field === 'object') {
        const val = (field[lang] || "").trim();
        if (val) return val;
        const other = lang === "en" ? "es" : "en";
        return (field[other] || "").trim();
    }
    return field ? String(field).trim() : "";
}

function computeDurationDays(startStr, endStr, isPresent) {
    if (!startStr) return 0;
    const start = new Date(startStr);
    if (isNaN(start.getTime())) return 0;
    const end = (isPresent || !endStr) ? new Date() : new Date(endStr);
    if (isNaN(end.getTime())) return 0;
    const diff = end.getTime() - start.getTime();
    return diff > 0 ? Math.ceil(diff / (1000 * 3600 * 24)) : 0;
}

function buildHarvardPdf(cvData, lang, options = {}) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
        return null;
    }

    const density = options.density === 'standard' ? 'standard' : 'compact';
    const filterShortExp = Boolean(options.filterShortExp);

    const cfg = density === 'standard'
        ? {
            marginX: 10.6,
            marginTop: 12.7,
            marginBottom: 8.0,
            nameSize: 14,
            nameH: 7.0,
            contactSize: 10.5,
            contactH: 4.8,
            headingSize: 11,
            headingH: 5.8,
            entryTitleSize: 11,
            entrySubSize: 10.5,
            entryH: 4.8,
            bodySize: 10.5,
            lineH: 4.6,
            bulletGap: 0.7,
            entryGap: 1.8
        }
        : {
            marginX: 10.0,
            marginTop: 9.5,
            marginBottom: 7.0,
            nameSize: 13.5,
            nameH: 6.2,
            contactSize: 9.5,
            contactH: 4.2,
            headingSize: 10.5,
            headingH: 5.0,
            entryTitleSize: 10,
            entrySubSize: 9.5,
            entryH: 4.2,
            bodySize: 9.5,
            lineH: 4.0,
            bulletGap: 0.35,
            entryGap: 1.0
        };

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'letter', orientation: 'portrait' });

    const pageWidth = 215.9;
    const pageHeight = 279.4;
    const contentWidth = pageWidth - cfg.marginX * 2;
    const t = window.CV_TRANSLATIONS[lang] || window.CV_TRANSLATIONS.es;
    let y = cfg.marginTop;

    function checkPageBreak(extra = cfg.lineH) {
        if (y + extra > pageHeight - cfg.marginBottom) {
            doc.addPage();
            y = cfg.marginTop;
        }
    }

    function drawSectionHeading(title) {
        // Keep heading together with at least ~18 mm of following content
        checkPageBreak(18);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(cfg.headingSize);
        const w = doc.getTextWidth(title);
        doc.text(title, (pageWidth - w) / 2, y + cfg.headingH * 0.72);
        y += cfg.headingH + 0.6;
    }

    function drawEntryHeader(l1Left, l1Right, l2Left, l2Right, l2Style = 'normal') {
        checkPageBreak(cfg.entryH * 2 + cfg.lineH);

        // Line 1
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(cfg.entryTitleSize);
        if (l1Left) doc.text(l1Left, cfg.marginX, y + cfg.entryH * 0.76);
        if (l1Right) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(cfg.entrySubSize);
            const rw = doc.getTextWidth(l1Right);
            doc.text(l1Right, pageWidth - cfg.marginX - rw, y + cfg.entryH * 0.76);
        }
        y += cfg.entryH;

        // Line 2
        doc.setFont('helvetica', l2Style);
        doc.setFontSize(cfg.entrySubSize);
        if (l2Left) doc.text(l2Left, cfg.marginX, y + cfg.entryH * 0.76);
        if (l2Right) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(cfg.entrySubSize);
            const rw = doc.getTextWidth(l2Right);
            doc.text(l2Right, pageWidth - cfg.marginX - rw, y + cfg.entryH * 0.76);
        }
        y += cfg.entryH + 0.4;
    }

    function drawPlainParagraph(text, spaceAfter = 1.4) {
        if (!text) return;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(cfg.bodySize);
        const lines = doc.splitTextToSize(text, contentWidth);
        for (const line of lines) {
            checkPageBreak(cfg.lineH);
            doc.text(line, cfg.marginX, y + cfg.lineH * 0.76);
            y += cfg.lineH;
        }
        y += spaceAfter;
    }

    function drawBulletPoint(text) {
        if (!text) return;
        const clean = text.replace(/^[\s•\-*]+/, '').trim();
        if (!clean) return;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(cfg.bodySize);

        const bulletX = cfg.marginX + 4;
        const textX = bulletX + 3.8;
        const lines = doc.splitTextToSize(clean, pageWidth - cfg.marginX - textX);

        for (let i = 0; i < lines.length; i++) {
            checkPageBreak(cfg.lineH);
            if (i === 0) {
                doc.text("•", bulletX, y + cfg.lineH * 0.76);
            }
            doc.text(lines[i], textX, y + cfg.lineH * 0.76);
            y += cfg.lineH;
        }
        y += cfg.bulletGap;
    }

    function drawSkillsBlock(text) {
        if (!text) return;
        const rawLines = text.split('\n');
        for (let line of rawLines) {
            line = line.replace(/^[\s•\-*]+/, '').trim();
            if (!line) continue;

            const colonIdx = line.indexOf(':');
            if (colonIdx > 0) {
                const label = line.slice(0, colonIdx).trim() + ': ';
                const rest = line.slice(colonIdx + 1).trim();

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(cfg.bodySize);
                const labelW = doc.getTextWidth(label);

                // Clean wrap starting at leftMargin (no narrow hanging-indent orphans)
                doc.setFont('helvetica', 'normal');
                const fullLines = doc.splitTextToSize(label + rest, contentWidth);

                for (let i = 0; i < fullLines.length; i++) {
                    checkPageBreak(cfg.lineH);
                    if (i === 0) {
                        doc.setFont('helvetica', 'bold');
                        doc.text(label, cfg.marginX, y + cfg.lineH * 0.76);
                        doc.setFont('helvetica', 'normal');
                        const remainder = fullLines[0].startsWith(label)
                            ? fullLines[0].slice(label.length)
                            : fullLines[0].slice(label.trimEnd().length).trimStart();
                        doc.text(remainder, cfg.marginX + labelW, y + cfg.lineH * 0.76);
                    } else {
                        doc.setFont('helvetica', 'normal');
                        doc.text(fullLines[i], cfg.marginX, y + cfg.lineH * 0.76);
                    }
                    y += cfg.lineH;
                }
            } else {
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(cfg.bodySize);
                const lines = doc.splitTextToSize(line, contentWidth);
                for (const l of lines) {
                    checkPageBreak(cfg.lineH);
                    doc.text(l, cfg.marginX, y + cfg.lineH * 0.76);
                    y += cfg.lineH;
                }
            }
        }
        y += 0.8;
    }

    // 1. Name
    const nombre = getLangValue(cvData.nombre, lang);
    if (nombre) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(cfg.nameSize);
        const w = doc.getTextWidth(nombre);
        doc.text(nombre, (pageWidth - w) / 2, y + cfg.nameH * 0.78);
        y += cfg.nameH;
    }

    // 2. Contact (auto 2 centered lines if links make it wide)
    const c = cvData.contacto || {};
    const phone = (c.telefono || "").trim()
        ? [c.telefono_codigo || "", c.telefono || ""].join(" ").trim()
        : "";
    const loc = getLangValue(c.direccion, lang);
    const email = (c.email || "").trim();
    const linkedin = (c.linkedin || "").trim();
    const github = (c.github || "").trim();
    const portfolio = (c.portfolio || "").trim();
    const sep = "  •  ";

    const line1Parts = [loc, email, phone].filter(Boolean);
    const line2Parts = [linkedin, github, portfolio].filter(Boolean);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(cfg.contactSize);
    const combined = [...line1Parts, ...line2Parts].join(sep);

    if (combined) {
        if (doc.getTextWidth(combined) <= contentWidth && line2Parts.length <= 1) {
            const w = doc.getTextWidth(combined);
            doc.text(combined, (pageWidth - w) / 2, y + cfg.contactH * 0.74);
            y += cfg.contactH;
        } else {
            if (line1Parts.length) {
                const l1 = line1Parts.join(sep);
                const w1 = doc.getTextWidth(l1);
                doc.text(l1, (pageWidth - w1) / 2, y + cfg.contactH * 0.74);
                y += cfg.contactH;
            }
            if (line2Parts.length) {
                const l2 = line2Parts.join(sep);
                const w2 = doc.getTextWidth(l2);
                doc.text(l2, (pageWidth - w2) / 2, y + cfg.contactH * 0.74);
                y += cfg.contactH;
            }
        }
        y += 1.6;
    }

    // 3. Summary
    const resumen = getLangValue(cvData.resumen, lang);
    if (resumen) {
        drawSectionHeading(t.resumen);
        drawPlainParagraph(resumen, 1.4);
    }

    // 4. Education
    const educacion = Array.isArray(cvData.educacion) ? cvData.educacion : [];
    if (educacion.length > 0) {
        drawSectionHeading(t.educacion);
        for (const edu of educacion) {
            const inst = getLangValue(edu.institucion, lang);
            const lugar = getLangValue(edu.lugar, lang);
            const titulo = getLangValue(edu.titulo, lang);
            const fStart = formatCvDate(edu.fecha_inicio, lang, false);
            const fEnd = formatCvDate(edu.fecha_fin, lang, Boolean(edu.es_presente));
            const dates = fStart ? `${fStart} - ${fEnd}` : fEnd;

            drawEntryHeader(inst, lugar, titulo, dates, 'normal');

            const detalles = getLangValue(edu.detalles, lang);
            for (const line of detalles.split('\n')) {
                if (line.trim()) drawBulletPoint(line);
            }
            y += cfg.entryGap;
        }
    }

    // 5. Experience
    const experiencia = Array.isArray(cvData.experiencia) ? cvData.experiencia : [];
    const expList = filterShortExp
        ? experiencia.filter(e => computeDurationDays(e.fecha_inicio, e.fecha_fin, e.es_presente) >= 90)
        : experiencia;

    if (expList.length > 0) {
        drawSectionHeading(t.experiencia);
        for (const exp of expList) {
            const emp = getLangValue(exp.empresa, lang);
            const lugar = getLangValue(exp.lugar, lang);
            const puesto = getLangValue(exp.puesto, lang);
            const fStart = formatCvDate(exp.fecha_inicio, lang, false);
            const fEnd = formatCvDate(exp.fecha_fin, lang, Boolean(exp.es_presente));
            const dates = fStart ? `${fStart} - ${fEnd}` : fEnd;

            drawEntryHeader(emp, lugar, puesto, dates, 'bold');

            const logros = getLangValue(exp.logros, lang);
            for (const line of logros.split('\n')) {
                if (line.trim()) drawBulletPoint(line);
            }
            y += cfg.entryGap;
        }
    }

    // 6. Projects & Portfolio
    const proyectos = Array.isArray(cvData.proyectos) ? cvData.proyectos : [];
    if (proyectos.length > 0) {
        drawSectionHeading(t.proyectos);
        for (const proj of proyectos) {
            const pName = getLangValue(proj.nombre, lang);
            const pUrl = (proj.url || "").trim();
            const pStack = getLangValue(proj.tecnologias, lang);
            const pDate = getLangValue(proj.fecha, lang);

            drawEntryHeader(pName, pUrl, pStack, pDate, 'italic');

            const logros = getLangValue(proj.logros, lang);
            for (const line of logros.split('\n')) {
                if (line.trim()) drawBulletPoint(line);
            }
            y += cfg.entryGap;
        }
    }

    // 7. Skills & Languages
    const habs = getLangValue(cvData.habilidades, lang);
    const idiomas = getLangValue(cvData.idiomas, lang);
    if (habs || idiomas) {
        drawSectionHeading(t.habilidades);
        let skillsText = habs;
        if (idiomas) {
            const prefix = lang === 'es' ? 'Idiomas: ' : 'Languages: ';
            const langLine = (idiomas.toLowerCase().startsWith('idiomas') || idiomas.toLowerCase().startsWith('language'))
                ? idiomas
                : `${prefix}${idiomas}`;
            skillsText = skillsText ? `${skillsText}\n${langLine}` : langLine;
        }
        drawSkillsBlock(skillsText);
    }

    // 8. Certifications
    const certs = getLangValue(cvData.certificaciones, lang);
    if (certs) {
        drawSectionHeading(t.certificaciones);
        for (const line of certs.split('\n')) {
            if (line.trim()) drawBulletPoint(line);
        }
        y += cfg.entryGap;
    }

    // 9. Publications
    const pubs = getLangValue(cvData.publicaciones, lang);
    if (pubs) {
        drawSectionHeading(t.publicaciones);
        for (const line of pubs.split('\n')) {
            if (line.trim()) drawBulletPoint(line);
        }
    }

    return { doc, pageCount: doc.getNumberOfPages() };
}

window.buildHarvardPdf = buildHarvardPdf;
window.computeDurationDays = computeDurationDays;
