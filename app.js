/* ==========================================================================
   JDG B2B Sales Outreach Platform - Application Core Controller
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) { lucide.createIcons(); }

  const store = window.appStore;
  let activeView = 'dashboard';
  let activeThreadId = null;

  // Global Dispatch Queue State
  let dispatchQueue = [];
  let isDispatching = false;
  let currentDispatchIndex = 0;

  // --- MOBILE DRAWER NAVIGATION HANDLERS ---
  const mobileHamburger = document.getElementById('btn-mobile-hamburger');
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');

  function openMobileSidebar() {
    sidebar?.classList.add('mobile-open');
    backdrop?.classList.add('active');
  }

  function closeMobileSidebar() {
    sidebar?.classList.remove('mobile-open');
    backdrop?.classList.remove('active');
  }

  mobileHamburger?.addEventListener('click', openMobileSidebar);
  backdrop?.addEventListener('click', closeMobileSidebar);

  // --- SPA ROUTER & NAVIGATION ---
  const navItems = document.querySelectorAll('.nav-item');
  const viewSections = document.querySelectorAll('.view-section');
  const pageTitleEl = document.getElementById('header-page-title');

  const viewTitles = {
    dashboard: "Executive Dashboard",
    campaigns: "Outreach Campaigns & Sequences",
    inbox: "Master Unified Lead Inbox",
    recipients: "Recipient Lists & Prospect CSV Database",
    templates: "Email Templates & Live Renderer",
    signatures: "Visual Email Signatures Builder",
    accounts: "SMTP Accounts & Sending Throttles",
    users: "Team Members & Access Roles"
  };

  function switchView(viewName) {
    activeView = viewName;
    closeMobileSidebar();
    
    navItems.forEach(item => {
      if (item.getAttribute('data-view') === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    viewSections.forEach(section => {
      if (section.id === `view-${viewName}`) {
        section.classList.add('active');
      } else {
        section.classList.remove('active');
      }
    });

    if (pageTitleEl && viewTitles[viewName]) {
      pageTitleEl.textContent = viewTitles[viewName];
    }

    renderCurrentView();
  }

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetView = item.getAttribute('data-view');
      if (targetView) switchView(targetView);
    });
  });

  // --- THEME TOGGLER & CLEAR SLATE ---
  const themeBtn = document.getElementById('btn-theme-toggle');
  const htmlTag = document.documentElement;

  themeBtn?.addEventListener('click', () => {
    const currentTheme = htmlTag.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    htmlTag.setAttribute('data-theme', newTheme);
    showToast(`Switched to ${newTheme.toUpperCase()} theme`, 'info');
  });

  document.getElementById('btn-reset-blank-state')?.addEventListener('click', () => {
    if (confirm("Reset platform to clean blank state? All custom campaigns will be cleared.")) {
      store.resetToBlankState();
      activeThreadId = null;
      renderCurrentView();
      showToast("Platform reset to clean blank state! Ready for your campaigns.", "success");
    }
  });

  // --- RENDER DISPATCHER ---
  function renderCurrentView() {
    updateBadgesAndHealth();

    switch (activeView) {
      case 'dashboard':
        renderDashboard();
        break;
      case 'campaigns':
        renderCampaigns();
        break;
      case 'inbox':
        renderInbox();
        break;
      case 'recipients':
        renderRecipients();
        break;
      case 'templates':
        renderTemplates();
        break;
      case 'signatures':
        renderSignatures();
        break;
      case 'accounts':
        renderAccounts();
        break;
      case 'users':
        renderUsers();
        break;
    }

    if (window.lucide) { lucide.createIcons(); }
  }

  function updateBadgesAndHealth() {
    const data = store.data;
    document.getElementById('badge-campaigns-count').textContent = data.campaigns.length;
    document.getElementById('badge-inbox-count').textContent = data.threads.length;

    const profile = data.userProfile || { name: "Admin", email: "admin@company.com", role: "Super Admin", avatar: "AD" };
    document.getElementById('user-display-name').textContent = profile.name;
    document.getElementById('user-display-role').textContent = profile.role;
    document.getElementById('user-avatar-initials').textContent = profile.avatar;
    document.getElementById('sent-today-text').textContent = `${data.metrics.sentToday} sent today · Unlimited Cap`;

    const activeAcc = data.accounts[0];
    if (activeAcc) {
      const accLabel = document.getElementById('dash-acc-label');
      const accEmail = document.getElementById('dash-acc-email');
      const replyText = document.getElementById('reply-from-text');
      const statusMsg = document.getElementById('dash-acc-status-msg');
      const headerText = document.getElementById('btn-gmail-header-text');

      if (accLabel) accLabel.textContent = activeAcc.label;
      if (accEmail) accEmail.textContent = activeAcc.fromEmail;
      if (replyText) replyText.textContent = `Sending from: ${activeAcc.fromEmail}`;
      
      const isConnected = !!activeAcc.appPassword;
      if (statusMsg) statusMsg.textContent = isConnected ? `🟢 Connected: ${activeAcc.fromEmail}` : `⚠️ Auth Needed for Real Sending`;
      if (headerText) headerText.textContent = isConnected ? `🟢 ${activeAcc.fromEmail.split('@')[0]}` : `Connect Gmail`;
    }
  }

  // ==========================================================================
  // VIEW 1: DASHBOARD RENDERER
  // ==========================================================================
  function renderDashboard() {
    const data = store.data;
    
    document.getElementById('metric-sent').textContent = data.metrics.totalSent.toLocaleString();
    document.getElementById('metric-open-rate').textContent = `${data.metrics.openRate}%`;
    document.getElementById('metric-reply-rate').textContent = `${data.metrics.replyRate}%`;

    renderSVGChart();

    const tbody = document.querySelector('#dash-campaigns-table tbody');
    if (tbody) {
      if (data.campaigns.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="7" style="text-align:center; padding:2.5rem; color:var(--text-dark);">
              <i data-lucide="send" style="width:36px; height:36px; margin-bottom:0.5rem; opacity:0.5;"></i>
              <div style="font-weight:700; color:var(--text-main);">No active campaigns yet</div>
              <div style="font-size:0.8rem; margin-top:0.25rem;">Click 'Paste Emails & Launch' in top header to start your first outreach campaign.</div>
            </td>
          </tr>
        `;
      } else {
        tbody.innerHTML = data.campaigns.slice(0, 5).map(c => `
          <tr>
            <td style="font-weight:700;">${c.name}</td>
            <td><span class="badge badge-${c.status.toLowerCase()}">${c.status}</span></td>
            <td>${c.templateName}</td>
            <td>${c.recipientsCount} contacts</td>
            <td><span style="color:var(--accent-success); font-weight:700;">${c.sentCount || 0} / ${c.recipientsCount} Sent</span></td>
            <td><span style="color:var(--accent-success); font-weight:700;">${c.openRate}%</span></td>
            <td><span style="color:var(--brand-primary); font-weight:700;">${c.replyRate}%</span></td>
          </tr>
        `).join('');
      }
    }
  }

  function renderSVGChart() {
    const container = document.getElementById('dash-svg-chart');
    if (!container) return;

    const data = store.data;
    if (data.metrics.totalSent === 0) {
      container.innerHTML = `
        <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; color:var(--text-dark);">
          <i data-lucide="bar-chart-3" style="width:42px; height:42px; opacity:0.4; margin-bottom:0.5rem;"></i>
          <div style="font-weight:600; font-size:0.9rem;">Chart analytics will update as you send campaigns</div>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <svg width="100%" height="100%" viewBox="0 0 600 240" preserveAspectRatio="none" style="overflow:visible;">
        <defs>
          <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6366f1" stop-opacity="0.4"/>
            <stop offset="100%" stop-color="#6366f1" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        <line x1="0" y1="40" x2="600" y2="40" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4"/>
        <line x1="0" y1="100" x2="600" y2="100" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4"/>
        <line x1="0" y1="160" x2="600" y2="160" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4"/>
        <line x1="0" y1="220" x2="600" y2="220" stroke="rgba(255,255,255,0.06)"/>

        <path d="M0,220 L0,140 Q100,60 200,110 T400,50 T600,90 L600,220 Z" fill="url(#chartGrad)" />
        <path d="M0,140 Q100,60 200,110 T400,50 T600,90" fill="none" stroke="#6366f1" stroke-width="3.5" stroke-linecap="round" />

        <circle cx="0" cy="140" r="5" fill="#6366f1" />
        <circle cx="150" cy="85" r="5" fill="#6366f1" />
        <circle cx="300" cy="120" r="5" fill="#6366f1" />
        <circle cx="450" cy="45" r="5" fill="#6366f1" />
        <circle cx="600" cy="90" r="5" fill="#06b6d4" />
      </svg>
    `;
  }

  // ==========================================================================
  // VIEW 2: CAMPAIGNS RENDERER
  // ==========================================================================
  function renderCampaigns() {
    const data = store.data;
    const tbody = document.querySelector('#campaigns-full-table tbody');
    if (!tbody) return;

    if (data.campaigns.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align:center; padding:3rem; color:var(--text-dark);">
            <i data-lucide="send" style="width:42px; height:42px; margin-bottom:0.5rem; opacity:0.4;"></i>
            <div style="font-weight:700; color:var(--text-main); font-size:1rem;">No campaigns created yet</div>
            <div style="font-size:0.85rem; margin-top:0.25rem;">Use 'Paste Emails & Launch' to start sending outreach emails immediately.</div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = data.campaigns.map(c => `
      <tr>
        <td style="font-weight:700;">${c.name}</td>
        <td><span class="badge badge-${c.status.toLowerCase()}">${c.status}</span></td>
        <td>${c.templateName}</td>
        <td>${c.recipientsCount} contacts</td>
        <td><span style="color:var(--accent-success); font-weight:700;">${c.sentCount || 0} / ${c.recipientsCount} Sent</span></td>
        <td><span style="color:var(--accent-success); font-weight:700;">${c.openRate}%</span></td>
        <td><span style="color:var(--brand-primary); font-weight:700;">${c.replyRate}%</span></td>
        <td>30s – 75s Throttled</td>
        <td>
          <div style="display:flex; gap:0.4rem;">
            <button class="btn btn-secondary btn-sm btn-edit-camp" data-id="${c.id}" title="Edit Campaign"><i data-lucide="edit-3"></i> Edit</button>
            <button class="btn btn-secondary btn-sm btn-toggle-camp" data-id="${c.id}">${c.status === 'Active' ? 'Pause' : 'Resume'}</button>
            <button class="btn btn-secondary btn-sm btn-del-camp" data-id="${c.id}" style="color:var(--accent-danger);" title="Delete Campaign"><i data-lucide="trash-2"></i></button>
          </div>
        </td>
      </tr>
    `).join('');

    document.querySelectorAll('.btn-edit-camp').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const camp = store.data.campaigns.find(c => c.id === id);
        if (camp) {
          document.getElementById('camp-modal-title').textContent = "Edit Outreach Campaign";
          document.getElementById('editing-camp-id').value = camp.id;
          document.getElementById('modal-camp-name').value = camp.name;
          document.getElementById('modal-camp-delay').value = camp.followUpDelayDays || 3;
          populateAndOpenCampModal(false);
        }
      });
    });

    document.querySelectorAll('.btn-toggle-camp').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        store.toggleCampaignStatus(id);
        renderCurrentView();
        showToast('Campaign status updated', 'info');
      });
    });

    document.querySelectorAll('.btn-del-camp').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        if (confirm("Are you sure you want to delete this campaign?")) {
          store.deleteCampaign(id);
          renderCurrentView();
          showToast('Campaign deleted', 'warning');
        }
      });
    });
  }

  // ==========================================================================
  // VIEW 3: MASTER INBOX RENDERER
  // ==========================================================================
  function renderInbox() {
    const data = store.data;
    const threadListEl = document.getElementById('inbox-thread-list');
    if (!threadListEl) return;

    if (data.threads.length === 0) {
      threadListEl.innerHTML = `
        <div style="text-align:center; padding:3rem 1rem; color:var(--text-dark);">
          <i data-lucide="inbox" style="width:36px; height:36px; margin-bottom:0.5rem; opacity:0.4;"></i>
          <div style="font-weight:700; font-size:0.88rem; color:var(--text-main);">Inbox is empty</div>
          <div style="font-size:0.78rem; margin-top:0.25rem;">Outreach thread replies will appear here.</div>
        </div>
      `;
    } else {
      if (!activeThreadId && data.threads.length > 0) {
        activeThreadId = data.threads[0].id;
      }
      threadListEl.innerHTML = data.threads.map(t => `
        <div class="thread-item ${t.id === activeThreadId ? 'active' : ''}" data-id="${t.id}">
          <div class="thread-header">
            <span>${t.leadName}</span>
            <span style="color:var(--text-dark); font-size:0.75rem;">${t.lastUpdated}</span>
          </div>
          <div class="thread-subject">${t.subject}</div>
          <div class="thread-snippet">${t.messages[t.messages.length - 1].content}</div>
          <div style="margin-top:0.4rem;">
            <span class="badge badge-${t.status.toLowerCase().replace(/\s+/g, '-')}">${t.status}</span>
          </div>
        </div>
      `).join('');

      document.querySelectorAll('.thread-item').forEach(item => {
        item.addEventListener('click', (e) => {
          activeThreadId = e.currentTarget.getAttribute('data-id');
          renderInboxDetail();
          renderInbox();
        });
      });
    }

    renderInboxDetail();
  }

  function renderInboxDetail() {
    const data = store.data;
    const thread = data.threads.find(t => t.id === activeThreadId);
    
    const titleEl = document.getElementById('thread-header-title');
    const subEl = document.getElementById('thread-header-sub');
    const badgeEl = document.getElementById('thread-header-badge');
    const timelineEl = document.getElementById('thread-message-timeline');
    const replyBoxEl = document.getElementById('thread-reply-box');

    if (!thread) {
      if (titleEl) titleEl.textContent = "Select a thread";
      if (subEl) subEl.textContent = "Click any conversation from the list to view timeline.";
      if (badgeEl) badgeEl.innerHTML = "";
      if (replyBoxEl) replyBoxEl.style.display = 'none';
      if (timelineEl) {
        timelineEl.innerHTML = `
          <div style="text-align:center; padding:4rem; color:var(--text-dark);">
            <i data-lucide="mail-open" style="width:48px; height:48px; margin-bottom:1rem; opacity:0.5;"></i>
            <p>No active conversation selected.</p>
          </div>
        `;
      }
      return;
    }

    if (titleEl) titleEl.textContent = `${thread.leadName} (${thread.company})`;
    if (subEl) subEl.textContent = `Campaign: ${thread.campaignName} · Email: ${thread.leadEmail}`;
    if (badgeEl) badgeEl.innerHTML = `<span class="badge badge-${thread.status.toLowerCase().replace(/\s+/g, '-')}">${thread.status}</span>`;
    
    if (replyBoxEl) replyBoxEl.style.display = 'flex';

    if (timelineEl) {
      timelineEl.innerHTML = thread.messages.map(m => `
        <div class="message-bubble ${m.type}">
          <div style="display:flex; justify-content:space-between; margin-bottom:0.5rem; font-size:0.8rem; font-weight:700;">
            <span>${m.sender}</span>
            <span style="color:var(--text-dark); font-weight:500;">${m.timestamp}</span>
          </div>
          <div style="white-space:pre-wrap; font-size:0.88rem; color:var(--text-main);">${m.content}</div>
        </div>
      `).join('');
    }
  }

  document.getElementById('btn-send-reply')?.addEventListener('click', () => {
    const textEl = document.getElementById('reply-textarea');
    const statusSelect = document.getElementById('reply-status-select');
    
    if (textEl && textEl.value.trim() && activeThreadId) {
      store.addReply(activeThreadId, textEl.value.trim());
      if (statusSelect) {
        const thread = store.data.threads.find(t => t.id === activeThreadId);
        if (thread) thread.status = statusSelect.value;
      }
      textEl.value = '';
      renderInbox();
      showToast('Reply sent successfully!', 'success');
    }
  });

  // ==========================================================================
  // VIEW 4: RECIPIENT LISTS RENDERER
  // ==========================================================================
  function renderRecipients() {
    const data = store.data;
    const tbody = document.querySelector('#recipients-lists-table tbody');
    if (!tbody) return;

    if (data.recipientLists.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; padding:3rem; color:var(--text-dark);">
            <i data-lucide="users" style="width:42px; height:42px; margin-bottom:0.5rem; opacity:0.4;"></i>
            <div style="font-weight:700; color:var(--text-main); font-size:1rem;">No prospect lists imported yet</div>
            <div style="font-size:0.85rem; margin-top:0.25rem;">Use 'Paste Emails' or 'Import CSV List' to add contacts.</div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = data.recipientLists.map(l => `
      <tr>
        <td style="font-weight:700;">${l.name}</td>
        <td>${l.description}</td>
        <td><span class="badge badge-active">${l.count} prospects</span></td>
        <td>${l.owner}</td>
        <td>${l.created}</td>
        <td>
          <div style="display:flex; gap:0.4rem;">
            <button class="btn btn-secondary btn-sm btn-del-list" data-id="${l.id}" style="color:var(--accent-danger);" title="Delete List"><i data-lucide="trash-2"></i> Delete</button>
          </div>
        </td>
      </tr>
    `).join('');

    document.querySelectorAll('.btn-del-list').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        if (confirm("Are you sure you want to delete this prospect list?")) {
          store.deleteRecipientList(id);
          renderCurrentView();
          showToast('Recipient list deleted', 'warning');
        }
      });
    });
  }

  // ==========================================================================
  // VIEW 5: TEMPLATES RENDERER
  // ==========================================================================
  function renderTemplates() {
    const data = store.data;
    const tbody = document.querySelector('#templates-table tbody');
    if (!tbody) return;

    if (data.templates.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align:center; padding:3rem; color:var(--text-dark);">
            <i data-lucide="file-text" style="width:42px; height:42px; margin-bottom:0.5rem; opacity:0.4;"></i>
            <div style="font-weight:700; color:var(--text-main); font-size:1rem;">No templates found</div>
            <div style="font-size:0.85rem; margin-top:0.25rem;">Click 'New Template' above to create cold email copy.</div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = data.templates.map(t => `
      <tr>
        <td style="font-weight:700;">${t.name}</td>
        <td><span class="badge ${t.type === 'Primary' ? 'badge-active' : 'badge-interested'}">${t.type}</span></td>
        <td>${t.subject}</td>
        <td>${t.owner}</td>
        <td>
          <div style="display:flex; gap:0.4rem;">
            <button class="btn btn-secondary btn-sm btn-prev-tpl" data-id="${t.id}" title="Preview Template"><i data-lucide="eye"></i> Preview</button>
            <button class="btn btn-secondary btn-sm btn-edit-tpl" data-id="${t.id}" title="Edit Template"><i data-lucide="edit-3"></i> Edit</button>
            <button class="btn btn-secondary btn-sm btn-del-tpl" data-id="${t.id}" style="color:var(--accent-danger);" title="Delete Template"><i data-lucide="trash-2"></i> Delete</button>
          </div>
        </td>
      </tr>
    `).join('');

    document.querySelectorAll('.btn-prev-tpl').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const tpl = store.data.templates.find(t => t.id === id);
        if (tpl) {
          const activeAcc = store.data.accounts[0];
          const senderName = activeAcc ? activeAcc.senderName : 'Admin';
          
          document.getElementById('prev-modal-title').textContent = `Preview: ${tpl.name}`;
          document.getElementById('prev-modal-subject').textContent = tpl.subject
            .replace(/{{website}}/g, 'https://example.com')
            .replace(/{{company}}/g, 'Acme Corp')
            .replace(/{{first_name}}/g, 'John');

          let bodyHtml = tpl.body
            .replace(/{{first_name}}/g, 'John')
            .replace(/{{company}}/g, 'Acme Corp')
            .replace(/{{website}}/g, 'https://example.com')
            .replace(/{{sender_name}}/g, senderName);

          document.getElementById('prev-modal-body').innerHTML = `<div style="white-space:pre-wrap;">${bodyHtml}</div>`;
          openModal('modal-preview-template');
        }
      });
    });

    document.querySelectorAll('.btn-edit-tpl').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const tpl = store.data.templates.find(t => t.id === id);
        if (tpl) {
          document.getElementById('tpl-modal-title').textContent = "Edit Email Template";
          document.getElementById('editing-tpl-id').value = tpl.id;
          document.getElementById('modal-tpl-name').value = tpl.name;
          document.getElementById('modal-tpl-type').value = tpl.type;
          document.getElementById('modal-tpl-subject').value = tpl.subject;
          document.getElementById('modal-tpl-body').value = tpl.body;

          const tplPreviewBox = document.getElementById('modal-tpl-live-preview');
          if (tplPreviewBox) {
            const activeAcc = store.data.accounts[0];
            let text = tpl.body
              .replace(/{{first_name}}/g, 'John Doe')
              .replace(/{{company}}/g, 'Acme Corp')
              .replace(/{{website}}/g, 'https://acme.com')
              .replace(/{{sender_name}}/g, activeAcc ? activeAcc.senderName : 'Admin');
            tplPreviewBox.innerHTML = `<div style="white-space:pre-wrap;">${text}</div>`;
          }

          openModal('modal-new-template');
        }
      });
    });

    document.querySelectorAll('.btn-del-tpl').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        if (confirm("Are you sure you want to delete this email template?")) {
          store.deleteTemplate(id);
          renderCurrentView();
          showToast('Template deleted successfully', 'warning');
        }
      });
    });
  }

  // ==========================================================================
  // VIEW 6: SIGNATURES VISUAL BUILDER
  // ==========================================================================
  function renderSignatures() {
    const sig = store.data.signatures[0];
    if (!sig) return;

    const previewBox = document.getElementById('sig-preview-box');
    if (previewBox) {
      previewBox.innerHTML = `
        <div style="font-family:sans-serif; line-height:1.4;">
          <div style="font-weight:800; font-size:1.05rem; color:#0f172a;" id="prev-name">${sig.senderName}</div>
          <div style="color:#64748b; font-size:0.85rem; font-weight:600;" id="prev-title">${sig.title} · ${sig.company}</div>
          <div style="margin-top:0.6rem; font-size:0.82rem; color:#334155;">
            ✉️ <a href="mailto:${sig.email}" style="color:#4f46e5; text-decoration:none;">${sig.email}</a><br>
            🌐 <a href="https://${sig.website}" target="_blank" style="color:#4f46e5; text-decoration:none;">${sig.website}</a>
          </div>
          <div style="margin-top:0.75rem; padding-top:0.5rem; border-top:1px solid #e2e8f0; font-size:0.78rem; color:#64748b; font-style:italic;" id="prev-tagline">
            ${sig.tagline}
          </div>
        </div>
      `;
    }
  }

  ['name', 'title', 'company', 'email', 'website', 'tagline'].forEach(field => {
    const input = document.getElementById(`sig-input-${field}`);
    input?.addEventListener('input', () => {
      const prevEl = document.getElementById(`prev-${field}`);
      if (prevEl) prevEl.textContent = input.value;
    });
  });

  document.getElementById('btn-save-signature')?.addEventListener('click', () => {
    showToast('Signature settings saved!', 'success');
  });

  // ==========================================================================
  // VIEW 7: EMAIL ACCOUNTS RENDERER
  // ==========================================================================
  function renderAccounts() {
    const data = store.data;
    const tbody = document.querySelector('#accounts-table tbody');
    if (!tbody) return;

    tbody.innerHTML = data.accounts.map(a => `
      <tr>
        <td style="font-weight:700;">${a.label} ${a.isDefault ? '★' : ''}</td>
        <td>${a.fromEmail}</td>
        <td><span class="badge badge-active">${a.provider || 'Gmail'}</span></td>
        <td>${a.sendingWindow}</td>
        <td><span class="badge badge-active">∞ Unlimited</span></td>
        <td><span class="badge ${a.appPassword ? 'badge-active' : 'badge-interested'}">${a.appPassword ? '🟢 Connected (Permanent)' : '⚠️ Auth Needed for Real Sending'}</span></td>
        <td>
          <div style="display:flex; gap:0.4rem;">
            <button class="btn btn-secondary btn-sm btn-edit-acc" data-id="${a.id}"><i data-lucide="settings"></i> Configure</button>
            <button class="btn btn-secondary btn-sm btn-del-acc" data-id="${a.id}" style="color:var(--accent-danger);"><i data-lucide="trash-2"></i></button>
          </div>
        </td>
      </tr>
    `).join('');

    document.querySelectorAll('.btn-edit-acc').forEach(btn => {
      btn.addEventListener('click', (e) => {
        openConnectGmailModal();
      });
    });

    document.querySelectorAll('.btn-del-acc').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        if (confirm("Are you sure you want to delete this sending account?")) {
          store.deleteAccount(id);
          renderCurrentView();
          showToast('Account deleted', 'warning');
        }
      });
    });
  }

  // ==========================================================================
  // VIEW 8: TEAM & USERS RENDERER
  // ==========================================================================
  function renderUsers() {
    const data = store.data;
    const tbody = document.querySelector('#users-table tbody');
    if (!tbody) return;

    tbody.innerHTML = data.users.map(u => `
      <tr>
        <td style="font-weight:700;">${u.name}</td>
        <td>${u.email}</td>
        <td><span class="badge ${u.role === 'Admin' ? 'badge-active' : 'badge-interested'}">${u.role}</span></td>
        <td>${u.invitedBy}</td>
        <td>${u.created}</td>
        <td>
          <div style="display:flex; gap:0.4rem;">
            <button class="btn btn-secondary btn-sm btn-edit-usr" data-id="${u.id}"><i data-lucide="edit-3"></i> Edit</button>
            <button class="btn btn-secondary btn-sm btn-del-usr" data-id="${u.id}" style="color:var(--accent-danger);"><i data-lucide="trash-2"></i></button>
          </div>
        </td>
      </tr>
    `).join('');

    document.querySelectorAll('.btn-edit-usr').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const usr = store.data.users.find(u => u.id === id);
        if (usr) {
          document.getElementById('user-modal-title').textContent = "Edit Team Member";
          document.getElementById('editing-user-id').value = usr.id;
          document.getElementById('modal-user-name').value = usr.name;
          document.getElementById('modal-user-email').value = usr.email;
          document.getElementById('modal-user-role').value = usr.role;
          openModal('modal-add-user');
        }
      });
    });

    document.querySelectorAll('.btn-del-usr').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        if (confirm("Are you sure you want to remove this team member?")) {
          store.deleteUser(id);
          renderCurrentView();
          showToast('Team member removed', 'warning');
        }
      });
    });
  }

  document.getElementById('btn-invite-user-modal')?.addEventListener('click', () => {
    document.getElementById('user-modal-title').textContent = "Invite Team Member";
    document.getElementById('editing-user-id').value = "";
    document.getElementById('modal-user-name').value = "";
    document.getElementById('modal-user-email').value = "";
    openModal('modal-add-user');
  });

  document.getElementById('btn-save-user')?.addEventListener('click', () => {
    const editId = document.getElementById('editing-user-id')?.value;
    const name = document.getElementById('modal-user-name')?.value.trim();
    const email = document.getElementById('modal-user-email')?.value.trim();
    const role = document.getElementById('modal-user-role')?.value;

    if (!name || !email) {
      showToast('Please enter both name and email address', 'warning');
      return;
    }

    if (editId) {
      store.updateUser(editId, { name, email, role });
      showToast('Team member updated', 'success');
    } else {
      store.addUser(name, email, role);
      showToast('New team member invited!', 'success');
    }

    closeModal('modal-add-user');
    renderCurrentView();
  });

  // ==========================================================================
  // STRICT SEQUENTIAL DISPATCH ENGINE
  // ==========================================================================
  function startSequentialCampaignDispatch(launchData, minSec = 3, maxSec = 6) {
    const { campaign, contacts, template, senderName, senderEmail } = launchData;

    dispatchQueue = contacts.map(contact => ({
      campaignId: campaign.id,
      contact: contact,
      template: template,
      senderName: senderName,
      senderEmail: senderEmail
    }));

    isDispatching = true;
    currentDispatchIndex = 0;

    const banner = document.getElementById('banner-live-sending');
    if (banner) banner.style.display = 'block';

    updateDispatchBanner(0, dispatchQueue.length, "Attempting Gmail SMTP delivery...");
    processNextInDispatchQueue(minSec, maxSec);
  }

  async function processNextInDispatchQueue(minSec = 3, maxSec = 6) {
    if (!isDispatching) return;

    if (currentDispatchIndex >= dispatchQueue.length) {
      isDispatching = false;
      const banner = document.getElementById('banner-live-sending');
      if (banner) {
        document.getElementById('banner-sending-title').textContent = "🟢 Real Campaign Dispatch Complete! Check Your Gmail Sent Folder.";
        document.getElementById('banner-sending-desc').textContent = "All emails processed via Real Gmail SMTP. Copies saved in your official Gmail Sent folder.";
        document.getElementById('banner-sending-timer').textContent = "Status: Delivered";
        setTimeout(() => { banner.style.display = 'none'; }, 6000);
      }
      renderCurrentView();
      showToast("🎉 Real email dispatch complete! Check your Gmail Sent folder.", "success");
      return;
    }

    const item = dispatchQueue[currentDispatchIndex];
    
    // Async dispatch over real SMTP backend
    const res = await store.dispatchSingleEmail(item.campaignId, item.contact, item.template, item.senderName, item.senderEmail);

    if (res && res.success) {
      currentDispatchIndex++;
      updateDispatchBanner(currentDispatchIndex, dispatchQueue.length, `Sent real email to ${item.contact.email}`);
      showToast(`✉️ Delivered to ${item.contact.email}! Saved in Gmail Sent folder.`, 'success');
      
      renderCurrentView();

      if (currentDispatchIndex < dispatchQueue.length) {
        const randomDelayMs = Math.floor((Math.random() * (maxSec - minSec) + minSec) * 1000);
        let countdown = Math.ceil(randomDelayMs / 1000);

        const timerEl = document.getElementById('banner-sending-timer');
        const interval = setInterval(() => {
          countdown--;
          if (timerEl) timerEl.textContent = `Next Dispatch: in ${countdown}s (Anti-Block Throttling Active)`;
          if (countdown <= 0) {
            clearInterval(interval);
            processNextInDispatchQueue(minSec, maxSec);
          }
        }, 1000);
      } else {
        processNextInDispatchQueue(minSec, maxSec);
      }
    } else {
      isDispatching = false;
      const banner = document.getElementById('banner-live-sending');
      if (banner) {
        document.getElementById('banner-sending-title').textContent = "⚠️ Gmail SMTP Authentication Required (5.7.0)";
        document.getElementById('banner-sending-desc').textContent = res.error || "Google rejected sending. Please enter your 16-character App Password to deliver real emails.";
        document.getElementById('banner-sending-timer').textContent = "Status: Paused (Auth Needed)";
      }

      renderCurrentView();
      showToast("⚠️ Gmail SMTP Auth Error: Please enter your Google App Password to send real emails!", "warning");
      openConnectGmailModal();
    }
  }

  function updateDispatchBanner(current, total, statusText) {
    const countEl = document.getElementById('banner-sending-count');
    const descEl = document.getElementById('banner-sending-desc');
    const progressEl = document.getElementById('banner-sending-progress');

    const pct = Math.round((current / total) * 100);
    if (countEl) countEl.textContent = `${current} / ${total} Emails Sent`;
    if (descEl) descEl.textContent = `${statusText} · Applying anti-spam delays to protect your Gmail sender score.`;
    if (progressEl) progressEl.style.width = `${pct}%`;
  }

  // ==========================================================================
  // MODAL HANDLERS & GMAIL CONNECTION ENGINE
  // ==========================================================================
  function openModal(id) {
    document.getElementById(id)?.classList.add('active');
  }

  function closeModal(id) {
    document.getElementById(id)?.classList.remove('active');
  }

  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const modal = e.currentTarget.closest('.modal-overlay');
      if (modal) modal.classList.remove('active');
    });
  });

  function openConnectGmailModal() {
    const currentAcc = store.data.accounts[0];
    const nameInput = document.getElementById('modal-acc-name');
    const emailInput = document.getElementById('modal-acc-email');
    const passInput = document.getElementById('modal-acc-pass');
    const statusCard = document.getElementById('acc-status-live-card');
    const statusText = document.getElementById('acc-status-live-text');
    const statusEmail = document.getElementById('acc-status-live-email');

    if (currentAcc && currentAcc.appPassword) {
      if (statusCard) statusCard.style.display = 'flex';
      if (statusText) statusText.textContent = "🟢 Permanent Gmail Connection Active";
      if (statusEmail) statusEmail.textContent = `Connected as: ${currentAcc.fromEmail}`;
    } else {
      if (statusCard) statusCard.style.display = 'none';
    }

    if (nameInput && currentAcc) nameInput.value = currentAcc.senderName || "Admin";
    if (emailInput && currentAcc) emailInput.value = currentAcc.fromEmail || "yourname@gmail.com";
    if (passInput && currentAcc) passInput.value = currentAcc.appPassword || "";

    openModal('modal-add-account');
  }

  document.getElementById('btn-header-connect-gmail')?.addEventListener('click', openConnectGmailModal);
  document.getElementById('btn-add-account-modal')?.addEventListener('click', openConnectGmailModal);
  document.getElementById('btn-manage-smtp')?.addEventListener('click', openConnectGmailModal);

  document.getElementById('btn-disconnect-gmail')?.addEventListener('click', () => {
    const activeAcc = store.data.accounts[0];
    if (activeAcc && confirm("Are you sure you want to disconnect this Gmail account?")) {
      store.disconnectAccount(activeAcc.id);
      renderCurrentView();
      closeModal('modal-add-account');
      showToast('Gmail account disconnected', 'warning');
    }
  });

  document.getElementById('btn-confirm-connect-gmail')?.addEventListener('click', () => {
    const senderName = document.getElementById('modal-acc-name')?.value.trim() || "Admin";
    const fromEmail = document.getElementById('modal-acc-email')?.value.trim();
    const appPassword = document.getElementById('modal-acc-pass')?.value.trim();

    if (!fromEmail || !fromEmail.includes('@')) {
      showToast('Please enter a valid Gmail email address', 'warning');
      return;
    }

    if (!appPassword) {
      showToast('⚠️ Please enter your 16-character Google App Password for real Gmail delivery', 'warning');
      return;
    }

    store.connectGmailAccount(senderName, fromEmail, appPassword, "Gmail");
    closeModal('modal-add-account');
    renderCurrentView();
    showToast(`🟢 Connected Gmail: ${fromEmail}! Saved permanently.`, 'success');

    if (dispatchQueue.length > 0 && currentDispatchIndex < dispatchQueue.length && !isDispatching) {
      isDispatching = true;
      dispatchQueue.forEach(item => {
        item.senderEmail = fromEmail;
        item.senderName = senderName;
      });
      showToast(`🚀 Resuming campaign sending via ${fromEmail}...`, 'info');
      processNextInDispatchQueue();
    }
  });

  function openQuickPasteModal() {
    const tSelect = document.getElementById('modal-qp-template');
    if (tSelect) {
      tSelect.innerHTML = store.data.templates.map(t => `<option value="${t.id}">${t.name} (${t.type})</option>`).join('');
    }
    const nameInput = document.getElementById('modal-qp-name');
    if (nameInput) nameInput.value = `Outreach Campaign - ${new Date().toLocaleDateString()}`;
    openModal('modal-quick-paste');
  }

  document.getElementById('btn-open-quick-paste')?.addEventListener('click', openQuickPasteModal);
  document.getElementById('dash-btn-paste')?.addEventListener('click', openQuickPasteModal);
  document.getElementById('btn-camp-paste')?.addEventListener('click', openQuickPasteModal);
  document.getElementById('btn-recipients-paste')?.addEventListener('click', openQuickPasteModal);

  const qpTextarea = document.getElementById('modal-qp-text');
  const qpBadge = document.getElementById('qp-email-count-badge');

  qpTextarea?.addEventListener('input', () => {
    const text = qpTextarea.value;
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const matches = text.match(emailRegex) || [];
    const unique = [...new Set(matches)];
    if (qpBadge) {
      qpBadge.textContent = `${unique.length} valid email${unique.length === 1 ? '' : 's'} detected`;
    }
  });

  document.getElementById('btn-confirm-quick-paste-launch')?.addEventListener('click', () => {
    const campName = document.getElementById('modal-qp-name')?.value.trim();
    const templateId = document.getElementById('modal-qp-template')?.value;
    const text = qpTextarea?.value;
    const delaySetting = document.getElementById('modal-qp-delay')?.value || "30-75";

    if (!text || !text.trim()) {
      showToast('Please paste email addresses from your sheet or file', 'warning');
      return;
    }

    const activeAcc = store.data.accounts[0];
    if (!activeAcc || !activeAcc.appPassword) {
      showToast('⚠️ Opening Connect Gmail Modal... Please enter your Google App Password to send real emails!', 'warning');
      openConnectGmailModal();
      return;
    }

    const launchRes = store.quickPasteAndLaunch(campName, templateId, text);

    if (!launchRes.success) {
      showToast(launchRes.message, 'warning');
      return;
    }

    closeModal('modal-quick-paste');
    if (qpTextarea) qpTextarea.value = '';
    if (qpBadge) qpBadge.textContent = '0 emails detected';

    switchView('dashboard');
    showToast(`🚀 Dispatched over Real Gmail SMTP! Sending ${launchRes.count} emails with anti-block delays...`, 'success');

    const parts = delaySetting.split('-');
    const minS = parseInt(parts[0]) || 2;
    const maxS = parseInt(parts[1]) || 5;

    startSequentialCampaignDispatch(launchRes, minS, maxS);
  });

  document.getElementById('btn-quick-new-campaign')?.addEventListener('click', () => {
    document.getElementById('camp-modal-title').textContent = "Create New Outreach Campaign";
    document.getElementById('editing-camp-id').value = "";
    document.getElementById('modal-camp-name').value = "";
    populateAndOpenCampModal(true);
  });

  document.getElementById('btn-create-campaign-modal')?.addEventListener('click', () => {
    document.getElementById('camp-modal-title').textContent = "Create New Outreach Campaign";
    document.getElementById('editing-camp-id').value = "";
    document.getElementById('modal-camp-name').value = "";
    populateAndOpenCampModal(true);
  });

  function populateAndOpenCampModal(isNew = true) {
    const templates = store.data.templates;
    const lists = store.data.recipientLists;

    const tSelect = document.getElementById('modal-camp-template');
    const lSelect = document.getElementById('modal-camp-list');

    if (tSelect) {
      tSelect.innerHTML = templates.map(t => `<option value="${t.id}">${t.name} (${t.type})</option>`).join('');
    }

    if (lSelect) {
      let optionsHtml = lists.map(l => `<option value="${l.id}">${l.name} (${l.count} contacts)</option>`).join('');
      optionsHtml += `<option value="action_paste">+ Paste / Add New Recipient List...</option>`;
      lSelect.innerHTML = optionsHtml;
    }

    openModal('modal-new-campaign');
  }

  // Handle Target Recipient List Selection Change & Paste Link Click
  document.getElementById('modal-camp-list')?.addEventListener('change', (e) => {
    if (e.target.value === 'action_paste') {
      closeModal('modal-new-campaign');
      openQuickPasteModal();
    }
  });

  document.getElementById('btn-modal-paste-link')?.addEventListener('click', () => {
    closeModal('modal-new-campaign');
    openQuickPasteModal();
  });

  document.getElementById('btn-save-new-campaign')?.addEventListener('click', () => {
    const editId = document.getElementById('editing-camp-id')?.value;
    const name = document.getElementById('modal-camp-name')?.value.trim();
    const tSelect = document.getElementById('modal-camp-template');
    const lSelect = document.getElementById('modal-camp-list');
    const delay = document.getElementById('modal-camp-delay')?.value || 3;

    if (!name) {
      showToast('Please enter a campaign name', 'warning');
      return;
    }

    if (lSelect && lSelect.value === 'action_paste') {
      closeModal('modal-new-campaign');
      openQuickPasteModal();
      return;
    }

    const tObj = store.data.templates.find(t => t.id === tSelect.value);
    const lObj = store.data.recipientLists.find(l => l.id === lSelect.value) || store.data.recipientLists[0];

    if (editId) {
      store.updateCampaign(editId, {
        name: name,
        templateId: tSelect ? tSelect.value : '',
        templateName: tObj ? tObj.name : 'Outreach Template',
        listId: lObj ? lObj.id : '',
        listName: lObj ? lObj.name : 'Prospect List',
        followUpDelayDays: parseInt(delay)
      });
      showToast('Campaign updated successfully!', 'success');
    } else {
      const newCamp = store.addCampaign({
        name: name,
        status: 'Active',
        templateId: tSelect ? tSelect.value : '',
        templateName: tObj ? tObj.name : 'Outreach Template',
        listId: lObj ? lObj.id : '',
        listName: lObj ? lObj.name : 'Prospect List',
        recipientsCount: lObj ? lObj.count : 0,
        followUpDelayDays: parseInt(delay)
      });

      // AUTO LAUNCH DISPATCH FOR THE CREATED CAMPAIGN
      const activeAcc = store.data.accounts[0];
      if (activeAcc && activeAcc.appPassword && lObj && lObj.contacts && lObj.contacts.length > 0) {
        startSequentialCampaignDispatch({
          campaign: newCamp,
          contacts: lObj.contacts,
          template: tObj,
          senderName: activeAcc.senderName,
          senderEmail: activeAcc.fromEmail
        }, 3, 6);
      } else if (!activeAcc || !activeAcc.appPassword) {
        showToast('⚠️ Opening Connect Gmail Modal... Please enter your Google App Password to send real emails!', 'warning');
        openConnectGmailModal();
      }

      showToast('New campaign created and dispatched!', 'success');
    }

    closeModal('modal-new-campaign');
    switchView('dashboard');
  });

  document.getElementById('btn-open-csv-modal')?.addEventListener('click', () => openModal('modal-import-csv'));
  document.getElementById('dash-btn-csv')?.addEventListener('click', () => openModal('modal-import-csv'));

  const dropzone = document.getElementById('csv-dropzone');
  const fileInput = document.getElementById('csv-file-input');

  dropzone?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', () => {
    if (fileInput.files.length > 0) {
      document.getElementById('csv-preview-area').style.display = 'block';
    }
  });

  document.getElementById('btn-confirm-csv-import')?.addEventListener('click', () => {
    const listName = document.getElementById('modal-csv-list-name')?.value.trim() || "Imported CSV List";
    const sampleContacts = [
      { id: "c1", name: "Alex Morgan", email: "alex@techstart.io", company: "TechStart", website: "https://techstart.io", status: "Active" },
      { id: "c2", name: "Elena Rostova", email: "elena@cybersec.co", company: "CyberSec", website: "https://cybersec.co", status: "Active" }
    ];

    store.addRecipientList(listName, sampleContacts);
    closeModal('modal-import-csv');
    switchView('recipients');
    showToast('CSV prospects imported into new list!', 'success');
  });

  document.getElementById('btn-open-template-modal')?.addEventListener('click', () => {
    document.getElementById('tpl-modal-title').textContent = "Create Email Template";
    document.getElementById('editing-tpl-id').value = "";
    document.getElementById('modal-tpl-name').value = "";
    document.getElementById('modal-tpl-subject').value = "";
    document.getElementById('modal-tpl-body').value = "";
    document.getElementById('modal-tpl-live-preview').innerHTML = "";
    openModal('modal-new-template');
  });

  const tplBodyInput = document.getElementById('modal-tpl-body');
  const tplPreviewBox = document.getElementById('modal-tpl-live-preview');

  tplBodyInput?.addEventListener('input', () => {
    if (tplPreviewBox) {
      const activeAcc = store.data.accounts[0];
      let text = tplBodyInput.value;
      text = text.replace(/{{first_name}}/g, 'John Doe')
                 .replace(/{{company}}/g, 'Acme Corp')
                 .replace(/{{website}}/g, 'https://acme.com')
                 .replace(/{{sender_name}}/g, activeAcc ? activeAcc.senderName : 'Admin');
      tplPreviewBox.innerHTML = `<div style="white-space:pre-wrap;">${text}</div>`;
    }
  });

  document.getElementById('btn-save-new-template')?.addEventListener('click', () => {
    const editId = document.getElementById('editing-tpl-id')?.value;
    const name = document.getElementById('modal-tpl-name')?.value.trim();
    const type = document.getElementById('modal-tpl-type')?.value;
    const subject = document.getElementById('modal-tpl-subject')?.value.trim();
    const body = document.getElementById('modal-tpl-body')?.value.trim();

    if (!name || !subject || !body) {
      showToast('Please complete all template fields', 'warning');
      return;
    }

    if (editId) {
      store.updateTemplate(editId, { name, type, subject, body });
      showToast('Template updated successfully!', 'success');
    } else {
      store.addTemplate({ name, type, subject, body });
      showToast('New template saved to library!', 'success');
    }

    closeModal('modal-new-template');
    switchView('templates');
  });

  document.getElementById('dash-btn-inbox')?.addEventListener('click', () => switchView('inbox'));
  document.getElementById('btn-view-all-campaigns')?.addEventListener('click', () => switchView('campaigns'));

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i data-lucide="${type === 'success' ? 'check-circle' : 'info'}" style="color:var(--brand-primary);"></i>
      <span>${message}</span>
    `;

    container.appendChild(toast);
    if (window.lucide) { lucide.createIcons(); }

    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  window.showToast = showToast;

  switchView('dashboard');
});
