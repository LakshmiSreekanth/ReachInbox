module.exports = {
  // Email categories
  CATEGORIES: {
    INTERESTED: 'Interested',
    MEETING_BOOKED: 'Meeting Booked', 
    NOT_INTERESTED: 'Not Interested',
    SPAM: 'Spam',
    OUT_OF_OFFICE: 'Out of Office',
    UNCATEGORIZED: 'Uncategorized'
  },
  
  // Email folders
  FOLDERS: {
    INBOX: 'INBOX',
    SENT: 'SENT',
    DRAFTS: 'DRAFTS',
    SPAM: 'SPAM',
    TRASH: 'TRASH',
    ARCHIVE: 'ARCHIVE'
  },
  
  // Priority levels
  PRIORITIES: {
    HIGH: 'high',
    MEDIUM: 'medium', 
    LOW: 'low'
  },
  
  // AI configuration
  AI_CONFIG: {
    MAX_RETRIES: 3,
    RETRY_DELAY: 1000,
    TIMEOUT: 30000,
    MAX_TOKENS: 1000,
    TEMPERATURE: 0.7
  },
  
  // IMAP configuration
  IMAP_CONFIG: {
    IDLE_TIMEOUT: 29 * 60 * 1000, // 29 minutes
    RECONNECT_DELAY: 30000, // 30 seconds
    BATCH_SIZE: 50,
    SYNC_INTERVAL: 60000 // 1 minute
  },
  
  // Elasticsearch configuration
  ELASTICSEARCH: {
    MAX_RESULTS: 10000,
    DEFAULT_PAGE_SIZE: 20,
    SCROLL_TIMEOUT: '1m',
    MAX_BULK_SIZE: 100
  },
  
  // Webhook events
  WEBHOOK_EVENTS: {
    INTERESTED_LEAD: 'interested_lead',
    MEETING_SCHEDULED: 'meeting_scheduled',
    EMAIL_REPLIED: 'email_replied',
    CATEGORY_CHANGED: 'category_changed'
  },
  
  // System limits
  LIMITS: {
    MAX_EMAIL_SIZE: 25 * 1024 * 1024, // 25MB
    MAX_SEARCH_TERM: 100,
    MAX_BULK_OPERATIONS: 100,
    MAX_WEBHOOK_PAYLOAD: 1024 * 1024 // 1MB
  },
  
  // Default values
  DEFAULTS: {
    PAGE_SIZE: 20,
    RETENTION_DAYS: 30,
    CACHE_TTL: 300000, // 5 minutes
    SESSION_TIMEOUT: 3600000 // 1 hour
  },
  
  // Error messages
  ERRORS: {
    INVALID_EMAIL: 'Invalid email address',
    CONNECTION_FAILED: 'Connection failed',
    RATE_LIMITED: 'Rate limit exceeded',
    UNAUTHORIZED: 'Unauthorized access',
    NOT_FOUND: 'Resource not found',
    VALIDATION_ERROR: 'Validation failed'
  }
};
