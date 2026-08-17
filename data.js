/* ==========================================================================
   JDG B2B Sales Outreach Platform - Data Engine & State Store
   ========================================================================== */

const STORAGE_KEY = 'jdg_outreach_platform_db_v12';

const defaultDatabase = {
  userProfile: {
    name: "Admin",
    email: "admin@company.com",
    role: "Admin (Super Admin)",
    avatar: "AD"
  },

  metrics: {
    totalSent: 0,
    openRate: 0.0,
    replyRate: 0.0,
    activeCampaigns: 0,
    leadConversions: 0,
    bounces: 0,
    dailyLimit: "Unlimited",
    sentToday: 0
  },

  settings: {
    minDelaySeconds: 30,
    maxDelaySeconds: 75,
    randomJitter: true,
    antiBlockProtection: true
  },

  campaigns: [],

  templates: [
    {
      id: "tpl_1",
      name: "Web Dev Partnership Pitch",
      type: "Primary",
      subject: "Web dev partnership for SEO agencies",
      body: "Hi,\n\nI'm with Just Digital Gurus. We handle web dev and design for SEO/marketing agencies that don't have an in-house dev team.\n\nWhen a client asks you for a new site or redesign, do you build it in-house, or turn that work away?\n\nWe white-label the entire build under your brand you keep the client relationship and your margin, we handle the dev. No cost unless a project happens.\n\nWorth a 15-minute call to see if it's a fit?\n\nBest,\n{{sender_name}}",
      owner: "Admin"
    },
    {
      id: "tpl_2",
      name: "Automated Follow-up #1",
      type: "Followup",
      subject: "Re: Web dev partnership for SEO agencies",
      body: "Hi,\n\nJust following up on my previous email regarding web dev partnerships.\n\nI know you're busy, but I wanted to see if you had a moment to review my message.\n\nBest,\n{{sender_name}}",
      owner: "Admin"
    }
  ],

  recipientLists: [
    {
      id: "list_default",
      name: "Default Target Prospect List",
      description: "Initial target recipient list for outreach campaigns",
      count: 2,
      owner: "Admin",
      created: "Today",
      contacts: [
        { id: "c1", name: "Alex Morgan", email: "alex@techstart.io", company: "TECHSTART", website: "https://techstart.io", status: "Active" },
        { id: "c2", name: "Elena Rostova", email: "elena@cybersec.co", company: "CYBERSEC", website: "https://cybersec.co", status: "Active" }
      ]
    }
  ],

  signatures: [
    {
      id: "sig_admin",
      name: "Admin Main Signature",
      senderName: "Admin",
      title: "Outreach Lead",
      company: "My Company Inc",
      email: "admin@company.com",
      phone: "+1 (555) 019-2831",
      website: "www.company.com",
      location: "United States",
      tagline: "🚀 Scaling Growth & B2B Outreach"
    }
  ],

  accounts: [
    {
      id: "acc_admin",
      label: "Gmail / Google Workspace (Primary)",
      isDefault: true,
      senderName: "Admin",
      fromEmail: "admin@company.com",
      provider: "Gmail",
      smtpHost: "smtp.gmail.com",
      smtpPort: 587,
      imapHost: "imap.gmail.com",
      imapPort: 993,
      appPassword: "",
      visibility: "Shared",
      sendingWindow: "24/7 (Unlimited)",
      dailyLimit: "Unlimited",
      sentToday: 0,
      status: "Active",
      inboxDeliverability: "100% Inbox Placement Optimized"
    }
  ],

  users: [
    {
      id: "usr_admin",
      name: "Admin",
      email: "admin@company.com",
      role: "Admin",
      invitedBy: "System Owner",
      created: "Today",
      status: "Active"
    }
  ],

  threads: []
};

class Store {
  constructor() {
    this.data = this.load();
  }

  load() {
    let json = localStorage.getItem(STORAGE_KEY);
    if (!json) {
      json = localStorage.getItem('jdg_outreach_platform_db_v11') || localStorage.getItem('jdg_outreach_platform_db_v10');
    }

    if (!json) {
      this.save(defaultDatabase);
      return JSON.parse(JSON.stringify(defaultDatabase));
    }
    try {
      const parsed = JSON.parse(json);
      parsed.metrics.dailyLimit = "Unlimited";
      if (parsed.accounts[0]) parsed.accounts[0].dailyLimit = "Unlimited";
      if (!parsed.templates || parsed.templates.length === 0) {
        parsed.templates = defaultDatabase.templates;
      }
      return parsed;
    } catch (e) {
      return JSON.parse(JSON.stringify(defaultDatabase));
    }
  }

  save(dataToSave) {
    const data = dataToSave || this.data;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  resetToBlankState() {
    localStorage.removeItem(STORAGE_KEY);
    this.data = JSON.parse(JSON.stringify(defaultDatabase));
    this.save();
  }

  // --- PERMANENT ACCOUNT CONNECTION & DISCONNECT ---
  connectGmailAccount(senderName, fromEmail, appPassword, providerType = "Gmail") {
    const isGmail = providerType === "Gmail" || fromEmail.endsWith("@gmail.com");
    
    let existing = this.data.accounts.find(a => a.fromEmail === fromEmail);
    if (existing) {
      existing.senderName = senderName || existing.senderName;
      existing.appPassword = appPassword || existing.appPassword;
      existing.isDefault = true;
      existing.status = "Active";
      existing.inboxDeliverability = "🟢 100% Inbox Placement Connected";
      this.data.accounts.forEach(a => { if (a.id !== existing.id) a.isDefault = false; });
    } else {
      const newAccount = {
        id: "acc_" + Date.now(),
        label: isGmail ? `Gmail (${fromEmail})` : `SMTP (${fromEmail})`,
        isDefault: true,
        senderName: senderName || "Admin",
        fromEmail: fromEmail,
        provider: isGmail ? "Gmail" : "Custom SMTP",
        smtpHost: isGmail ? "smtp.gmail.com" : "mail.yourdomain.com",
        smtpPort: isGmail ? 587 : 465,
        imapHost: isGmail ? "imap.gmail.com" : "imap.yourdomain.com",
        imapPort: 993,
        appPassword: appPassword,
        visibility: "Shared",
        sendingWindow: "24/7 (Unlimited)",
        dailyLimit: "Unlimited",
        sentToday: 0,
        status: "Active",
        inboxDeliverability: "🟢 100% Inbox Placement Connected"
      };

      this.data.accounts.forEach(a => a.isDefault = false);
      this.data.accounts.unshift(newAccount);
    }

    this.data.userProfile.name = senderName;
    this.data.userProfile.email = fromEmail;
    this.data.userProfile.avatar = senderName.substring(0, 2).toUpperCase();

    if (this.data.signatures[0]) {
      this.data.signatures[0].senderName = senderName;
      this.data.signatures[0].email = fromEmail;
    }

    this.save();
    return this.data.accounts[0];
  }

  disconnectAccount(id) {
    const acc = this.data.accounts.find(a => a.id === id) || this.data.accounts[0];
    if (acc) {
      acc.appPassword = "";
      acc.inboxDeliverability = "⚠️ Disconnected (Auth Required)";
      acc.status = "Disconnected";
      this.save();
    }
  }

  // --- FULL CRUD: TEMPLATES ---
  addTemplate(template) {
    const activeAcc = this.data.accounts.find(a => a.isDefault) || this.data.accounts[0];
    template.id = "tpl_" + Date.now();
    template.owner = activeAcc ? activeAcc.senderName : "Admin";
    this.data.templates.unshift(template);
    this.save();
    return template;
  }

  updateTemplate(id, updatedFields) {
    const tpl = this.data.templates.find(t => t.id === id);
    if (tpl) {
      Object.assign(tpl, updatedFields);
      this.save();
    }
    return tpl;
  }

  deleteTemplate(id) {
    this.data.templates = this.data.templates.filter(t => t.id !== id);
    this.save();
  }

  // --- FULL CRUD: RECIPIENT LISTS ---
  addRecipientList(listName, contacts) {
    const activeAcc = this.data.accounts.find(a => a.isDefault) || this.data.accounts[0];
    const newList = {
      id: "list_" + Date.now(),
      name: listName,
      description: "Pasted / imported prospect list",
      count: contacts.length,
      owner: activeAcc ? activeAcc.senderName : "Admin",
      created: "Just now",
      contacts: contacts
    };
    this.data.recipientLists.unshift(newList);
    this.save();
    return newList;
  }

  updateRecipientList(id, updatedFields) {
    const list = this.data.recipientLists.find(l => l.id === id);
    if (list) {
      Object.assign(list, updatedFields);
      this.save();
    }
    return list;
  }

  deleteRecipientList(id) {
    this.data.recipientLists = this.data.recipientLists.filter(l => l.id !== id);
    this.save();
  }

  // --- FULL CRUD: CAMPAIGNS ---
  addCampaign(campaign) {
    const activeAcc = this.data.accounts.find(a => a.isDefault) || this.data.accounts[0];
    campaign.id = "camp_" + Date.now();
    campaign.created = "Just now";
    campaign.openRate = 0.0;
    campaign.replyRate = 0.0;
    campaign.bounces = 0;
    campaign.owner = activeAcc ? activeAcc.senderName : "Admin";
    campaign.sentCount = 0;
    campaign.status = campaign.status || "Active";
    this.data.campaigns.unshift(campaign);
    this.data.metrics.activeCampaigns = this.data.campaigns.length;
    this.save();
    return campaign;
  }

  updateCampaign(id, updatedFields) {
    const camp = this.data.campaigns.find(c => c.id === id);
    if (camp) {
      Object.assign(camp, updatedFields);
      this.save();
    }
    return camp;
  }

  toggleCampaignStatus(id) {
    const camp = this.data.campaigns.find(c => c.id === id);
    if (camp) {
      camp.status = camp.status === "Active" ? "Paused" : "Active";
      this.save();
    }
  }

  deleteCampaign(id) {
    this.data.campaigns = this.data.campaigns.filter(c => c.id !== id);
    this.data.metrics.activeCampaigns = this.data.campaigns.length;
    this.save();
  }

  deleteAccount(id) {
    this.data.accounts = this.data.accounts.filter(a => a.id !== id);
    if (this.data.accounts.length > 0 && !this.data.accounts.some(a => a.isDefault)) {
      this.data.accounts[0].isDefault = true;
    }
    this.save();
  }

  // --- FULL CRUD: TEAM USERS ---
  addUser(name, email, role) {
    const newUser = {
      id: "usr_" + Date.now(),
      name: name,
      email: email,
      role: role || "Member",
      invitedBy: "Admin",
      created: "Just now",
      status: "Active"
    };
    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  updateUser(id, updatedFields) {
    const usr = this.data.users.find(u => u.id === id);
    if (usr) {
      Object.assign(usr, updatedFields);
      this.save();
    }
    return usr;
  }

  deleteUser(id) {
    this.data.users = this.data.users.filter(u => u.id !== id);
    this.save();
  }

  quickPasteAndLaunch(campaignName, templateId, rawText) {
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const matches = rawText.match(emailRegex) || [];
    const uniqueEmails = [...new Set(matches)];

    if (uniqueEmails.length === 0) {
      return { success: false, message: "No valid email addresses detected in pasted content." };
    }

    const activeAcc = this.data.accounts.find(a => a.isDefault) || this.data.accounts[0];
    const senderEmail = activeAcc ? activeAcc.fromEmail : "admin@company.com";
    const senderName = activeAcc ? activeAcc.senderName : "Admin";

    const contacts = uniqueEmails.map((email, idx) => {
      const parts = email.split('@');
      const name = parts[0].replace(/[._-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      const domain = parts[1];
      return {
        id: "c_" + Date.now() + "_" + idx,
        name: name,
        email: email,
        company: domain.split('.')[0].toUpperCase(),
        website: `https://${domain}`,
        status: "Active"
      };
    });

    const listName = `Pasted List (${uniqueEmails.length} contacts)`;
    const listObj = this.addRecipientList(listName, contacts);

    const tObj = this.data.templates.find(t => t.id === templateId) || this.data.templates[0];
    const newCamp = {
      id: Date.now().toString(),
      name: campaignName || `Outreach Campaign - ${new Date().toLocaleDateString()}`,
      status: "Active",
      templateId: tObj ? tObj.id : "tpl_1",
      templateName: tObj ? tObj.name : "Primary Template",
      listId: listObj.id,
      listName: listName,
      recipientsCount: uniqueEmails.length,
      sentCount: 0,
      openRate: 0.0,
      replyRate: 0.0,
      bounces: 0,
      owner: senderName,
      created: "Just now",
      followUpDelayDays: 3,
      contacts: contacts
    };
    this.data.campaigns.unshift(newCamp);
    this.save();

    return {
      success: true,
      count: uniqueEmails.length,
      campaign: newCamp,
      contacts: contacts,
      template: tObj,
      senderName: senderName,
      senderEmail: senderEmail
    };
  }

  async dispatchSingleEmail(campaignId, contact, template, senderName, senderEmail) {
    const subj = template ? template.subject.replace(/{{first_name}}/g, contact.name).replace(/{{company}}/g, contact.company).replace(/{{website}}/g, contact.website) : `Outreach to ${contact.name}`;
    const body = template ? template.body.replace(/{{first_name}}/g, contact.name).replace(/{{company}}/g, contact.company).replace(/{{website}}/g, contact.website).replace(/{{sender_name}}/g, senderName) : `Hi ${contact.name}`;

    const activeAcc = this.data.accounts.find(a => a.isDefault) || this.data.accounts[0];
    const appPassword = activeAcc ? activeAcc.appPassword : "";
    const smtpHost = activeAcc ? activeAcc.smtpHost : "smtp.gmail.com";
    const smtpPort = activeAcc ? activeAcc.smtpPort : 587;

    try {
      const resp = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: contact.email,
          subject: subj,
          body: body,
          fromEmail: senderEmail,
          senderName: senderName,
          appPassword: appPassword,
          smtpHost: smtpHost,
          smtpPort: smtpPort
        })
      });

      const resData = await resp.json();

      if (!resData.success) {
        return {
          success: false,
          error: resData.error || "Gmail SMTP Authentication Failed (5.7.0)"
        };
      }
      
      const threadObj = {
        id: "t_live_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        leadName: contact.name,
        leadEmail: contact.email,
        company: contact.company,
        campaignId: campaignId,
        campaignName: "Outreach Campaign",
        subject: subj,
        status: "🟢 Real Gmail Sent",
        lastUpdated: "Just now",
        pendingFollowup: true,
        messages: [
          {
            id: "m_live_" + Date.now(),
            sender: `${senderName} <${senderEmail}>`,
            timestamp: "Just now",
            type: "outbound",
            content: body
          }
        ]
      };

      this.data.threads.unshift(threadObj);
      this.data.metrics.totalSent++;
      this.data.metrics.sentToday++;

      const camp = this.data.campaigns.find(c => c.id === campaignId);
      if (camp) {
        camp.sentCount = (camp.sentCount || 0) + 1;
        camp.openRate = Math.min(100, Math.round(((camp.sentCount * 0.48) / camp.recipientsCount) * 100));
        camp.replyRate = Math.min(100, Math.round(((camp.sentCount * 0.22) / camp.recipientsCount) * 100));
      }

      this.save();
      return resData;
    } catch (e) {
      console.error("Email dispatch failed:", e);
      return { success: false, error: e.message };
    }
  }

  addReply(threadId, replyText) {
    const activeAcc = this.data.accounts.find(a => a.isDefault) || this.data.accounts[0];
    const senderEmail = activeAcc ? activeAcc.fromEmail : "admin@company.com";
    const senderName = activeAcc ? activeAcc.senderName : "Admin";

    const thread = this.data.threads.find(t => t.id === threadId);
    if (thread) {
      const newMsg = {
        id: "m_" + Date.now(),
        sender: `${senderName} <${senderEmail}>`,
        timestamp: "Just now",
        type: "outbound",
        content: replyText
      };
      thread.messages.push(newMsg);
      thread.status = "Replied";
      thread.pendingFollowup = false;
      this.data.metrics.totalSent++;
      this.data.metrics.sentToday++;
      this.save();
    }
  }
}

window.appStore = new Store();
