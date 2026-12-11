// ===== STATE =====
const STORAGE_KEY = "oibsip-todo-tasks";
let tasks = loadTasks();     // each task: { id, text, done, createdAt, completedAt }
let editingId = null;        // id of the task being edited, or null

// ===== ELEMENTS =====
const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const errorEl = document.getElementById("form-error");
const pendingList = document.getElementById("pending-list");
const doneList = document.getElementById("done-list");
const pendingCount = document.getElementById("pending-count");
const doneCount = document.getElementById("done-count");
const pendingEmpty = document.getElementById("pending-empty");
const doneEmpty = document.getElementById("done-empty");

// ===== STORAGE (wrapped in try/catch in case storage is blocked) =====
function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (e) {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (e) {
    // storage unavailable: the app still works, it just won't persist
  }
}

// ===== HELPERS =====
function formatTime(timestamp) {
  return new Date(timestamp).toLocaleString([], {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
  });
}

function makeButton(label, action, extraClass) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = label;
  btn.dataset.action = action;
  if (extraClass) btn.className = extraClass;
  return btn;
}

// ===== BUILD ONE TASK CARD =====
function createItem(task) {
  const li = document.createElement("li");
  li.className = "task";
  li.dataset.id = task.id;

  const actions = document.createElement("div");
  actions.className = "actions";

  if (task.id === editingId) {
    const editBox = document.createElement("input");
    editBox.type = "text";
    editBox.className = "edit-input";
    editBox.value = task.text;
    editBox.maxLength = 120;
    editBox.setAttribute("aria-label", "Edit task text");
    li.appendChild(editBox);
    actions.append(makeButton("Save", "save"), makeButton("Cancel", "cancel"));
  } else {
    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;   // textContent keeps user input safe

    const time = document.createElement("small");
    time.className = "time";
    time.textContent = task.done
      ? "Completed " + formatTime(task.completedAt)
      : "Added " + formatTime(task.createdAt);

    li.append(text, time);
    actions.append(
      makeButton(task.done ? "Undo" : "Mark Complete", "toggle", "toggle"),
      makeButton("Edit", "edit"),
      makeButton("Delete", "delete", "delete")
    );
  }

  li.appendChild(actions);
  return li;
}

// ===== DRAW EVERYTHING =====
function render() {
  pendingList.innerHTML = "";
  doneList.innerHTML = "";

  const pending = tasks.filter(t => !t.done).sort((a, b) => b.createdAt - a.createdAt);
  const done = tasks.filter(t => t.done).sort((a, b) => b.completedAt - a.completedAt);

  pending.forEach(t => pendingList.appendChild(createItem(t)));
  done.forEach(t => doneList.appendChild(createItem(t)));

  pendingCount.textContent = pending.length + " pending";
  doneCount.textContent = done.length + " completed";
  pendingEmpty.hidden = pending.length > 0;
  doneEmpty.hidden = done.length > 0;

  if (editingId !== null) {
    const box = document.querySelector(".edit-input");
    if (box) { box.focus(); box.select(); }
  }
}

// ===== ADD A TASK =====
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();

  if (text === "") {
    errorEl.textContent = "Please type a task before adding it.";
    errorEl.hidden = false;
    return;
  }

  errorEl.hidden = true;
  tasks.push({
    id: Date.now() + Math.random(),
    text: text,
    done: false,
    createdAt: Date.now(),
    completedAt: null
  });

  input.value = "";
  saveTasks();
  render();
});

// ===== COMPLETE / EDIT / SAVE / CANCEL / DELETE =====
function handleListClick(event) {
  const btn = event.target.closest("button");
  if (!btn) return;

  const li = btn.closest(".task");
  const task = tasks.find(t => String(t.id) === li.dataset.id);
  if (!task) return;

  switch (btn.dataset.action) {
    case "toggle":
      task.done = !task.done;
      task.completedAt = task.done ? Date.now() : null;
      break;
    case "edit":
      editingId = task.id;
      break;
    case "save":
      saveEdit(task, li);
      return;
    case "cancel":
      editingId = null;
      break;
    case "delete":
      tasks = tasks.filter(t => t !== task);
      if (editingId === task.id) editingId = null;
      break;
  }

  saveTasks();
  render();
}

function saveEdit(task, li) {
  const newText = li.querySelector(".edit-input").value.trim();
  if (newText === "") return;   // keep editing until there is some text
  task.text = newText;
  editingId = null;
  saveTasks();
  render();
}

pendingList.addEventListener("click", handleListClick);
doneList.addEventListener("click", handleListClick);

// Enter saves, Escape cancels while editing
function handleEditKeys(event) {
  if (!event.target.classList.contains("edit-input")) return;
  const li = event.target.closest(".task");
  const task = tasks.find(t => String(t.id) === li.dataset.id);
  if (event.key === "Enter" && task) saveEdit(task, li);
  if (event.key === "Escape") { editingId = null; render(); }
}
pendingList.addEventListener("keydown", handleEditKeys);
doneList.addEventListener("keydown", handleEditKeys);

// ===== START =====
render();