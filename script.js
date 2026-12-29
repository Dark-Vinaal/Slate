const STORAGE_KEY = "todo.tasks";

const composer = document.querySelector("#composer");
const input = document.querySelector("#task-input");
const list = document.querySelector("#list");
const empty = document.querySelector("#empty");
const countEl = document.querySelector("#count");
const clearBtn = document.querySelector("#clear-completed");
const filterButtons = document.querySelectorAll(".filter");
const deleteAllBtn = document.querySelector("#delete-all");
const confirmModal = document.querySelector("#confirm-modal");
const modalCancel = document.querySelector("#modal-cancel");
const modalConfirm = document.querySelector("#modal-confirm");
const submitBtn = composer.querySelector(".composer-submit");

const composerSend = window.initFoldSend?.(submitBtn, {
  label: "Add",
  pendingLabel: "Adding",
  successLabel: "Added",
});

const animatedList = window.initAnimatedList?.(list, {
  animation: "pop",
  stagger: 0.045,
  fadeSize: 44,
  showGradients: true,
  selectOnHover: true,
  enableArrowNavigation: true,
  onShred(id) {
    deleteTask(id);
  },
  onReorder(ids) {
    const byId = new Map(tasks.map((t) => [t.id, t]));
    const reordered = ids.map((id) => byId.get(id)).filter(Boolean);
    const rest = tasks.filter((t) => !ids.includes(t.id));
    tasks = [...reordered, ...rest];
    persist();
    render();
  },
});

const expandingWindow = window.initExpandingWindow?.({
  onSave(id, note) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    task.note = note;
    persist();
    render();
  },
  onDelete(id) {
    deleteTask(id);
  },
});

let tasks = loadTasks();
let filter = "all";

function handleAddSubmit() {
  if (!input.value.trim()) {
    input.value = "";
    return;
  }
  addTask(input.value);
  composerSend?.trigger();
}

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  handleAddSubmit();
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    handleAddSubmit();
  }
});

list.addEventListener("click", (event) => {
  const expandBtn = event.target.closest("[data-action='expand']");
  const dragBtn = event.target.closest("[data-action='drag']");
  const row = event.target.closest("[data-id]");
  if (!row || dragBtn) return;

  if (expandBtn) {
    event.stopPropagation();
    const task = tasks.find((item) => item.id === row.dataset.id);
    expandingWindow?.open(task);
    return;
  }

  toggleTask(row.dataset.id);
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    filterButtons.forEach((other) => {
      const active = other === button;
      other.classList.toggle("is-active", active);
      other.setAttribute("aria-selected", String(active));
    });
    render();
  });
});

clearBtn.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  persist();
  render();
});

function closeConfirmModal() {
  confirmModal.hidden = true;
}

deleteAllBtn.addEventListener("click", () => {
  confirmModal.hidden = false;
  modalCancel.focus();
});

modalCancel.addEventListener("click", closeConfirmModal);

confirmModal.addEventListener("click", (event) => {
  if (event.target === confirmModal) closeConfirmModal();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !confirmModal.hidden) closeConfirmModal();
});

modalConfirm.addEventListener("click", async () => {
  tasks = [];
  localStorage.removeItem(STORAGE_KEY);
  localStorage.clear();
  sessionStorage.clear();

  if ("caches" in window) {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    } catch {}
  }

  closeConfirmModal();
  render();
});

function addTask(raw) {
  const text = raw.trim();
  if (!text) {
    input.value = "";
    return;
  }

  tasks.unshift({
    id: crypto.randomUUID(),
    text,
    completed: false,
    createdAt: Date.now(),
  });

  input.value = "";
  persist();
  render();
  input.focus();
}

function toggleTask(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;
  task.completed = !task.completed;
  persist();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  persist();
  render();
}

function visibleTasks() {
  if (filter === "active") return tasks.filter((task) => !task.completed);
  if (filter === "completed") return tasks.filter((task) => task.completed);
  return tasks;
}

function render() {
  const visible = visibleTasks();
  const remaining = tasks.filter((task) => !task.completed).length;
  const completed = tasks.length - remaining;

  countEl.textContent = `${remaining} left`;
  clearBtn.hidden = completed === 0;
  deleteAllBtn.hidden = tasks.length === 0;

  list.replaceChildren();

  if (visible.length === 0) {
    empty.hidden = false;
    empty.textContent = emptyMessage();
    animatedList?.refresh();
    return;
  }

  empty.hidden = true;

  const fragment = document.createDocumentFragment();
  for (const task of visible) {
    fragment.append(createRow(task));
  }
  list.append(fragment);

  animatedList?.refresh();
}

function createRow(task) {
  const row = document.createElement("li");
  row.className = "row" + (task.completed ? " is-done" : "");
  row.dataset.id = task.id;

  const check = document.createElement("button");
  check.type = "button";
  check.className = "check";
  check.setAttribute(
    "aria-label",
    task.completed ? "Mark active" : "Mark complete",
  );
  check.setAttribute("aria-pressed", String(task.completed));

  const body = document.createElement("span");
  const text = document.createElement("span");
  text.className = "text";
  text.textContent = task.text;

  const meta = document.createElement("span");
  meta.className = "meta";
  meta.textContent = formatTime(task.createdAt);

  if (task.note) {
    const dot = document.createElement("span");
    dot.className = "row-note-dot";
    dot.textContent = "· note";
    meta.append(dot);
  }

  body.append(text, meta);

  const actions = document.createElement("span");
  actions.className = "row-actions";

  const expand = document.createElement("button");
  expand.className = "expand";
  expand.type = "button";
  expand.dataset.action = "expand";
  expand.setAttribute("aria-label", `Open notes for “${task.text}”`);
  expand.textContent = "⤢";

  const handle = document.createElement("button");
  handle.className = "drag-handle";
  handle.type = "button";
  handle.dataset.action = "drag";
  handle.setAttribute("aria-label", `Drag “${task.text}” to reorder or shred`);
  handle.textContent = "⠿";

  actions.append(expand, handle);
  row.append(check, body, actions);
  return row;
}

function emptyMessage() {
  if (filter === "active") return "No active tasks.";
  if (filter === "completed") return "Nothing completed yet.";
  return "Nothing here yet.";
}

function formatTime(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (task) =>
        task &&
        typeof task.id === "string" &&
        typeof task.text === "string" &&
        typeof task.completed === "boolean",
    );
  } catch {
    return [];
  }
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

render();
