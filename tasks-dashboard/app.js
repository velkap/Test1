(function () {
  "use strict";

  const STORAGE_KEY = "tasksReminders.items.v1";
  const RECURRING_STEP = { daily: 1, weekly: 7 };

  const els = {
    form: document.getElementById("addForm"),
    title: document.getElementById("titleInput"),
    date: document.getElementById("dateInput"),
    time: document.getElementById("timeInput"),
    type: document.getElementById("typeInput"),
    priority: document.getElementById("priorityInput"),
    recurring: document.getElementById("recurringInput"),
    tags: document.getElementById("tagsInput"),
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
    searchInput: document.getElementById("searchInput"),
    tagFilterSelect: document.getElementById("tagFilterSelect"),
    notifyBtn: document.getElementById("notifyBtn"),
  };

  let items = loadItems();
  let activeFilter = "all";
  let searchQuery = "";
  let tagFilter = "";
  let editingId = null;

  function loadItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return parsed.map(normalizeItem);
    } catch (e) {
      return [];
    }
  }

  function normalizeItem(item) {
    return Object.assign(
      { tags: [], recurring: "none", notified: false },
      item
    );
  }

  function parseTags(raw) {
    return (raw || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }

  function getAllTags() {
    const set = new Set();
    for (const item of items) {
      for (const tag of item.tags) set.add(tag);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }

  function addInterval(dateStr, recurring) {
    const d = new Date(`${dateStr}T00:00:00`);
    if (recurring === "monthly") {
      d.setMonth(d.getMonth() + 1);
    } else {
      d.setDate(d.getDate() + (RECURRING_STEP[recurring] || 0));
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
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

  function renderTagOptions() {
    const tags = getAllTags();
    const current = els.tagFilterSelect.value;
    els.tagFilterSelect.innerHTML = '<option value="">All tags</option>';
    for (const tag of tags) {
      const opt = document.createElement("option");
      opt.value = tag;
      opt.textContent = tag;
      els.tagFilterSelect.appendChild(opt);
    }
    if (tags.includes(current)) els.tagFilterSelect.value = current;
    else tagFilter = els.tagFilterSelect.value = "";
  }

  function matchesSearch(item) {
    if (!searchQuery) return true;
    const haystack = (item.title + " " + item.tags.join(" ")).toLowerCase();
    return haystack.includes(searchQuery);
  }

  function render() {
    renderTagOptions();
    const stats = computeStats();
    els.statTotal.textContent = stats.total;
    els.statOverdue.textContent = stats.overdue;
    els.statToday.textContent = stats.today;
    els.statUpcoming.textContent = stats.upcoming;
    els.statDone.textContent = stats.done;

    const filtered = items
      .filter((item) => {
        if (activeFilter !== "all" && dueStatus(item) !== activeFilter) return false;
        if (tagFilter && !item.tags.includes(tagFilter)) return false;
        return matchesSearch(item);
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
    if (editingId === item.id) return renderEditForm(item);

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

    if (item.recurring && item.recurring !== "none") {
      const recurBadge = document.createElement("span");
      recurBadge.className = "badge";
      recurBadge.textContent = "↻ " + item.recurring[0].toUpperCase() + item.recurring.slice(1);
      meta.appendChild(recurBadge);
    }

    for (const tag of item.tags) {
      const tagBadge = document.createElement("span");
      tagBadge.className = "badge tag-badge";
      tagBadge.textContent = "#" + tag;
      meta.appendChild(tagBadge);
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

    const editBtn = document.createElement("button");
    editBtn.className = "edit-btn";
    editBtn.setAttribute("aria-label", "Edit");
    editBtn.textContent = "✎";
    editBtn.addEventListener("click", () => {
      editingId = item.id;
      render();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.setAttribute("aria-label", "Delete");
    deleteBtn.textContent = "×";
    deleteBtn.addEventListener("click", () => deleteItem(item.id));

    li.appendChild(checkbox);
    li.appendChild(body);
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);
    return li;
  }

  function renderEditForm(item) {
    const li = document.createElement("li");
    li.className = "item editing";
    li.dataset.id = item.id;

    const form = document.createElement("form");
    form.className = "edit-form";

    const title = document.createElement("input");
    title.type = "text";
    title.className = "edit-title";
    title.value = item.title;
    title.required = true;
    title.maxLength = 200;

    const date = document.createElement("input");
    date.type = "date";
    date.value = item.date || "";

    const time = document.createElement("input");
    time.type = "time";
    time.value = item.time || "";

    const type = document.createElement("select");
    for (const [value, label] of [["task", "Task"], ["reminder", "Reminder"]]) {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = label;
      opt.selected = item.type === value;
      type.appendChild(opt);
    }

    const priority = document.createElement("select");
    for (const [value, label] of [["low", "Low"], ["medium", "Medium"], ["high", "High"]]) {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = label;
      opt.selected = item.priority === value;
      priority.appendChild(opt);
    }

    const recurring = document.createElement("select");
    for (const [value, label] of [
      ["none", "Doesn't repeat"],
      ["daily", "Repeats daily"],
      ["weekly", "Repeats weekly"],
      ["monthly", "Repeats monthly"],
    ]) {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = label;
      opt.selected = (item.recurring || "none") === value;
      recurring.appendChild(opt);
    }

    const tags = document.createElement("input");
    tags.type = "text";
    tags.className = "edit-tags";
    tags.placeholder = "tags, comma separated";
    tags.value = item.tags.join(", ");

    const saveBtn = document.createElement("button");
    saveBtn.type = "submit";
    saveBtn.textContent = "Save";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "ghost-btn";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", () => {
      editingId = null;
      render();
    });

    form.append(title, date, time, type, priority, recurring, tags, saveBtn, cancelBtn);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      saveEdit(item.id, {
        title: title.value.trim(),
        date: date.value || null,
        time: time.value || null,
        type: type.value,
        priority: priority.value,
        recurring: recurring.value,
        tags: parseTags(tags.value),
      });
    });

    li.appendChild(form);
    return li;
  }

  function saveEdit(id, changes) {
    const item = items.find((i) => i.id === id);
    if (!item || !changes.title) return;
    Object.assign(item, changes);
    editingId = null;
    saveItems();
    render();
  }

  function toggleDone(id) {
    const item = items.find((i) => i.id === id);
    if (!item) return;
    item.done = !item.done;

    if (item.done && item.recurring && item.recurring !== "none" && item.date) {
      items.push({
        id: uid(),
        title: item.title,
        date: addInterval(item.date, item.recurring),
        time: item.time,
        type: item.type,
        priority: item.priority,
        tags: item.tags.slice(),
        recurring: item.recurring,
        done: false,
        notified: false,
        createdAt: Date.now(),
      });
    }

    saveItems();
    render();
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
      tags: parseTags(els.tags.value),
      recurring: els.recurring.value,
      done: false,
      notified: false,
      createdAt: Date.now(),
    });

    saveItems();
    els.form.reset();
    els.priority.value = "medium";
    els.recurring.value = "none";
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

  function setupNotifications() {
    if (!("Notification" in window)) return;

    const updateBtn = () => {
      els.notifyBtn.hidden = Notification.permission === "granted";
    };
    updateBtn();

    els.notifyBtn.addEventListener("click", () => {
      Notification.requestPermission().then(() => {
        updateBtn();
        checkDueReminders();
      });
    });

    checkDueReminders();
    setInterval(checkDueReminders, 30000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) checkDueReminders();
    });
  }

  function checkDueReminders() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const now = Date.now();
    let changed = false;

    for (const item of items) {
      if (item.done || item.notified) continue;
      const due = getDueTimestamp(item);
      if (due === null || due > now) continue;

      new Notification(item.type === "reminder" ? "Reminder" : "Task due", {
        body: item.title,
        tag: item.id,
      });
      item.notified = true;
      changed = true;
    }

    if (changed) saveItems();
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
  els.searchInput.addEventListener("input", () => {
    searchQuery = els.searchInput.value.trim().toLowerCase();
    render();
  });
  els.tagFilterSelect.addEventListener("change", () => {
    tagFilter = els.tagFilterSelect.value;
    render();
  });

  render();
  setupNotifications();
})();
