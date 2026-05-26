const API_URL = ''; // Nginx handles routing

const state = {
    token: localStorage.getItem('token'),
    user: null,
    tasks: [],
    filters: {
        search: '',
        status: 'All'
    }
};

// Elements
const authSection = document.getElementById('auth-section');
const landingSection = document.getElementById('landing-section');
const appSection = document.getElementById('app-section');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const authMsg = document.getElementById('auth-msg');
const tasksList = document.getElementById('tasks-list');
const userInfo = document.getElementById('user-info');
const userEmail = document.getElementById('user-email');
const toastMsg = document.getElementById('toast-msg');
const taskTitleInput = document.getElementById('task-title');
const taskPrioritySelect = document.getElementById('task-priority');
const searchInput = document.getElementById('search-input');
const showAuthBtn = document.getElementById('show-auth-btn');
const closeAuthBtn = document.querySelector('.close-auth');

// Init
if (state.token) {
    showApp();
}

// Auth Modal Toggle
showAuthBtn.addEventListener('click', () => {
    authSection.classList.remove('hidden');
});

closeAuthBtn.addEventListener('click', () => {
    authSection.classList.add('hidden');
});

// Close modal on background click
authSection.addEventListener('click', (e) => {
    if (e.target === authSection) {
        authSection.classList.add('hidden');
    }
});

// Tab Switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        if (tab === 'login') {
            loginForm.classList.remove('hidden');
            registerForm.classList.add('hidden');
        } else {
            loginForm.classList.add('hidden');
            registerForm.classList.remove('hidden');
        }
    });
});

// Status Filters
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.filters.status = btn.dataset.status;
        renderTasks();
    });
});

// Search Filter
searchInput.addEventListener('input', (e) => {
    state.filters.search = e.target.value.toLowerCase();
    renderTasks();
});

// Toggle password visibility
document.querySelectorAll('.toggle-password').forEach(button => {
    button.addEventListener('click', () => {
        const target = document.getElementById(button.dataset.target);
        if (!target) return;
        if (target.type === 'password') {
            target.type = 'text';
            button.textContent = 'Hide';
        } else {
            target.type = 'password';
            button.textContent = 'Show';
        }
    });
});

function isStrongPassword(password) {
    const lengthValid = password.length >= 8;
    const hasNumber = /\d/.test(password);
    const hasSymbol = /[!@#$%^&*(),.?"{}|<>]/.test(password);
    return lengthValid && hasNumber && hasSymbol;
}

function showToast(message) {
    toastMsg.textContent = message;
    toastMsg.classList.remove('hidden');
    setTimeout(() => toastMsg.classList.add('hidden'), 5000);
}

// Login
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (data.token) {
            state.token = data.token;
            state.user = { email };
            localStorage.setItem('token', data.token);
            userEmail.textContent = email;
            authMsg.textContent = `Thanks for login! A confirmation email has been sent to ${email}.`;
            authMsg.style.color = 'var(--success)';
            showToast(`Thanks for login! A confirmation email has been sent to ${email}.`);
            setTimeout(() => {
                authSection.classList.add('hidden');
                showApp();
            }, 2500);
        } else {
            authMsg.textContent = data.error.message;
            authMsg.style.color = 'var(--error)';
        }
    } catch (err) {
        authMsg.textContent = 'Server connection failed';
    }
});

// Register
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const confirmPassword = document.getElementById('register-confirm-password').value;

    if (!isStrongPassword(password)) {
        authMsg.textContent = 'Password must be at least 8 characters long and include a number and a symbol.';
        authMsg.style.color = 'var(--error)';
        return;
    }

    if (password !== confirmPassword) {
        authMsg.textContent = 'Password and confirm password must match.';
        authMsg.style.color = 'var(--error)';
        return;
    }

    try {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });
        const data = await res.json();
        if (res.ok) {
            authMsg.textContent = 'Registration successful! Please login.';
            authMsg.style.color = 'var(--success)';
            setTimeout(() => document.querySelector('[data-tab="login"]').click(), 1500);
        } else {
            authMsg.textContent = data.error.message;
            authMsg.style.color = 'var(--error)';
        }
    } catch (err) {
        authMsg.textContent = 'Registration failed';
        authMsg.style.color = 'var(--error)';
    }
});

// Add Task
document.getElementById('add-task-btn').addEventListener('click', async () => {
    const title = taskTitleInput.value;
    const priority = taskPrioritySelect.value;
    if (!title) return;

    try {
        const res = await fetch(`${API_URL}/tasks`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.token}`
            },
            body: JSON.stringify({ title, description: 'Added via Web UI', priority })
        });
        if (res.ok) {
            taskTitleInput.value = '';
            fetchTasks();
        }
    } catch (err) {
        console.error('Failed to add task');
    }
});

// Logout
document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('token');
    location.reload();
});

async function showApp() {
    landingSection.classList.add('hidden');
    showAuthBtn.classList.add('hidden');
    appSection.classList.remove('hidden');
    userInfo.classList.remove('hidden');
    fetchTasks();
}

async function fetchTasks() {
    try {
        const res = await fetch(`${API_URL}/tasks`, {
            headers: { 'Authorization': `Bearer ${state.token}` }
        });
        const data = await res.json();
        state.tasks = data.data;
        renderTasks();
    } catch (err) {
        console.error('Failed to fetch tasks');
    }
}

function renderTasks() {
    tasksList.innerHTML = '';
    
    const filteredTasks = state.tasks.filter(task => {
        const matchesSearch = task.title.toLowerCase().includes(state.filters.search);
        const matchesStatus = state.filters.status === 'All' || task.status === state.filters.status;
        return matchesSearch && matchesStatus;
    });

    if (filteredTasks.length === 0) {
        tasksList.innerHTML = `
            <div class="card" style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                <p style="color: var(--text-muted)">No tasks found matching your filters.</p>
            </div>
        `;
        return;
    }

    filteredTasks.forEach(task => {
        const el = document.createElement('div');
        el.className = 'task-card fade-in';
        const statusClass = (task.status || 'Pending').toLowerCase().replace(' ', '-');
        const priorityClass = (task.priority || 'Medium').toLowerCase();
        
        el.innerHTML = `
            <div class="task-header">
                <h3>${task.title}</h3>
                <button class="delete-btn" onclick="deleteTask('${task.id}')">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
            <p>${task.description || ''}</p>
            <div class="task-meta">
                <span class="badge status-badge ${statusClass}">${task.status || 'Pending'}</span>
                <span class="badge priority-badge ${priorityClass}">${task.priority || 'Medium'}</span>
            </div>
            <button class="status-toggle" onclick="cycleStatus('${task.id}', '${task.status}')">
                Next Status <i class="fas fa-chevron-right" style="margin-left: 5px"></i>
            </button>
        `;
        tasksList.appendChild(el);
    });
}

async function deleteTask(id) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
        const res = await fetch(`${API_URL}/tasks/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${state.token}` }
        });
        if (res.ok) {
            fetchTasks();
        }
    } catch (err) {
        console.error('Failed to delete task');
    }
}

async function cycleStatus(id, currentStatus) {
    const statuses = ['Pending', 'In Progress', 'Done'];
    let nextIndex = (statuses.indexOf(currentStatus || 'Pending') + 1) % statuses.length;
    const nextStatus = statuses[nextIndex];

    try {
        const res = await fetch(`${API_URL}/tasks/${id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.token}`
            },
            body: JSON.stringify({ status: nextStatus })
        });
        if (res.ok) {
            fetchTasks();
        }
    } catch (err) {
        console.error('Failed to update status');
    }
}
