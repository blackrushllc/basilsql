/**
 * dashboard.js - Dashboard + Window Manager
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- Auth Guard ---
  if (!storage.get('localStorage.authToken')) {
    window.location.href = 'index.html';
    return;
  }

  // --- State ---
  let workspace = storage.get(EMC_CONFIG.storageKeyWorkspace, {
    activeView: 'dashboard',
    windows: [],
    zCounter: 100,
    activeConversationId: null,
    settings: { theme: 'dark', snap: true },
    filters: { dateRange: 'all', sqlLimit: '200', reseller: 'All', status: 'All' }
  });

  let quickReports = storage.get(EMC_CONFIG.storageKeyQuickReports, []);
  let recentPrompts = storage.get(EMC_CONFIG.storageKeyRecentPrompts, []);
  let currentAiModel = storage.get(EMC_CONFIG.storageKeyAiModel, 'gpt-4o');

  // --- Initialization ---
  loadKPIs();
  renderActivityFeed();
  renderSuggestedQuestions();
  renderFilters();
  renderQuickReports();
  renderRecentPrompts();
  updateView();
  
  // Update model UI
  const modelSelect = el('aiModelSelect');
  if (modelSelect) modelSelect.value = currentAiModel;
  const modelDisplay = el('currentModelDisplay');
  if (modelDisplay) modelDisplay.textContent = currentAiModel;

  on('aiModelSelect', 'change', (e) => {
    currentAiModel = e.target.value;
    storage.set(EMC_CONFIG.storageKeyAiModel, currentAiModel);
    if (modelDisplay) modelDisplay.textContent = currentAiModel;
  });

  const username = storage.get('localStorage.username');
  if (username) {
    const userBtn = el('userBtn');
    if (userBtn) userBtn.textContent = username + ' ▾';
  }
  
  // Render existing windows
  workspace.windows.forEach(win => {
    if (!win.minimized) createWinElement(win);
    renderTaskPill(win);
  });

  // --- Event Listeners ---
  on('openDesktop', 'click', () => { workspace.activeView = 'desktop'; saveState(); updateView(); });
  on('openDesktop2', 'click', () => { workspace.activeView = 'desktop'; saveState(); updateView(); });
  on('backToDashboard', 'click', () => { workspace.activeView = 'dashboard'; saveState(); updateView(); });
  on('resetDesktop', 'click', () => {
    if (confirm('Reset all windows?')) {
      workspace.windows = [];
      document.getElementById('desktop').innerHTML = '';
      document.getElementById('taskbar').innerHTML = '';
      saveState();
    }
  });

  on('runPrompt', 'click', () => {
    const prompt = el('globalPrompt').value.trim();
    if (prompt) {
      updateRecentPrompts(prompt);
      createQueryWindow(prompt);
    }
  });

  on('logout', 'click', () => {
    storage.remove('localStorage.authToken');
    window.location.href = 'index.html';
  });

  on('clearSqlLog', 'click', () => {
    const content = el('sqlLogContent');
    if (content) content.innerHTML = '';
    el('sqlLog').classList.add('hidden');
  });

  on('recalculateKpis', 'click', () => fetchKPIs(true));

  on('tileWindows', 'click', tileWindows);
  on('cascadeWindows', 'click', cascadeWindows);

  on('editAiKnowledge', 'click', async () => {
    const resp = await appFetch('/api/basilsql-dashboard/cgi/api/knowledge.basil');
    const initial = resp && resp.ok ? (resp.knowledge || '') : '';
    openFileModal('AI Onboarding — Knowledge Sheet', initial, '/api/basilsql-dashboard/cgi/api/knowledge.basil', 'knowledge');
  });

  on('editAiQuickref', 'click', async () => {
    const resp = await appFetch('/api/basilsql-dashboard/cgi/api/quickref.basil');
    const initial = resp && resp.ok ? (resp.schema || '') : '';
    openFileModal('AI Quickref — Schema Reference', initial, '/api/basilsql-dashboard/cgi/api/quickref.basil', 'schema');
  });

  on('returnToApp', 'click', () => {
    window.location.href = 'https://app.basilsql.com/home';
  });

  function openFileModal(title, initialText, apiEndpoint, fieldName) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.id = 'aiFileModal';

    const dialog = document.createElement('div');
    dialog.className = 'modal';

    const header = document.createElement('div');
    header.className = 'modal-header';
    header.innerHTML = `<div>${title}</div>`;

    const body = document.createElement('div');
    body.className = 'modal-body';

    const textarea = document.createElement('textarea');
    textarea.value = initialText || '';
    textarea.setAttribute('aria-label', title);
    body.appendChild(textarea);

    const footer = document.createElement('div');
    footer.className = 'modal-footer';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'btn btn-secondary';
    cancelBtn.textContent = 'Cancel';

    const saveBtn = document.createElement('button');
    saveBtn.className = 'btn btn-primary';
    saveBtn.textContent = 'Save';

    footer.appendChild(cancelBtn);
    footer.appendChild(saveBtn);

    dialog.appendChild(header);
    dialog.appendChild(body);
    dialog.appendChild(footer);
    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);

    // Focus textarea at end
    setTimeout(() => {
      textarea.focus();
      try {
        textarea.selectionStart = textarea.value.length;
        textarea.selectionEnd = textarea.value.length;
      } catch (e) {}
    }, 0);

    function close() {
      window.removeEventListener('keydown', onKey);
      backdrop.remove();
    }

    async function save() {
      saveBtn.disabled = true;
      cancelBtn.disabled = true;
      try {
        const payload = {};
        payload[fieldName] = textarea.value;
        const saveResp = await appFetch(apiEndpoint, {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        if (saveResp && saveResp.ok) {
          showToast('Updated successfully!');
          close();
        } else {
          showToast('Failed to save. Please try again.');
          saveBtn.disabled = false;
          cancelBtn.disabled = false;
        }
      } catch (e) {
        console.error('Failed saving file', e);
        showToast('Error saving.');
        saveBtn.disabled = false;
        cancelBtn.disabled = false;
      }
    }

    function onKey(e) {
      if (e.key === 'Escape') close();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
    }

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    cancelBtn.addEventListener('click', close);
    saveBtn.addEventListener('click', save);
    window.addEventListener('keydown', onKey);
  }

  on('userBtn', 'click', () => el('userDropdown').classList.toggle('hidden'));
  on('newWindowMenu', 'click', () => createQueryWindow('New Query'));

  on('newChatWin', 'click', () => {
    // Resume current if exists, or start new
    if (workspace.activeConversationId) {
      const existing = workspace.windows.find(w => w.type === 'chat' && w.conversation_id === workspace.activeConversationId);
      if (existing) {
        showWin(existing.id);
        return;
      }
      createChatWindow('', '', workspace.activeConversationId);
    } else {
      createChatWindow();
    }
  });

  on('startNewChat', 'click', () => {
    workspace.activeConversationId = null;
    createChatWindow('', '', null, 'New Chat');
    saveState();
  });

  on('newTableWin', 'click', () => createQueryWindow('Show patients added this month', 'table'));
  on('newSummaryWin', 'click', () => createQueryWindow('Count how many patients we have', 'summary'));
  on('newChartWin', 'click', () => createQueryWindow('Show me a chart of 5 random pet names with random counts', 'chart'));

  // --- Dashboard Logic ---
  async function loadKPIs() {
    const cached = storage.get('emcDesk.kpis');
    if (cached) {
      renderKPIs(cached.kpis, cached.timestamp);
    }
    fetchKPIs();
    loadChatHistory();
  }

  async function fetchKPIs(isForced = false) {
    if (isForced) showToast('Recalculating KPIs...');
    try {
      const resp = await appFetch('/api/basilsql-dashboard/cgi/api/kpis.basil');
      if (resp.ok) {
        storage.set('emcDesk.kpis', { kpis: resp.kpis, timestamp: resp.timestamp });
        renderKPIs(resp.kpis, resp.timestamp);
        if (isForced) showToast('KPIs updated');
      }
    } catch (e) {
      console.error('Failed to fetch KPIs', e);
    }
  }

  function renderKPIs(kpis, timestamp) {
    if (!kpis) return;
    const grid = el('kpiGrid');
    grid.innerHTML = kpis.map(k => `
      <div class="kpi-card">
        <div class="muted small">${k.label}</div>
        <div class="value">${k.value || 0}</div>
        <div class="delta small muted">Last updated: ${timestamp || 'now'}</div>
      </div>
    `).join('');

    // Trend tiles (keep static for now as mock)
    const trendGrid = el('trendTiles');
    trendGrid.innerHTML = `
      <div class="chart-tile">
        <h4>Appointments per week</h4>
        <div class="bar-chart">
          ${[40, 60, 45, 80, 55, 70].map(v => `<div class="bar-item" style="height: ${v}%"></div>`).join('')}
        </div>
      </div>
      <div class="chart-tile">
        <h4>No-Shows per week</h4>
        <div class="bar-chart">
          ${[10, 15, 8, 20, 12, 18].map(v => `<div class="bar-item" style="height: ${v}%"></div>`).join('')}
        </div>
      </div>
    `;
  }

  function renderActivityFeed() {
    const feed = el('activityFeed');
    const events = [
      { text: 'Export completed: No-shows Jan', time: '5m ago' },
      { text: 'Saved artifact: Missing paperwork by chiro', time: '2h ago' },
      { text: 'Ran query: approvals last 30 days', time: 'Yesterday' },
      { text: 'New customer: CUST-1045', time: 'Yesterday' }
    ];
    feed.innerHTML = events.map(e => `
      <div class="feed-item">
        <div>${e.text}</div>
        <div class="muted small">${e.time}</div>
      </div>
    `).join('');
  }

  async function loadChatHistory() {
    const container = el('chatHistory');
    if (!container) return;
    try {
      const user = storage.get('localStorage.username', 'guest');
      const resp = await appFetch('/api/basilsql-dashboard/cgi/api/conversations.basil', {
        method: 'POST',
        body: JSON.stringify({ user })
      });
      if (resp && Array.isArray(resp)) {
        renderChatHistory(resp);
      }
    } catch (e) {
      console.error('Failed to load chat history', e);
    }
  }

  function renderChatHistory(history) {
    const container = el('chatHistory');
    if (!container || !history) return;

    if (history.length === 0) {
      container.innerHTML = '<div class="muted small p-2">No recent chats</div>';
      return;
    }

    const displayHistory = history.slice(0, 10);

    container.innerHTML = displayHistory.map(c => `
      <div class="list-item clickable chat-history-item" data-conv-id="${c.conversation_id}">
        <div class="title text-truncate"><span class="chat-icon">💬</span> ${c.title || 'Untitled Chat'}</div>
        <div class="meta muted x-small">${formatRelativeTime(c.last_updated)}</div>
      </div>
    `).join('');

    if (history.length > 10) {
      const seeAll = document.createElement('div');
      seeAll.className = 'list-item clickable muted small text-center';
      seeAll.textContent = 'See all chats...';
      seeAll.onclick = () => showAllChatsDialog(history);
      container.appendChild(seeAll);
    }

    container.querySelectorAll('.chat-history-item').forEach(item => {
      item.addEventListener('click', () => {
        const convId = item.dataset.convId;
        const title = item.querySelector('.title').textContent;
        workspace.activeConversationId = convId;
        saveState();
        
        // Check if already open
        const existing = workspace.windows.find(w => w.type === 'chat' && w.conversation_id === convId);
        if (existing) {
          showWin(existing.id);
        } else {
          createChatWindow('', '', convId, title);
        }
      });
    });
  }

  async function renderSuggestedQuestions() {
    let questions = [];
    try {
        const reports = await appFetch('assets/reports.json');
        questions = reports.suggested_questions || [];
    } catch (e) {
        console.warn('Failed to load suggested questions from reports.json');
    }
    
    if (questions.length === 0) {
        questions = [
          "Show me patients with balance over 5000",
          "Top 5 chiropractors by volume"
        ];
    }
    
    const container = el('suggestedQuestions');
    if (!container) return;
    
    container.innerHTML = questions.map(q => `
      <div class="suggested-row">
        <div class="actions">
          <button class="btn btn-ghost btn-sm btn-icon-only" data-type="table" title="Ask as Table">📑</button>
          <button class="btn btn-ghost btn-sm btn-icon-only" data-type="chart" title="Ask as Chart">📈</button>
          <button class="btn btn-ghost btn-sm btn-icon-only" data-type="summary" title="Ask as Summary">📝</button>
        </div>
        <div class="question-text">${q}</div>
      </div>
    `).join('');

    container.querySelectorAll('.btn-icon-only').forEach(btn => {
      btn.addEventListener('click', () => {
        const row = btn.closest('.suggested-row');
        const text = row.querySelector('.question-text').textContent;
        const type = btn.dataset.type;
        createQueryWindow(text, type);
      });
    });

    container.querySelectorAll('.question-text').forEach(txt => {
       txt.addEventListener('click', () => createQueryWindow(txt.textContent, 'table'));
    });
  }

  function renderFilters() {
    const resellers = ['All', ...window.MOCK_DATA.resellers];
    el('resellerFilter').innerHTML = resellers.map(r => `<option value="${r}">${r}</option>`).join('');
    const statuses = ['All', ...window.MOCK_DATA.statuses];
    el('statusFilter').innerHTML = statuses.map(s => `<option value="${s}">${s}</option>`).join('');

    // Restore from workspace
    if (!workspace.filters) workspace.filters = { dateRange: 'all', sqlLimit: '200', reseller: 'All', status: 'All' };
    el('dateRange').value = workspace.filters.dateRange || 'all';
    el('sqlLimit').value = workspace.filters.sqlLimit || '200';
    el('resellerFilter').value = workspace.filters.reseller || 'All';
    el('statusFilter').value = workspace.filters.status || 'All';

    // Persist changes
    ['dateRange', 'sqlLimit', 'resellerFilter', 'statusFilter'].forEach(id => {
      on(id, 'change', () => {
        const key = id === 'resellerFilter' ? 'reseller' : (id === 'statusFilter' ? 'status' : id);
        workspace.filters[key] = el(id).value;
        saveState();
      });
    });
  }

  function tileWindows() {
    const wins = workspace.windows.filter(w => !w.minimized);
    if (wins.length === 0) return;
    const desktop = el('desktop');
    const dw = desktop.clientWidth, dh = desktop.clientHeight;
    const cols = Math.ceil(Math.sqrt(wins.length));
    const rows = Math.ceil(wins.length / cols);
    const winW = Math.floor(dw / cols), winH = Math.floor(dh / rows);
    wins.forEach((win, i) => {
      win.x = (i % cols) * winW; win.y = Math.floor(i / cols) * winH;
      win.w = winW; win.h = winH; win.maximized = false;
      const winEl = document.getElementById(win.id);
      if (winEl) {
        winEl.style.left = win.x + 'px'; winEl.style.top = win.y + 'px';
        winEl.style.width = win.w + 'px'; winEl.style.height = win.h + 'px';
        winEl.classList.remove('maximized');
      }
    });
    saveState();
    renderTaskPills();
  }

  function cascadeWindows() {
    const wins = workspace.windows.filter(w => !w.minimized);
    if (wins.length === 0) return;
    const offset = 30;
    wins.forEach((win, i) => {
      win.x = 20 + (i * offset); win.y = 20 + (i * offset);
      win.w = 600; win.h = 400; win.maximized = false;
      win.z = ++workspace.zCounter;
      const winEl = document.getElementById(win.id);
      if (winEl) {
        winEl.style.left = win.x + 'px'; winEl.style.top = win.y + 'px';
        winEl.style.width = win.w + 'px'; winEl.style.height = win.h + 'px';
        winEl.style.zIndex = win.z; winEl.classList.remove('maximized');
      }
    });
    saveState();
    renderTaskPills();
  }

  function renderQuickReports() {
    const list = el('quickReports');
    if (!list) return;

    if (quickReports.length === 0) {
      list.innerHTML = '<div class="muted small p-2">No saved reports</div>';
      return;
    }

    list.innerHTML = quickReports.map(a => `
      <div class="list-item clickable report-item" data-art-id="${a.id}">
        <div class="title text-truncate">
          <span class="report-icon">${getIcon(a.type)}</span>
          <span>${a.title}</span>
        </div>
        <div class="meta muted x-small">${formatRelativeTime(a.createdAt)}</div>
      </div>
    `).join('');

    list.querySelectorAll('.report-item').forEach(item => {
      item.addEventListener('click', () => {
        const id = item.dataset.artId;
        const art = quickReports.find(a => a.id === id);
        if (art) {
          createQueryWindow(art.prompt, art.type);
        }
      });
    });
  }

  function renderRecentPrompts() {
    const list = el('recentPrompts');
    if (!list) return;

    if (recentPrompts.length === 0) {
      list.innerHTML = '<div class="muted small p-2">No recent prompts</div>';
      return;
    }

    const displayPrompts = recentPrompts.slice(0, 10);

    list.innerHTML = displayPrompts.map(p => `
      <div class="list-item clickable prompt-item">
        <div class="title text-truncate"><span class="search-icon">🔍</span> ${p}</div>
      </div>
    `).join('');

    if (recentPrompts.length > 10) {
      const seeAll = document.createElement('div');
      seeAll.className = 'list-item clickable muted small text-center';
      seeAll.textContent = 'See all prompts...';
      seeAll.onclick = () => showAllPromptsDialog(recentPrompts);
      list.appendChild(seeAll);
    }

    list.querySelectorAll('.prompt-item').forEach(item => {
      item.addEventListener('click', () => {
        const prompt = item.querySelector('.title').textContent;
        createQueryWindow(prompt);
      });
    });
  }

  function updateRecentPrompts(prompt) {
    if (!prompt) return;
    // Keep it unique: remove if already exists, then unshift
    recentPrompts = recentPrompts.filter(p => p.toLowerCase() !== prompt.toLowerCase());
    recentPrompts.unshift(prompt);
    // Limit is done during rendering, but we can also limit storage
    if (recentPrompts.length > 50) recentPrompts = recentPrompts.slice(0, 50);
    
    storage.set(EMC_CONFIG.storageKeyRecentPrompts, recentPrompts);
    renderRecentPrompts();
  }

  function updateView() {
    if (workspace.activeView === 'dashboard') {
      el('dashboardView').classList.remove('hidden');
      el('desktopView').classList.add('hidden');
    } else {
      el('dashboardView').classList.add('hidden');
      el('desktopView').classList.remove('hidden');
    }
  }

  // --- Window Manager ---

  function showWin(id) {
    const win = workspace.windows.find(w => w.id === id);
    if (!win) return;
    if (win.minimized) {
      win.minimized = false;
      createWinElement(win);
    }
    focusWin(id);
    workspace.activeView = 'desktop';
    updateView();
  }

  function updateWinTitle(winId, newTitle) {
    const win = workspace.windows.find(w => w.id === winId);
    if (!win) return;
    win.title = truncateTitle(newTitle);
    const winEl = document.querySelector(`[data-win-id="${winId}"]`);
    if (winEl) winEl.querySelector('.win-text').textContent = win.title;
    renderTaskPill(win);
    saveState();
  }

  async function renameConversation(convId, newTitle) {
    const token = localStorage.getItem(EMC_CONFIG.storageKeyToken);
    const user = storage.get('localStorage.username');
    try {
      const resp = await fetch('/api/basilsql-dashboard/cgi/api/chat.basil', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ conversation_id: convId, new_title: newTitle, user: user || 'guest' })
      });
      const data = await resp.json();
      if (data.ok) {
        // Update all windows with this convId
        workspace.windows.forEach(w => {
          if (w.conversation_id === convId) {
            updateWinTitle(w.id, newTitle);
          }
        });
        loadChatHistory();
      }
    } catch (e) {
      console.error('Rename failed', e);
    }
  }

  function truncateTitle(text, limit = 60) {
    if (!text) return '';
    const cleanText = text.replace(/\s+/g, ' ').trim();
    if (cleanText.length <= limit) return cleanText;
    return cleanText.substring(0, limit - 3) + '...';
  }

  function createQueryWindow(prompt, kindHint = 'table') {
    const id = 'win-' + Math.random().toString(36).substr(2, 9);
    const win = {
      id,
      type: kindHint,
      title: truncateTitle(prompt),
      prompt: prompt,
      model: currentAiModel, // Capture currently selected model
      x: 100 + (workspace.windows.length * 24),
      y: 100 + (workspace.windows.length * 24),
      w: 600,
      h: 400,
      z: ++workspace.zCounter,
      minimized: false,
      maximized: false,
      lastResult: null
    };

    workspace.windows.push(win);
    workspace.activeView = 'desktop';
    saveState();
    updateView();
    createWinElement(win);
    renderTaskPill(win);
    runQuery(win.id);
  }

  function createChatWindow(prompt = '', context = '', conversation_id = '', title = 'AI Chat') {
    // If we have an active conversation and no ID was explicitly passed, use it
    if (!conversation_id && workspace.activeConversationId) {
      conversation_id = workspace.activeConversationId;
    }

    const id = 'win-' + Math.random().toString(36).substr(2, 9);
    const win = {
      id,
      type: 'chat',
      title: title ? truncateTitle(title) : 'AI Chat',
      prompt: prompt,
      context: context,
      conversation_id: conversation_id || null,
      model: currentAiModel, // Capture currently selected model for new conversation
      history: [],
      x: 120 + (workspace.windows.length * 24),
      y: 120 + (workspace.windows.length * 24),
      w: 460,
      h: 550,
      z: ++workspace.zCounter,
      minimized: false,
      maximized: false
    };

    workspace.windows.push(win);
    workspace.activeView = 'desktop';
    saveState();
    updateView();
    createWinElement(win);
    renderTaskPill(win);
    if (prompt) sendChatMessage(win.id, prompt);
  }

  function createWinElement(win) {
    const desktop = el('desktop');
    const div = document.createElement('div');
    div.id = win.id;
    div.className = 'win' + (win.maximized ? ' maximized' : '');
    div.dataset.winId = win.id;
    div.style.left = win.x + 'px';
    div.style.top = win.y + 'px';
    div.style.width = win.w + 'px';
    div.style.height = win.h + 'px';
    div.style.zIndex = win.z;

    div.innerHTML = `
      <div class="win-titlebar">
        <div class="win-title">
          <span class="win-icon">${getIcon(win.type)}</span>
          <span class="win-text">${win.title}</span>
        </div>
        <div class="win-controls">
          <button class="win-btn" data-action="min">—</button>
          <button class="win-btn" data-action="max">▢</button>
          <button class="win-btn danger" data-action="close">✕</button>
        </div>
      </div>
      ${win.type === 'chat' ? '' : `
      <div class="win-header">
        <textarea class="win-prompt" rows="2">${win.prompt}</textarea>
        <div class="win-actions">
          <button class="btn btn-primary btn-sm" data-action="run">Run</button>
          <button class="btn btn-secondary btn-sm" data-action="save">Save</button>
          <button class="btn btn-ghost btn-sm" data-action="dup">Duplicate</button>
          <button class="btn btn-ghost btn-sm" data-action="chatAbout" title="Chat About This">💬 Chat About This</button>
          <div class="menu-wrap">
            <button class="btn btn-ghost btn-sm" data-action="exportMenu">Export ▾</button>
            <div class="menu hidden">
              <button class="menu-item" data-action="exportCsv">CSV</button>
              <button class="menu-item" data-action="exportPdf">PDF</button>
              <button class="menu-item" data-action="exportTxt">Text</button>
            </div>
          </div>
          <button class="btn btn-ghost btn-sm" data-action="sql">SQL</button>
          <button class="btn btn-ghost btn-sm" data-action="delete">Delete</button>
        </div>
        <div class="win-meta muted small">
          <span class="meta-left">Last run: <span class="last-run">${win.lastRunAt || 'never'}</span></span>
          <span class="meta-right">Rows: <span class="row-count">${win.lastResult?.rowCount || '—'}</span></span>
        </div>
        <div class="win-sql hidden small mono" style="margin-top:0.5rem; padding:0.5rem; background:var(--panel2); border-radius:4px; border:1px solid var(--border); white-space:pre-wrap; word-break:break-all;">
          ${win.lastResult?.sql || ''}
        </div>
      </div>
      `}
      <div class="win-body">
        ${win.type === 'chat' ? renderChat(win) : renderResult(win.lastResult)}
      </div>
      <div class="win-resize-handle" title="Resize"></div>
    `;

    desktop.appendChild(div);
    attachWinEvents(div, win);
  }

  function attachWinEvents(el, win) {
    const titlebar = el.querySelector('.win-titlebar');
    
    // Rename title on click
    const titleText = el.querySelector('.win-text');
    titleText.style.cursor = 'pointer';
    titleText.title = 'Click to rename';
    titleText.onclick = async (e) => {
      e.stopPropagation();
      const newTitle = prompt('Rename:', win.title);
      if (newTitle && newTitle !== win.title) {
        if (win.type === 'chat' && win.conversation_id) {
          await renameConversation(win.conversation_id, newTitle);
        } else {
          updateWinTitle(win.id, newTitle);
        }
      }
    };

    // Dragging
    titlebar.onmousedown = (e) => {
      if (e.target.closest('.win-controls')) return;
      focusWin(win.id);
      let startX = e.clientX;
      let startY = e.clientY;
      let startLeft = win.x;
      let startTop = win.y;

      document.onmousemove = (e) => {
        if (win.maximized) return;
        win.x = startLeft + (e.clientX - startX);
        win.y = startTop + (e.clientY - startY);
        el.style.left = win.x + 'px';
        el.style.top = win.y + 'px';
      };
      document.onmouseup = () => {
        document.onmousemove = null;
        saveState();
      };
    };

    // Resizing
    const handle = el.querySelector('.win-resize-handle');
    handle.onmousedown = (e) => {
      e.stopPropagation();
      let startW = win.w;
      let startH = win.h;
      let startX = e.clientX;
      let startY = e.clientY;

      document.onmousemove = (e) => {
        win.w = Math.max(320, startW + (e.clientX - startX));
        win.h = Math.max(200, startH + (e.clientY - startY));
        el.style.width = win.w + 'px';
        el.style.height = win.h + 'px';
      };
      document.onmouseup = () => {
        document.onmousemove = null;
        saveState();
      };
    };

    // Click to focus
    el.onclick = () => focusWin(win.id);

    // Actions
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'close' || action === 'delete') {
        workspace.windows = workspace.windows.filter(w => w.id !== win.id);
        el.remove();
        document.querySelector(`[data-task-id="${win.id}"]`)?.remove();
        saveState();
      } else if (action === 'min') {
        win.minimized = true;
        el.remove();
        saveState();
        renderTaskPills();
      } else if (action === 'max') {
        win.maximized = !win.maximized;
        el.classList.toggle('maximized');
        saveState();
      } else if (action === 'dup') {
        createQueryWindow(win.prompt, win.type);
      } else if (action === 'chatAbout') {
        const context = win.lastResult ? JSON.stringify(win.lastResult) : '';
        createChatWindow(`Let's discuss this ${win.type}.`, context);
      } else if (action === 'run') {
        win.prompt = el.querySelector('.win-prompt').value;
        runQuery(win.id);
      } else if (action === 'save') {
        saveArtifact(win);
      } else if (action === 'sql') {
        el.querySelector('.win-sql').classList.toggle('hidden');
      } else if (action === 'exportMenu') {
        el.querySelector('.menu').classList.toggle('hidden');
      } else if (action?.startsWith('export')) {
        runExport(win, action.replace('export', '').toLowerCase());
      }
    });

    if (win.type === 'chat') {
      updateChatUI(win.id);
    }

    // Double click title to maximize
    titlebar.ondblclick = () => {
      win.maximized = !win.maximized;
      el.classList.toggle('maximized');
      saveState();
    };
  }

  function renderTaskPills() {
    const taskbar = el('taskbar');
    if (!taskbar) return;
    taskbar.innerHTML = '';
    workspace.windows.forEach(win => renderTaskPill(win));
  }

  function renderTaskPill(win) {
    let pill = document.querySelector(`[data-task-id="${win.id}"]`);
    if (!pill) {
      pill = document.createElement('div');
      pill.className = 'task-pill';
      pill.dataset.taskId = win.id;
      el('taskbar').appendChild(pill);
      pill.onclick = () => {
        const topWinId = getTopWinId();
        if (win.minimized) {
          win.minimized = false;
          createWinElement(win);
          focusWin(win.id);
        } else if (topWinId === win.id) {
          win.minimized = true;
          const winEl = document.getElementById(win.id);
          if (winEl) winEl.remove();
          renderTaskPills();
        } else {
          focusWin(win.id);
        }
        saveState();
      };
    }
    pill.textContent = win.title;
    const topId = getTopWinId();
    if (topId === win.id && !win.minimized) pill.classList.add('active');
    else pill.classList.remove('active');
  }

  function getTopWinId() {
    const visible = workspace.windows.filter(w => !w.minimized);
    if (visible.length === 0) return null;
    return visible.sort((a, b) => b.z - a.z)[0].id;
  }

  function focusWin(id) {
    const win = workspace.windows.find(w => w.id === id);
    if (win) {
      win.z = ++workspace.zCounter;
      const winEl = document.getElementById(id);
      if (winEl) winEl.style.zIndex = win.z;
      saveState();
      renderTaskPills();
    }
  }

  async function runQuery(id) {
    const win = workspace.windows.find(w => w.id === id);
    const winEl = document.querySelector(`[data-win-id="${id}"]`);
    if (!winEl) return;

    const body = winEl.querySelector('.win-body');
    body.innerHTML = '<div class="muted">Thinking...</div>';

    // Filters caveat
    const dr = el('dateRange').options[el('dateRange').selectedIndex].text;
    const res = el('resellerFilter').value;
    const stat = el('statusFilter').value;
    const limit = el('sqlLimit').value;
    
    let filtersCaveat = `\n\n(Note: User has sidebar filters set to: Date Range=${dr}, Reseller=${res}, Status=${stat}. This may or may not apply to the current query, but consider it a suggestion.)`;
    const fullPrompt = win.prompt + filtersCaveat;

    try {
      const resp = await appFetch('/api/basilsql-dashboard/cgi/api/query.basil', {
        method: 'POST',
        body: JSON.stringify({
          prompt: fullPrompt,
          kind: win.type,
          conversation_id: workspace.activeConversationId || '',
          model: win.model || currentAiModel,
          limit: parseInt(limit) || 0,
          context: {
            dateRangeDays: el('dateRange').value,
            reseller: el('resellerFilter').value,
            status: el('statusFilter').value
          }
        })
      });

      if (resp.ok) {
        if (resp.sql) {
          console.log(`SQL [${id}]:`, resp.sql);
          appendToSqlLog(resp.sql, id);
        }
        // If the API returns rows directly, we wrap it in a result object
        win.lastResult = {
          kind: resp.kind || win.type || 'table',
          rows: resp.rows || [],
          columns: resp.columns || (resp.rows?.length ? Object.keys(resp.rows[0]).map(k => ({key: k, label: k})) : []),
          rowCount: resp.rows?.length || 0,
          sql: resp.sql,
          title: resp.title || '',
          explanation: resp.explanation || '',
          artifact_id: resp.artifact_id
        };
        win.title = truncateTitle(win.prompt); // Or get a better title from AI if we had a two-pass
        win.lastRunAt = new Date().toLocaleTimeString();
        winEl.querySelector('.win-text').textContent = win.title;
        winEl.querySelector('.last-run').textContent = win.lastRunAt;
        winEl.querySelector('.row-count').textContent = win.lastResult.rowCount || '0';
        const sqlEl = winEl.querySelector('.win-sql');
        if (sqlEl) sqlEl.textContent = win.lastResult.sql || '';
        body.innerHTML = renderResult(win.lastResult);
        saveState();
        renderTaskPills();
      } else {
        body.innerHTML = `<div class="alert alert-danger">${resp.error || 'Unknown error'}</div>`;
      }
    } catch (e) {
      body.innerHTML = `<div class="alert alert-danger">Fetch failed: ${e.message}</div>`;
    }
  }

  function renderResult(res) {
    if (!res) return '<div class="muted">No data. Click Run.</div>';
    
    // Auto-detect kind if not specified but we have rows
    const kind = res.kind || (res.rows ? 'table' : 'summary');

    if (kind === 'table') {
      if (!res.rows || res.rows.length === 0) return '<div class="muted">Empty result set.</div>';
      
      // Normalize columns: can be array of strings or array of {key, label}
      let cols = res.columns;
      if (!cols && res.rows[0]) {
        cols = Object.keys(res.rows[0]);
      }
      if (!cols) cols = [];
      
      const colDefs = cols.map(c => {
        if (typeof c === 'string') return { key: c, label: c };
        return c;
      });

      return `
        <table>
          <thead>
            <tr>${colDefs.map(c => `<th>${c.label}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${res.rows.map(r => `
              <tr>
                ${colDefs.map((c, i) => {
                  // Handle both object rows and array rows
                  const val = (Array.isArray(r) ? r[i] : r[c.key]);
                  return `<td>${val !== null && val !== undefined ? val : ''}</td>`;
                }).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
    if (kind === 'summary') {
      let body = `<div class="summary-text">${res.explanation || res.text || 'Summary Report'}</div>`;
      if (res.rows && res.rows.length > 0) {
        body += `<div class="summary-content" style="padding: 15px; line-height: 1.6;">`;
        res.rows.forEach(r => {
          const vals = Object.values(r).join(' - ');
          body += `<div class="summary-row" style="margin-bottom: 8px; border-bottom: 1px solid #f0f0f0; padding-bottom: 4px;">• ${vals}</div>`;
        });
        body += `</div>`;
      } else if (res.bullets) {
        body += `<ul class="summary-bullets">${res.bullets.map(b => `<li>${b}</li>`).join('')}</ul>`;
      }
      return body;
    }
    if (kind === 'chart') {
      if (!res.rows || res.rows.length === 0) return '<div class="muted">No data for chart.</div>';
      
      const keys = Object.keys(res.rows[0]);
      const labelKey = keys[0];
      const valueKey = keys[1] || keys[0];
      
      const labels = res.rows.map(r => r[labelKey]);
      const values = res.rows.map(r => parseFloat(r[valueKey]) || 0);
      const total = values.reduce((a, b) => a + b, 0);

      // Simple Pie Chart (CSS conic-gradient) if specifically requested
      const title = res.title || '';
      const explanation = res.explanation || '';
      const isPie = (title + explanation).toLowerCase().includes('pie');
      
      if (isPie && total > 0) {
          let currentPercent = 0;
          const colors = ['#4a90e2', '#50e3c2', '#f5a623', '#d0021b', '#9013fe', '#b8e986', '#bd10e0'];
          const gradientParts = values.map((v, i) => {
              const start = currentPercent;
              const percent = (v / total) * 100;
              currentPercent += percent;
              return `${colors[i % colors.length]} ${start}% ${currentPercent}%`;
          });
          
          return `
            <div class="chart-container" style="padding: 20px; display: flex; flex-direction: column; align-items: center; height: 100%; overflow-y: auto;">
              <div class="pie-chart" style="width: 180px; height: 180px; border-radius: 50%; background: conic-gradient(${gradientParts.join(', ')}); box-shadow: 0 4px 10px rgba(0,0,0,0.1); margin-bottom: 20px;"></div>
              <div class="legend" style="width: 100%; display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; font-size: 11px;">
                ${labels.map((l, i) => `
                  <div style="display: flex; align-items: center; gap: 6px; padding: 4px; border: 1px solid #f0f0f0; border-radius: 4px;">
                    <div style="width: 10px; height: 10px; background: ${colors[i % colors.length]}; border-radius: 2px; flex-shrink: 0;"></div>
                    <span class="text-truncate" title="${l}">${l}</span>
                    <span style="margin-left: auto; font-weight: bold;">${Math.round((values[i]/total)*100)}%</span>
                  </div>
                `).join('')}
              </div>
              <div class="muted small" style="margin-top: 20px; text-align: center;">${res.explanation || ''}</div>
            </div>
          `;
      }

      // Simple Histogram/Bar Chart
      const maxVal = Math.max(...values, 1);
      return `
        <div class="chart-container" style="padding: 20px; height: 100%; overflow-y: auto;">
          <div class="bar-chart" style="height: 200px; display: flex; align-items: flex-end; gap: 8px; padding-bottom: 25px; border-bottom: 2px solid #ddd; position: relative; margin-top: 20px;">
            ${values.map((v, i) => `
              <div class="bar-item" style="flex: 1; height: ${(v / maxVal) * 100}%; background: #4a90e2; position: relative; min-width: 30px;" title="${labels[i]}: ${v}">
                <div style="position: absolute; bottom: -22px; left: 50%; transform: translateX(-50%); font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; font-weight: bold;">${labels[i]}</div>
                <div style="position: absolute; top: -18px; left: 50%; transform: translateX(-50%); font-size: 10px; color: #666;">${v}</div>
              </div>
            `).join('')}
          </div>
          <div class="muted small" style="margin-top: 30px; text-align: center;">${res.explanation || ''}</div>
        </div>
      `;
    }
    return '<div class="muted">Unknown result type.</div>';
  }

  async function runExport(win, format) {
    if (!win.lastResult || !win.lastResult.artifact_id) {
      showToast('Run query first to generate artifact');
      return;
    }
    const aid = win.lastResult.artifact_id;
    const url = `/api/basilsql-dashboard/cgi/api/export.basil`;
    
    showToast('Preparing export...');
    
    try {
      const token = localStorage.getItem(EMC_CONFIG.storageKeyToken);
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ artifact_id: aid, format: format })
      });
      
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        alert('Export failed: ' + (err.error || response.statusText));
        return;
      }
      
      const blob = await response.blob();
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `basilsql_${aid}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast('Export complete');
    } catch (e) {
      alert('Export error: ' + e.message);
    }
  }

  function saveArtifact(win) {
    const artifact = {
      id: 'art-' + Date.now(),
      title: win.title,
      prompt: win.prompt,
      type: win.type,
      createdAt: new Date().toISOString()
    };
    quickReports.unshift(artifact);
    storage.set(EMC_CONFIG.storageKeyQuickReports, quickReports);
    renderQuickReports();
    showToast('Artifact saved!');
  }

  function saveState() {
    storage.set(EMC_CONFIG.storageKeyWorkspace, workspace);
  }

  function getIcon(type) {
    const icons = { table: '📑', chart: '📈', summary: '📝', chat: '💬', export_job: '📦' };
    return icons[type] || '📄';
  }

  function renderChat(win) {
    let historyHtml = win.history.map(m => `
      <div class="chat-msg ${m.role}">
        <div class="chat-role">${m.role === 'user' ? 'You' : 'Assistant'}</div>
        <div class="chat-text">${m.text.replace(/\n/g, '<br>')}</div>
      </div>
    `).join('');

    return `
      <div class="chat-container">
        <div class="chat-history">${historyHtml || '<div class="muted small">Start a conversation...</div>'}</div>
        <div class="chat-input-wrap">
          <textarea class="chat-input" placeholder="Ask about the data..."></textarea>
          <button class="btn btn-primary btn-sm" data-action="chat-send">Send</button>
        </div>
      </div>
    `;
  }

  function updateChatUI(winId) {
    const winEl = document.querySelector(`[data-win-id="${winId}"]`);
    if (!winEl) return;
    const win = workspace.windows.find(w => w.id === winId);
    if (!win) return;
    
    const body = winEl.querySelector('.win-body');
    body.innerHTML = renderChat(win);
    
    const history = body.querySelector('.chat-history');
    history.scrollTop = history.scrollHeight;
    
    const input = body.querySelector('.chat-input');
    if (input) {
      input.focus();
      input.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          const text = input.value.trim();
          if (text) {
            input.value = '';
            sendChatMessage(winId, text);
          }
        }
      };
    }
    
    const sendBtn = body.querySelector('[data-action="chat-send"]');
    if (sendBtn) {
      sendBtn.onclick = () => {
        const text = input.value.trim();
        if (text) {
          input.value = '';
          sendChatMessage(winId, text);
        }
      };
    }
  }

  async function sendChatMessage(winId, text) {
    const win = workspace.windows.find(w => w.id === winId);
    if (!win) return;

    const isFirstMessage = win.history.length === 0;
    win.history.push({ role: 'user', text });
    updateChatUI(winId);

    try {
      const token = storage.get('localStorage.authToken');
      const user = storage.get('localStorage.username');

      const response = await fetch('/api/basilsql-dashboard/cgi/api/chat.basil', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          prompt: text,
          conversation_id: win.conversation_id,
          context: win.context,
          user: user || 'guest',
          model: win.model || currentAiModel
        })
      });

      const data = await response.json();
      if (data && data.ok) {
        win.conversation_id = data.conversation_id;
        workspace.activeConversationId = data.conversation_id;
        const aiRes = data.response;
        
        // Update window title if it's the first message and it doesn't have a specific title yet
        if (isFirstMessage && aiRes.text && (win.title === 'AI Chat' || win.title === 'New Chat')) {
           win.title = truncateTitle(text);
           // Update UI element title
           const winEl = document.querySelector(`[data-win-id="${winId}"]`);
           if (winEl) winEl.querySelector('.win-text').textContent = win.title;
           renderTaskPill(win);
        }

        win.history.push({ role: 'assistant', text: aiRes.text });
        
        if (aiRes.suggested_action) {
           const action = aiRes.suggested_action;
           if (action.action === 'open_window') {
              createQueryWindow(action.prompt, action.type);
           }
        }
        
        updateChatUI(winId);
        saveState();
        
        // Refresh history sidebar
        loadChatHistory();
      } else {
        win.history.push({ role: 'assistant', text: 'Error: ' + (data ? data.error : 'Unknown error') });
        updateChatUI(winId);
      }
    } catch (e) {
      win.history.push({ role: 'assistant', text: 'Connection error: ' + e.message });
      updateChatUI(winId);
    }
  }

  function appendToSqlLog(sql, id) {
    const log = el('sqlLog');
    const content = el('sqlLogContent');
    if (!log || !content) return;

    log.classList.remove('hidden');
    const entry = document.createElement('div');
    entry.className = 'sql-log-entry';
    const time = new Date().toLocaleTimeString();
    entry.innerHTML = `<div class="muted small">[${time}] Window ${id}:</div><div class="mono">${sql}</div>`;
    content.appendChild(entry);
    
    // Auto scroll to bottom
    log.scrollTop = log.scrollHeight;
  }

  function showAllChatsDialog(history) {
    const content = `
      <div class="list" style="max-height: 400px; overflow-y: auto;">
        ${history.map(c => `
          <div class="list-item clickable chat-history-item-modal" data-conv-id="${c.conversation_id}">
            <div class="title text-truncate"><span class="chat-icon">💬</span> ${c.title || 'Untitled Chat'}</div>
            <div class="meta muted x-small">${formatRelativeTime(c.last_updated)} (${c.last_updated})</div>
          </div>
        `).join('')}
      </div>
    `;
    openSimpleModal('Full Chat History', content, (modalEl) => {
       modalEl.querySelectorAll('.chat-history-item-modal').forEach(item => {
          item.onclick = () => {
             const convId = item.dataset.convId;
             const title = item.querySelector('.title').textContent;
             workspace.activeConversationId = convId;
             saveState();
             const existing = workspace.windows.find(w => w.type === 'chat' && w.conversation_id === convId);
             if (existing) showWin(existing.id);
             else createChatWindow('', '', convId, title);
             window.closeSimpleModal();
          };
       });
    });
  }

  function showAllPromptsDialog(prompts) {
    const content = `
      <div class="list" style="max-height: 400px; overflow-y: auto;">
        ${prompts.map(p => `
          <div class="list-item clickable prompt-item-modal">
            <div class="title text-truncate"><span class="search-icon">🔍</span> ${p}</div>
          </div>
        `).join('')}
      </div>
    `;
    openSimpleModal('Recent Prompts History', content, (modalEl) => {
       modalEl.querySelectorAll('.prompt-item-modal').forEach(item => {
          item.onclick = () => {
             const prompt = item.querySelector('.title').textContent;
             createQueryWindow(prompt);
             window.closeSimpleModal();
          };
       });
    });
  }

  function openSimpleModal(title, contentHtml, onRender) {
     const backdrop = document.createElement('div');
     backdrop.className = 'modal-backdrop';
     backdrop.id = 'simpleModal';
     backdrop.innerHTML = `
       <div class="modal" style="max-width: 500px; margin: 2rem auto; position: relative;">
         <div class="modal-header" style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; border-bottom: 1px solid var(--border);">
           <h3 style="margin: 0;">${title}</h3>
           <button class="btn btn-ghost btn-sm" id="closeSimpleModalBtn">✕</button>
         </div>
         <div class="modal-body" style="padding: 1rem;">${contentHtml}</div>
         <div class="modal-footer" style="padding: 1rem; border-top: 1px solid var(--border); text-align: right;">
           <button class="btn btn-secondary" id="closeSimpleModalBtnFooter">Close</button>
         </div>
       </div>
     `;
     document.body.appendChild(backdrop);
     
     const close = () => { 
        backdrop.remove(); 
        window.closeSimpleModal = null;
     };
     window.closeSimpleModal = close;

     if (onRender) onRender(backdrop);
     
     backdrop.querySelector('#closeSimpleModalBtn').onclick = close;
     backdrop.querySelector('#closeSimpleModalBtnFooter').onclick = close;
     backdrop.onclick = (e) => { if (e.target === backdrop) close(); };
  }
});
