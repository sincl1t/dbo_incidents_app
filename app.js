const TEMPLATES = {
    sla: (ctx) => {
        const c = ctx.client;
        const pLines = PRIORITIES
            .map(p => `- ${p.name}: цель решения инцидента — ${p.slaHours} ч.`)
            .join("\n");

        return `
SLA — Соглашение об уровне сервиса
----------------------------------
Клиент: ${c ? c.name : "___"}
Договор: ${c && c.contract ? c.contract : "___"}
ИНН: ${c && c.inn ? c.inn : "___"}
Сегмент клиента: ${c && c.segment ? c.segment : "___"}

Дата составления: ${ctx.date}
Ответственный инженер / менеджер: ${ctx.userName || "___"}

1. Область действия
   Соглашение распространяется на инциденты в системе ДБО Клиента.

2. Условия и режим поддержки
   - Каналы обращения: контакт-центр, чат-бот, личный кабинет, e-mail.
   - Время приёма инцидентов: круглосуточно (24/7) / в рабочие часы.

3. Целевые показатели SLA по приоритетам
${pLines}

4. Метрики и отчётность
   - процент инцидентов, решённых в рамках SLA;
   - среднее время решения инцидента;
   - количество повторных обращений по одной и той же проблеме.

5. Ответственность сторон
   - Поставщик обязуется обеспечивать указанные показатели SLA.
   - Клиент обязуется предоставлять необходимую информацию
     и доступы для анализа и устранения инцидентов.

Подписи сторон:
Клиент: ______________________
Поставщик: ___________________
`;
    },

    request: (ctx) => {
        const c = ctx.client;
        return `
Шаблон клиентского запроса
--------------------------
Клиент: ${c ? c.name : "___"}
Договор: ${c && c.contract ? c.contract : "___"}
ИНН: ${c && c.inn ? c.inn : "___"}
Сегмент: ${c && c.segment ? c.segment : "___"}

Дата обращения: ${ctx.date}
Канал обращения: ____________________
Контактное лицо с стороны Клиента: ____________________
Контактные данные: _________________________________

Тема / тип запроса:
    [ ] Инцидент в системе ДБО
    [ ] Запрос на изменение (Change Request)
    [ ] Консультация
    [ ] Другое: ______________________

Описание проблемы / запроса:
    __________________________________________________
    __________________________________________________
    __________________________________________________

Ожидаемый результат Клиента:
    __________________________________________________
    __________________________________________________

Критичность (оценка Клиента):
    [ ] Высокая    [ ] Средняя    [ ] Низкая

Приложения (логи, скриншоты, файлы):
    __________________________________________________
`;
    },

    daily: (ctx) => {
        return `
Ежедневный отчёт инженера поддержки
-----------------------------------
Дата: ${ctx.date}
Инженер: ${ctx.userName || "___"}

1. Обработанные инциденты
   - Количество новых инцидентов: _______
   - Количество закрытых инцидентов: _______
   - Процент решений в рамках SLA: _______ %

2. Ключевые работы за день
   1) ____________________________________
   2) ____________________________________
   3) ____________________________________

3. Наиболее критичные инциденты
   - ID / номер тикета: ________________
     Описание: _________________________
     Статус: ___________________________

4. Блокеры и риски
   - ____________________________________
   - ____________________________________

5. План на следующий день
   1) ____________________________________
   2) ____________________________________
   3) ____________________________________
`;
    }
};


// --- Справочники  ---

const INCIDENT_TYPES = [    { id: "availability", name: "Недоступность сервиса" },    { id: "degradation", name: "Деградация производительности" },    { id: "functional", name: "Функциональный сбой" },    { id: "user_error", name: "Ошибка клиента" }];

const PRIORITIES = [    { id: "p1", name: "P1 — критический", slaHours: 4 },    { id: "p2", name: "P2 — высокий", slaHours: 8 },    { id: "p3", name: "P3 — средний", slaHours: 24 },    { id: "p4", name: "P4 — низкий", slaHours: 72 }];

const STATUSES = [    { id: "new", name: "Новый" },    { id: "in_progress", name: "В работе" },    { id: "waiting_client", name: "Ожидает клиента" },    { id: "waiting_dev", name: "Ожидает разработчика" },    { id: "resolved", name: "Решён" },    { id: "closed", name: "Закрыт" }];

const CHANNELS = [    { id: "call", name: "Контакт-центр" },    { id: "chatbot", name: "Чат-бот" },    { id: "monitoring", name: "Мониторинг" },    { id: "email", name: "E-mail" },    { id: "lk", name: "Личный кабинет" }];

const SUPPORT_LINES = [    { id: "l1", name: "L1 — Первая линия" },    { id: "l2", name: "L2 — Вторая линия" },    { id: "l3", name: "L3 — Третья линия" },    { id: "vendor", name: "Вендор" }];

function getTemplateContext() {
    const now = new Date();
    const ctx = {
        date: now.toLocaleDateString("ru-RU"),
        datetime: now.toLocaleString("ru-RU"),
        userName: currentUser ? (currentUser.name || currentUser.email) : ""
    };

    let client = null;

    if (state.clients && state.clients.length) {
        if (templateClientSelect && templateClientSelect.value) {
            client = state.clients.find(c => c.id === templateClientSelect.value) || null;
        }
        // если ничего не выбрано — берём первого клиента как дефолт
        if (!client) {
            client = state.clients[0];
        }
    }

    ctx.client = client;
    return ctx;
}

function getTemplateText(key) {
    const generator = TEMPLATES[key];
    if (!generator) return null;

    if (typeof generator === "function") {
        return generator(getTemplateContext());
    }
    return String(generator);
}

const AUTH_KEY = "dbo_incidents_auth_v1";

let chartTrend;
let currentUser = null;
let authState = {
    users: [],
    currentUserId: null
};

const STORAGE_KEY = "dbo_incidents_demo_v3";

function generateId() {
    return "id_" + Math.random().toString(36).slice(2, 10);
}

// --- Демоданные ---

function seedDemoData() {
    const clients = [        {            id: generateId(),            name: "ООО «Альфа-Трейд»",            contract: "ДБО-001/2025",            inn: "7701000000",            segment: "МСП"        },        {            id: generateId(),            name: "АО «ТехноСфера»",            contract: "ДБО-045/2025",            inn: "7812000000",            segment: "Крупный бизнес"        }    ];

    const now = new Date();
    function dtOffset(h) {
        const d = new Date(now);
        d.setHours(d.getHours() + h);
        return d.toISOString().slice(0, 16);
    }

    const incidents = [        {            id: generateId(),            clientId: clients[0].id,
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

// --- Состояние приложения ---

let state = {
    clients: [],
    incidents: []
};

function loadAuthState() {
    let raw;
    try {
        raw = localStorage.getItem(AUTH_KEY);
    } catch (e) {
        console.error("localStorage недоступен для auth:", e);
        authState = { users: [], currentUserId: null };
        currentUser = null;
        return;
    }
    if (!raw) {
        authState = { users: [], currentUserId: null };
        currentUser = null;
        return;
    }
    try {
        const parsed = JSON.parse(raw);
        authState = {
            users: Array.isArray(parsed.users) ? parsed.users : [],
            currentUserId: parsed.currentUserId || null
        };
        currentUser = authState.users.find(u => u.id === authState.currentUserId) || null;
    } catch (e) {
        console.error("Ошибка чтения auth:", e);
        authState = { users: [], currentUserId: null };
        currentUser = null;
    }
}
function initAuth() {
    loadAuthState();

    // Если нет пользователей, создаём демо-пользователя
    if (!authState.users.length) {
        const demoUser = {
            id: "demo_user",
            name: "Демо Пользователь",
            email: "demo@bank.ru",
            password: "demo"
        };
        authState.users.push(demoUser);
        authState.currentUserId = demoUser.id;
        currentUser = demoUser;
        saveAuthState();
    }

    const authScreen = document.getElementById("authScreen");
    const appShell = document.getElementById("appShell");

    const tabLogin = document.getElementById("tabLogin");
    const tabRegister = document.getElementById("tabRegister");
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    const loginError = document.getElementById("loginError");
    const registerError = document.getElementById("registerError");

    function switchTab(toLogin) {
        if (toLogin) {
            tabLogin.classList.add("active");
            tabRegister.classList.remove("active");
            loginForm.classList.remove("auth-form-hidden");
            registerForm.classList.add("auth-form-hidden");
            loginError.textContent = "";
            registerError.textContent = "";
        } else {
            tabLogin.classList.remove("active");
            tabRegister.classList.add("active");
            loginForm.classList.add("auth-form-hidden");
            registerForm.classList.remove("auth-form-hidden");
            loginError.textContent = "";
            registerError.textContent = "";
        }
    }

    tabLogin.addEventListener("click", () => switchTab(true));
    tabRegister.addEventListener("click", () => switchTab(false));

    loginForm.addEventListener("submit", e => {
        e.preventDefault();
        loginError.textContent = "";

        const email = document.getElementById("loginEmail").value.trim().toLowerCase();
        const password = document.getElementById("loginPassword").value;

        if (!email || !password) {
            loginError.textContent = "Заполните e-mail и пароль.";
            return;
        }

        const user = authState.users.find(
            u => u.email === email && u.password === password
        );
        if (!user) {
            loginError.textContent = "Неверный e-mail или пароль.";
            return;
        }

        authState.currentUserId = user.id;
        currentUser = user;
        saveAuthState();
        showApp(authScreen, appShell);
    });

    registerForm.addEventListener("submit", e => {
        e.preventDefault();
        registerError.textContent = "";

        const name = document.getElementById("registerName").value.trim();
        const email = document.getElementById("registerEmail").value.trim().toLowerCase();
        const password = document.getElementById("registerPassword").value;

        if (!name || !email || !password) {
            registerError.textContent = "Заполните все поля.";
            return;
        }

        if (authState.users.some(u => u.email === email)) {
            registerError.textContent = "Пользователь с таким e-mail уже зарегистрирован.";
            return;
        }

        const user = {
            id: "user_" + Math.random().toString(36).slice(2, 10),
            name,
            email,
            password // да, в реальной жизни так нельзя, но это учебное ДБО, живём бедно
        };

        authState.users.push(user);
        authState.currentUserId = user.id;
        currentUser = user;
        saveAuthState();
        showApp(authScreen, appShell);
    });

    // Если уже есть залогиненный пользователь
    if (currentUser) {
        showApp(authScreen, appShell);
    } else {
        showAuth(authScreen, appShell);
    }
}

function showApp(authScreen, appShell) {
    if (!authScreen || !appShell) return;
    authScreen.style.display = "none";
    appShell.style.display = "flex";
    initAppAfterAuth();
    updateUserHeader();
}

function showAuth(authScreen, appShell) {
    if (!authScreen || !appShell) return;
    authScreen.style.display = "flex";
    appShell.style.display = "none";
}

function saveAuthState() {
    const payload = {
        users: authState.users,
        currentUserId: authState.currentUserId
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(payload));
}
// загружаем состояние + содержимое справочников
function loadState() {
    let raw;
    try {
        raw = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
        console.error("localStorage недоступен для данных:", e);
        state = seedDemoData();
        saveState(); // важно: сразу сохраняем демо
        return;
    }

    if (!raw) {
        // нет сохранённых данных — заполняем демо-набором
        state = seedDemoData();
        saveState();
        return;
    }

    try {
        const parsed = JSON.parse(raw) || {};

        state.clients = Array.isArray(parsed.clients) ? parsed.clients : [];
        state.incidents = Array.isArray(parsed.incidents) ? parsed.incidents : [];

        if (Array.isArray(parsed.incidentTypes) && parsed.incidentTypes.length) {
            INCIDENT_TYPES.splice(0, INCIDENT_TYPES.length, ...parsed.incidentTypes);
        }
        if (Array.isArray(parsed.statuses) && parsed.statuses.length) {
            STATUSES.splice(0, STATUSES.length, ...parsed.statuses);
        }
        if (Array.isArray(parsed.priorities) && parsed.priorities.length) {
            PRIORITIES.splice(0, PRIORITIES.length, ...parsed.priorities);
        }
        if (Array.isArray(parsed.supportLines) && parsed.supportLines.length) {
            SUPPORT_LINES.splice(0, SUPPORT_LINES.length, ...parsed.supportLines);
        }

    } catch (e) {
        console.error("Ошибка чтения данных, создаём демо:", e);
        state = seedDemoData();
        saveState();
        return;
    }

    // страховка: если по какой-то причине в хранилище пусто – тоже поднимем демо
    if (!state.clients.length && !state.incidents.length) {
        state = seedDemoData();
        saveState();
    }
}




function saveState() {
    const payload = {
        clients: state.clients,
        incidents: state.incidents,
        incidentTypes: INCIDENT_TYPES,
        statuses: STATUSES,
        priorities: PRIORITIES,
        supportLines: SUPPORT_LINES
    };
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (e) {
        console.error("Ошибка сохранения данных:", e);
    }
}

function resetData() {
    if (!confirm("Сбросить демо-данные и перезаполнить приложение примером?")) return;
    localStorage.removeItem(STORAGE_KEY);
    state = seedDemoData();
    saveState();
    renderAll();
}

// --- DOM-переменные ---

let views, navButtons;
let dirTabs, dirViews;
let reportTabs, reportViews;
let incidentsTableBody, incidentsEmpty;
let clientsTableBody, clientsEmpty;
let filterFrom, filterTo, filterStatus, filterPriority;

let incidentModal, clientModal, incidentTypeModal;
let incidentForm, clientForm, incidentTypeForm;

let incidentTypesTableBody, statusesTableBody, prioritiesTableBody, supportLinesTableBody;

let chartByType, chartSla;
let chartTypeEmpty, chartSlaEmpty, chartTrendEmpty;
let templateClientSelect;

let typeChartModeSelect, slaChartModeSelect;
let heatmapDaysSelect, heatmapModeSelect;

// фильтры для тренд-графика
let trendPeriodSelect, trendFromInput, trendToInput;
let trendFromGroup, trendToGroup, btnTrendApply;

let clientReportSelect, clientReportPreview;

let btnGenerateClientReport, btnDownloadClientReport, btnDownloadClientCsv;

let clientChartByType, clientChartSla;
let clientChartTypeEmpty, clientChartSlaEmpty;

let clientKpiTotal, clientKpiSlaRate, clientKpiAvgResolution, clientKpiTopTypes;

// для CSV
let currentClientForReport = null;
let currentClientIncidents = [];

// Calendar variables
let calendarCurrentDate = new Date();
let calendarDays, calendarTitle, btnPrevMonth, btnNextMonth, btnNewIncidentFromCalendar;


document.addEventListener("DOMContentLoaded", () => {
    initAuth(); // сначала авторизация
});

function initAppAfterAuth() {
    cacheDom();
    loadState();
    initNav();
    initSubNav();
    initFilters();   // ← эта строка
    bindEvents();
    renderAll();
}

function cacheDom() {
    views = document.querySelectorAll(".view");
    // все элементы, которые реально переключают экраны
    navButtons = document.querySelectorAll("[data-view]");

    templateClientSelect = document.getElementById("templateClientSelect");

    // подменю справочников и отчётов
    dirTabs = document.querySelectorAll(".dir-tab");
    dirViews = document.querySelectorAll(".dir-view");
    reportTabs = document.querySelectorAll(".report-tab");
    reportViews = document.querySelectorAll(".report-view");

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
    incidentTypeModal = document.getElementById("incidentTypeModal");

    incidentForm = document.getElementById("incidentForm");
    clientForm = document.getElementById("clientForm");
    incidentTypeForm = document.getElementById("incidentTypeForm");

    incidentTypesTableBody = document.getElementById("incidentTypesTableBody");
    statusesTableBody = document.getElementById("statusesTableBody");
    prioritiesTableBody = document.getElementById("prioritiesTableBody");
    supportLinesTableBody = document.getElementById("supportLinesTableBody");

    chartTypeEmpty = document.getElementById("chartTypeEmpty");
    chartSlaEmpty = document.getElementById("chartSlaEmpty");
    chartTrendEmpty = document.getElementById("chartTrendEmpty");

    trendPeriodSelect = document.getElementById("trendPeriod");
    trendFromInput = document.getElementById("trendFrom");
    trendToInput = document.getElementById("trendTo");
    trendFromGroup = document.getElementById("trendFromGroup");
    trendToGroup = document.getElementById("trendToGroup");
    btnTrendApply = document.getElementById("btnTrendApply");
    // отчёты по клиентам
    clientReportSelect = document.getElementById("clientReportSelect");
    clientReportPreview = document.getElementById("clientReportPreview");
    btnGenerateClientReport = document.getElementById("btnGenerateClientReport");
    btnDownloadClientReport = document.getElementById("btnDownloadClientReport");
    btnDownloadClientCsv = document.getElementById("btnDownloadClientCsv");

    clientKpiTotal = document.getElementById("clientKpiTotal");
    clientKpiSlaRate = document.getElementById("clientKpiSlaRate");
    clientKpiAvgResolution = document.getElementById("clientKpiAvgResolution");
    clientKpiTopTypes = document.getElementById("clientKpiTopTypes");

    clientChartTypeEmpty = document.getElementById("clientChartTypeEmpty");
    clientChartSlaEmpty = document.getElementById("clientChartSlaEmpty");

    // Calendar elements
    calendarDays = document.getElementById("calendarDays");
    calendarTitle = document.getElementById("calendarTitle");
    btnPrevMonth = document.getElementById("btnPrevMonth");
    btnNextMonth = document.getElementById("btnNextMonth");
    btnNewIncidentFromCalendar = document.getElementById("btnNewIncidentFromCalendar");
     chartTrendEmpty = document.getElementById("chartTrendEmpty");

    trendPeriodSelect = document.getElementById("trendPeriod");
    trendFromInput = document.getElementById("trendFrom");
    trendToInput = document.getElementById("trendTo");
    trendFromGroup = document.getElementById("trendFromGroup");
    trendToGroup = document.getElementById("trendToGroup");
    btnTrendApply = document.getElementById("btnTrendApply");

    // НОВОЕ:
    typeChartModeSelect = document.getElementById("typeChartMode");
    slaChartModeSelect = document.getElementById("slaChartMode");
    heatmapDaysSelect = document.getElementById("heatmapDays");
    heatmapModeSelect = document.getElementById("heatmapMode");
}

// --- Навигация ---

function initNav() {
    if (!navButtons) return;

    navButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const viewId = btn.dataset.view;
            if (!viewId) return;

            // переключаем основную страницу
            views.forEach(v => v.classList.remove("active"));
            const view = document.getElementById(viewId);
            if (view) view.classList.add("active");

            // подсветка верхнего меню (кнопки .nav-btn-main)
            document
                .querySelectorAll(".nav-btn-main")
                .forEach(b => b.classList.remove("active"));

            if (btn.classList.contains("nav-btn-main")) {
                btn.classList.add("active");
            } else {
                const group = btn.closest(".nav-group");
                if (group) {
                    const main = group.querySelector(".nav-btn-main");
                    if (main) main.classList.add("active");
                }
            }

            // если переход сразу в конкретный справочник / отчёт
            const dirTarget = btn.dataset.dirTarget;
            const reportTarget = btn.dataset.reportTarget;
            if (dirTarget) switchDirTab(dirTarget);
            if (reportTarget) switchReportTab(reportTarget);
            // после выбора пункта подменю — закрываем все раскрытые меню
            document.querySelectorAll(".nav-group.has-submenu")
                .forEach(g => g.classList.remove("open"));

        });
    });
        // Клик по "Отчёты" / "Справочники" — раскрыть / свернуть подменю
    document.querySelectorAll(".nav-group.has-submenu > .nav-btn-main")
        .forEach(mainBtn => {
            mainBtn.addEventListener("click", (e) => {
                e.stopPropagation(); // чтобы клик не улетел в обработчик "клик снаружи"

                const group = mainBtn.closest(".nav-group.has-submenu");
                if (!group) return;

                const isOpen = group.classList.contains("open");

                // закрываем все подменю перед открытием нужного
                document.querySelectorAll(".nav-group.has-submenu")
                    .forEach(g => g.classList.remove("open"));

                if (!isOpen) {
                    group.classList.add("open");
                }
            });
        });

}


function switchDirTab(targetId) {
    if (!targetId || !dirViews || !dirTabs) return;

    dirTabs.forEach(t => t.classList.remove("active"));
    dirViews.forEach(v => v.classList.remove("active"));

    const tab = Array.from(dirTabs).find(t => t.dataset.dir === targetId);
    if (tab) tab.classList.add("active");

    const view = document.getElementById(targetId);
    if (view) view.classList.add("active");
}

function switchReportTab(targetId) {
    if (!targetId || !reportViews || !reportTabs) return;

    reportTabs.forEach(t => t.classList.remove("active"));
    reportViews.forEach(v => v.classList.remove("active"));

    const tab = Array.from(reportTabs).find(t => t.dataset.report === targetId);
    if (tab) tab.classList.add("active");

    const view = document.getElementById(targetId);
    if (view) view.classList.add("active");
}

function initSubNav() {
    // Справочники (клик по внутренним табам)
    dirTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const targetId = tab.dataset.dir;
            if (!targetId) return;
            switchDirTab(targetId);
        });
    });

    // Отчёты (клик по внутренним табам)
    reportTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const targetId = tab.dataset.report;
            if (!targetId) return;
            switchReportTab(targetId);
        });
    });
}


// --- Привязка событий ---
function initFilters() {
    // если фильтров в разметке нет, просто выходим
    if (!filterStatus || !filterPriority) {
        return;
    }

    // очищаем селекты на случай повторной инициализации
    filterStatus.innerHTML = "";
    filterPriority.innerHTML = "";

    // первый пункт — "Все статусы" / "Все приоритеты"
    const defaultStatus = document.createElement("option");
    defaultStatus.value = "";
    defaultStatus.textContent = "Все статусы";
    filterStatus.appendChild(defaultStatus);

    const defaultPriority = document.createElement("option");
    defaultPriority.value = "";
    defaultPriority.textContent = "Все приоритеты";
    filterPriority.appendChild(defaultPriority);

    // заполняем из справочников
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
    const btnNewIncident = document.getElementById("btnNewIncident");
    if (btnNewIncident) {
        btnNewIncident.addEventListener("click", () => openIncidentModal());
    }

    const btnNewClient = document.getElementById("btnNewClient");
    if (btnNewClient) {
        btnNewClient.addEventListener("click", () => openClientModal());
    }

    const btnResetData = document.getElementById("btnResetData");
    if (btnResetData) {
        btnResetData.addEventListener("click", resetData);
    }

    const btnApplyFilters = document.getElementById("btnApplyFilters");
    if (btnApplyFilters) {
        btnApplyFilters.addEventListener("click", renderIncidentsTable);
    }

const btnResetFilters = document.getElementById("btnResetFilters");
if (btnResetFilters) {
    btnResetFilters.addEventListener("click", () => {
        filterFrom.value = "";
        filterTo.value = "";
        filterStatus.value = "";
        filterPriority.value = "";
        renderIncidentsTable();
    });
}
// НОВОЕ: режимы диаграмм
if (typeChartModeSelect) {
    typeChartModeSelect.addEventListener("change", () => {
        renderChartByType();
    });
}

if (slaChartModeSelect) {
    slaChartModeSelect.addEventListener("change", () => {
        renderChartSla();
    });
}

if (heatmapDaysSelect) {
    heatmapDaysSelect.addEventListener("change", () => {
        renderHeatmap();
    });
}

if (heatmapModeSelect) {
    heatmapModeSelect.addEventListener("change", () => {
        renderHeatmap();
    });
}

// выбор периода для графика "Динамика инцидентов"
if (trendPeriodSelect) {
    trendPeriodSelect.addEventListener("change", () => {
        const isCustom = trendPeriodSelect.value === "custom";

        if (trendFromGroup) trendFromGroup.style.display = isCustom ? "block" : "none";
        if (trendToGroup) trendToGroup.style.display = isCustom ? "block" : "none";

        if (!isCustom) {
            renderChartTrend();
        }
    });
}


if (btnTrendApply) {
    btnTrendApply.addEventListener("click", () => {
        renderChartTrend();
    });
}
    
    document.querySelectorAll("[data-template]").forEach(btn => {
    btn.addEventListener("click", () => {
        const key = btn.dataset.template;
        openTemplateModal(key);
    });
});


    // дальше — TXT-отчёты, модалки, отчёты по клиентам и т.д. как у тебя уже есть

    // TXT-отчёты
    const btnSummary = document.getElementById("btnDownloadSummaryTxt");
    if (btnSummary) {
        btnSummary.addEventListener("click", downloadSummaryTxt);
    }

    const btnRegister = document.getElementById("btnDownloadRegisterTxt");
    if (btnRegister) {
        btnRegister.addEventListener("click", downloadRegisterTxt);
    }

    // модалки: инцидент
    if (incidentModal) {
    document.querySelectorAll("[data-close='incidentModal']").forEach(btn => {
        btn.addEventListener("click", () => closeModal(incidentModal));
    });
    incidentModal.addEventListener("click", e => {
        if (e.target === incidentModal) closeModal(incidentModal);
    });
}

    if (clientModal) {
    document.querySelectorAll("[data-close='clientModal']").forEach(btn => {
        btn.addEventListener("click", () => closeModal(clientModal));
    });
    clientModal.addEventListener("click", e => {
        if (e.target === clientModal) closeModal(clientModal);
    });
}

if (incidentTypeModal) {
    document.querySelectorAll("[data-close='incidentTypeModal']").forEach(btn => {
        btn.addEventListener("click", () => closeModal(incidentTypeModal));
    });
    incidentTypeModal.addEventListener("click", e => {
        if (e.target === incidentTypeModal) closeModal(incidentTypeModal);
    });
}


   if (incidentForm) {
    incidentForm.addEventListener("submit", handleIncidentSubmit);
}
if (clientForm) {
    clientForm.addEventListener("submit", handleClientSubmit);
}
if (incidentTypeForm) {
    incidentTypeForm.addEventListener("submit", e => {
        e.preventDefault();
        saveIncidentType();
    });
}


    // кнопка "Добавить тип инцидента"
    const btnAddType = document.getElementById("btnAddIncidentType");
    if (btnAddType) {
        btnAddType.addEventListener("click", () => openIncidentTypeModal());
    }

    const btnLogout = document.getElementById("btnLogout");
    if (btnLogout) {
        btnLogout.addEventListener("click", () => {
            if (!confirm("Выйти из приложения?")) return;
            authState.currentUserId = null;
            currentUser = null;
            saveAuthState();
            const authScreen = document.getElementById("authScreen");
            const appShell = document.getElementById("appShell");
            showAuth(authScreen, appShell);
        });
    }

     if (btnGenerateClientReport) {
        btnGenerateClientReport.addEventListener("click", generateClientReport);
    }

    if (btnDownloadClientReport) {
        btnDownloadClientReport.addEventListener("click", downloadClientReportTxt);
    }

    if (btnDownloadClientCsv) {
        btnDownloadClientCsv.addEventListener("click", downloadClientCsv);
    }

    // опционально: автоперестроение при смене клиента
    if (clientReportSelect) {
        clientReportSelect.addEventListener("change", () => {
            generateClientReport();
        });
    }

    // модалки: template
    const templateModal = document.getElementById("templateModal");
    if (templateModal) {
        document.querySelectorAll("[data-close='templateModal']").forEach(btn => {
            btn.addEventListener("click", () => closeModal(templateModal));
        });
        templateModal.addEventListener("click", e => {
            if (e.target === templateModal) closeModal(templateModal);
        });
    }

    // Calendar events
    if (btnPrevMonth) {
        btnPrevMonth.addEventListener("click", () => {
            calendarCurrentDate.setMonth(calendarCurrentDate.getMonth() - 1);
            renderCalendar();
        });
    }

    if (btnNextMonth) {
        btnNextMonth.addEventListener("click", () => {
            calendarCurrentDate.setMonth(calendarCurrentDate.getMonth() + 1);
            renderCalendar();
        });
    }

    if (btnNewIncidentFromCalendar) {
        btnNewIncidentFromCalendar.addEventListener("click", () => openIncidentModal());
    }

    // Закрытие подменю по клику вне их области
    document.addEventListener("click", (e) => {
        const insideDropdown = e.target.closest(".nav-group.has-submenu");
        if (!insideDropdown) {
            document.querySelectorAll(".nav-group.has-submenu")
                .forEach(g => g.classList.remove("open"));
        }
    });
}

function openModal(el) {
    el.classList.add("active");
}

function closeModal(el) {
    el.classList.remove("active");
}

// --- Рендер всего ---

function renderAll() {
    renderClientsTable();
    renderTemplateClientsSelect();
    renderIncidentsTable();
    renderDirectories();
    renderCharts();
    renderClientReportsSelect();
    renderCalendar();
}

// --- Справочники (таблицы) ---

function renderDirectories() {
    renderIncidentTypesTable();
    renderStatusesTable();
    renderPrioritiesTable();
    renderSupportLinesTable();
}

function renderIncidentTypesTable() {
    const tbody = incidentTypesTableBody;
    if (!tbody) return;
    tbody.innerHTML = "";

    INCIDENT_TYPES.forEach(item => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${escapeHtml(item.id)}</td>
            <td>${escapeHtml(item.name)}</td>
            <td>
                <button class="icon-btn" data-edit-type="${escapeHtml(item.id)}">✏️</button>
                <button class="icon-btn" data-delete-type="${escapeHtml(item.id)}">🗑️</button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-edit-type]").forEach(btn => {
        btn.addEventListener("click", () => openIncidentTypeModal(btn.getAttribute("data-edit-type")));
    });
    tbody.querySelectorAll("[data-delete-type]").forEach(btn => {
        btn.addEventListener("click", () => deleteIncidentType(btn.getAttribute("data-delete-type")));
    });
}

function renderStatusesTable() {
    const tbody = statusesTableBody;
    if (!tbody) return;
    tbody.innerHTML = "";
    STATUSES.forEach(item => {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${escapeHtml(item.id)}</td><td>${escapeHtml(item.name)}</td>`;
        tbody.appendChild(tr);
    });
}

function renderPrioritiesTable() {
    const tbody = prioritiesTableBody;
    if (!tbody) return;
    tbody.innerHTML = "";
    PRIORITIES.forEach(item => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${escapeHtml(item.id)}</td>
            <td>${escapeHtml(item.name)}</td>
            <td>${item.slaHours != null ? item.slaHours : ""}</td>
        `;
        tbody.appendChild(tr);
    });
}

function renderSupportLinesTable() {
    const tbody = supportLinesTableBody;
    if (!tbody) return;
    tbody.innerHTML = "";
    SUPPORT_LINES.forEach(item => {
        const tr = document.createElement("tr");
        tr.innerHTML = `<td>${escapeHtml(item.id)}</td><td>${escapeHtml(item.name)}</td>`;
        tbody.appendChild(tr);
    });
}

// --- Модалка типа инцидента ---

function openIncidentTypeModal(id = null) {
    const title = document.getElementById("incidentTypeModalTitle");
    const idInput = document.getElementById("incidentTypeId");
    const nameInput = document.getElementById("incidentTypeName");

    if (!title || !idInput || !nameInput) return;

    if (id) {
        title.textContent = "Редактировать тип инцидента";
        const item = INCIDENT_TYPES.find(x => x.id === id);
        if (!item) {
            alert("Тип инцидента не найден.");
            return;
        }
        idInput.value = item.id;
        nameInput.value = item.name;
    } else {
        title.textContent = "Новый тип инцидента";
        idInput.value = "";
        nameInput.value = "";
    }

    openModal(incidentTypeModal);
}

function saveIncidentType() {
    const idInput = document.getElementById("incidentTypeId");
    const nameInput = document.getElementById("incidentTypeName");
    const id = idInput.value.trim();
    const name = nameInput.value.trim();

    if (!name) {
        alert("Введите наименование типа инцидента.");
        return;
    }

    if (id) {
        const idx = INCIDENT_TYPES.findIndex(x => x.id === id);
        if (idx === -1) {
            alert("Тип инцидента не найден.");
            return;
        }
        INCIDENT_TYPES[idx].name = name;
    } else {
        let newId;
        do {
            newId = generateId();
        } while (INCIDENT_TYPES.some(x => x.id === newId));
        INCIDENT_TYPES.push({ id: newId, name });
    }

    saveState();
    renderIncidentTypesTable();
    closeModal(incidentTypeModal);
}

function deleteIncidentType(id) {
    if (!confirm("Удалить тип инцидента?")) return;
    const idx = INCIDENT_TYPES.findIndex(x => x.id === id);
    if (idx === -1) {
        alert("Тип инцидента не найден.");
        return;
    }
    INCIDENT_TYPES.splice(idx, 1);
    saveState();
    renderIncidentTypesTable();
}

function updateUserHeader() {
    const label = document.getElementById("userLabel");
    if (!label) return;
    if (currentUser) {
        label.textContent = "Пользователь: " + (currentUser.name || currentUser.email);
    } else {
        label.textContent = "";
    }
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

function renderClientReportsSelect() {
    if (!clientReportSelect) return;

    clientReportSelect.innerHTML = "";

    if (!state.clients.length) {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "Клиенты отсутствуют";
        clientReportSelect.appendChild(opt);
        return;
    }

    state.clients.forEach(c => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        clientReportSelect.appendChild(opt);
    });
}

function renderTemplateClientsSelect() {
    if (!templateClientSelect) return;

    templateClientSelect.innerHTML = "";

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = state.clients.length
        ? "— выбрать клиента —"
        : "Клиенты отсутствуют";
    templateClientSelect.appendChild(placeholder);

    state.clients.forEach(c => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        templateClientSelect.appendChild(opt);
    });
}

function openClientModal(clientId = null) {
    const idInput = document.getElementById("clientId");
    const nameInput = document.getElementById("clientName");
    const contractInput = document.getElementById("clientContract");
    const innInput = document.getElementById("clientInn");
    const segmentInput = document.getElementById("clientSegment");
    const title = document.getElementById("clientModalTitle");

    if (!clientId) {
        title.textContent = "Новый клиент";
        idInput.value = "";
        nameInput.value = "";
        contractInput.value = "";
        innInput.value = "";
        segmentInput.value = "";
    } else {
        title.textContent = "Редактировать клиента";
        const c = state.clients.find(x => x.id === clientId);
        if (!c) {
            alert("Клиент не найден.");
            return;
        }
        idInput.value = c.id;
        nameInput.value = c.name || "";
        contractInput.value = c.contract || "";
        innInput.value = c.inn || "";
        segmentInput.value = c.segment || "";
    }

    openModal(clientModal);
}

function handleClientSubmit(e) {
    e.preventDefault();
    const idInput = document.getElementById("clientId");
    const nameInput = document.getElementById("clientName");
    const contractInput = document.getElementById("clientContract");
    const innInput = document.getElementById("clientInn");
    const segmentInput = document.getElementById("clientSegment");

    const isNew = !idInput.value;
    const id = isNew ? generateId() : idInput.value;

    const client = {
        id,
        name: nameInput.value.trim(),
        contract: contractInput.value.trim(),
        inn: innInput.value.trim(),
        segment: segmentInput.value.trim()
    };

    if (!client.name) {
        alert("Наименование клиента обязательно.");
        return;
    }

    if (isNew) {
        state.clients.push(client);
    } else {
        const idx = state.clients.findIndex(c => c.id === id);
        if (idx !== -1) state.clients[idx] = client;
    }

    saveState();
    closeModal(clientModal);
    renderClientsTable();
    renderTemplateClientsSelect();
    renderClientReportsSelect(); // чтобы селект в отчётах обновился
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
    if (!state.clients.length) {
        alert("Сначала добавьте хотя бы одного клиента во вкладке «Клиенты».");
        return;
    }

    const title = document.getElementById("incidentModalTitle");
    const idInput = document.getElementById("incidentId");

    const clientSelect = document.getElementById("incidentClient");
    const channelSelect = document.getElementById("incidentChannel");
    const typeSelect = document.getElementById("incidentType");
    const prioritySelect = document.getElementById("incidentPriority");
    const statusSelect = document.getElementById("incidentStatus");
    const lineSelect = document.getElementById("incidentSupportLine");

    const createdInput = document.getElementById("incidentCreated");
    const slaInput = document.getElementById("incidentSlaHours");
    const summaryInput = document.getElementById("incidentSummary");
    const detailsInput = document.getElementById("incidentDetails");
    const closedInput = document.getElementById("incidentClosed");

    // Заполнение селектов
    function fillSelect(select, items) {
        select.innerHTML = "";
        items.forEach(item => {
            const opt = document.createElement("option");
            opt.value = item.id;
            opt.textContent = item.name;
            select.appendChild(opt);
        });
    }

    // клиенты
    clientSelect.innerHTML = "";
    state.clients.forEach(c => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        clientSelect.appendChild(opt);
    });

    fillSelect(channelSelect, CHANNELS);
    fillSelect(typeSelect, INCIDENT_TYPES);
    fillSelect(prioritySelect, PRIORITIES);
    fillSelect(statusSelect, STATUSES);
    fillSelect(lineSelect, SUPPORT_LINES);

    const nowStr = new Date().toISOString().slice(0, 16);

    if (!incidentId) {
        title.textContent = "Новый инцидент";
        idInput.value = "";
        createdInput.value = nowStr;
        slaInput.value = PRIORITIES[0].slaHours;
        prioritySelect.value = PRIORITIES[0].id;
        statusSelect.value = "new";
        summaryInput.value = "";
        detailsInput.value = "";
        closedInput.value = "";
    } else {
        title.textContent = "Редактировать инцидент";
        const inc = state.incidents.find(i => i.id === incidentId);
        if (!inc) {
            alert("Инцидент не найден.");
            return;
        }
        idInput.value = inc.id;
        clientSelect.value = inc.clientId;
        channelSelect.value = inc.channelId;
        typeSelect.value = inc.typeId;
        prioritySelect.value = inc.priorityId;
        statusSelect.value = inc.statusId;
        lineSelect.value = inc.supportLineId;
        createdInput.value = inc.created;
        slaInput.value = inc.slaHours || "";
        summaryInput.value = inc.summary || "";
        detailsInput.value = inc.details || "";
        closedInput.value = inc.closed || "";
    }

    openModal(incidentModal);
}

function handleIncidentSubmit(e) {
    e.preventDefault();

    const idInput = document.getElementById("incidentId");
    const clientSelect = document.getElementById("incidentClient");
    const channelSelect = document.getElementById("incidentChannel");
    const typeSelect = document.getElementById("incidentType");
    const prioritySelect = document.getElementById("incidentPriority");
    const statusSelect = document.getElementById("incidentStatus");
    const lineSelect = document.getElementById("incidentSupportLine");
    const createdInput = document.getElementById("incidentCreated");
    const slaInput = document.getElementById("incidentSlaHours");
    const summaryInput = document.getElementById("incidentSummary");
    const detailsInput = document.getElementById("incidentDetails");
    const closedInput = document.getElementById("incidentClosed");

    const isNew = !idInput.value;
    const id = isNew ? generateId() : idInput.value;

    const priorityId = prioritySelect.value;
    const pr = PRIORITIES.find(p => p.id === priorityId);
    const slaManual = parseInt(slaInput.value, 10);
    const slaHours = Number.isFinite(slaManual) && slaManual > 0
        ? slaManual
        : (pr ? pr.slaHours : null);

    const inc = {
        id,
        clientId: clientSelect.value,
        channelId: channelSelect.value,
        typeId: typeSelect.value,
        priorityId,
        statusId: statusSelect.value,
        supportLineId: lineSelect.value,
        created: createdInput.value,
        slaHours,
        summary: summaryInput.value.trim(),
        details: detailsInput.value.trim(),
        closed: closedInput.value || null
    };

    if (!inc.summary) {
        alert("Краткое описание обязательно.");
        return;
    }

    if (isNew) {
        state.incidents.push(inc);
    } else {
        const idx = state.incidents.findIndex(i => i.id === id);
        if (idx !== -1) state.incidents[idx] = inc;
    }

    saveState();
    closeModal(incidentModal);
    renderIncidentsTable();
    renderCharts();
}

// --- Отчёты ---
function getAnalyticsIncidents() {
    // пока просто возвращаем все инциденты,
    // позже можно сюда подвязать typeChartMode / slaChartMode
    return state.incidents || [];
}
function renderCharts() {
    renderChartByType();
    renderChartSla();
    renderChartTrend();     // <--- новое
    renderSlaCalendar();
    renderHeatmap();
}

function renderChartByType() {
    const canvas = document.getElementById("chartByType");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const incidents = getAnalyticsIncidents();
    if (!incidents.length) {
        chartTypeEmpty.style.display = "block";
        if (chartByType) chartByType.destroy();
        return;
    }

    const mode = typeChartModeSelect ? typeChartModeSelect.value : "count";

    let labels = [];
    let data = [];
    let chartType = "pie";
    let usePercentScale = false;

    if (mode === "sla") {
        // Процент нарушений SLA по типам
        const statsByType = {};

        incidents.forEach(inc => {
            const status = evaluateIncidentSla(inc);
            if (!status) return;

            const typeId = inc.typeId || "other";
            if (!statsByType[typeId]) {
                statsByType[typeId] = { total: 0, violated: 0 };
            }

            // считаем только те, где SLA вообще применим
            if (status === "in_time" || status === "violated" || status === "violated_open") {
                statsByType[typeId].total++;
            }
            if (status === "violated" || status === "violated_open") {
                statsByType[typeId].violated++;
            }
        });

        Object.entries(statsByType).forEach(([typeId, s]) => {
            if (!s.total) return;
            const t = INCIDENT_TYPES.find(x => x.id === typeId);
            labels.push(t ? t.name : typeId);
            const percent = Math.round((s.violated / s.total) * 100);
            data.push(percent);
        });

        chartType = "bar";
        usePercentScale = true;
    } else {
        // Обычное распределение по количеству
        const counts = {};
        incidents.forEach(i => {
            counts[i.typeId] = (counts[i.typeId] || 0) + 1;
        });

        labels = Object.keys(counts).map(id => {
            const t = INCIDENT_TYPES.find(x => x.id === id);
            return t ? t.name : id;
        });
        data = Object.values(counts);
    }

    if (!data.length) {
        chartTypeEmpty.style.display = "block";
        if (chartByType) chartByType.destroy();
        return;
    }

    chartTypeEmpty.style.display = "none";
    if (chartByType) chartByType.destroy();

    const options = {
        plugins: {
            legend: { labels: { color: "#e5e7eb" } },
            tooltip: {}
        }
    };

    if (chartType === "bar" && usePercentScale) {
        options.scales = {
            x: { ticks: { color: "#e5e7eb" } },
            y: {
                ticks: {
                    color: "#e5e7eb",
                    callback: v => v + "%"
                },
                min: 0,
                max: 100
            }
        };
    }

    chartByType = new Chart(ctx, {
        type: chartType,
        data: {
            labels,
            datasets: [{
                data
            }]
        },
        options
    });
}


function renderChartSla() {
    const canvas = document.getElementById("chartSla");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const incidents = getAnalyticsIncidents();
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
            datasets: [{
                data: [inTime, violated]
            }]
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

function renderChartTrend() {
    const canvas = document.getElementById("chartTrend");
    if (!canvas || !chartTrendEmpty) return;
    const ctx = canvas.getContext("2d");

    const incidents = state.incidents || [];
    if (!incidents.length) {
        chartTrendEmpty.style.display = "block";
        if (chartTrend) chartTrend.destroy();
        return;
    }

    // --- определяем диапазон дат ---
    let from, to;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (trendPeriodSelect && trendPeriodSelect.value === "custom") {
        // произвольный диапазон: если поля пустые — берём мин/макс по данным
        const allDates = incidents
            .map(i => toDate(i.created))
            .filter(Boolean);

        if (!allDates.length) {
            chartTrendEmpty.style.display = "block";
            if (chartTrend) chartTrend.destroy();
            return;
        }

        let minDate = new Date(Math.min.apply(null, allDates));
        let maxDate = new Date(Math.max.apply(null, allDates));
        minDate.setHours(0, 0, 0, 0);
        maxDate.setHours(23, 59, 59, 999);

        if (trendFromInput && trendFromInput.value) {
            from = new Date(trendFromInput.value);
            from.setHours(0, 0, 0, 0);
        } else {
            from = minDate;
        }

        if (trendToInput && trendToInput.value) {
            to = new Date(trendToInput.value);
            to.setHours(23, 59, 59, 999);
        } else {
            to = maxDate;
        }

        if (from > to) {
            const tmp = from;
            from = to;
            to = tmp;
        }
    } else {
        // предустановленные периоды: N последних дней
        let days = 30;
        if (trendPeriodSelect) {
            const v = parseInt(trendPeriodSelect.value, 10);
            if (!isNaN(v) && v > 0) {
                days = v;
            }
        }
        to = new Date(today);
        to.setHours(23, 59, 59, 999);
        from = new Date(today);
        from.setDate(from.getDate() - (days - 1));
        from.setHours(0, 0, 0, 0);
    }

    // фильтруем инциденты по диапазону
    const filtered = incidents.filter(inc => {
        const d = toDate(inc.created);
        if (!d) return false;
        return d >= from && d <= to;
    });

    if (!filtered.length) {
        chartTrendEmpty.style.display = "block";
        if (chartTrend) chartTrend.destroy();
        return;
    }

    // строим список дней от from до to
    const dates = [];
    const start = new Date(from);
    start.setHours(0, 0, 0, 0);
    const end = new Date(to);
    end.setHours(0, 0, 0, 0);

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.push(new Date(d));
    }

    const countsByKey = {};
    filtered.forEach(inc => {
        const d = toDate(inc.created);
        if (!d) return;
        d.setHours(0, 0, 0, 0);
        const key = d.toISOString().slice(0, 10);
        countsByKey[key] = (countsByKey[key] || 0) + 1;
    });

    const labels = [];
    const data = [];
    let totalSum = 0;

    dates.forEach(d => {
        const key = d.toISOString().slice(0, 10);
        const c = countsByKey[key] || 0;
        totalSum += c;
        labels.push(
            d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" })
        );
        data.push(c);
    });

    if (totalSum === 0) {
        chartTrendEmpty.style.display = "block";
        if (chartTrend) chartTrend.destroy();
        return;
    }

    chartTrendEmpty.style.display = "none";
    if (chartTrend) chartTrend.destroy();

    chartTrend = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [{
                data,
                tension: 0.3
            }]
        },
        options: {
            plugins: { legend: { display: false } },
            scales: {
                x: {
                    ticks: { color: "#e5e7eb", maxRotation: 0, autoSkip: true }
                },
                y: {
                    ticks: { color: "#e5e7eb", precision: 0 }
                }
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
function evaluateIncidentSla(inc) {
    const created = toDate(inc.created);
    if (!created) return null;

    const pr = PRIORITIES.find(p => p.id === inc.priorityId);
    const sla = inc.slaHours || (pr ? pr.slaHours : null);
    const closed = toDate(inc.closed);

    if (!closed) {
        // инцидент ещё открыт
        if (!sla) return "open";
        const now = new Date();
        const diffHours = (now - created) / (1000 * 60 * 60);
        return diffHours > sla ? "violated_open" : "open";
    } else {
        // инцидент закрыт
        if (!sla) return "closed";
        const diffHours = (closed - created) / (1000 * 60 * 60);
        return diffHours <= sla ? "in_time" : "violated";
    }
}
function renderSlaCalendar() {
    const container = document.getElementById("slaCalendar");
    if (!container) return;

    container.innerHTML = "";
    const incidents = state.incidents || [];
    if (!incidents.length) {
        container.textContent = "Нет данных для отображения календаря.";
        return;
    }

    // берём месяц по самой поздней дате создания инцидента
    const createdDates = incidents
        .map(i => toDate(i.created))
        .filter(Boolean);
    if (!createdDates.length) {
        container.textContent = "Нет корректных дат инцидентов.";
        return;
    }

    const refDate = new Date(Math.max.apply(null, createdDates));
    const year = refDate.getFullYear();
    const month = refDate.getMonth(); // 0-11

    const statsByDay = {};

    incidents.forEach(inc => {
        const d = toDate(inc.created);
        if (!d) return;
        if (d.getFullYear() !== year || d.getMonth() !== month) return;

        const key = d.toISOString().slice(0, 10);
        if (!statsByDay[key]) {
            statsByDay[key] = {
                total: 0,
                in_time: 0,
                violated: 0,
                open: 0,
                violated_open: 0,
                closed: 0
            };
        }
        const s = statsByDay[key];
        s.total++;
        const slaStatus = evaluateIncidentSla(inc);
        if (slaStatus && s.hasOwnProperty(slaStatus)) {
            s[slaStatus] += 1;
        }
    });

    const monthNames = [
        "Январь", "Февраль", "Март", "Апрель",
        "Май", "Июнь", "Июль", "Август",
        "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
    ];

    // заголовок
    const header = document.createElement("div");
    header.className = "calendar-header-row";
    header.textContent = monthNames[month] + " " + year;
    container.appendChild(header);

    const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
    weekdays.forEach(name => {
        const wd = document.createElement("div");
        wd.className = "calendar-weekday";
        wd.textContent = name;
        container.appendChild(wd);
    });

    const firstDay = new Date(year, month, 1);
    // JS: 0 = воскресенье, 1 = понедельник...
    let startIndex = (firstDay.getDay() + 6) % 7; // сдвиг, чтобы понедельник был первым

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // пустые ячейки до первого числа
    for (let i = 0; i < startIndex; i++) {
        const cell = document.createElement("div");
        cell.className = "calendar-cell calendar-cell-empty";
        container.appendChild(cell);
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const cellDate = new Date(year, month, day);
        const key = cellDate.toISOString().slice(0, 10);
        const stat = statsByDay[key];

        let cls = "calendar-cell";
        let title = cellDate.toLocaleDateString("ru-RU");

        if (stat && stat.total > 0) {
            let state;
            if ((stat.violated || 0) > 0 || (stat.violated_open || 0) > 0) {
                state = "violation";
            } else if ((stat.open || 0) > 0) {
                state = "open";
            } else {
                state = "ok";
            }
            cls += " calendar-cell-" + state;

            title += "\nИнцидентов: " + stat.total;
            if (stat.in_time) {
                title += "\nВ срок: " + stat.in_time;
            }
            if (stat.violated || stat.violated_open) {
                title += "\nС нарушением: " +
                    ((stat.violated || 0) + (stat.violated_open || 0));
            }
            if (stat.open) {
                title += "\nОткрытых: " + stat.open;
            }
        }

        const cell = document.createElement("div");
        cell.className = cls;
        cell.title = title;

        const num = document.createElement("span");
        num.className = "day-number";
        num.textContent = day;
        cell.appendChild(num);

        container.appendChild(cell);
    }
}
function renderHeatmap() {
    const container = document.getElementById("heatmapGrid");
    if (!container) return;

    container.innerHTML = "";
    const incidents = state.incidents || [];
    if (!incidents.length) {
        container.textContent = "Нет данных для отображения активности.";
        return;
    }

    const daysCount = heatmapDaysSelect
        ? (parseInt(heatmapDaysSelect.value, 10) || 35)
        : 35;

    const mode = heatmapModeSelect ? heatmapModeSelect.value : "created"; // created | closed

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dates = [];
    for (let i = daysCount - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        dates.push(d);
    }

    const countsByKey = {};
    incidents.forEach(inc => {
        const rawDate = mode === "closed" ? inc.closed : inc.created;
        const d = toDate(rawDate);
        if (!d) return;
        d.setHours(0, 0, 0, 0);
        const key = d.toISOString().slice(0, 10);
        countsByKey[key] = (countsByKey[key] || 0) + 1;
    });

    let maxCount = 0;
    dates.forEach(d => {
        const key = d.toISOString().slice(0, 10);
        const c = countsByKey[key] || 0;
        if (c > maxCount) maxCount = c;
    });

    if (maxCount === 0) {
        container.textContent =
            `За последние ${daysCount} дней (по выбранному типу даты) инцидентов не было.`;
        return;
    }

    dates.forEach(d => {
        const key = d.toISOString().slice(0, 10);
        const c = countsByKey[key] || 0;
        const ratio = c / maxCount;

        let lvl = 0;
        if (ratio > 0.8) lvl = 4;
        else if (ratio > 0.6) lvl = 3;
        else if (ratio > 0.3) lvl = 2;
        else if (ratio > 0) lvl = 1;

        const cell = document.createElement("div");
        cell.className = "heatmap-cell heat-lvl-" + lvl;
        cell.title =
            d.toLocaleDateString("ru-RU") + "\nИнцидентов: " + c;

        container.appendChild(cell);
    });
}

function renderCalendar() {
    if (!calendarDays || !calendarTitle) return;

    const year = calendarCurrentDate.getFullYear();
    const month = calendarCurrentDate.getMonth();

    // Set title
    const monthNames = [
        "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
        "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
    ];
    calendarTitle.textContent = `${monthNames[month]} ${year}`;

    // Clear previous days
    calendarDays.innerHTML = "";

    // Get first and last day of month
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay() + 1); // Start from Monday

    const endDate = new Date(lastDay);
    endDate.setDate(endDate.getDate() + (7 - lastDay.getDay())); // End on Sunday

    // Get incidents for this month
    const monthIncidents = state.incidents.filter(inc => {
        const incDate = toDate(inc.created);
        if (!incDate) return false;
        return incDate.getFullYear() === year && incDate.getMonth() === month;
    });

    // Group incidents by day
    const incidentsByDay = {};
    monthIncidents.forEach(inc => {
        const incDate = toDate(inc.created);
        if (!incDate) return;
        const dayKey = incDate.toISOString().slice(0, 10);
        if (!incidentsByDay[dayKey]) incidentsByDay[dayKey] = [];
        incidentsByDay[dayKey].push(inc);
    });

    // Generate calendar days
    const currentDate = new Date(startDate);
    while (currentDate <= endDate) {
        const dayDiv = document.createElement("div");
        dayDiv.className = "calendar-day";

        const dayNumber = currentDate.getDate();
        const isCurrentMonth = currentDate.getMonth() === month;
        const isToday = currentDate.toDateString() === new Date().toDateString();
        const dayKey = currentDate.toISOString().slice(0, 10);
        const dayIncidents = incidentsByDay[dayKey] || [];

        if (!isCurrentMonth) {
            dayDiv.classList.add("calendar-day-other-month");
        }
        if (isToday) {
            dayDiv.classList.add("calendar-day-today");
        }
        if (dayIncidents.length > 0) {
            dayDiv.classList.add("calendar-day-has-incidents");
        }

        // Day number
        const dayNumberDiv = document.createElement("div");
        dayNumberDiv.className = "calendar-day-number";
        dayNumberDiv.textContent = dayNumber;
        dayDiv.appendChild(dayNumberDiv);

        // Incidents
        if (dayIncidents.length > 0) {
            const incidentsDiv = document.createElement("div");
            incidentsDiv.className = "calendar-incidents";

            const maxVisible = 3;
            const visibleIncidents = dayIncidents.slice(0, maxVisible);

            visibleIncidents.forEach(inc => {
                const incDiv = document.createElement("div");
                incDiv.className = "calendar-incident";
                incDiv.textContent = inc.summary || "Без названия";
                incDiv.title = inc.summary || "Без названия";
                incDiv.addEventListener("click", (e) => {
                    e.stopPropagation();
                    openIncidentModal(inc.id);
                });
                incidentsDiv.appendChild(incDiv);
            });

            if (dayIncidents.length > maxVisible) {
                const moreDiv = document.createElement("div");
                moreDiv.className = "calendar-incident-more";
                moreDiv.textContent = `+${dayIncidents.length - maxVisible} ещё`;
                incidentsDiv.appendChild(moreDiv);
            }

            dayDiv.appendChild(incidentsDiv);
        }

        // Click to create new incident on this day
        dayDiv.addEventListener("click", () => {
            if (isCurrentMonth) {
                // Pre-fill the incident creation date
                const incidentModal = document.getElementById("incidentModal");
                const createdInput = document.getElementById("incidentCreated");
                if (incidentModal && createdInput) {
                    const selectedDate = new Date(currentDate);
                    selectedDate.setHours(new Date().getHours(), new Date().getMinutes());
                    createdInput.value = selectedDate.toISOString().slice(0, 16);
                }
                openIncidentModal();
            }
        });

        calendarDays.appendChild(dayDiv);
        currentDate.setDate(currentDate.getDate() + 1);
    }
}
function downloadTextFile(filename, content, mime = "text/plain") {
    const blob = new Blob([content], { type: mime + ";charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = filename;

    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
}

function downloadSummaryTxt() {
    const incidents = state.incidents || [];
    if (!incidents.length) {
        alert("Нет данных для отчёта: журнал инцидентов пуст.");
        return;
    }

    const createdDates = incidents
        .map(i => toDate(i.created))
        .filter(Boolean);
    const minDate = createdDates.length ? new Date(Math.min(...createdDates)) : null;
    const maxDate = createdDates.length ? new Date(Math.max(...createdDates)) : null;

    const total = incidents.length;
    const closed = incidents.filter(i => i.statusId === "closed" || i.statusId === "resolved").length;
    const open = total - closed;

    const byType = {};
    const byPriority = {};

    incidents.forEach(inc => {
        byType[inc.typeId] = (byType[inc.typeId] || 0) + 1;
        byPriority[inc.priorityId] = (byPriority[inc.priorityId] || 0) + 1;
    });

    const lines = [];
    lines.push("ОТЧЁТ ПО ИНЦИДЕНТАМ В СИСТЕМАХ ДБО");
    lines.push("".padEnd(60, "="));
    lines.push("");

    if (minDate && maxDate) {
        lines.push(
            "Период данных: " +
            minDate.toLocaleString("ru-RU") +
            " — " +
            maxDate.toLocaleString("ru-RU")
        );
        lines.push("");
    }

    lines.push("Всего инцидентов: " + total);
    lines.push("Из них закрыто:   " + closed);
    lines.push("Остаётся открыто: " + open);
    lines.push("");

    lines.push("Структура по типам:");
    Object.keys(byType).forEach(id => {
        const t = INCIDENT_TYPES.find(x => x.id === id);
        const name = t ? t.name : id;
        lines.push(" - " + name + ": " + byType[id]);
    });
    lines.push("");

    lines.push("Структура по приоритетам:");
    Object.keys(byPriority).forEach(id => {
        const p = PRIORITIES.find(x => x.id === id);
        const name = p ? p.name : id;
        lines.push(" - " + name + ": " + byPriority[id]);
    });
    lines.push("");

    lines.push("Сгенерировано учебным приложением «Управление инцидентами ДБО»");
    lines.push("Дата формирования: " + new Date().toLocaleString("ru-RU"));

    const content = lines.join("\r\n");
    // сохраняем как DOC
    downloadTextFile("summary_incidents.doc", content, "application/msword");
    // сохраняем как TXT
    downloadTextFile("summary_incidents.txt", content);
}
function downloadRegisterTxt() {
    const incidents = state.incidents || [];
    if (!incidents.length) {
        alert("Нет данных для отчёта: журнал инцидентов пуст.");
        return;
    }

    const lines = [];
    lines.push("ЖУРНАЛ ИНЦИДЕНТОВ В СИСТЕМАХ ДБО");
    lines.push("".padEnd(80, "="));
    lines.push("");

    incidents
        .slice()
        .sort((a, b) => a.created.localeCompare(b.created))
        .forEach((inc, index) => {
            const client = state.clients.find(c => c.id === inc.clientId);
            const type = INCIDENT_TYPES.find(t => t.id === inc.typeId);
            const pr = PRIORITIES.find(p => p.id === inc.priorityId);
            const st = STATUSES.find(s => s.id === inc.statusId);
            const ch = CHANNELS.find(c => c.id === inc.channelId);
            const line = SUPPORT_LINES.find(l => l.id === inc.supportLineId);

            lines.push((index + 1) + ".");
            lines.push("  Идентификатор:  " + inc.id);
            lines.push("  Дата создания:  " + formatDateTimeDisplay(inc.created));
            if (inc.closed) {
                lines.push("  Дата закрытия:  " + formatDateTimeDisplay(inc.closed));
            }
            lines.push("  Клиент:         " + (client ? client.name : "—"));
            lines.push("  Тип:            " + (type ? type.name : "—"));
            lines.push("  Приоритет:      " + (pr ? pr.name : "—"));
            lines.push("  Статус:         " + (st ? st.name : inc.statusId));
            lines.push("  Канал:          " + (ch ? ch.name : "—"));
            lines.push("  Линия поддержки:" + (line ? line.name : "—"));
            lines.push("  Краткое описание:");
            lines.push("    " + (inc.summary || "").trim());
            if (inc.details) {
                lines.push("  Подробности:");
                inc.details.split(/\r?\n/).forEach(lineText => {
                    lines.push("    " + lineText);
                });
            }
            lines.push("".padEnd(80, "-"));
        });

    lines.push("");
    lines.push("Сгенерировано учебным приложением «Управление инцидентами ДБО»");
    lines.push("Дата формирования: " + new Date().toLocaleString("ru-RU"));

    const content = lines.join("\r\n");
    downloadTextFile("incidents_register.txt", content);
}
function generateClientReport() {
    if (!clientReportSelect || !clientReportPreview) return;

    const clientId = clientReportSelect.value;
    const client = state.clients.find(c => c.id === clientId);

    currentClientForReport = client || null;
    currentClientIncidents = [];

    if (!client) {
        clientReportPreview.textContent = "Выберите клиента.";
        if (btnDownloadClientReport) {
            btnDownloadClientReport.style.display = "none";
        }
        updateClientKpi(null);
        renderClientCharts([]);
        return;
    }

    const incidents = state.incidents.filter(i => i.clientId === clientId);
    currentClientIncidents = incidents;

    let text = "";
    text += "ОТЧЁТ ПО КЛИЕНТУ\n";
    text += "==============================\n";
    text += `Наименование: ${client.name}\n`;
    text += `Договор: ${client.contract || "—"}\n`;
    text += `ИНН: ${client.inn || "—"}\n`;
    text += `Сегмент: ${client.segment || "—"}\n`;
    text += `Всего инцидентов: ${incidents.length}\n\n`;

    if (!incidents.length) {
        text += "Инциденты отсутствуют.";
    } else {
        incidents.forEach((inc, idx) => {
            const type = INCIDENT_TYPES.find(t => t.id === inc.typeId);
            const pr = PRIORITIES.find(p => p.id === inc.priorityId);
            const st = STATUSES.find(s => s.id === inc.statusId);

            text += `#${idx + 1}\n`;
            text += `Создан: ${formatDateTimeDisplay(inc.created)}\n`;
            text += `Тип: ${type ? type.name : inc.typeId}\n`;
            text += `Приоритет: ${pr ? pr.name : inc.priorityId}\n`;
            text += `Статус: ${st ? st.name : inc.statusId}\n`;
            text += `Описание: ${inc.summary}\n`;
            if (inc.details) text += `Подробнее: ${inc.details}\n`;
            if (inc.closed) text += `Закрыт: ${formatDateTimeDisplay(inc.closed)}\n`;
            text += "-----------------------------\n";
        });
    }

    clientReportPreview.textContent = text;

    if (btnDownloadClientReport) {
        btnDownloadClientReport.style.display = "inline-block";
    }

    // KPI + графики
    updateClientKpi(incidents);
    renderClientCharts(incidents);
}
function updateClientKpi(incidents) {
    if (!clientKpiTotal || !clientKpiSlaRate || !clientKpiAvgResolution || !clientKpiTopTypes) return;

    if (!incidents || !incidents.length) {
        clientKpiTotal.textContent = "0";
        clientKpiSlaRate.textContent = "—";
        clientKpiAvgResolution.textContent = "—";
        clientKpiTopTypes.textContent = "—";
        return;
    }

    clientKpiTotal.textContent = String(incidents.length);

    const closed = incidents.filter(i => i.closed && i.created);
    if (!closed.length) {
        clientKpiSlaRate.textContent = "—";
        clientKpiAvgResolution.textContent = "—";
    } else {
        let inTime = 0;
        let totalHours = 0;
        let counted = 0;

        closed.forEach(inc => {
            const created = toDate(inc.created);
            const closedDate = toDate(inc.closed);
            if (!created || !closedDate) return;

            const pr = PRIORITIES.find(p => p.id === inc.priorityId);
            const sla = pr && pr.slaHours != null ? pr.slaHours : null;
            if (sla == null) return;

            const diffHours = (closedDate - created) / 36e5;
            if (!isFinite(diffHours) || diffHours < 0) return;

            counted++;
            totalHours += diffHours;
            if (diffHours <= sla) inTime++;
        });

        if (!counted) {
            clientKpiSlaRate.textContent = "—";
            clientKpiAvgResolution.textContent = "—";
        } else {
            const slaRate = Math.round((inTime / counted) * 100);
            const avgHours = totalHours / counted;
            clientKpiSlaRate.textContent = slaRate + " %";
            clientKpiAvgResolution.textContent = avgHours.toFixed(1) + " ч";
        }
    }

    // топ-типы
    const counts = {};
    incidents.forEach(i => {
        counts[i.typeId] = (counts[i.typeId] || 0) + 1;
    });

    const top = Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([typeId, cnt]) => {
            const t = INCIDENT_TYPES.find(x => x.id === typeId);
            const name = t ? t.name : typeId;
            return `${name} (${cnt})`;
        });

    clientKpiTopTypes.textContent = top.length ? top.join(", ") : "—";
}

function renderClientCharts(incidents) {
    renderClientChartByType(incidents);
    renderClientChartSla(incidents);
}

function renderClientChartByType(incidents) {
    const canvas = document.getElementById("clientChartByType");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    if (!incidents || !incidents.length) {
        clientChartTypeEmpty.style.display = "block";
        if (clientChartByType) clientChartByType.destroy();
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
        clientChartTypeEmpty.style.display = "block";
        if (clientChartByType) clientChartByType.destroy();
        return;
    }

    clientChartTypeEmpty.style.display = "none";
    if (clientChartByType) clientChartByType.destroy();

    clientChartByType = new Chart(ctx, {
        type: "pie",
        data: {
            labels,
            datasets: [{ data }]
        },
        options: {
            plugins: {
                legend: { labels: { color: "#e5e7eb" } }
            }
        }
    });
}

function renderClientChartSla(incidents) {
    const canvas = document.getElementById("clientChartSla");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const closed = incidents.filter(i => i.closed && i.created);
    if (!closed.length) {
        clientChartSlaEmpty.style.display = "block";
        if (clientChartSla) clientChartSla.destroy();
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
        clientChartSlaEmpty.style.display = "block";
        if (clientChartSla) clientChartSla.destroy();
        return;
    }

    clientChartSlaEmpty.style.display = "none";
    if (clientChartSla) clientChartSla.destroy();

    clientChartSla = new Chart(ctx, {
        type: "bar",
        data: {
            labels: ["В срок", "С нарушением"],
            datasets: [{
                data: [inTime, violated]
            }]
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

function downloadClientReportTxt() {
    if (!clientReportPreview) return;
    const text = clientReportPreview.textContent || "";

    // используем уже существующую escapeHtml из файла
    const safe = escapeHtml(text);

    const html =
        '<!DOCTYPE html>' +
        '<html>' +
        '<head>' +
        '<meta charset="UTF-8">' +
        '<title>Отчёт по клиенту</title>' +
        '</head>' +
        '<body style="font-family: Consolas, Menlo, monospace; font-size: 12pt;">' +
        '<pre style="white-space: pre-wrap;">' + safe + '</pre>' +
        '</body>' +
        '</html>';

    const blob = new Blob([html], {
        type: "application/msword" // Word поймёт это как doc
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "client_report.doc";   // настоящее .doc
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function downloadClientCsv() {
    // 1. Собираем данные
    const rows = [];
    rows.push([
        "ID инцидента",
        "Клиент",
        "Тип",
        "Приоритет",
        "Статус",
        "Дата создания",
        "Дата закрытия",
        "Канал",
        "Линия поддержки",
        "Краткое описание"
    ]);

    state.incidents.forEach(inc => {
        const client = state.clients.find(c => c.id === inc.clientId);
        const type   = INCIDENT_TYPES.find(t => t.id === inc.typeId);
        const pr     = PRIORITIES.find(p => p.id === inc.priorityId);
        const st     = STATUSES.find(s => s.id === inc.statusId);
        const ch     = CHANNELS.find(c => c.id === inc.channelId);
        const line   = SUPPORT_LINES.find(l => l.id === inc.supportLineId);

        rows.push([
            inc.id,
            client ? client.name : "",
            type ? type.name : "",
            pr ? pr.name : "",
            st ? st.name : "",
            formatDateTimeDisplay(inc.created) || "",
            inc.closed ? formatDateTimeDisplay(inc.closed) : "",
            ch ? ch.name : "",
            line ? line.name : "",
            (inc.summary || "").replace(/\r?\n/g, " ")
        ]);
    });

    // 2. Превращаем в CSV-строку (разделитель — `;` для русской Excel)
    const csv = rows
        .map(row => row.map(value => {
            const v = (value ?? "").toString().replace(/"/g, '""');
            return `"${v}"`;
        }).join(";"))
        .join("\r\n");

    // 3. ДОБАВЛЯЕМ BOM, чтобы Excel понял UTF-8
    const BOM = "\uFEFF";
    const blob = new Blob([BOM + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "incidents.csv";
    link.click();
}


function downloadClientReportDoc() {
    if (!clientReportPreview) return;
    const content = clientReportPreview.textContent || "";
    const blob = new Blob([content], { type: "application/msword" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "client_report.doc";
    link.click();
}
function openTemplateModal(key) {
    const title = document.getElementById("templateModalTitle");
    const body = document.getElementById("templateModalBody");

    const text = getTemplateText(key);

    if (!text) {
        title.textContent = "Ошибка";
        body.textContent = "Шаблон не найден.";
    } else {
        title.textContent = "Шаблон: " + key.toUpperCase();
        body.textContent = text;
    }

    openModal(document.getElementById("templateModal"));
}
function downloadTemplateDoc(key) {
    const text = getTemplateText(key);
    if (!text) {
        alert("Шаблон не найден.");
        return;
    }

    // Делаем простую HTML-обёртку, чтобы Word/Google Docs красиво открывали файл
    const safeText = escapeHtml(text);
    const html = `
<html>
<head><meta charset="UTF-8"></head>
<body><pre style="font-family:Calibri, Arial, sans-serif; font-size:11pt;">${safeText}</pre></body>
</html>`;

    const blob = new Blob([html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);

    const ctx = getTemplateContext();
    let baseName = "template_" + key;
    if (ctx.client) {
        const suffix = (ctx.client.inn || ctx.client.name || "")
            .toString()
            .replace(/\s+/g, "_")
            .replace(/[^\w\-]+/g, "");
        if (suffix) baseName += "_" + suffix;
    }

    const a = document.createElement("a");
    a.href = url;
    a.download = baseName + ".doc"; // Word-совместимый .doc, откроется и в Word, и в Google Docs
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, 0);
}
