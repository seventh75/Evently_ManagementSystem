const jsonHeaders = { 'Content-Type': 'application/json' };

async function request(path, options = {}) {
    const response = await fetch(path, { ...options, credentials: 'same-origin' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
}

function setLoading(form, loading) {
    const button = form.querySelector('button[type="submit"]');
    button.disabled = loading;
    button.textContent = loading ? 'Loading...' : button.dataset.label;
}

document.querySelectorAll('button[type="submit"]').forEach((button) => {
    button.dataset.label = button.textContent;
});

const registerForm = document.querySelector('#register-form');
if (registerForm) {
    let role = 'attendee';
    const error = document.querySelector('#register-error');
    document.querySelectorAll('.role-button').forEach((button) => {
        button.addEventListener('click', () => {
            role = button.dataset.role.toLowerCase();
            document.querySelectorAll('.role-button').forEach((item) => item.classList.toggle('selected', item === button));
        });
    });
    registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        error.textContent = '';
        const values = Object.fromEntries(new FormData(registerForm));
        if (values.password !== values.confirmPassword) {
            error.textContent = 'Passwords do not match.';
            return;
        }
        setLoading(registerForm, true);
        try {
            await request('/api/auth/register', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ ...values, role }) });
            window.location.href = 'dashboard.html';
        } catch (requestError) {
            error.textContent = requestError.message;
            setLoading(registerForm, false);
        }
    });
}

const loginForm = document.querySelector('#login-form');
if (loginForm) {
    const error = document.querySelector('#login-error');
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        error.textContent = '';
        setLoading(loginForm, true);
        try {
            await request('/api/auth/login', { method: 'POST', headers: jsonHeaders, body: JSON.stringify(Object.fromEntries(new FormData(loginForm))) });
            window.location.href = 'dashboard.html';
        } catch (requestError) {
            error.textContent = requestError.message;
            setLoading(loginForm, false);
        }
    });
}

const welcomeMessage = document.querySelector('#welcome-message');
if (welcomeMessage) {
    request('/api/auth/me')
        .then(({ user }) => { welcomeMessage.textContent = `Welcome, ${user.firstName} (${user.role})`; })
        .catch(() => { window.location.href = 'login.html'; });
    document.querySelector('#logout-button').addEventListener('click', async () => {
        try {
            await request('/api/auth/logout', { method: 'POST' });
            window.location.href = 'login.html';
        } catch (requestError) {
            document.querySelector('#dashboard-error').textContent = requestError.message;
        }
    });
}
