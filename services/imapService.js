const Imap = require('node-imap');
const { simpleParser } = require('mailparser');
const elasticsearchService = require('./elasticsearchService');
const aiService = require('./aiService');
const webhookService = require('./webhookService');

class IMAPService {
  constructor() {
    this.connections = new Map();
    this.accounts = this.getConfiguredAccounts();
    this.isRealIMAP = false;
  }

  getConfiguredAccounts() {
    const accounts = [];
    
    // Account 1
    if (process.env.EMAIL_USER_1 && process.env.EMAIL_PASS_1) {
      accounts.push({
        id: 'account1',
        user: process.env.EMAIL_USER_1,
        password: process.env.EMAIL_PASS_1,
        host: 'imap.gmail.com',
        port: 993,
        tls: true,
        name: 'Primary Gmail'
      });
      this.isRealIMAP = true;
    }

    // Account 2
    if (process.env.EMAIL_USER_2 && process.env.EMAIL_PASS_2) {
      accounts.push({
        id: 'account2',
        user: process.env.EMAIL_USER_2,
        password: process.env.EMAIL_PASS_2,
        host: 'imap.outlook.com',
        port: 993,
        tls: true,
        name: 'Secondary Outlook'
      });
      this.isRealIMAP = true;
    }

    return accounts;
  }

  async initialize() {
    console.log('📧 Initializing IMAP Service...');
    
    if (this.accounts.length > 0) {
      console.log(`✅ Found ${this.accounts.length} configured email accounts`);
      await this.connectToAccounts();
    } else {
      console.log('⚠️  No email accounts configured, using demo mode');
      await this.setupDemoMode();
    }
  }

  async connectToAccounts() {
    for (const account of this.accounts) {
      try {
        await this.connectAccount(account);
        console.log(`✅ Connected to ${account.name} (${account.user})`);
      } catch (error) {
        console.error(`❌ Failed to connect to ${account.name}:`, error.message);
      }
    }
  }

  async connectAccount(account) {
    return new Promise((resolve, reject) => {
      const imap = new Imap({
        user: account.user,
        password: account.password,
        host: account.host,
        port: account.port,
        tls: account.tls,
        tlsOptions: { rejectUnauthorized: false }
      });

      imap.once('ready', () => {
        console.log(`📨 IMAP ready for ${account.user}`);
        this.setupMailbox(imap, account);
        this.connections.set(account.id, imap);
        resolve(imap);
      });

      imap.once('error', (err) => {
        console.error(`❌ IMAP error for ${account.user}:`, err);
        reject(err);
      });

      imap.once('end', () => {
        console.log(`🔌 IMAP connection ended for ${account.user}`);
        // Attempt reconnect after 30 seconds
        setTimeout(() => this.connectAccount(account), 30000);
      });

      imap.connect();
    });
  }

  setupMailbox(imap, account) {
    imap.openBox('INBOX', true, (err, box) => {
      if (err) {
        console.error('Error opening mailbox:', err);
        return;
      }

      // Fetch last 30 days of emails
      const sinceDate = new Date();
      sinceDate.setDate(sinceDate.getDate() - 30);

      imap.search([['SINCE', sinceDate]], (err, results) => {
        if (err) throw err;

        if (results.length > 0) {
          const fetch = imap.fetch(results, { bodies: '' });
          this.processEmailFetch(fetch, account, false);
        }
      });

      // Setup real-time listener
      this.setupRealtimeListener(imap, account);
    });
  }

  setupRealtimeListener(imap, account) {
    imap.on('mail', () => {
      console.log(`📬 New mail detected for ${account.user}`);
      this.fetchNewEmails(imap, account);
    });
  }

  fetchNewEmails(imap, account) {
    imap.search(['UNSEEN'], (err, results) => {
      if (err) throw err;

      if (results.length > 0) {
        const fetch = imap.fetch(results, { bodies: '' });
        this.processEmailFetch(fetch, account, true);
      }
    });
  }

  processEmailFetch(fetch, account, isNew = false) {
    fetch.on('message', (msg) => {
      msg.on('body', async (stream) => {
        try {
          const parsed = await simpleParser(stream);
          const emailData = await this.formatEmailData(parsed, account, isNew);
          
          // Index in Elasticsearch
          await elasticsearchService.indexEmail(emailData);
          console.log(`✅ Email indexed: ${emailData.subject}`);

          // AI Categorization for new emails
          if (isNew) {
            const category = await aiService.categorizeEmail(emailData);
            await elasticsearchService.updateEmail(emailData.id, { aiCategory: category });
            
            // Trigger webhooks for Interested emails
            if (category === 'Interested') {
              await webhookService.triggerInterestedWebhooks(emailData);
            }
          }

        } catch (error) {
          console.error('❌ Error processing email:', error);
        }
      });
    });
  }

  async formatEmailData(parsed, account, isNew) {
    const { v4: uuidv4 } = require('uuid');
    
    return {
      id: `${account.id}_${parsed.messageId || uuidv4()}`,
      messageId: parsed.messageId,
      accountId: account.id,
      folder: 'INBOX',
      subject: parsed.subject || 'No Subject',
      body: parsed.text || parsed.html || '',
      from: parsed.from?.text || 'Unknown',
      to: parsed.to?.text || '',
      date: parsed.date || new Date(),
      aiCategory: 'Uncategorized',
      hasAttachments: parsed.attachments && parsed.attachments.length > 0,
      isRead: !isNew,
      priority: 'medium',
      labels: [],
      indexedAt: new Date()
    };
  }

  async setupDemoMode() {
    console.log('🎭 Setting up demo mode with sample emails...');
    
    // Use the mock emails from elasticsearch service
    const mockEmails = elasticsearchService.mockEmails;
    
    for (const email of mockEmails) {
      await elasticsearchService.indexEmail(email);
    }
    
    console.log(`✅ Loaded ${mockEmails.length} sample emails for demonstration`);
    
    // Simulate real-time email arrivals
    this.setupDemoRealtime();
  }

  setupDemoRealtime() {
    // Simulate new emails arriving every 2 minutes in demo mode
    setInterval(async () => {
      if (Math.random() > 0.7) { // 30% chance of new email
        const newEmail = this.generateDemoEmail();
        await elasticsearchService.indexEmail(newEmail);
        console.log(`📨 Demo: New email arrived - ${newEmail.subject}`);
        
        // AI categorization
        const category = await aiService.categorizeEmail(newEmail);
        await elasticsearchService.updateEmail(newEmail.id, { aiCategory: category });
        
        // Webhook for interested emails
        if (category === 'Interested') {
          await webhookService.triggerInterestedWebhooks(newEmail);
        }
      }
    }, 120000); // 2 minutes
  }

  generateDemoEmail() {
    const { v4: uuidv4 } = require('uuid');
    const demoSubjects = [
      'Follow-up: Technical Interview Discussion',
      'New Opportunity: Senior Backend Developer',
      'Project Proposal: Real-time Email System',
      'Meeting Request: Architecture Review',
      'Welcome to Our Talent Network'
    ];
    
    const demoBodies = [
      'I was impressed with our conversation and would like to discuss the next steps.',
      'We have an exciting opportunity that matches your skills and experience.',
      'I came across your profile and would love to explore potential collaboration.',
      'Thank you for your application. We would like to learn more about your experience.',
      'Your resume caught our attention for an upcoming project requirement.'
    ];
    
    const randomSubject = demoSubjects[Math.floor(Math.random() * demoSubjects.length)];
    const randomBody = demoBodies[Math.floor(Math.random() * demoBodies.length)];
    
    return {
      id: `demo_${uuidv4()}`,
      messageId: `demo_${uuidv4()}@reachinbox.com`,
      accountId: Math.random() > 0.5 ? 'account1' : 'account2',
      folder: 'INBOX',
      subject: randomSubject,
      body: randomBody,
      from: `demo${Math.floor(Math.random() * 1000)}@company.com`,
      to: 'user@example.com',
      date: new Date(),
      aiCategory: 'Uncategorized',
      hasAttachments: false,
      isRead: false,
      priority: 'medium',
      labels: ['demo', 'auto-generated'],
      indexedAt: new Date()
    };
  }

  getConnectionStatus() {
    const status = {
      isRealIMAP: this.isRealIMAP,
      configuredAccounts: this.accounts.length,
      activeConnections: this.connections.size,
      demoMode: !this.isRealIMAP
    };
    
    return status;
  }
}

module.exports = new IMAPService();
