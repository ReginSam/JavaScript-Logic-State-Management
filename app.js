const TODO_STORAGE_KEY = 'todo-app-tasks';
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const todoList = document.getElementById('todo-list');
const filterButtons = document.querySelectorAll('.filter-button');
const clearCompletedButton = document.getElementById('clear-completed');
const taskCount = document.getElementById('task-count');

let tasks = [];
let activeFilter = 'all';
let editingTaskId = null;

function loadTasks() {
  const stored = window.localStorage.getItem(TODO_STORAGE_KEY);
  tasks = stored ? JSON.parse(stored) : [];
}

function saveTasks() {
  window.localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(tasks));
}

function getVisibleTasks() {
  if (activeFilter === 'active') return tasks.filter((task) => !task.completed);
  if (activeFilter === 'completed') return tasks.filter((task) => task.completed);
  return [...tasks];
}

function updateTaskCount() {
  const remaining = tasks.filter((task) => !task.completed).length;
  taskCount.textContent = `${remaining} active ${remaining === 1 ? 'task' : 'tasks'}`;
}

function createTaskItem(task) {
  const li = document.createElement('li');
  li.className = `todo-item${task.completed ? ' completed' : ''}`;
  li.dataset.id = task.id;

  const label = document.createElement('label');
  label.innerHTML = `
    <input type="checkbox" ${task.completed ? 'checked' : ''} aria-label="Toggle task completion" />
    <span class="todo-title${task.completed ? ' completed' : ''}">${escapeHtml(task.title)}</span>
  `;

  const actions = document.createElement('div');
  actions.className = 'todo-actions';

  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.className = 'action-button';
  editButton.textContent = 'Edit';
  editButton.dataset.action = 'edit';

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'action-button';
  deleteButton.textContent = 'Delete';
  deleteButton.dataset.action = 'delete';

  actions.append(editButton, deleteButton);
  li.append(label, actions);

  return li;
}

function renderTasks() {
  const visibleTasks = getVisibleTasks();
  todoList.innerHTML = '';

  if (visibleTasks.length === 0) {
    const emptyMessage = document.createElement('p');
    emptyMessage.textContent = 'No tasks here. Add a new item to get started.';
    emptyMessage.style.color = '#64748b';
    emptyMessage.style.padding = '1rem 0';
    todoList.append(emptyMessage);
  } else {
    visibleTasks.forEach((task) => todoList.append(createTaskItem(task)));
  }

  updateTaskCount();
}

function addTask(title) {
  const newTask = {
    id: crypto.randomUUID(),
    title: title.trim(),
    completed: false,
    createdAt: Date.now(),
  };

  tasks.unshift(newTask);
  saveTasks();
  renderTasks();
}

function updateTask(id, updates) {
  tasks = tasks.map((task) => (task.id === id ? { ...task, ...updates } : task));
  saveTasks();
  renderTasks();
}

function removeTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  renderTasks();
}

function clearCompleted() {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks();
}

function setFilter(filter) {
  activeFilter = filter;
  filterButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.filter === filter);
  });
  renderTasks();
}

function startEditTask(id) {
  if (editingTaskId) return;
  editingTaskId = id;
  const item = document.querySelector(`li[data-id="${id}"]`);
  if (!item) return;

  const titleElement = item.querySelector('.todo-title');
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'todo-edit';
  input.value = titleElement.textContent;
  input.setAttribute('aria-label', 'Edit task');

  const label = item.querySelector('label');
  label.replaceChild(input, titleElement);
  input.focus();
  input.select();

  const saveEdit = () => {
    const trimmed = input.value.trim();
    if (trimmed.length === 0) {
      removeTask(id);
    } else {
      updateTask(id, { title: trimmed });
    }
    editingTaskId = null;
  };

  const cancelEdit = () => {
    editingTaskId = null;
    renderTasks();
  };

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') saveEdit();
    if (event.key === 'Escape') cancelEdit();
  });
  input.addEventListener('blur', saveEdit, { once: true });
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

todoForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = todoInput.value.trim();
  if (value) {
    addTask(value);
    todoForm.reset();
    todoInput.focus();
  }
});

todoList.addEventListener('click', (event) => {
  const item = event.target.closest('.todo-item');
  if (!item) return;
  const id = item.dataset.id;

  if (event.target.matches('[type="checkbox"]')) {
    updateTask(id, { completed: event.target.checked });
    return;
  }

  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;

  if (actionButton.dataset.action === 'edit') {
    startEditTask(id);
  }

  if (actionButton.dataset.action === 'delete') {
    removeTask(id);
  }
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => setFilter(button.dataset.filter));
});

clearCompletedButton.addEventListener('click', () => {
  clearCompleted();
});

window.addEventListener('DOMContentLoaded', () => {
  loadTasks();
  renderTasks();
});
