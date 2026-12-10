(function () {
  "use strict";

  const STORAGE_KEY = "tasksReminders.items.v1";

  const els = {
    form: document.getElementById("addForm"),
    title: document.getElementById("titleInput"),
    date: document.getElementById("dateInput"),
    time: document.getElementById("timeInput"),
    type: document.getElementById("typeInput"),
    priority: document.getElementById("priorityInput"),
    list: document.getElementById("itemList"),
    empty: document.getElementById("emptyState"),
    filterTabs: document.getElementById("filterTabs"),
    clearDoneBtn: document.getElementById("clearDoneBtn"),
    statTotal: document.getElementById("statTotal"),
    statOverdue: document.getElementById("statOverdue"),
    statToday: document.getElementById("statToday"),
    statUpcoming: document.getElementById("statUpcoming"),
    statDone: document.getElementById("statDone"),
    summaryGrid: document.getElementById("summaryGrid"),
  };

  let items = loadItems();
  let activeFilter = "all";

  function loadItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveItems() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      /* storage unavailable; state stays in-memory for this session */
    }
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function getDueTimestamp(item) {
    if (!item.date) return null;
    return new Date(`${item.date}T${item.time || "23:59"}`).getTime();
  }

  function dueStatus(item) {
    if (item.done) return "done";
    if (!item.date) return "upcoming";

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const dueDate = new Date(`${item.date}T00:00:00`);
    if (dueDate.getTime() < startOfToday.getTime()) return "overdue";
    if (dueDate.getTime() <= endOfToday.getTime()) return "today";
    return "upcoming";
  }

  function formatDue(item) {
    if (!item.date) return "No due date";
    const dateObj = new Date(`${item.date}T${item.time || "00:00"}`);
    const dateStr = dateObj.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    if (item.time) {
      const timeStr = dateObj.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
      return `${dateStr}, ${timeStr}`;
    }
    return dateStr;
  }

  function computeStats() {
    const stats = { total: items.length, overdue: 0, today: 0, upcoming: 0, done: 0 };
    for (const item of items) {
      const status = dueStatus(item);
      if (status === "done") stats.done++;
      else if (status === "overdue") stats.overdue++;
      else if (status === "today") stats.today++;
      else stats.upcoming++;
    }
    return stats;
  }

  function render() {
    const stats = computeStats();
    els.statTotal.textContent = stats.total;
    els.statOverdue.textContent = stats.overdue;
    els.statToday.textContent = stats.today;
    els.statUpcoming.textContent = stats.upcoming;
    els.statDone.textContent = stats.done;

    const filtered = items
      .filter((item) => {
        if (activeFilter === "all") return true;
        return dueStatus(item) === activeFilter;
      })
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        const tsA = getDueTimestamp(a);
        const tsB = getDueTimestamp(b);
        if (tsA === null && tsB === null) return 0;
        if (tsA === null) return 1;
        if (tsB === null) return -1;
        return tsA - tsB;
      });

    els.list.innerHTML = "";
    els.empty.hidden = filtered.length !== 0;

    for (const item of filtered) {
      els.list.appendChild(renderItem(item));
    }
  }

  function renderItem(item) {
    const status = dueStatus(item);
    const li = document.createElement("li");
    li.className = "item" + (item.done ? " done" : "");
    li.dataset.id = item.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "item-checkbox";
    checkbox.checked = item.done;
    checkbox.addEventListener("change", () => toggleDone(item.id));

    const body = document.createElement("div");
    body.className = "item-body";

    const title = document.createElement("div");
    title.className = "item-title";
    title.textContent = item.title;

    const meta = document.createElement("div");
    meta.className = "item-meta";

    const typeBadge = document.createElement("span");
    typeBadge.className = `badge type-${item.type}`;
    typeBadge.textContent = item.type === "reminder" ? "Reminder" : "Task";
    meta.appendChild(typeBadge);

    const priorityBadge = document.createElement("span");
    priorityBadge.className = `badge priority-${item.priority}`;
    priorityBadge.textContent = item.priority[0].toUpperCase() + item.priority.slice(1);
    meta.appendChild(priorityBadge);

    if (!item.done && (status === "overdue" || status === "today")) {
      const dueBadge = document.createElement("span");
      dueBadge.className = `badge due-${status}`;
      dueBadge.textContent = status === "overdue" ? "Overdue" : "Due today";
      meta.appendChild(dueBadge);
    }

    const dueText = document.createElement("span");
    dueText.className = "badge";
    dueText.style.background = "transparent";
    dueText.style.color = "var(--text-muted)";
    dueText.style.padding = "2px 0";
    dueText.textContent = formatDue(item);
    meta.appendChild(dueText);

    body.appendChild(title);
    body.appendChild(meta);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.setAttribute("aria-label", "Delete");
    deleteBtn.textContent = "×";
    deleteBtn.addEventListener("click", () => deleteItem(item.id));

    li.appendChild(checkbox);
    li.appendChild(body);
    li.appendChild(deleteBtn);
    return li;
  }

  function toggleDone(id) {
    const item = items.find((i) => i.id === id);
    if (item) {
      item.done = !item.done;
      saveItems();
      render();
    }
  }

  function deleteItem(id) {
    items = items.filter((i) => i.id !== id);
    saveItems();
    render();
  }

  function addItem(e) {
    e.preventDefault();
    const title = els.title.value.trim();
    if (!title) return;

    items.push({
      id: uid(),
      title,
      date: els.date.value || null,
      time: els.time.value || null,
      type: els.type.value,
      priority: els.priority.value,
      done: false,
      createdAt: Date.now(),
    });

    saveItems();
    els.form.reset();
    els.priority.value = "medium";
    els.title.focus();
    render();
  }

  function setFilter(filter) {
    activeFilter = filter;
    for (const btn of els.filterTabs.querySelectorAll(".filter-btn")) {
      btn.classList.toggle("active", btn.dataset.filter === filter);
    }
    render();
  }

  function clearDone() {
    items = items.filter((i) => !i.done);
    saveItems();
    render();
  }

  els.form.addEventListener("submit", addItem);
  els.clearDoneBtn.addEventListener("click", clearDone);
  els.filterTabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (btn) setFilter(btn.dataset.filter);
  });
  els.summaryGrid.addEventListener("click", (e) => {
    const card = e.target.closest(".stat-card");
    if (card) setFilter(card.dataset.filter);
  });

  render();
})();
