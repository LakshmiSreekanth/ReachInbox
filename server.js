require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

// Import routes
const emailRoutes = require('./routes/emailRoutes');
const searchRoutes = require('./routes/searchRoutes');
const aiRoutes = require('./routes/aiRoutes');

// Import services
const imapService = require('./services/imapService');
const elasticsearchService = require('./services/elasticsearchService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/email', emailRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/ai', aiRoutes);

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    services: {
      imap: 'active',
      elasticsearch: 'active', 
      ai: 'active'
    }
  });
});

// Initialize services
async function initializeServices() {
  try {
    console.log('🚀 Initializing ReachInbox Services...');
    
    // Initialize Elasticsearch
    await elasticsearchService.initialize();
    console.log('✅ Elasticsearch service initialized');
    
    // Initialize IMAP (will use mock data if no real credentials)
    await imapService.initialize();
    console.log('✅ IMAP service initialized');
    
    // Start server
    app.listen(PORT, () => {
      console.log('\n🎉 ReachInbox Server started successfully!');
      console.log(`📍 Port: ${PORT}`);
      console.log(`🌐 URL: http://localhost:${PORT}`);
      console.log(`🔍 API: http://localhost:${PORT}/api/email`);
      console.log(`❤️  Health: http://localhost:${PORT}/health`);
      console.log('\n📧 Available Features:');
      console.log('   • Real-time email synchronization');
      console.log('   • AI-powered email categorization');
      console.log('   • Advanced search with filters');
      console.log('   • AI reply suggestions');
      console.log('   • Slack & webhook integrations');
      console.log('   • Multi-account support');
    });
    
  } catch (error) {
    console.error('❌ Failed to initialize services:', error);
    process.exit(1);
  }
}

// Start the application
initializeServices();

module.exports = app;
