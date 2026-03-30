// ── Mini CRM App ─────────────────────────────────────────────
const API = '';  // Same origin, empty base

// ── State ────────────────────────────────────────────────────
let state = {
  admin: null,
  leads: [],
  currentView: 'dashboard',
  detailLeadId: null,
  filters: { status: '', source: '', search: '' }
};

// ── Init ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await checkAuth();
});

async function checkAuth() {
  try {
    const res = await fetch(`${API}/api/auth/me`, { credentials: 'include' });
    const data = await res.json();
    if (data.success) {
      state.admin = data.admin;
      showApp();
    } else {
      showAuth();
    }
  } catch {
    showAuth();
  }
}

// ── Auth ─────────────────────────────────────────────────────
function showAuth() {
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('app-screen').style.display = 'none';
}

function showApp() {
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app-screen').style.display = 'block';
  document.getElementById('admin-name-display').textContent = state.admin.name;
  document.getElementById('admin-avatar-text').textContent = state.admin.name.charAt(0).toUpperCase();
  navigateTo('dashboard');
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');
  const btn = document.getElementById('login-btn');

  errorEl.style.display = 'none';
  btn.innerHTML = '<span class="loading-spinner"></span> Signing in…';
  btn.disabled = true;

  try {
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (data.success) {
      state.admin = data.admin;
      showApp();
      toast('Welcome back, ' + data.admin.name + '!', 'success');
    } else {
      errorEl.textContent = data.message;
      errorEl.style.display = 'block';
    }
  } catch {
    errorEl.textContent = 'Connection error. Make sure the server is running.';
    errorEl.style.display = 'block';
  } finally {
    btn.innerHTML = 'Sign In';
    btn.disabled = false;
  }
}

async function handleLogout() {
  await fetch(`${API}/api/auth/logout`, { method: 'POST', credentials: 'include' });
  state.admin = null;
  state.leads = [];
  showAuth();
  toast('Logged out successfully.', 'info');
}

// ── Navigation ────────────────────────────────────────────────
function navigateTo(view) {
  state.currentView = view;

  // Update nav active state
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.view === view);
  });

  // Update views
  document.querySelectorAll('.view').forEach(el => {
    el.classList.toggle('active', el.id === `view-${view}`);
  });

  // Page title
  const titles = {
    dashboard: { title: 'Dashboard', sub: 'Overview of your leads pipeline' },
    leads: { title: 'All Leads', sub: 'Manage and track every lead' },
    'add-lead': { title: 'Add Lead', sub: 'Manually create a new lead entry' }
  };
  const t = titles[view] || { title: view, sub: '' };
  document.getElementById('page-title').textContent = t.title;
  document.getElementById('page-subtitle').textContent = t.sub;

  // Load data
  if (view === 'dashboard') loadDashboard();
  else if (view === 'leads') loadLeads();
}

// ── Dashboard ─────────────────────────────────────────────────
async function loadDashboard() {
  try {
    const res = await fetch(`${API}/api/leads/stats`, { credentials: 'include' });
    const data = await res.json();
    if (!data.success) return;

    const { totals, bySource } = data.data;

    document.getElementById('stat-total').textContent = totals.total || 0;
    document.getElementById('stat-new').textContent = totals.new_leads || 0;
    document.getElementById('stat-contacted').textContent = totals.contacted || 0;
    document.getElementById('stat-qualified').textContent = totals.qualified || 0;
    document.getElementById('stat-converted').textContent = totals.converted || 0;
    document.getElementById('stat-lost').textContent = totals.lost || 0;

    renderConversionRate(totals);
    renderSourceChart(bySource);
    renderFunnelChart(totals);

    // Update nav badge
    document.getElementById('leads-badge').textContent = totals.new_leads || 0;
  } catch (err) {
    console.error('Dashboard error:', err);
  }
}

function renderConversionRate(totals) {
  const rate = totals.total > 0
    ? Math.round((totals.converted / totals.total) * 100)
    : 0;
  document.getElementById('stat-conversion').textContent = rate + '%';
}

function renderSourceChart(bySource) {
  const container = document.getElementById('source-chart');
  if (!bySource || bySource.length === 0) {
    container.innerHTML = '<p style="color:var(--text3);font-size:.85rem">No data yet.</p>';
    return;
  }
  const max = Math.max(...bySource.map(s => s.count));
  const colors = ['#4f6ef7', '#a855f7', '#22c55e', '#f59e0b', '#f97316', '#ef4444'];

  container.innerHTML = bySource.map((s, i) => `
    <div class="bar-item">
      <span class="bar-label">${s.source.replace(/_/g, ' ')}</span>
      <div class="bar-track">
        <div class="bar-fill" style="width:${(s.count / max * 100)}%;background:${colors[i % colors.length]}"></div>
      </div>
      <span class="bar-count">${s.count}</span>
    </div>
  `).join('');
}

function renderFunnelChart(totals) {
  const container = document.getElementById('funnel-chart');
  const stages = [
    { key: 'new_leads', label: 'New', color: '#4f6ef7' },
    { key: 'contacted', label: 'Contacted', color: '#f59e0b' },
    { key: 'qualified', label: 'Qualified', color: '#a855f7' },
    { key: 'converted', label: 'Converted', color: '#22c55e' },
    { key: 'lost', label: 'Lost', color: '#ef4444' }
  ];

  const max = totals.total || 1;

  container.innerHTML = stages.map(s => {
    const val = totals[s.key] || 0;
    const pct = Math.max((val / max) * 100, val > 0 ? 5 : 0);
    return `
      <div class="funnel-step">
        <span class="funnel-label">${s.label}</span>
        <div class="funnel-bar" style="width:${pct}%;background:${s.color}20;color:${s.color};border:1px solid ${s.color}40">
          ${val}
        </div>
      </div>
    `;
  }).join('');
}

// ── Leads List ────────────────────────────────────────────────
async function loadLeads() {
  const { status, source, search } = state.filters;
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (source) params.set('source', source);
  if (search) params.set('search', search);

  const tbody = document.getElementById('leads-tbody');
  tbody.innerHTML = '<tr><td colspan="7" class="page-loader"><span class="loading-spinner"></span></td></tr>';

  try {
    const res = await fetch(`${API}/api/leads?${params}`, { credentials: 'include' });
    const data = await res.json();
    state.leads = data.data || [];
    renderLeadsTable(state.leads);
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--red);padding:40px">Failed to load leads.</td></tr>';
  }
}

function renderLeadsTable(leads) {
  const tbody = document.getElementById('leads-tbody');

  if (leads.length === 0) {
    tbody.innerHTML = `
      <tr><td colspan="7">
        <div class="empty-state">
          <div class="empty-icon">📭</div>
          <p>No leads found. Try adjusting your filters.</p>
        </div>
      </td></tr>`;
    return;
  }

  tbody.innerHTML = leads.map(lead => `
    <tr onclick="openLeadDetail(${lead.id})">
      <td>
        <div class="lead-name">${escHtml(lead.name)}</div>
        <div class="lead-email">${escHtml(lead.email)}</div>
      </td>
      <td><div class="lead-company">${escHtml(lead.company || '—')}</div>
          <div class="lead-phone">${escHtml(lead.phone || '')}</div></td>
      <td><span class="source-badge">${lead.source.replace(/_/g, ' ')}</span></td>
      <td><span class="badge badge-${lead.status}">${lead.status}</span></td>
      <td class="ts">${formatDate(lead.created_at)}</td>
      <td class="ts">${formatDate(lead.updated_at)}</td>
      <td class="actions-cell" onclick="event.stopPropagation()">
        <button class="btn btn-sm btn-secondary" onclick="openLeadDetail(${lead.id})" title="View">👁</button>
        <button class="btn btn-sm btn-danger" onclick="deleteLead(${lead.id}, '${escHtml(lead.name)}')" title="Delete">🗑</button>
      </td>
    </tr>
  `).join('');
}

// ── Lead Detail Panel ─────────────────────────────────────────
async function openLeadDetail(id) {
  state.detailLeadId = id;
  const panel = document.getElementById('detail-panel');
  panel.classList.add('open');

  document.getElementById('detail-body').innerHTML =
    '<div class="page-loader"><span class="loading-spinner"></span></div>';

  try {
    const res = await fetch(`${API}/api/leads/${id}`, { credentials: 'include' });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    renderDetailPanel(data.data);
  } catch (err) {
    document.getElementById('detail-body').innerHTML =
      `<p style="color:var(--red)">Failed to load lead: ${err.message}</p>`;
  }
}

function renderDetailPanel(lead) {
  document.getElementById('detail-name').textContent = lead.name;
  document.getElementById('detail-email-sub').textContent = lead.email;

  const body = document.getElementById('detail-body');
  body.innerHTML = `
    <div class="detail-section">
      <div class="detail-section-title">Status</div>
      <select class="status-select-inline" onchange="updateLeadStatus(${lead.id}, this.value)">
        ${['new','contacted','qualified','converted','lost'].map(s =>
          `<option value="${s}" ${lead.status === s ? 'selected' : ''}>${s.charAt(0).toUpperCase()+s.slice(1)}</option>`
        ).join('')}
      </select>
    </div>

    <div class="detail-section">
      <div class="detail-section-title">Contact Info</div>
      <div class="detail-grid">
        <div class="detail-field"><label>Phone</label><span>${escHtml(lead.phone || '—')}</span></div>
        <div class="detail-field"><label>Company</label><span>${escHtml(lead.company || '—')}</span></div>
        <div class="detail-field"><label>Source</label><span>${lead.source.replace(/_/g, ' ')}</span></div>
        <div class="detail-field"><label>Created</label><span class="ts">${formatDate(lead.created_at)}</span></div>
      </div>
    </div>

    ${lead.message ? `
    <div class="detail-section">
      <div class="detail-section-title">Message</div>
      <p style="font-size:.85rem;color:var(--text2);line-height:1.6">${escHtml(lead.message)}</p>
    </div>` : ''}

    <div class="detail-section">
      <div class="detail-section-title">Follow-up Notes (${(lead.notes || []).length})</div>
      <div class="note-form" style="margin-bottom:12px">
        <textarea id="note-input" placeholder="Add a note or follow-up…"></textarea>
        <div class="note-form-bottom">
          <div>
            <label style="font-size:.72rem;color:var(--text3);margin-right:6px">Follow-up date:</label>
            <input type="date" id="note-followup-date">
          </div>
          <button class="btn btn-primary btn-sm" onclick="addNote(${lead.id})">Add Note</button>
        </div>
      </div>
      <div class="notes-list" id="notes-list">
        ${renderNotes(lead.notes || [])}
      </div>
    </div>
  `;
}

function renderNotes(notes) {
  if (notes.length === 0) {
    return '<p style="font-size:.82rem;color:var(--text3);padding:8px 0">No notes yet. Add the first one above.</p>';
  }
  return notes.map(n => `
    <div class="note-card" id="note-${n.id}">
      <div class="note-meta">
        <span class="note-author">📝 ${escHtml(n.admin_name)}</span>
        <span class="note-time">${formatDate(n.created_at)}</span>
      </div>
      <div class="note-text">${escHtml(n.note)}</div>
      ${n.follow_up_date ? `<div class="note-followup">📅 Follow up: ${formatDateSimple(n.follow_up_date)}</div>` : ''}
    </div>
  `).join('');
}

function closeDetailPanel() {
  document.getElementById('detail-panel').classList.remove('open');
  state.detailLeadId = null;
}

// ── Update Status ─────────────────────────────────────────────
async function updateLeadStatus(id, status) {
  try {
    const res = await fetch(`${API}/api/leads/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status })
    });
    const data = await res.json();
    if (data.success) {
      toast('Status updated to ' + status, 'success');
      if (state.currentView === 'leads') loadLeads();
    } else {
      toast(data.message, 'error');
    }
  } catch {
    toast('Failed to update status.', 'error');
  }
}

// ── Add Note ──────────────────────────────────────────────────
async function addNote(leadId) {
  const note = document.getElementById('note-input').value.trim();
  const follow_up_date = document.getElementById('note-followup-date').value;

  if (!note) { toast('Please enter a note.', 'error'); return; }

  try {
    const res = await fetch(`${API}/api/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ lead_id: leadId, note, follow_up_date: follow_up_date || null })
    });
    const data = await res.json();
    if (data.success) {
      toast('Note added!', 'success');
      document.getElementById('note-input').value = '';
      document.getElementById('note-followup-date').value = '';
      // Reload the detail panel to refresh notes
      openLeadDetail(leadId);
    } else {
      toast(data.message, 'error');
    }
  } catch {
    toast('Failed to add note.', 'error');
  }
}

// ── Delete Lead ───────────────────────────────────────────────
function deleteLead(id, name) {
  openConfirmModal(
    `Delete lead "${name}"?`,
    'This action cannot be undone. All notes for this lead will also be deleted.',
    async () => {
      try {
        const res = await fetch(`${API}/api/leads/${id}`, {
          method: 'DELETE',
          credentials: 'include'
        });
        const data = await res.json();
        if (data.success) {
          toast('Lead deleted.', 'info');
          loadLeads();
          closeDetailPanel();
        } else {
          toast(data.message, 'error');
        }
      } catch {
        toast('Failed to delete lead.', 'error');
      }
    }
  );
}

// ── Add Lead Form ─────────────────────────────────────────────
async function handleAddLead(e) {
  e.preventDefault();
  const form = e.target;
  const btn = document.getElementById('add-lead-btn');

  const payload = {
    name: form.querySelector('[name=name]').value.trim(),
    email: form.querySelector('[name=email]').value.trim(),
    phone: form.querySelector('[name=phone]').value.trim(),
    company: form.querySelector('[name=company]').value.trim(),
    source: form.querySelector('[name=source]').value,
    message: form.querySelector('[name=message]').value.trim()
  };

  btn.innerHTML = '<span class="loading-spinner"></span> Saving…';
  btn.disabled = true;

  try {
    const res = await fetch(`${API}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      toast('Lead added successfully!', 'success');
      form.reset();
      navigateTo('leads');
    } else {
      toast(data.message, 'error');
    }
  } catch {
    toast('Failed to add lead.', 'error');
  } finally {
    btn.innerHTML = 'Add Lead';
    btn.disabled = false;
  }
}

// ── Filters ───────────────────────────────────────────────────
let searchTimer;
function handleSearch(value) {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.filters.search = value;
    loadLeads();
  }, 350);
}

function handleFilterChange(type, value) {
  state.filters[type] = value;
  loadLeads();
}

// ── Confirm Modal ─────────────────────────────────────────────
let confirmCallback = null;

function openConfirmModal(title, message, onConfirm) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-message').textContent = message;
  confirmCallback = onConfirm;
  document.getElementById('confirm-modal').classList.add('open');
}

function closeConfirmModal() {
  document.getElementById('confirm-modal').classList.remove('open');
  confirmCallback = null;
}

function executeConfirm() {
  if (confirmCallback) confirmCallback();
  closeConfirmModal();
}

// ── Toast Notifications ───────────────────────────────────────
function toast(message, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.classList.add('toast-fade');
    setTimeout(() => el.remove(), 300);
  }, 3500);
}

// ── Helpers ───────────────────────────────────────────────────
function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function formatDateSimple(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
