const tokenKey = 'internmanage_token';
const userKey = 'internmanage_user';
const iconPath = '/images/icons/';

function readStoredUser() {
    try {
        return JSON.parse(localStorage.getItem(userKey));
    } catch {
        return null;
    }
}

function saveSession({ token, _id, name, email, role }) {
    localStorage.setItem(tokenKey, token);
    localStorage.setItem(userKey, JSON.stringify({ _id, name, email, role }));
}

async function signOut() {
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + localStorage.getItem(tokenKey) },
        });
        if (!response.ok && response.status !== 401) {
            throw new Error('Sign out failed. Try again.');
        }
    } catch (error) {
        showToast(error.message, 'error');
        return;
    }

    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    window.location.assign('/');
}

function showToast(message, type = 'success') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.append(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

    const icon = document.createElement('img');
    icon.className = 'ui-icon';
    icon.alt = '';
    icon.src = iconPath + (type === 'error' ? 'circle-x.png' : 'circle-check.png');
    toast.append(icon, document.createTextNode(message));
    container.append(toast);

    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 3500);
}

function initAccountLinks() {
    const guestLinks = document.querySelector('.navbar-auth');
    const accountLinks = document.querySelector('.navbar-user');
    if (!guestLinks || !accountLinks || !localStorage.getItem(tokenKey)) return;

    guestLinks.classList.add('hide');
    accountLinks.classList.add('show');

    const user = readStoredUser();
    if (typeof user?.name === 'string' && user.name) {
        accountLinks.querySelector('.navbar-user-avatar').textContent = user.name[0].toUpperCase();
        accountLinks.querySelector('.navbar-user-name').textContent = user.name;
    }

    const dashboard = document.createElement('a');
    dashboard.href = '/dashboard';
    dashboard.textContent = 'Dashboard';
    dashboard.className = 'btn btn-outline btn-sm dashboard-link';
    accountLinks.prepend(dashboard);

    document.getElementById('logoutBtn')?.addEventListener('click', event => {
        event.preventDefault();
        signOut();
    });
}

function initNavbar() {
    const navbar = document.querySelector('.navbar');
    const toggle = document.getElementById('navToggle');
    const menu = document.getElementById('navMenu');
    if (!navbar || !toggle || !menu) return;

    const updateShadow = () => navbar.classList.toggle('scrolled', window.scrollY > 20);
    window.addEventListener('scroll', updateShadow, { passive: true });
    updateShadow();

    const links = menu.querySelectorAll('a');
    const currentPath = window.location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
    for (const link of links) {
        const active = link.pathname.replace(/\/$/, '') === currentPath;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'page');
    }

    function setMenuOpen(open) {
        toggle.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', String(open));
        menu.classList.toggle('open', open);
        document.body.style.overflow = open ? 'hidden' : '';
    }

    toggle.addEventListener('click', () => setMenuOpen(!menu.classList.contains('open')));
    for (const link of links) link.addEventListener('click', () => setMenuOpen(false));
    document.addEventListener('click', event => {
        if (!menu.contains(event.target) && !toggle.contains(event.target)) setMenuOpen(false);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.classList.contains('open')) {
            setMenuOpen(false);
            toggle.focus();
        }
    });

    let touchStartX;
    menu.addEventListener('touchstart', event => {
        touchStartX = event.changedTouches[0].screenX;
    }, { passive: true });
    menu.addEventListener('touchend', event => {
        if (event.changedTouches[0].screenX - touchStartX > 50) setMenuOpen(false);
    }, { passive: true });
}

function initScrollAnimations() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        }
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    for (const element of document.querySelectorAll('.animate-on-scroll, .stagger-children')) {
        observer.observe(element);
    }
}

function onSubmit(form, pendingLabel, submit) {
    const button = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (button.disabled) return;

        const originalContent = [...button.childNodes];
        const spinner = document.createElement('span');
        spinner.className = 'spinner';
        spinner.setAttribute('aria-hidden', 'true');
        button.replaceChildren(spinner, pendingLabel);
        button.disabled = true;

        try {
            await submit();
        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            button.replaceChildren(...originalContent);
            button.disabled = false;
        }
    });
}

async function postJson(path, payload, errorMessage) {
    const response = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) throw new Error(result?.error || errorMessage);
    return result;
}

function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    onSubmit(form, 'Sending…', async () => {
        await postJson('/api/contact', {
            name: form.querySelector('#contactName').value.trim(),
            email: form.querySelector('#contactEmail').value.trim(),
            subject: form.querySelector('#contactSubject').value.trim(),
            message: form.querySelector('#contactMessage').value.trim(),
        }, 'Could not send your message. Try again.');
        form.reset();
        showToast('Message sent successfully.');
    });
}

function initLoginForm() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    onSubmit(form, 'Signing in…', async () => {
        const session = await postJson('/api/auth/login', {
            email: form.querySelector('#loginEmail').value.trim(),
            password: form.querySelector('#loginPassword').value,
        }, 'Could not sign in. Try again.');

        saveSession(session);
        const view = sessionStorage.getItem('internmanage_view');
        sessionStorage.removeItem('internmanage_view');
        window.location.assign('/dashboard' + (view?.startsWith('#') ? view : ''));
    });
}

function initRegisterForm() {
    const form = document.getElementById('registerForm');
    if (!form) return;

    const roles = form.querySelectorAll('.role-option');
    let role = 'user';
    for (const option of roles) {
        option.addEventListener('click', () => {
            role = option.dataset.role;
            for (const candidate of roles) {
                candidate.classList.toggle('selected', candidate === option);
                candidate.setAttribute('aria-pressed', String(candidate === option));
            }
        });
    }

    onSubmit(form, 'Creating account…', async () => {
        const password = form.querySelector('#registerPassword').value;
        const confirmPassword = form.querySelector('#registerConfirmPassword').value;

        if (password !== confirmPassword) throw new Error('Passwords do not match.');
        if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
            throw new Error('Use at least 8 characters and at most 72 UTF-8 bytes.');
        }

        await postJson('/api/auth/register', {
            name: form.querySelector('#registerName').value.trim(),
            email: form.querySelector('#registerEmail').value.trim(),
            password,
            role,
        }, 'Could not create your account. Try again.');
        showToast('Account created. You can now sign in.');
        await new Promise(resolve => setTimeout(resolve, 1200));
        window.location.assign('/login');
    });
}

function initPasswordToggles() {
    for (const button of document.querySelectorAll('.password-toggle')) {
        const input = button.previousElementSibling;
        const icon = button.querySelector('img');
        button.addEventListener('click', () => {
            const showPassword = input.type === 'password';
            input.type = showPassword ? 'text' : 'password';
            icon.src = iconPath + (showPassword ? 'eye-off.png' : 'eye.png');
            button.setAttribute('aria-label', showPassword ? 'Hide password' : 'Show password');
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initNavbar();
    initAccountLinks();
    initScrollAnimations();
    initPasswordToggles();
    initContactForm();
    initLoginForm();
    initRegisterForm();
});
