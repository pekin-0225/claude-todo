'use strict';

const STORAGE_KEY = 'todos_v1';

let todos = load();
let filter = 'all';
let dragSrc = null;

// ── DOM refs ──────────────────────────────────────────────────────────────────
const form      = document.getElementById('todoForm');
const input     = document.getElementById('todoInput');
const list      = document.getElementById('todoList');
const footer    = document.getElementById('footer');
const remaining = document.getElementById('remaining');
const clearBtn  = document.getElementById('clearBtn');
const today     = document.getElementById('today');
const filters   = document.querySelectorAll('.filter-btn');

// ── Init ──────────────────────────────────────────────────────────────────────
today.textContent = new Date().toLocaleDateString('ko-KR', {
  year: 'numeric', month: 'long', day: 'numeric', weekday: 'long',
});

render();

// ── Events ───────────────────────────────────────────────────────────────────
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  todos.unshift({ id: uid(), text, done: false, createdAt: Date.now() });
  input.value = '';
  save();
  render();
});

filters.forEach((btn) => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    filters.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    render();
  });
});

clearBtn.addEventListener('click', () => {
  todos = todos.filter((t) => !t.done);
  save();
  render();
});

// ── Render ────────────────────────────────────────────────────────────────────
function render() {
  const visible = todos.filter((t) => {
    if (filter === 'active')    return !t.done;
    if (filter === 'completed') return t.done;
    return true;
  });

  list.innerHTML = '';
  visible.forEach((todo) => list.appendChild(createItem(todo)));

  const activeCount = todos.filter((t) => !t.done).length;
  remaining.textContent = `${activeCount}개 남음`;
  footer.style.display = todos.length ? 'flex' : 'none';
}

function createItem(todo) {
  const li = document.createElement('li');
  li.className = 'todo-item' + (todo.done ? ' done' : '');
  li.dataset.id = todo.id;
  li.draggable = true;

  // Checkbox
  const check = document.createElement('button');
  check.className = 'check-btn';
  check.setAttribute('aria-label', todo.done ? '완료 취소' : '완료');
  check.textContent = '✓';
  check.addEventListener('click', () => toggle(todo.id));

  // Text (contenteditable)
  const span = document.createElement('span');
  span.className = 'todo-text';
  span.contentEditable = 'true';
  span.setAttribute('spellcheck', 'false');
  span.textContent = todo.text;
  span.addEventListener('blur', () => {
    const newText = span.textContent.trim();
    if (!newText) {
      remove(todo.id);
    } else {
      update(todo.id, newText);
    }
  });
  span.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); span.blur(); }
    if (e.key === 'Escape') { span.textContent = todo.text; span.blur(); }
  });

  // Delete
  const del = document.createElement('button');
  del.className = 'delete-btn';
  del.setAttribute('aria-label', '삭제');
  del.textContent = '×';
  del.addEventListener('click', () => remove(todo.id));

  li.append(check, span, del);

  // Drag & drop
  li.addEventListener('dragstart', () => { dragSrc = todo.id; li.classList.add('dragging'); });
  li.addEventListener('dragend',   () => li.classList.remove('dragging'));
  li.addEventListener('dragover',  (e) => { e.preventDefault(); li.classList.add('drag-over'); });
  li.addEventListener('dragleave', () => li.classList.remove('drag-over'));
  li.addEventListener('drop', (e) => {
    e.preventDefault();
    li.classList.remove('drag-over');
    if (dragSrc && dragSrc !== todo.id) {
      const from = todos.findIndex((t) => t.id === dragSrc);
      const to   = todos.findIndex((t) => t.id === todo.id);
      todos.splice(to, 0, todos.splice(from, 1)[0]);
      save();
      render();
    }
  });

  return li;
}

// ── CRUD ──────────────────────────────────────────────────────────────────────
function toggle(id) {
  todos = todos.map((t) => t.id === id ? { ...t, done: !t.done } : t);
  save();
  render();
}

function remove(id) {
  todos = todos.filter((t) => t.id !== id);
  save();
  render();
}

function update(id, text) {
  todos = todos.map((t) => t.id === id ? { ...t, text } : t);
  save();
}

// ── Persistence ───────────────────────────────────────────────────────────────
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); }
function load() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

// ── Util ──────────────────────────────────────────────────────────────────────
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
