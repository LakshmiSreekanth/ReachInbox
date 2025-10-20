const express = require('express');
const aiService = require('../services/aiService');
const webhookService = require('../services/webhookService');
const elasticsearchService = require('../services/elasticsearchService');
const router = express.Router();

// Generate AI suggested reply
router.post('/suggest-reply', async (req, res) => {
  try {
    const { emailData, context } = req.body;

    if (!emailData) {
      return res.status(400).json({
        success: false,
        error: 'Email data is required'
      });
    }

    const suggestedReply = await aiService.generateSuggestedReply(emailData, context);
    
    res.json({
      success: true,
      data: {
        suggestedReply,
        emailId: emailData.id,
        subject: emailData.subject,
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ AI reply suggestion error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate reply suggestion',
      message: error.message
    });
  }
});

// Categorize email (manual trigger)
router.post('/categorize', async (req, res) => {
  try {
    const { emailData } = req.body;

    if (!emailData) {
      return res.status(400).json({
        success: false,
        error: 'Email data is required'
      });
    }

    const category = await aiService.categorizeEmail(emailData);
    
    // Update the email in storage
    if (emailData.id) {
      await elasticsearchService.updateEmail(emailData.id, { aiCategory: category });
    }

    res.json({
      success: true,
      data: {
        category,
        emailId: emailData.id,
        confidence: 'high' // In real implementation, this would be calculated
      }
    });

  } catch (error) {
    console.error('❌ AI categorization error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to categorize email',
      message: error.message
    });
  }
});

// Analyze email sentiment
router.post('/analyze-sentiment', async (req, res) => {
  try {
    const { emailData } = req.body;

    if (!emailData) {
      return res.status(400).json({
        success: false,
        error: 'Email data is required'
      });
    }

    const sentimentScore = await aiService.analyzeEmailSentiment(emailData);
    
    res.json({
      success: true,
      data: {
        sentimentScore,
        interpretation: this.interpretSentiment(sentimentScore),
        emailId: emailData.id
      }
    });

  } catch (error) {
    console.error('❌ Sentiment analysis error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze sentiment',
      message: error.message
    });
  }
});

// Interpret sentiment score
interpretSentiment(score) {
  if (score >= 8) return 'Very Positive';
  if (score >= 6) return 'Positive';
  if (score >= 4) return 'Neutral';
  if (score >= 2) return 'Negative';
  return 'Very Negative';
}

// Extract key information from email
router.post('/extract-information', async (req, res) => {
  try {
    const { emailData } = req.body;

    if (!emailData) {
      return res.status(400).json({
        success: false,
        error: 'Email data is required'
      });
    }

    const extractedInfo = await aiService.extractKeyInformation(emailData);
    
    res.json({
      success: true,
      data: {
        extractedInfo,
        emailId: emailData.id,
        processedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Information extraction error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to extract information',
      message: error.message
    });
  }
});

// Bulk categorize emails
router.post('/bulk-categorize', async (req, res) => {
  try {
    const { emailIds } = req.body;

    if (!Array.isArray(emailIds) || emailIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Email IDs array is required'
      });
    }

    const results = [];
    
    // Process each email (in real implementation, this would be batched)
    for (const emailId of emailIds.slice(0, 10)) { // Limit to 10 for demo
      try {
        const email = await elasticsearchService.getEmailById(emailId);
        if (email) {
          const category = await aiService.categorizeEmail(email);
          await elasticsearchService.updateEmail(emailId, { aiCategory: category });
          results.push({ emailId, category, success: true });
        } else {
          results.push({ emailId, success: false, error: 'Email not found' });
        }
      } catch (error) {
        results.push({ emailId, success: false, error: error.message });
      }
    }

    res.json({
      success: true,
      data: {
        processed: results.length,
        results: results
      }
    });

  } catch (error) {
    console.error('❌ Bulk categorization error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to bulk categorize emails',
      message: error.message
    });
  }
});

// AI service status
router.get('/status', (req, res) => {
  res.json({
    success: true,
    data: {
      service: 'AI Categorization & Reply Generation',
      status: 'active',
      features: {
        email_categorization: true,
        reply_suggestions: true,
        sentiment_analysis: true,
        information_extraction: true,
        bulk_processing: true
      },
      provider: 'Google Gemini AI',
      model: 'gemini-pro'
    }
  });
});

module.exports = router;
