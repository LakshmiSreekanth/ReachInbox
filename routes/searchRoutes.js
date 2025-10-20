const express = require('express');
const elasticsearchService = require('../services/elasticsearchService');
const router = express.Router();

// Advanced search endpoint
router.get('/', async (req, res) => {
  try {
    const {
      q: query = '',
      folder,
      accountId,
      category,
      priority,
      isRead,
      fromDate,
      toDate,
      hasAttachments,
      page = 1,
      limit = 20,
      sortBy = 'date',
      sortOrder = 'desc'
    } = req.query;

    const from = (page - 1) * limit;
    
    // Build filters
    const filters = {};
    if (folder) filters.folder = folder;
    if (accountId) filters.accountId = accountId;
    if (category) filters.category = category;
    if (priority) filters.priority = priority;
    if (isRead !== undefined) filters.isRead = isRead === 'true';
    if (hasAttachments !== undefined) filters.hasAttachments = hasAttachments === 'true';

    // Date range filter (would be implemented in real Elasticsearch)
    if (fromDate || toDate) {
      filters.dateRange = { from: fromDate, to: toDate };
    }

    const result = await elasticsearchService.searchEmails(query, filters, from, limit);

    res.json({
      success: true,
      data: {
        emails: result.emails,
        total: result.total,
        query: query || null,
        filters: Object.keys(filters).length > 0 ? filters : null,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: result.total,
          pages: Math.ceil(result.total / limit)
        }
      }
    });

  } catch (error) {
    console.error('❌ Search error:', error);
    res.status(500).json({
      success: false,
      error: 'Search failed',
      message: error.message
    });
  }
});

// Quick search suggestions
router.get('/suggest', async (req, res) => {
  try {
    const { q: query } = req.query;
    
    if (!query || query.length < 2) {
      return res.json({
        success: true,
        data: {
          suggestions: [],
          query: query || ''
        }
      });
    }

    // In a real implementation, this would use Elasticsearch's suggest feature
    // For now, we'll return mock suggestions based on the query
    const mockSuggestions = this.generateSuggestions(query);
    
    res.json({
      success: true,
      data: {
        suggestions: mockSuggestions,
        query: query
      }
    });

  } catch (error) {
    console.error('❌ Search suggestions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get suggestions',
      message: error.message
    });
  }
});

// Generate mock search suggestions
generateSuggestions(query) {
  const queryLower = query.toLowerCase();
  const suggestions = [];

  // Subject suggestions
  const subjectTerms = ['interview', 'meeting', 'application', 'opportunity', 'follow-up', 'technical'];
  const matchingSubjects = subjectTerms.filter(term => term.includes(queryLower));
  matchingSubjects.forEach(term => {
    suggestions.push({
      type: 'subject',
      text: `subject:${term}`,
      display: `Search in subjects: "${term}"`
    });
  });

  // Category suggestions
  const categories = ['Interested', 'Meeting Booked', 'Not Interested', 'Out of Office', 'Spam'];
  const matchingCategories = categories.filter(cat => cat.toLowerCase().includes(queryLower));
  matchingCategories.forEach(cat => {
    suggestions.push({
      type: 'category',
      text: `category:${cat}`,
      display: `Category: ${cat}`
    });
  });

  // From suggestions
  const fromTerms = ['hr@', 'careers@', 'recruitment@', 'calendar@'];
  const matchingFrom = fromTerms.filter(term => term.includes(queryLower));
  matchingFrom.forEach(term => {
    suggestions.push({
      type: 'from',
      text: `from:${term}`,
      display: `From: ${term}`
    });
  });

  return suggestions.slice(0, 8); // Limit to 8 suggestions
}

// Search analytics
router.get('/analytics/popular', async (req, res) => {
  try {
    // In a real implementation, this would track and return popular searches
    const popularSearches = [
      { term: 'interview', count: 45 },
      { term: 'meeting', count: 32 },
      { term: 'technical', count: 28 },
      { term: 'follow-up', count: 22 },
      { term: 'application', count: 18 }
    ];

    res.json({
      success: true,
      data: {
        popular_searches: popularSearches,
        period: 'last_30_days'
      }
    });

  } catch (error) {
    console.error('❌ Search analytics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get search analytics',
      message: error.message
    });
  }
});

module.exports = router;
