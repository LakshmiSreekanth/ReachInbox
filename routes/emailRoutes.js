const express = require('express');
const elasticsearchService = require('../services/elasticsearchService');
const router = express.Router();

// Get all emails with pagination and filtering
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      folder,
      accountId,
      category,
      priority,
      isRead,
      search
    } = req.query;

    const from = (page - 1) * limit;
    
    const filters = {};
    if (folder) filters.folder = folder;
    if (accountId) filters.accountId = accountId;
    if (category) filters.category = category;
    if (priority) filters.priority = priority;
    if (isRead !== undefined) filters.isRead = isRead === 'true';

    const query = search || '';

    const result = await elasticsearchService.searchEmails(query, filters, from, limit);

    res.json({
      success: true,
      data: {
        emails: result.emails,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: Math.ceil(result.total / limit),
          hasNext: (from + parseInt(limit)) < result.total,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('❌ Get emails error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch emails',
      message: error.message
    });
  }
});

// Get email by ID
router.get('/:id', async (req, res) => {
  try {
    const email = await elasticsearchService.getEmailById(req.params.id);
    
    if (!email) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    res.json({
      success: true,
      data: email
    });

  } catch (error) {
    console.error('❌ Get email error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch email',
      message: error.message
    });
  }
});

// Get email accounts
router.get('/accounts/list', (req, res) => {
  const accounts = [
    { 
      id: 'account1', 
      email: process.env.EMAIL_USER_1 || 'primary@example.com', 
      name: 'Primary Account',
      type: 'Gmail',
      status: 'connected'
    },
    { 
      id: 'account2', 
      email: process.env.EMAIL_USER_2 || 'secondary@example.com', 
      name: 'Secondary Account',
      type: 'Outlook', 
      status: 'connected'
    }
  ].filter(acc => acc.email !== 'primary@example.com' && acc.email !== 'secondary@example.com');

  // If no real accounts, return demo accounts
  const demoAccounts = accounts.length > 0 ? accounts : [
    { id: 'account1', email: 'demo1@reachinbox.com', name: 'Demo Account 1', type: 'Demo', status: 'active' },
    { id: 'account2', email: 'demo2@reachinbox.com', name: 'Demo Account 2', type: 'Demo', status: 'active' }
  ];

  res.json({
    success: true,
    data: demoAccounts
  });
});

// Get email statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const stats = await elasticsearchService.getEmailStats();
    
    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('❌ Get stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

// Mark email as read/unread
router.patch('/:id/read', async (req, res) => {
  try {
    const { isRead = true } = req.body;
    
    const success = await elasticsearchService.updateEmail(req.params.id, { isRead });
    
    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    res.json({
      success: true,
      message: `Email marked as ${isRead ? 'read' : 'unread'}`
    });

  } catch (error) {
    console.error('❌ Update email error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update email',
      message: error.message
    });
  }
});

// Update email labels
router.patch('/:id/labels', async (req, res) => {
  try {
    const { labels } = req.body;
    
    if (!Array.isArray(labels)) {
      return res.status(400).json({
        success: false,
        error: 'Labels must be an array'
      });
    }

    const success = await elasticsearchService.updateEmail(req.params.id, { labels });
    
    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    res.json({
      success: true,
      message: 'Labels updated successfully'
    });

  } catch (error) {
    console.error('❌ Update labels error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update labels',
      message: error.message
    });
  }
});

module.exports = router;
