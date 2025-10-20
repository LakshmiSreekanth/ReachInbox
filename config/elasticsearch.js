const { Client } = require('@elastic/elasticsearch');

// Create Elasticsearch client - will fallback to mock data if not available
const elasticClient = new Client({
  node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
  requestTimeout: 10000,
  maxRetries: 3
});

const EMAIL_INDEX = 'emails';

// Test connection and provide fallback
async function testConnection() {
  try {
    await elasticClient.ping();
    console.log('✅ Connected to Elasticsearch');
    return true;
  } catch (error) {
    console.log('⚠️  Elasticsearch not available, using mock data storage');
    return false;
  }
}

module.exports = { elasticClient, EMAIL_INDEX, testConnection };
