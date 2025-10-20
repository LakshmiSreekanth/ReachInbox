const { CATEGORIES, FOLDERS, PRIORITIES } = require('../utils/constants');
const Helpers = require('../utils/helpers');

class Email {
  constructor(data) {
    this.id = data.id || Helpers.generateEmailId(data.accountId, data.messageId);
    this.messageId = data.messageId;
    this.accountId = data.accountId;
    this.folder = data.folder || FOLDERS.INBOX;
    this.subject = data.subject || 'No Subject';
    this.body = Helpers.sanitizeEmailText(data.body || '');
    this.from = Helpers.formatEmailAddress(data.from || 'Unknown');
    this.to = data.to || '';
    this.date = data.date || new Date();
    this.aiCategory = data.aiCategory || CATEGORIES.UNCATEGORIZED;
    this.hasAttachments = data.hasAttachments || false;
    this.isRead = data.isRead || false;
    this.priority = data.priority || PRIORITIES.MEDIUM;
    this.labels = Array.isArray(data.labels) ? data.labels : [];
    this.indexedAt = data.indexedAt || new Date();
    
    // Calculated fields
    this.importance = Helpers.calculateImportanceScore(this);
    this.searchKeywords = Helpers.generateSearchKeywords(this);
  }

  validate() {
    const errors = [];
    
    if (!this.id) errors.push('Email ID is required');
    if (!this.accountId) errors.push('Account ID is required');
    if (!this.from) errors.push('From field is required');
    if (!Helpers.isValidEmail(this.from.split('<').pop().split('>')[0])) {
      errors.push('Invalid from email address');
    }
    
    if (errors.length > 0) {
      throw new Error(`Email validation failed: ${errors.join(', ')}`);
    }
    
    return true;
  }

  toElasticsearchDoc() {
    return {
      id: this.id,
      messageId: this.messageId,
      accountId: this.accountId,
      folder: this.folder,
      subject: this.subject,
      body: this.body,
      from: this.from,
      to: this.to,
      date: this.date,
      aiCategory: this.aiCategory,
      hasAttachments: this.hasAttachments,
      isRead: this.isRead,
      priority: this.priority,
      labels: this.labels,
      importance: this.importance,
      searchKeywords: this.searchKeywords,
      indexedAt: this.indexedAt
    };
  }

  static fromElasticsearchHit(hit) {
    return new Email(hit._source);
  }

  // Factory method for creating demo emails
  static createDemoEmail(overrides = {}) {
    const demoSubjects = [
      'Technical Interview Invitation',
      'Project Discussion Follow-up',
      'New Career Opportunity',
      'Meeting Confirmation',
      'Application Status Update'
    ];
    
    const demoBodies = [
      'We were impressed with your background and would like to schedule a technical interview.',
      'Following up on our previous discussion about potential collaboration opportunities.',
      'Your experience aligns well with our current opening for a senior backend developer.',
      'This email confirms our meeting scheduled for next week.',
      'Thank you for your application. We are currently reviewing all submissions.'
    ];
    
    const defaultData = {
      id: `demo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      messageId: `demo_${Date.now()}@reachinbox.com`,
      accountId: Math.random() > 0.5 ? 'account1' : 'account2',
      subject: demoSubjects[Math.floor(Math.random() * demoSubjects.length)],
      body: demoBodies[Math.floor(Math.random() * demoBodies.length)],
      from: `sender${Math.floor(Math.random() * 1000)}@company.com`,
      to: 'recipient@example.com',
      date: new Date(),
      aiCategory: CATEGORIES.UNCATEGORIZED,
      hasAttachments: Math.random() > 0.8,
      isRead: Math.random() > 0.5,
      priority: Math.random() > 0.7 ? PRIORITIES.HIGH : 
                Math.random() > 0.4 ? PRIORITIES.MEDIUM : PRIORITIES.LOW,
      labels: ['demo', 'auto-generated']
    };
    
    return new Email({ ...defaultData, ...overrides });
  }

  // Method to mark as read/unread
  markAsRead(isRead = true) {
    this.isRead = isRead;
    this.importance = Helpers.calculateImportanceScore(this);
    return this;
  }

  // Method to update category
  updateCategory(category) {
    if (Object.values(CATEGORIES).includes(category)) {
      this.aiCategory = category;
      this.importance = Helpers.calculateImportanceScore(this);
    }
    return this;
  }

  // Method to add/remove labels
  addLabel(label) {
    if (!this.labels.includes(label)) {
      this.labels.push(label);
      this.searchKeywords = Helpers.generateSearchKeywords(this);
    }
    return this;
  }

  removeLabel(label) {
    this.labels = this.labels.filter(l => l !== label);
    this.searchKeywords = Helpers.generateSearchKeywords(this);
    return this;
  }

  // Get summary for API responses
  toSummary() {
    return Helpers.createEmailSummary(this);
  }

  // Check if email matches search criteria
  matchesSearch(term) {
    if (!term) return true;
    
    const searchTerm = term.toLowerCase();
    return (
      this.subject.toLowerCase().includes(searchTerm) ||
      this.body.toLowerCase().includes(searchTerm) ||
      this.from.toLowerCase().includes(searchTerm) ||
      this.to.toLowerCase().includes(searchTerm) ||
      this.searchKeywords.some(keyword => keyword.includes(searchTerm))
    );
  }

  // Check if email matches filters
  matchesFilters(filters = {}) {
    if (filters.folder && this.folder !== filters.folder) return false;
    if (filters.accountId && this.accountId !== filters.accountId) return false;
    if (filters.category && this.aiCategory !== filters.category) return false;
    if (filters.priority && this.priority !== filters.priority) return false;
    if (filters.isRead !== undefined && this.isRead !== filters.isRead) return false;
    if (filters.hasAttachments !== undefined && this.hasAttachments !== filters.hasAttachments) return false;
    
    return true;
  }
}

module.exports = Email;
