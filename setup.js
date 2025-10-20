const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up ReachInbox Onebox...\n');

// Check if all required files exist
const requiredFiles = [
    'server.js',
    'package.json',
    '.env',
    'config/elasticsearch.js',
    'services/elasticsearchService.js',
    'services/imapService.js',
    'services/aiService.js',
    'services/webhookService.js',
    'routes/emailRoutes.js',
    'routes/searchRoutes.js',
    'routes/aiRoutes.js',
    'utils/helpers.js',
    'utils/constants.js',
    'models/Email.js',
    'models/Account.js',
    'public/index.html',
    'public/css/styles.css',
    'public/js/app.js'
];

console.log('📁 Checking project structure...');
let allFilesExist = true;

requiredFiles.forEach(file => {
    if (fs.existsSync(file)) {
        console.log(`✅ ${file}`);
    } else {
        console.log(`❌ ${file} - MISSING`);
        allFilesExist = false;
    }
});

if (!allFilesExist) {
    console.log('\n❌ Some required files are missing. Please check the setup.');
    process.exit(1);
}

console.log('\n✅ All files are present!');
console.log('\n🎯 Next steps:');
console.log('   1. Run: npm install');
console.log('   2. Run: node server.js');
console.log('   3. Open: http://localhost:3000');
console.log('\n📧 Features available:');
console.log('   • Real-time email synchronization');
console.log('   • AI-powered email categorization');
console.log('   • Advanced search and filtering');
console.log('   • AI reply suggestions');
console.log('   • Webhook integrations');
console.log('   • Beautiful web interface');
console.log('\n🌟 Your ReachInbox system is ready to go!');
