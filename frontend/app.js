// Change this if your backend runs somewhere other than localhost:5000
const API_BASE = 'http://localhost:5000/api';

const state = {
  token: localStorage.getItem('token') || null,
  currentUser: JSON.parse(localStorage.getItem('currentUser') || 'null'),
  usersCache: [],
};

const $ = (id) => document.getElementById(id);

function showToast(message, isError) {
  const toast = $('toast');
  toast.textContent = message;
  toast.className = 'toast show' + (isError ? ' error' : '');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { toast.className = 'toast'; }, 2500);
}

async function api(path, options = {}) {
  const headers = options.headers || {};
  if (state.token) headers['Authorization'] = 'Bearer ' + state.token;
  if (options.body) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(API_BASE + path, { ...options, headers });
  } catch (e) {
    throw new Error('Could not reach the API at ' + API_BASE + '. Is the server running?');
  }

  let data = null;
  try { data = await res.json(); } catch (e) {}

  if (!res.ok) {
    throw new Error((data && data.message) || 'Request failed (' + res.status + ')');
  }
  return data;
}

// ===== AUTH =====

function saveSession(token, user) {
  state.token = token;
  state.currentUser = user;
  localStorage.setItem('token', token);
  localStorage.setItem('currentUser', JSON.stringify(user));
}

async function login(email, password) {
  const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  saveSession(data.token, data.user);
}

async function register(name, email, password) {
  const data = await api('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
  saveSession(data.token, data.user);
}

function logout() {
  state.token = null;
  state.currentUser = null;
  localStorage.removeItem('token');
  localStorage.removeItem('currentUser');
  $('appShell').classList.add('hidden');
  $('authScreen').classList.remove('hidden');
  $('loginForm').reset();
}

function enterApp() {
  $('authScreen').classList.add('hidden');
  $('appShell').classList.remove('hidden');
  $('userInfo').textContent = state.currentUser.name;
  loadUsers();
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : str;
  return div.innerHTML;
}

// ===== USERS LIST =====

async function loadUsers() {
  try {
    const res = await api('/users');
    state.usersCache = res.data;
    renderUsersTable(res.data);
  } catch (err) {
    showToast(err.message, true);
  }
}

function renderUsersTable(users) {
  const tbody = $('usersTableBody');
  const emptyState = $('usersEmptyState');

  if (!users.length) {
    tbody.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  tbody.innerHTML = users.map(function (u) {
    return '<tr>' +
      '<td>' + escapeHtml(u.name) + '</td>' +
      '<td>' + escapeHtml(u.email) + '</td>' +
      '<td>' + new Date(u.createdAt).toLocaleDateString() + '</td>' +
      '<td>' +
        '<button class="action-btn" data-action="edit" data-id="' + u._id + '">Edit</button>' +
        '<button class="action-btn" data-action="delete" data-id="' + u._id + '">Delete</button>' +
      '</td>' +
    '</tr>';
  }).join('');

  tbody.querySelectorAll('[data-action]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      handleRowAction(btn.dataset.action, btn.dataset.id);
    });
  });
}

function handleRowAction(action, id) {
  const user = state.usersCache.find(function (u) { return u._id === id; });
  if (action === 'edit') openUserModal(user);
  if (action === 'delete') deleteUser(id, user ? user.name : '');
}

// ===== ADD / EDIT MODAL =====

function openUserModal(user) {
  const isEdit = !!user;

  $('modalTitle').textContent = isEdit ? 'Edit User' : 'Add User';
  $('formUserId').value = isEdit ? user._id : '';
  $('formName').value = isEdit ? user.name : '';
  $('formEmail').value = isEdit ? user.email : '';
  $('formPassword').value = '';
  $('passwordHint').textContent = isEdit ? 'Leave blank to keep current password' : 'Required for new users';
  $('formPassword').required = !isEdit;
  $('formError').textContent = '';
  $('userModalOverlay').classList.remove('hidden');
}

function closeUserModal() {
  $('userModalOverlay').classList.add('hidden');
  $('userForm').reset();
}

async function submitUserForm(e) {
  e.preventDefault();
  const id = $('formUserId').value;
  const isEdit = !!id;

  const body = {
    name: $('formName').value.trim(),
    email: $('formEmail').value.trim(),
  };
  if ($('formPassword').value) body.password = $('formPassword').value;

  try {
    if (isEdit) {
      await api('/users/' + id, { method: 'PUT', body: JSON.stringify(body) });
      showToast('User updated');
    } else {
      await api('/users', { method: 'POST', body: JSON.stringify(body) });
      showToast('User created');
    }
    closeUserModal();
    loadUsers();
  } catch (err) {
    $('formError').textContent = err.message;
  }
}

async function deleteUser(id, name) {
  if (!confirm('Delete ' + (name || 'this user') + '?')) return;
  try {
    await api('/users/' + id, { method: 'DELETE' });
    showToast('User deleted');
    loadUsers();
  } catch (err) {
    showToast(err.message, true);
  }
}

// ===== EVENTS =====

function init() {
  $('tabLogin').addEventListener('click', function () {
    $('tabLogin').classList.add('active');
    $('tabRegister').classList.remove('active');
    $('loginForm').classList.remove('hidden');
    $('registerForm').classList.add('hidden');
  });

  $('tabRegister').addEventListener('click', function () {
    $('tabRegister').classList.add('active');
    $('tabLogin').classList.remove('active');
    $('registerForm').classList.remove('hidden');
    $('loginForm').classList.add('hidden');
  });

  $('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    $('loginError').textContent = '';
    try {
      await login($('loginEmail').value.trim(), $('loginPassword').value);
      enterApp();
    } catch (err) {
      $('loginError').textContent = err.message;
    }
  });

  $('registerForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    $('registerError').textContent = '';
    try {
      await register(
        $('regName').value.trim(),
        $('regEmail').value.trim(),
        $('regPassword').value
      );
      enterApp();
    } catch (err) {
      $('registerError').textContent = err.message;
    }
  });

  $('logoutBtn').addEventListener('click', logout);

  $('openCreateModal').addEventListener('click', function () { openUserModal(null); });
  $('cancelModalBtn').addEventListener('click', closeUserModal);
  $('userForm').addEventListener('submit', submitUserForm);
  $('userModalOverlay').addEventListener('click', function (e) {
    if (e.target.id === 'userModalOverlay') closeUserModal();
  });

  if (state.token && state.currentUser) {
    enterApp();
  }
}

document.addEventListener('DOMContentLoaded', init);
