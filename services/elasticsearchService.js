const { elasticClient, EMAIL_INDEX } = require('../config/elasticsearch');

class ElasticsearchService {
  constructor() {
    this.client = elasticClient;
    this.emailIndex = EMAIL_INDEX;
    this.mockEmails = this.createMockData();
  }

  createMockData() {
    return [
      {
        id: 'email_1',
        messageId: 'msg001@reachinbox.com',
        accountId: 'account1',
        folder: 'INBOX',
        subject: '🎯 Interview Invitation - Backend Engineer Position',
        body: `Dear Candidate,

We are impressed with your application for the Backend Engineer position at ReachInbox. 
Your experience with Node.js and real-time systems aligns perfectly with our requirements.

We would like to invite you for a technical interview next week. 
Please let us know your availability.

Best regards,
Talent Acquisition Team
ReachInbox`,
        from: 'careers@reachinbox.com',
        to: 'candidate@gmail.com',
        date: new Date('2024-01-15T10:00:00Z'),
        aiCategory: 'Interested',
        hasAttachments: false,
        isRead: true,
        priority: 'high',
        labels: ['job', 'interview', 'technical'],
        indexedAt: new Date()
      },
      {
        id: 'email_2',
        messageId: 'msg002@reachinbox.com', 
        accountId: 'account1',
        folder: 'INBOX',
        subject: 'Meeting Confirmed: Technical Interview - ReachInbox',
        body: `Your technical interview has been scheduled:

Date: January 20, 2024
Time: 2:00 PM - 3:00 PM EST
Meeting Link: https://meet.google.com/abc-def-ghi
Interviewer: John Smith (Tech Lead)

Please ensure you have:
1. Stable internet connection
2. Code editor ready
3. Camera enabled

We look forward to our conversation!`,
        from: 'calendar@reachinbox.com',
        to: 'candidate@gmail.com',
        date: new Date('2024-01-16T14:30:00Z'),
        aiCategory: 'Meeting Booked',
        hasAttachments: true,
        isRead: false,
        priority: 'high',
        labels: ['interview', 'scheduled', 'technical'],
        indexedAt: new Date()
      },
      {
        id: 'email_3',
        messageId: 'msg003@company.com',
        accountId: 'account2',
        folder: 'INBOX',
        subject: 'Out of Office: Limited Availability Until Jan 25',
        body: `Thank you for your email. I am currently out of the office with limited access to email.

I will return on January 25, 2024.

For urgent matters, please contact my colleague:
- Sarah Johnson: sarah@company.com
- Phone: +1-555-0123

For all other inquiries, I will respond upon my return.

Best regards,
Michael Chen
Senior Engineering Manager`,
        from: 'michael.chen@company.com',
        to: 'you@example.com',
        date: new Date('2024-01-14T09:15:00Z'),
        aiCategory: 'Out of Office',
        hasAttachments: false,
        isRead: true,
        priority: 'low',
        labels: ['auto-reply', 'vacation'],
        indexedAt: new Date()
      },
      {
        id: 'email_4',
        messageId: 'msg004@techcorp.com',
        accountId: 'account1',
        folder: 'INBOX',
        subject: 'Update on Your Application - TechCorp Inc.',
        body: `Thank you for your interest in the Senior Backend Developer position at TechCorp.

After careful consideration of all applications, we have decided to move forward with candidates whose experience more closely matches our current needs.

We were impressed with your background and will keep your resume on file for future opportunities that may be a better fit.

We wish you the best in your job search.

Sincerely,
Recruitment Team
TechCorp Inc.`,
        from: 'noreply@techcorp.com',
        to: 'candidate@gmail.com',
        date: new Date('2024-01-13T16:45:00Z'),
        aiCategory: 'Not Interested',
        hasAttachments: false,
        isRead: true,
        priority: 'medium',
        labels: ['rejection', 'job-application'],
        indexedAt: new Date()
      },
      {
        id: 'email_5',
        messageId: 'msg005@spam.com',
        accountId: 'account2',
        folder: 'INBOX',
        subject: 'URGENT: You Won $1,000,000! Claim Now!',
        body: `CONGRATULATIONS! You have been selected as the winner of $1,000,000!

This is a limited time offer. Click here to claim your prize: http://fake-spam-site.com/claim

Don't miss this once in a lifetime opportunity!
`,
        from: 'winner@lottery-scam.com',
        to: 'you@example.com',
        date: new Date('2024-01-17T20:30:00Z'),
        aiCategory: 'Spam',
        hasAttachments: false,
        isRead: false,
        priority: 'low',
        labels: ['spam', 'scam'],
        indexedAt: new Date()
      },
      {
        id: 'email_6',
        messageId: 'msg006@startup.com',
        accountId: 'account1',
        folder: 'INBOX',
        subject: 'Follow-up: Backend Engineer Role at StartupXYZ',
        body: `Hi there,

I wanted to follow up on our previous conversation about the Backend Engineer position.

We were particularly impressed with your experience in real-time systems and would love to explore how you could contribute to our scaling challenges.

Would you be available for a quick chat next week to discuss this further?

Best,
Emily Rodriguez
CTO, StartupXYZ`,
        from: 'emily.rodriguez@startupxyz.com',
        to: 'candidate@gmail.com',
        date: new Date('2024-01-18T11:20:00Z'),
        aiCategory: 'Interested',
        hasAttachments: false,
        isRead: false,
        priority: 'high',
        labels: ['follow-up', 'opportunity'],
        indexedAt: new Date()
      }
    ];
  }

  async initialize() {
    try {
      console.log('🔍 Initializing Elasticsearch service...');
      
      // Check if we can connect to real Elasticsearch
      const isConnected = await this.checkConnection();
      
      if (isConnected) {
        console.log('✅ Connected to Elasticsearch cluster');
        await this.createIndexIfNotExists();
      } else {
        console.log('⚠️  Using mock data storage (Elasticsearch not available)');
      }
      
      return true;
    } catch (error) {
      console.log('⚠️  Using mock data storage due to error:', error.message);
      return true; // Continue with mock data
    }
  }

  async checkConnection() {
    try {
      await this.client.ping();
      return true;
    } catch (error) {
      return false;
    }
  }

  async createIndexIfNotExists() {
    try {
      const exists = await this.client.indices.exists({ index: this.emailIndex });
      if (!exists) {
        await this.client.indices.create({
          index: this.emailIndex,
          body: {
            mappings: {
              properties: {
                id: { type: 'keyword' },
                messageId: { type: 'keyword' },
                accountId: { type: 'keyword' },
                folder: { type: 'keyword' },
                subject: { type: 'text' },
                body: { type: 'text' },
                from: { type: 'text' },
                to: { type: 'text' },
                date: { type: 'date' },
                aiCategory: { type: 'keyword' },
                hasAttachments: { type: 'boolean' },
                isRead: { type: 'boolean' },
                priority: { type: 'keyword' },
                labels: { type: 'keyword' },
                indexedAt: { type: 'date' }
              }
            }
          }
        });
        console.log('✅ Created Elasticsearch index:', this.emailIndex);
      }
    } catch (error) {
      console.log('⚠️  Could not create Elasticsearch index, using mock data');
    }
  }

  async searchEmails(query, filters = {}, from = 0, size = 20) {
    try {
      // Try real Elasticsearch first
      if (await this.checkConnection()) {
        const searchQuery = this.buildSearchQuery(query, filters);
        
        const result = await this.client.search({
          index: this.emailIndex,
          body: {
            query: searchQuery,
            sort: [{ date: { order: 'desc' } }],
            from: parseInt(from),
            size: parseInt(size),
            highlight: {
              fields: {
                subject: {},
                body: {},
                from: {}
              }
            }
          }
        });

        return {
          emails: result.hits.hits.map(hit => ({
            ...hit._source,
            highlight: hit.highlight
          })),
          total: result.hits.total.value
        };
      }
    } catch (error) {
      console.log('⚠️  Elasticsearch search failed, using mock data');
    }

    // Fallback to mock data
    return this.searchMockData(query, filters, from, size);
  }

  buildSearchQuery(query, filters) {
    const searchQuery = {
      bool: {
        must: [],
        filter: []
      }
    };

    // Text search
    if (query) {
      searchQuery.bool.must.push({
        multi_match: {
          query: query,
          fields: ['subject', 'body', 'from', 'to'],
          fuzziness: 'AUTO'
        }
      });
    }

    // Filters
    if (filters.folder) {
      searchQuery.bool.filter.push({ term: { folder: filters.folder } });
    }
    if (filters.accountId) {
      searchQuery.bool.filter.push({ term: { accountId: filters.accountId } });
    }
    if (filters.category) {
      searchQuery.bool.filter.push({ term: { aiCategory: filters.category } });
    }
    if (filters.priority) {
      searchQuery.bool.filter.push({ term: { priority: filters.priority } });
    }
    if (filters.isRead !== undefined) {
      searchQuery.bool.filter.push({ term: { isRead: filters.isRead } });
    }

    return searchQuery;
  }

  searchMockData(query, filters = {}, from = 0, size = 20) {
    let results = [...this.mockEmails];

    // Apply text search
    if (query) {
      const searchTerm = query.toLowerCase();
      results = results.filter(email =>
        email.subject.toLowerCase().includes(searchTerm) ||
        email.body.toLowerCase().includes(searchTerm) ||
        email.from.toLowerCase().includes(searchTerm) ||
        email.to.toLowerCase().includes(searchTerm)
      );
    }

    // Apply filters
    if (filters.folder) {
      results = results.filter(email => email.folder === filters.folder);
    }
    if (filters.accountId) {
      results = results.filter(email => email.accountId === filters.accountId);
    }
    if (filters.category) {
      results = results.filter(email => email.aiCategory === filters.category);
    }
    if (filters.priority) {
      results = results.filter(email => email.priority === filters.priority);
    }
    if (filters.isRead !== undefined) {
      results = results.filter(email => email.isRead === filters.isRead);
    }

    // Sort by date (newest first)
    results.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Pagination
    const start = parseInt(from);
    const end = start + parseInt(size);
    const paginatedResults = results.slice(start, end);

    return {
      emails: paginatedResults,
      total: results.length
    };
  }

  async getEmailById(id) {
    try {
      if (await this.checkConnection()) {
        const result = await this.client.get({
          index: this.emailIndex,
          id: id
        });
        return result._source;
      }
    } catch (error) {
      console.log('⚠️  Elasticsearch get failed, using mock data');
    }

    // Fallback to mock data
    return this.mockEmails.find(email => email.id === id);
  }

  async getEmailStats() {
    try {
      if (await this.checkConnection()) {
        const result = await this.client.search({
          index: this.emailIndex,
          body: {
            size: 0,
            aggs: {
              by_category: {
                terms: { field: 'aiCategory' }
              },
              by_account: {
                terms: { field: 'accountId' }
              },
              by_priority: {
                terms: { field: 'priority' }
              },
              total_emails: {
                value_count: { field: 'id' }
              },
              unread_count: {
                filter: { term: { isRead: false } }
              }
            }
          }
        });

        return {
          total: result.aggregations.total_emails.value,
          unread: result.aggregations.unread_count.doc_count,
          byCategory: result.aggregations.by_category.buckets,
          byAccount: result.aggregations.by_account.buckets,
          byPriority: result.aggregations.by_priority.buckets
        };
      }
    } catch (error) {
      console.log('⚠️  Elasticsearch stats failed, using mock data');
    }

    // Fallback to mock data stats
    return this.getMockStats();
  }

  getMockStats() {
    const stats = {
      total: this.mockEmails.length,
      unread: this.mockEmails.filter(email => !email.isRead).length,
      byCategory: {},
      byAccount: {},
      byPriority: {}
    };

    this.mockEmails.forEach(email => {
      stats.byCategory[email.aiCategory] = (stats.byCategory[email.aiCategory] || 0) + 1;
      stats.byAccount[email.accountId] = (stats.byAccount[email.accountId] || 0) + 1;
      stats.byPriority[email.priority] = (stats.byPriority[email.priority] || 0) + 1;
    });

    // Convert to array format
    stats.byCategory = Object.entries(stats.byCategory).map(([key, value]) => ({ key, doc_count: value }));
    stats.byAccount = Object.entries(stats.byAccount).map(([key, value]) => ({ key, doc_count: value }));
    stats.byPriority = Object.entries(stats.byPriority).map(([key, value]) => ({ key, doc_count: value }));

    return stats;
  }

  async indexEmail(emailData) {
    try {
      if (await this.checkConnection()) {
        await this.client.index({
          index: this.emailIndex,
          id: emailData.id,
          body: emailData
        });
        return true;
      }
    } catch (error) {
      console.log('⚠️  Elasticsearch index failed, using mock data');
    }

    // Add to mock data
    this.mockEmails.push(emailData);
    return true;
  }

  async updateEmail(emailId, updates) {
    try {
      if (await this.checkConnection()) {
        await this.client.update({
          index: this.emailIndex,
          id: emailId,
          body: {
            doc: updates
          }
        });
        return true;
      }
    } catch (error) {
      console.log('⚠️  Elasticsearch update failed, using mock data');
    }

    // Update mock data
    const emailIndex = this.mockEmails.findIndex(email => email.id === emailId);
    if (emailIndex !== -1) {
      this.mockEmails[emailIndex] = { ...this.mockEmails[emailIndex], ...updates };
      return true;
    }
    return false;
  }
}

module.exports = new ElasticsearchService();
