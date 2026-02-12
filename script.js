document.addEventListener('DOMContentLoaded', () => {
    // --- State & Config ---
    const CONFIG = {
        ADMIN_EMAIL: 'admin@college.edu',
        ADMIN_PASS: 'admin123',
        SECRET_KEY: 'COLLEGE_FINE_SYSTEM_SECURE_KEY' // Must match backend
    };

    // API CONFIGURATION
    // User provided URL: https://script.google.com/macros/s/AKfycbzf2lQ5dMSKymijfEs1HVH1bztT_to68AwLSNLsJhfbZ_dMCsWxnpMCg2X0G0qj5d5Zag/exec
    const API_URL = 'https://script.google.com/macros/s/AKfycbzf2lQ5dMSKymijfEs1HVH1bztT_to68AwLSNLsJhfbZ_dMCsWxnpMCg2X0G0qj5d5Zag/exec';

    let currentFee = 0; // Will be fetched

    // --- DOM Elements ---
    const loginView = document.getElementById('login-view');
    const mainApp = document.getElementById('main-app');
    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');
    const loader = document.getElementById('loader');

    // Tabs
    const tabs = document.querySelectorAll('.tab-content');
    const navItems = document.querySelectorAll('.nav-item');

    // Forms
    const addEntryForm = document.getElementById('add-entry-form');

    // Stats
    const elTodayTotal = document.getElementById('today-total');
    const elMonthlyTotal = document.getElementById('monthly-total');
    const elStudentsToday = document.getElementById('students-today');

    // Tables
    const recentTableBody = document.getElementById('recent-table-body');
    const historyTableBody = document.getElementById('history-table-body');

    // --- Init ---
    checkAuth();

    // --- Event Listeners ---

    // Login
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const pass = document.getElementById('password').value;

        if (email === CONFIG.ADMIN_EMAIL && pass === CONFIG.ADMIN_PASS) {
            localStorage.setItem('isLoggedIn', 'true');
            checkAuth();
        } else {
            loginError.classList.remove('hidden');
        }
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
        if (confirm('Are you sure you want to logout?')) {
            localStorage.removeItem('isLoggedIn');
            location.reload();
        }
    });

    // Navigation
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            // Remove active class from all
            navItems.forEach(n => n.classList.remove('active'));
            // Add to clicked
            item.classList.add('active');

            // Hide all tabs
            tabs.forEach(t => t.classList.add('hidden'));

            // Show target
            const targetId = item.getAttribute('data-target');
            document.getElementById(targetId).classList.remove('hidden');

            // Refresh data if switching to history or dashboard
            if (targetId === 'tab-history') fetchHistory();
            if (targetId === 'tab-dashboard') fetchSummary();
        });
    });

    // Add Entry
    addEntryForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const rollNo = document.getElementById('roll-no').value;
        const name = document.getElementById('student-name').value;
        const dept = document.getElementById('department').value;
        const year = document.getElementById('year').value;
        const date = document.getElementById('date').value;

        const payload = {
            action: 'addEntry',
            secretKey: CONFIG.SECRET_KEY,
            rollNo: rollNo,
            name: name,
            department: dept,
            year: year,
            date: date
        };

        showLoader(true);
        try {
            // Using CORS mode default (cors)
            // Apps Script Web App must be deployed as "Anyone" (or "Anyone with account") 
            const response = await fetch(API_URL, {
                method: 'POST',
                redirect: "follow",
                body: JSON.stringify(payload)
            });
            const result = await response.json();

            if (result.status === 'success') {
                showToast('Success! Entry Added.');
                addEntryForm.reset();
                // Set date to today again
                setDateToday();
                fetchSummary();
            } else {
                showToast('Error: ' + result.message, true);
            }
        } catch (err) {
            console.error(err);
            showToast('Network Error. Check console.', true);
        } finally {
            showLoader(false);
        }
    });

    // Search Filter
    const searchInput = document.getElementById('search-input');
    searchInput.addEventListener('keyup', () => {
        const term = searchInput.value.toLowerCase();
        const rows = document.querySelectorAll('#history-table-body tr');
        rows.forEach(row => {
            const text = row.innerText.toLowerCase();
            row.style.display = text.includes(term) ? '' : 'none';
        });
    });

    // --- Functions ---

    function checkAuth() {
        const isLogged = localStorage.getItem('isLoggedIn');
        if (isLogged) {
            loginView.classList.add('hidden');
            mainApp.classList.remove('hidden');
            setDateToday();

            fetchInitialData();
        } else {
            loginView.classList.remove('hidden');
            mainApp.classList.add('hidden');
        }
    }

    function setDateToday() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('date').value = today;
    }

    async function fetchInitialData() {
        showLoader(true);
        try {
            await Promise.all([fetchSettings(), fetchSummary(), fetchHistory()]);
        } catch (e) {
            console.error("Init data fetch failed", e);
        } finally {
            showLoader(false);
        }
    }

    async function fetchSettings() {
        try {
            const res = await fetch(`${API_URL}?action=getSettings`);
            const data = await res.json();
            if (data.status === 'success') {
                currentFee = data.fineAmount;
                document.getElementById('fee-amount').value = `₹${currentFee}`;
            }
        } catch (e) { console.error(e); }
    }

    async function fetchSummary() {
        try {
            const res = await fetch(`${API_URL}?action=getSummary`);
            const data = await res.json();
            if (data.status === 'success') {
                elTodayTotal.textContent = `₹${data.todayTotal}`;
                elMonthlyTotal.textContent = `₹${data.monthlyTotal}`;
                elStudentsToday.textContent = data.studentsToday;
            }
        } catch (e) { console.error(e); }
    }

    async function fetchHistory() {
        try {
            const res = await fetch(`${API_URL}?action=getEntries`);
            const data = await res.json();

            if (data.status === 'success') {
                renderTable(data.data);
            }
        } catch (e) { console.error(e); }
    }

    function renderTable(entries) {
        // Render Recent (Top 5)
        const recentHtml = entries.slice(0, 5).map(e => `
            <tr>
                <td>${e.rollNo}</td>
                <td>${e.name}</td>
                <td>${e.department}</td>
                <td>₹${e.fee}</td>
            </tr>
        `).join('');
        recentTableBody.innerHTML = recentHtml || '<tr><td colspan="4">No entries found</td></tr>';

        // Render All
        const historyHtml = entries.map(e => `
            <tr>
                <td>${e.date}</td>
                <td>${e.rollNo}</td>
                <td>${e.name}</td>
                <td>${e.department}</td>
                <td>₹${e.fee}</td>
            </tr>
        `).join('');
        historyTableBody.innerHTML = historyHtml || '<tr><td colspan="5">No entries found</td></tr>';
    }

    function showLoader(show) {
        if (show) loader.classList.remove('hidden');
        else loader.classList.add('hidden');
    }

    function showToast(msg, isError = false) {
        const toast = document.getElementById('toast');
        toast.textContent = msg;
        toast.style.background = isError ? '#ef4444' : '#10b981';
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 3000);
    }
});
