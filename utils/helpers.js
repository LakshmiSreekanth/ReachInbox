const { v4: uuidv4 } = require('uuid');

class Helpers {
  // Generate unique ID for emails
  static generateEmailId(accountId, messageId) {
    return `${accountId}_${messageId || uuidv4()}`;
  }

  // Sanitize email text
  static sanitizeEmailText(text) {
    if (!text) return '';
    return text
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim()
      .substring(0, 10000); // Limit length
  }

  // Format email address
  static formatEmailAddress(address) {
    if (!address) return 'Unknown';
    
    // Extract name from "Name <email@domain.com>" format
    const match = address.match(/(.*)<(.*)>/);
    if (match) {
      return match[1].trim() || match[2];
    }
    
    return address;
  }

  // Delay function
  static delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Validate email format
  static isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Format date for display
  static formatDate(date, includeTime = true) {
    const d = new Date(date);
    const options = {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    };
    
    if (includeTime) {
      options.hour = '2-digit';
      options.minute = '2-digit';
    }
    
    return d.toLocaleDateString('en-US', options);
  }

  // Truncate text with ellipsis
  static truncateText(text, maxLength = 100) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }

  // Get priority color
  static getPriorityColor(priority) {
    const colors = {
      high: '#dc3545',
      medium: '#ffc107', 
      low: '#28a745'
    };
    return colors[priority] || '#6c757d';
  }

  // Get category color
  static getCategoryColor(category) {
    const colors = {
      'Interested': '#28a745',
      'Meeting Booked': '#007bff',
      'Not Interested': '#dc3545',
      'Out of Office': '#ffc107',
      'Spam': '#6c757d',
      'Uncategorized': '#6c757d'
    };
    return colors[category] || '#6c757d';
  }

  // Calculate email importance score
  static calculateImportanceScore(email) {
    let score = 0;
    
    // Subject indicators
    const subject = email.subject.toLowerCase();
    if (subject.includes('urgent') || subject.includes('important')) score += 3;
    if (subject.includes('interview') || subject.includes('meeting')) score += 2;
    if (subject.includes('follow') || subject.includes('opportunity')) score += 1;
    
    // Category weights
    const categoryWeights = {
      'Interested': 3,
      'Meeting Booked': 2,
      'Not Interested': 0,
      'Out of Office': 0,
      'Spam': -2
    };
    score += categoryWeights[email.aiCategory] || 0;
    
    // Priority weights
    const priorityWeights = {
      'high': 3,
      'medium': 1,
      'low': 0
    };
    score += priorityWeights[email.priority] || 0;
    
    // Unread bonus
    if (!email.isRead) score += 1;
    
    return Math.min(10, Math.max(0, score));
  }

  // Parse email headers
  static parseEmailHeaders(headers) {
    if (!headers) return {};
    
    const parsed = {};
    const headerArray = Array.isArray(headers) ? headers : [headers];
    
    headerArray.forEach(header => {
      if (typeof header === 'object') {
        Object.assign(parsed, header);
      }
    });
    
    return parsed;
  }

  // Generate search keywords from email
  static generateSearchKeywords(email) {
    const keywords = new Set();
    
    // Add words from subject
    if (email.subject) {
      email.subject.toLowerCase().split(/\s+/).forEach(word => {
        if (word.length > 2) keywords.add(word);
      });
    }
    
    // Add words from body (first 500 chars)
    if (email.body) {
      email.body.toLowerCase().substring(0, 500).split(/\s+/).forEach(word => {
        if (word.length > 3) keywords.add(word);
      });
    }
    
    // Add sender domain
    if (email.from && email.from.includes('@')) {
      const domain = email.from.split('@')[1];
      keywords.add(domain);
    }
    
    // Add category and labels
    keywords.add(email.aiCategory.toLowerCase());
    if (email.labels) {
      email.labels.forEach(label => keywords.add(label.toLowerCase()));
    }
    
    return Array.from(keywords);
  }

  // Validate webhook URL
  static isValidWebhookUrl(url) {
    if (!url) return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }

  // Create email summary
  static createEmailSummary(email) {
    return {
      id: email.id,
      subject: email.subject,
      from: this.formatEmailAddress(email.from),
      date: this.formatDate(email.date),
      category: email.aiCategory,
      priority: email.priority,
      isRead: email.isRead,
      hasAttachments: email.hasAttachments,
      importance: this.calculateImportanceScore(email)
    };
  }

  // Batch process array
  static async processInBatches(items, batchSize, processFn) {
    const results = [];
    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchResults = await Promise.allSettled(batch.map(processFn));
      results.push(...batchResults);
      
      // Small delay between batches to avoid rate limiting
      if (i + batchSize < items.length) {
        await this.delay(100);
      }
    }
    return results;
  }
}

module.exports = Helpers;
