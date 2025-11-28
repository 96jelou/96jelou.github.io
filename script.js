/* Simple client-side auth: register, login, logout + gating */
(function () {
    const $ = (id) => document.getElementById(id);
    const popup = $('auth-popup');
    const title = $('popup-title');
    const button = $('popup-btn');
    const toggleText = $('toggle-auth');
    const username = $('username');
    const password = $('password');
    const confirmPassword = $('confirm-password');
    const message = $('auth-message');
    const authAction = $('auth-action');
    const welcome = $('welcome-text');
    const welcomeContainer = $('welcome-container');
    const mainContent = $('main-content');

    const USERS_KEY = 'users';
    const SESSION_KEY = 'currentUser';

    const getUsers = () => JSON.parse(localStorage.getItem(USERS_KEY) || '{}');
    const saveUsers = (u) => localStorage.setItem(USERS_KEY, JSON.stringify(u));
    const setMessage = (m, c = 'red') => { if (message) { message.style.color = c; message.textContent = m; } };
    const getCurrent = () => localStorage.getItem(SESSION_KEY);

    async function sha256(input) {
        const enc = new TextEncoder();
        const buf = await crypto.subtle.digest('SHA-256', enc.encode(input));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    function openLogin() {
        if (!popup) return;
        title.textContent = 'Login';
        button.textContent = 'Login';
        button.onclick = login;
        toggleText.innerHTML = `Don't have an account? <a href='#' onclick='switchToRegister()'>Register</a>`;
        if (confirmPassword) confirmPassword.style.display = 'none';
        // hide close control if not logged in
        const closeBtn = document.querySelector('.close');
        if (closeBtn) closeBtn.style.display = getCurrent() ? '' : 'none';
        setMessage('');
        popup.style.display = 'flex';
    }

    function switchToRegister() {
        title.textContent = 'Register';
        button.textContent = 'Register';
        button.onclick = register;
        toggleText.innerHTML = `Already have an account? <a href='#' onclick='openLogin()'>Login</a>`;
        if (confirmPassword) confirmPassword.style.display = 'block';
        const closeBtn = document.querySelector('.close');
        if (closeBtn) closeBtn.style.display = getCurrent() ? '' : 'none';
        setMessage('');
        popup.style.display = 'flex';
    }

    function closePopup() {
        // only allow closing if logged in
        if (!getCurrent()) return;
        if (popup) popup.style.display = 'none';
        if (username) username.value = '';
        if (password) password.value = '';
        if (confirmPassword) confirmPassword.value = '';
        setMessage('');
    }

    async function register() {
        const u = username?.value?.trim() || '';
        const p = password?.value || '';
        const c = confirmPassword?.value || '';
        if (!u) return setMessage('Username is required');
        if (p.length < 6) return setMessage('Password must be at least 6 characters');
        if (p !== c) return setMessage('Passwords do not match');
        const users = getUsers();
        if (users[u]) return setMessage('Username already exists');
        const h = await sha256(p);
        users[u] = { password: h, createdAt: Date.now() };
        saveUsers(users);
        localStorage.setItem(SESSION_KEY, u);
        updateAppState();
        setMessage('Registered! Logging in...', 'green');
        setTimeout(closePopup, 600);
    }

    async function login() {
        const u = username?.value?.trim() || '';
        const p = password?.value || '';
        if (!u) return setMessage('Username is required');
        if (!p) return setMessage('Password is required');
        const users = getUsers();
        const user = users[u];
        if (!user) return setMessage('User not found');
        const h = await sha256(p);
        if (h !== user.password) return setMessage('Incorrect password');
        localStorage.setItem(SESSION_KEY, u);
        updateAppState();
        setMessage('Login successful!', 'green');
        setTimeout(closePopup, 400);
    }

    function logout() {
        localStorage.removeItem(SESSION_KEY);
        updateAppState();
        // require login again
        openLogin();
    }

    function updateAppState() {
        const u = getCurrent();
        if (mainContent) {
            if (u) mainContent.classList.remove('hidden');
            else mainContent.classList.add('hidden');
        }
        if (authAction) {
            authAction.textContent = u ? 'Logout' : 'Login';
            authAction.onclick = u ? logout : openLogin;
        }
        if (welcomeContainer) {
            welcomeContainer.style.display = u ? 'block' : 'none';
            welcome.textContent = u ? `Hello, ${u}` : '';
        }
        // disable nav links besides login when logged out
        document.querySelectorAll('#nav-links a').forEach(a => {
            if (a.id === 'auth-action') return; // keep login clickable
            if (!u) { a.classList.add('disabled'); a.dataset.oldHref = a.getAttribute('href'); a.setAttribute('href', '#'); }
            else { a.classList.remove('disabled'); if (a.dataset.oldHref) { a.setAttribute('href', a.dataset.oldHref); delete a.dataset.oldHref; } }
        });
    }

    // Expose functions for inline HTML usage
    window.openLogin = openLogin;
    window.switchToRegister = switchToRegister;
    window.closePopup = closePopup;
    window.register = register;
    window.login = login;
    window.logout = logout;

    // Start
    document.addEventListener('DOMContentLoaded', () => {
        updateAppState();
        // If not logged in, force login
        if (!getCurrent()) {
            openLogin();
        }
        // close popup on overlay click
        if (popup) popup.addEventListener('click', (e) => { if (e.target === popup) closePopup(); });
        // Enter key to submit
        [username, password, confirmPassword].forEach(el => { if (!el) return; el.addEventListener('keydown', e => { if (e.key === 'Enter') button?.onclick?.(); }); });
    });
})();
