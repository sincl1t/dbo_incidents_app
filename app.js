const STORAGE_KEY = "dbo_incidents_demo_v2";

const INCIDENT_TYPES = [
    { id: "availability", name: "Недоступность сервиса" },
    { id: "degradation", name: "Деградация производительности" },
    { id: "functional", name: "Функциональный сбой" },
    { id: "user_error", name: "Ошибка клиента" }
];

const PRIORITIES = [
    { id: "p1", name: "P1 — критический", slaHours: 4 },
    { id: "p2", name: "P2 — высокий", slaHours: 8 },
    { id: "p3", name: "P3 — средний", slaHours: 24 },
    { id: "p4", name: "P4 — низкий", slaHours: 72 }
];

const STATUSES = [
    { id: "new", name: "Новый" },
    { id: "in_progress", name: "В работе" },
    { id: "waiting_client", name: "Ожидает клиента" },
    { id: "waiting_dev", name: "Ожидает разработчика" },
    { id: "resolved", name: "Решён" },
    { id: "closed", name: "Закрыт" }
];

const CHANNELS = [
    { id: "call", name: "Контакт-центр" },
    { id: "chatbot", name: "Чат-бот" },
    { id: "monitoring", name: "Мониторинг" },
    { id: "email", name: "E-mail" },
    { id: "lk", name: "Личный кабинет" }
];

const SUPPORT_LINES = [
    { id: "l1", name: "L1 — Первая линия" },
    { id: "l2", name: "L2 — Вторая линия" },
    { id: "l3", name: "L3 — Третья линия" },
    { id: "vendor", name: "Вендор" }
];

function generateId() {
    return "id_" + Math.random().toString(36).slice(2, 10);
}

function seedDemoData() {
    const clients = [
        {
            id: generateId(),
            name: "ООО «Альфа-Трейд»",
            contract: "ДБО-001/2025",
            inn: "7701000000",
            segment: "МСП"
        },
        {
            id: generateId(),
            name: "АО «ТехноСфера»",
            contract: "ДБО-045/2025",
            inn: "7812000000",
            segment: "Крупный бизнес"
        }
    ];

    const now = new Date();
    function dtOffset(h) {
        const d = new Date(now);
        d.setHours(d.getHours() + h);
        return d.toISOString().slice(0, 16);
    }

    const incidents = [
        {
            id: generateId(),
            clientId: clients[0].id,
            created: dtOffset(-30),
            closed: dtOffset(-26),
            channelId: "monitoring",
            typeId: "availability",
            priorityId: "p1",
            statusId: "closed",
            supportLineId: "l2",
            slaHours: 4,
            summary: "Недоступность интернет-банка",
            details: "Ошибка 500 при авторизации."
        },
        {
            id: generateId(),
            clientId: clients[0].id,
            created: dtOffset(-20),
            closed: dtOffset(-10),
            channelId: "call",
            typeId: "functional",
            priorityId: "p2",
            statusId: "closed",
            supportLineId: "l1",
            slaHours: 8,
            summary: "Не проходит подтверждение операции",
            details: "Проблема с SMS-паролем."
        },
        {
            id: generateId(),
            clientId: clients[1].id,
            created: dtOffset(-5),
            closed: null,
            channelId: "lk",
            typeId: "user_error",
            priorityId: "p3",
            statusId: "in_progress",
            supportLineId: "l1",
            slaHours: 24,
            summary: "Ошибка при загрузке файла",
            details: "Подозрение на неверный формат файла."
        }
    ];

    return { clients, incidents };
}

function loadState() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedDemoData();
    try { return JSON.parse(raw); } catch { return seedDemoData(); }
}

let state = loadState();

let views, navButtons;
let incidentsTableBody, incidentsEmpty;
let clientsTableBody, clientsEmpty;
let filterFrom, filterTo, filterStatus, filterPriority;
let incidentModal, clientModal;
let incidentForm, clientForm;
let chartByType, chartSla;
let chartTypeEmpty, chartSlaEmpty;

document.addEventListener("DOMContentLoaded", () => {
    cacheDom();
    initNav();
    initFilters();
    bindEvents();
    renderAll();
});

function cacheDom() {
    views = document.querySelectorAll(".view");
    navButtons = document.querySelectorAll(".nav-btn");

    incidentsTableBody = document.getElementById("incidentsTableBody");
    incidentsEmpty = document.getElementById("incidentsEmpty");
    clientsTableBody = document.getElementById("clientsTableBody");
    clientsEmpty = document.getElementById("clientsEmpty");

    filterFrom = document.getElementById("filterFrom");
    filterTo = document.getElementById("filterTo");
    filterStatus = document.getElementById("filterStatus");
    filterPriority = document.getElementById("filterPriority");

    incidentModal = document.getElementById("incidentModal");
    clientModal = document.getElementById("clientModal");

    incidentForm = document.getElementById("incidentForm");
    clientForm = document.getElementById("clientForm");

    chartTypeEmpty = document.getElementById("chartTypeEmpty");
    chartSlaEmpty = document.getElementById("chartSlaEmpty");
}

function initNav() {
    navButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const viewId = btn.dataset.view;
            navButtons.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            views.forEach(v => v.classList.remove("active"));
            document.getElementById(viewId).classList.add("active");
        });
    });
}

function initFilters() {
    STATUSES.forEach(st => {
        const opt = document.createElement("option");
        opt.value = st.id;
        opt.textContent = st.name;
        filterStatus.appendChild(opt);
    });
    PRIORITIES.forEach(p => {
        const opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = p.name;
        filterPriority.appendChild(opt);
    });
}

function bindEvents() {
    document.getElementById("btnNewIncident").addEventListener("click", () => openIncidentModal());
    document.getElementById("btnNewClient").addEventListener("click", () => openClientModal());
    document.getElementById("btnResetData").addEventListener("click", resetData);

    document.getElementById("btnApplyFilters").addEventListener("click", renderIncidentsTable);
    document.getElementById("btnResetFilters").addEventListener("click", () => {
        filterFrom.value = "";
        filterTo.value = "";
        filterStatus.value = "";
        filterPriority.value = "";
        renderIncidentsTable();
    });

    document.querySelectorAll("[data-close='incidentModal']").forEach(el => {
        el.addEventListener("click", () => closeModal(incidentModal));
    });
    document.querySelectorAll("[data-close='clientModal']").forEach(el => {
        el.addEventListener("click", () => closeModal(clientModal));
    });

    incidentForm.addEventListener("submit", handleIncidentSubmit);
    clientForm.addEventListener("submit", handleClientSubmit);
}

function openModal(el) { el.classList.add("active"); }
function closeModal(el) { el.classList.remove("active"); }

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function resetData() {
    if (!confirm("Сбросить демо-данные?")) return;
    localStorage.removeItem(STORAGE_KEY);
    state = loadState();
    renderAll();
}

function renderAll() {
    renderClientsTable();
    renderIncidentsTable();
    renderCharts();
}

// --- Клиенты ---
function renderClientsTable() {
    const tbody = clientsTableBody;
    tbody.innerHTML = "";
    if (!state.clients.length) {
        clientsEmpty.style.display = "block";
        return;
    }
    clientsEmpty.style.display = "none";
    state.clients.forEach(c => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${escapeHtml(c.name)}</td>
            <td>${escapeHtml(c.contract || "")}</td>
            <td>${escapeHtml(c.inn || "")}</td>
            <td>${escapeHtml(c.segment || "")}</td>
            <td><button class="icon-btn" data-edit-client="${c.id}">✏️</button></td>
        `;
        tbody.appendChild(tr);
    });
    tbody.querySelectorAll("[data-edit-client]").forEach(btn => {
        btn.addEventListener("click", () => openClientModal(btn.getAttribute("data-edit-client")));
    });
}

function openClientModal(clientId = null) {
    const titleEl = document.getElementById("clientModalTitle");
    if (!clientId) {
        titleEl.textContent = "Новый клиент";
        clientForm.reset();
        document.getElementById("clientId").value = "";
    } else {
        titleEl.textContent = "Редактировать клиента";
        const c = state.clients.find(x => x.id === clientId);
        if (!c) return;
        document.getElementById("clientId").value = c.id;
        document.getElementById("clientName").value = c.name;
        document.getElementById("clientContract").value = c.contract || "";
        document.getElementById("clientInn").value = c.inn || "";
        document.getElementById("clientSegment").value = c.segment || "";
    }
    openModal(clientModal);
}

function handleClientSubmit(e) {
    e.preventDefault();
    const idField = document.getElementById("clientId");
    const isNew = !idField.value;
    const id = isNew ? generateId() : idField.value;

    const client = {
        id,
        name: document.getElementById("clientName").value.trim(),
        contract: document.getElementById("clientContract").value.trim(),
        inn: document.getElementById("clientInn").value.trim(),
        segment: document.getElementById("clientSegment").value.trim()
    };

    if (isNew) state.clients.push(client);
    else {
        const idx = state.clients.findIndex(c => c.id === id);
        if (idx !== -1) state.clients[idx] = client;
    }
    saveState();
    closeModal(clientModal);
    renderClientsTable();
}

// --- Инциденты ---
function renderIncidentsTable() {
    const tbody = incidentsTableBody;
    tbody.innerHTML = "";
    let incidents = [...state.incidents];

    const fromVal = filterFrom.value ? new Date(filterFrom.value) : null;
    const toVal = filterTo.value ? new Date(filterTo.value) : null;
    const statusId = filterStatus.value;
    const priorityId = filterPriority.value;

    incidents = incidents.filter(inc => {
        let ok = true;
        const created = toDate(inc.created);
        if (fromVal && created < fromVal) ok = false;
        if (toVal) {
            const end = new Date(toVal);
            end.setHours(23, 59, 59, 999);
            if (created > end) ok = false;
        }
        if (statusId && inc.statusId !== statusId) ok = false;
        if (priorityId && inc.priorityId !== priorityId) ok = false;
        return ok;
    });

    if (!incidents.length) {
        incidentsEmpty.style.display = "block";
        return;
    }
    incidentsEmpty.style.display = "none";

    incidents.sort((a, b) => a.created.localeCompare(b.created));

    incidents.forEach((inc, index) => {
        const client = state.clients.find(c => c.id === inc.clientId);
        const type = INCIDENT_TYPES.find(t => t.id === inc.typeId);
        const pr = PRIORITIES.find(p => p.id === inc.priorityId);
        const st = STATUSES.find(s => s.id === inc.statusId);
        const ch = CHANNELS.find(c => c.id === inc.channelId);
        const line = SUPPORT_LINES.find(l => l.id === inc.supportLineId);

        const slaHours = inc.slaHours || (pr ? pr.slaHours : null);
        const createdDate = toDate(inc.created);
        let slaText = "";
        if (createdDate && slaHours) {
            const deadline = new Date(createdDate);
            deadline.setHours(deadline.getHours() + slaHours);
            slaText = deadline.toLocaleString("ru-RU");
        }

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>${formatDateTimeDisplay(inc.created)}</td>
            <td>${escapeHtml(client ? client.name : "—")}</td>
            <td>${escapeHtml(type ? type.name : "—")}</td>
            <td>${escapeHtml(ch ? ch.name : "—")}</td>
            <td>${escapeHtml(pr ? pr.name : "—")}</td>
            <td>${escapeHtml(st ? st.name : inc.statusId)}</td>
            <td>${escapeHtml(line ? line.name : "—")}</td>
            <td>${slaText}</td>
            <td><button class="icon-btn" data-edit-incident="${inc.id}">✏️</button></td>
        `;
        tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-edit-incident]").forEach(btn => {
        btn.addEventListener("click", () => openIncidentModal(btn.getAttribute("data-edit-incident")));
    });
}

function openIncidentModal(incidentId = null) {
    const titleEl = document.getElementById("incidentModalTitle");
    const clientSelect = document.getElementById("incidentClient");
    const channelSelect = document.getElementById("incidentChannel");
    const typeSelect = document.getElementById("incidentType");
    const prioritySelect = document.getElementById("incidentPriority");
    const statusSelect = document.getElementById("incidentStatus");
    const lineSelect = document.getElementById("incidentSupportLine");

    function fillSelect(select, items) {
        select.innerHTML = "";
        items.forEach(item => {
            const opt = document.createElement("option");
            opt.value = item.id;
            opt.textContent = item.name;
            select.appendChild(opt);
        });
    }

    fillSelect(clientSelect, state.clients);
    fillSelect(channelSelect, CHANNELS);
    fillSelect(typeSelect, INCIDENT_TYPES);
    fillSelect(prioritySelect, PRIORITIES);
    fillSelect(statusSelect, STATUSES);
    fillSelect(lineSelect, SUPPORT_LINES);

    const nowStr = new Date().toISOString().slice(0, 16);

    if (!incidentId) {
        titleEl.textContent = "Новый инцидент";
        incidentForm.reset();
        document.getElementById("incidentId").value = "";
        document.getElementById("incidentCreated").value = nowStr;
        document.getElementById("incidentStatus").value = "new";
        document.getElementById("incidentPriority").value = "p1";
        document.getElementById("incidentSlaHours").value = 4;
    } else {
        titleEl.textContent = "Редактировать инцидент";
        const inc = state.incidents.find(i => i.id === incidentId);
        if (!inc) return;
        document.getElementById("incidentId").value = inc.id;
        clientSelect.value = inc.clientId;
        channelSelect.value = inc.channelId;
        typeSelect.value = inc.typeId;
        prioritySelect.value = inc.priorityId;
        statusSelect.value = inc.statusId;
        lineSelect.value = inc.supportLineId;
        document.getElementById("incidentCreated").value = inc.created;
        document.getElementById("incidentSlaHours").value = inc.slaHours || "";
        document.getElementById("incidentSummary").value = inc.summary || "";
        document.getElementById("incidentDetails").value = inc.details || "";
        document.getElementById("incidentClosed").value = inc.closed || "";
    }

    openModal(incidentModal);
}

function handleIncidentSubmit(e) {
    e.preventDefault();
    if (!state.clients.length) {
        alert("Сначала добавьте клиента во вкладке «Клиенты».");
        return;
    }

    const idField = document.getElementById("incidentId");
    const isNew = !idField.value;
    const id = isNew ? generateId() : idField.value;

    const priorityId = document.getElementById("incidentPriority").value;
    const pr = PRIORITIES.find(p => p.id === priorityId);
    const slaManual = parseInt(document.getElementById("incidentSlaHours").value, 10);
    const slaHours = Number.isFinite(slaManual) && slaManual > 0 ? slaManual : (pr ? pr.slaHours : null);

    const inc = {
        id,
        clientId: document.getElementById("incidentClient").value,
        channelId: document.getElementById("incidentChannel").value,
        typeId: document.getElementById("incidentType").value,
        priorityId,
        statusId: document.getElementById("incidentStatus").value,
        supportLineId: document.getElementById("incidentSupportLine").value,
        created: document.getElementById("incidentCreated").value,
        slaHours,
        summary: document.getElementById("incidentSummary").value.trim(),
        details: document.getElementById("incidentDetails").value.trim(),
        closed: document.getElementById("incidentClosed").value || null
    };

    if (isNew) state.incidents.push(inc);
    else {
        const idx = state.incidents.findIndex(i => i.id === id);
        if (idx !== -1) state.incidents[idx] = inc;
    }
    saveState();
    closeModal(incidentModal);
    renderIncidentsTable();
    renderCharts();
}

// --- Отчёты ---
function renderCharts() {
    renderChartByType();
    renderChartSla();
}

function renderChartByType() {
    const canvas = document.getElementById("chartByType");
    const ctx = canvas.getContext("2d");
    const incidents = state.incidents || [];
    if (!incidents.length) {
        chartTypeEmpty.style.display = "block";
        if (chartByType) chartByType.destroy();
        return;
    }
    const counts = {};
    incidents.forEach(i => {
        counts[i.typeId] = (counts[i.typeId] || 0) + 1;
    });
    const labels = Object.keys(counts).map(id => {
        const t = INCIDENT_TYPES.find(x => x.id === id);
        return t ? t.name : id;
    });
    const data = Object.values(counts);
    if (!data.length) {
        chartTypeEmpty.style.display = "block";
        if (chartByType) chartByType.destroy();
        return;
    }
    chartTypeEmpty.style.display = "none";
    if (chartByType) chartByType.destroy();
    chartByType = new Chart(ctx, {
        type: "pie",
        data: { labels, datasets: [{ data }] },
        options: {
            plugins: {
                legend: { labels: { color: "#e5e7eb" } }
            }
        }
    });
}

function renderChartSla() {
    const canvas = document.getElementById("chartSla");
    const ctx = canvas.getContext("2d");
    const incidents = state.incidents || [];
    const closed = incidents.filter(i => i.closed && i.created);
    if (!closed.length) {
        chartSlaEmpty.style.display = "block";
        if (chartSla) chartSla.destroy();
        return;
    }
    let inTime = 0;
    let violated = 0;
    closed.forEach(i => {
        const created = toDate(i.created);
        const closedAt = toDate(i.closed);
        if (!created || !closedAt) return;
        const diffHours = (closedAt - created) / (1000 * 60 * 60);
        const pr = PRIORITIES.find(p => p.id === i.priorityId);
        const sla = i.slaHours || (pr ? pr.slaHours : null);
        if (!sla) return;
        if (diffHours <= sla) inTime++; else violated++;
    });
    if (!inTime && !violated) {
        chartSlaEmpty.style.display = "block";
        if (chartSla) chartSla.destroy();
        return;
    }
    chartSlaEmpty.style.display = "none";
    if (chartSla) chartSla.destroy();
    chartSla = new Chart(ctx, {
        type: "bar",
        data: {
            labels: ["В срок", "С нарушением"],
            datasets: [{ data: [inTime, violated] }]
        },
        options: {
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: "#e5e7eb" } },
                y: { ticks: { color: "#e5e7eb", precision: 0 } }
            }
        }
    });
}

// --- Утилиты ---
function toDate(str) {
    if (!str) return null;
    const d = new Date(str);
    return isNaN(d) ? null : d;
}

function formatDateTimeDisplay(str) {
    const d = toDate(str);
    if (!d) return "";
    return d.toLocaleString("ru-RU");
}

function escapeHtml(str) {
    if (!str) return "";
    return str.replace(/[&<>"']/g, c => {
        switch (c) {
            case "&": return "&amp;";
            case "<": return "&lt;";
            case ">": return "&gt;";
            case '"': return "&quot;";
            case "'": return "&#39;";
            default: return c;
        }
    });
}
