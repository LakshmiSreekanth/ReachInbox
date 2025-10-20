const Helpers = require('../utils/helpers');

class Account {
  constructor(data) {
    this.id = data.id;
    this.email = data.email;
    this.name = data.name || data.email.split('@')[0];
    this.type = data.type || 'IMAP';
    this.host = data.host;
    this.port = data.port || 993;
    this.tls = data.tls !== false;
    this.isActive = data.isActive !== false;
    this.lastSync = data.lastSync;
    this.syncEnabled = data.syncEnabled !== false;
    this.createdAt = data.createdAt || new Date();
    this.updatedAt = data.updatedAt || new Date();
  }

  validate() {
    const errors = [];
    
    if (!this.id) errors.push('Account ID is required');
    if (!this.email) errors.push('Email is required');
    if (!Helpers.isValidEmail(this.email)) errors.push('Invalid email format');
    if (!this.host) errors.push('Host is required');
    
    if (errors.length > 0) {
      throw new Error(`Account validation failed: ${errors.join(', ')}`);
    }
    
    return true;
  }

  getImapConfig() {
    return {
      user: this.email,
      password: process.env[`EMAIL_PASS_${this.id.toUpperCase()}`] || '',
      host: this.host,
      port: this.port,
      tls: this.tls,
      tlsOptions: { rejectUnauthorized: false },
      authTimeout: 30000,
      connTimeout: 60000
    };
  }

  toApiResponse() {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      type: this.type,
      isActive: this.isActive,
      syncEnabled: this.syncEnabled,
      lastSync: this.lastSync,
      createdAt: this.createdAt
    };
  }

  // Update last sync timestamp
  updateLastSync() {
    this.lastSync = new Date();
    this.updatedAt = new Date();
    return this;
  }

  // Enable/disable sync
  setSyncEnabled(enabled) {
    this.syncEnabled = enabled;
    this.updatedAt = new Date();
    return this;
  }

  // Check if account can sync
  canSync() {
    return this.isActive && this.syncEnabled;
  }

  // Get account statistics (would be populated from database)
  getStats() {
    return {
      totalEmails: 0,
      unreadCount: 0,
      lastActivity: this.lastSync,
      storageUsed: '0 MB'
    };
  }

  // Validate IMAP configuration
  async validateImapConfig() {
    try {
      // This would attempt to connect to the IMAP server
      // For now, return mock validation
      return {
        valid: true,
        message: 'Configuration validated successfully',
        serverInfo: {
          host: this.host,
          port: this.port,
          tls: this.tls
        }
      };
    } catch (error) {
      return {
        valid: false,
        message: error.message,
        error: 'Connection failed'
      };
    }
  }
}

// Predefined demo accounts
Account.DEMO_ACCOUNTS = [
  new Account({
    id: 'account1',
    email: 'demo1@reachinbox.com',
    name: 'Demo Account 1',
    type: 'Demo',
    host: 'imap.demo.com',
    isActive: true,
    syncEnabled: true
  }),
  new Account({
    id: 'account2', 
    email: 'demo2@reachinbox.com',
    name: 'Demo Account 2',
    type: 'Demo',
    host: 'imap.demo.com',
    isActive: true,
    syncEnabled: true
  })
];

module.exports = Account;
