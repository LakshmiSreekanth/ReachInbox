// ReachInbox Frontend Application
class ReachInboxApp {
    constructor() {
        this.currentEmails = [];
        this.currentFilters = {
            search: '',
            category: '',
            accountId: '',
            priority: '',
            isRead: '',
            folder: 'INBOX'
        };
        this.selectedEmails = new Set();
        this.currentPage = 1;
        this.itemsPerPage = 20;
        this.totalEmails = 0;
        
        this.init();
    }

    async init() {
        try {
            // Check if server is reachable
            await this.checkHealth();
            
            // Load initial data
            await this.loadEmailStats();
            await this.loadEmails();
            
            // Render the application
            this.renderApp();
            
            // Set up periodic refresh
            this.setupAutoRefresh();
            
        } catch (error) {
            this.showError('Failed to initialize application: ' + error.message);
        }
    }

    async checkHealth() {
        try {
            const response = await fetch('/health');
            if (!response.ok) throw new Error('Server not responding');
            const data = await response.json();
            console.log('✅ Server health:', data);
        } catch (error) {
            throw new Error('Cannot connect to ReachInbox server');
        }
    }

    async loadEmailStats() {
        try {
            const response = await fetch('/api/email/stats/overview');
            const result = await response.json();
            
            if (result.success) {
                this.stats = result.data;
                this.renderStats();
            }
        } catch (error) {
            console.error('Failed to load stats:', error);
        }
    }

    async loadEmails(filters = this.currentFilters, page = this.currentPage) {
        try {
            this.showLoading();
            
            const params = new URLSearchParams({
                page: page,
                limit: this.itemsPerPage,
                ...filters
            });

            // Remove empty filters
            for (const [key, value] of Object.entries(filters)) {
                if (!value) params.delete(key);
            }

            const response = await fetch(`/api/email?${params}`);
            const result = await response.json();

            if (result.success) {
                this.currentEmails = result.data.emails;
                this.totalEmails = result.data.pagination.total;
                this.currentPage = page;
                this.currentFilters = filters;
                
                this.renderEmailList();
                this.renderPagination();
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            this.showError('Failed to load emails: ' + error.message);
        }
    }

    async searchEmails() {
        const searchInput = document.getElementById('searchInput');
        const searchTerm = searchInput.value.trim();
        
        this.currentFilters.search = searchTerm;
        this.currentPage = 1;
        await this.loadEmails();
    }

    async applyFilter(filterType, value) {
        this.currentFilters[filterType] = value;
        this.currentPage = 1;
        await this.loadEmails();
    }

    async refreshEmails() {
        await this.loadEmailStats();
        await this.loadEmails();
        this.showToast('Emails refreshed', 'success');
    }

    async generateAISuggestion(email) {
        try {
            this.showLoading('Generating AI reply...');
            
            const response = await fetch('/api/ai/suggest-reply', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ emailData: email })
            });

            const result = await response.json();

            if (result.success) {
                this.showAISuggestion(email, result.data.suggestedReply);
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            this.showError('Failed to generate AI reply: ' + error.message);
        }
    }

    async markAsRead(emailId, isRead = true) {
        try {
            const response = await fetch(`/api/email/${emailId}/read`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ isRead })
            });

            const result = await response.json();

            if (result.success) {
                // Update local state
                const email = this.currentEmails.find(e => e.id === emailId);
                if (email) {
                    email.isRead = isRead;
                    this.renderEmailList();
                }
                this.showToast(`Email marked as ${isRead ? 'read' : 'unread'}`, 'success');
            }
        } catch (error) {
            this.showError('Failed to update email: ' + error.message);
        }
    }

    // Rendering Methods
    renderApp() {
        const appContainer = document.getElementById('app');
        appContainer.innerHTML = this.getAppTemplate();
        
        // Set up event listeners
        this.setupEventListeners();
        
        // Hide loading screen
        document.querySelector('.loading-screen').style.display = 'none';
    }

    getAppTemplate() {
        return `
            <div class="app-container">
                <header class="app-header">
                    <div class="header-content">
                        <h1>📧 ReachInbox Onebox</h1>
                        <p>AI-Powered Email Management System</p>
                    </div>
                    <div class="header-actions">
                        <button class="btn btn-primary" onclick="app.refreshEmails()">
                            🔄 Refresh
                        </button>
                        <button class="btn btn-secondary" onclick="app.showSettings()">
                            ⚙️ Settings
                        </button>
                    </div>
                </header>

                <div class="main-layout">
                    <aside class="sidebar">
                        <div class="sidebar-section">
                            <h3>📊 Overview</h3>
                            <div id="statsContainer" class="stats-grid">
                                <!-- Stats will be rendered here -->
                            </div>
                        </div>

                        <div class="sidebar-section">
                            <h3>🔍 Filters</h3>
                            <div class="filter-group">
                                <label>Account</label>
                                <select class="filter-select" onchange="app.applyFilter('accountId', this.value)">
                                    <option value="">All Accounts</option>
                                    <option value="account1">Primary Account</option>
                                    <option value="account2">Secondary Account</option>
                                </select>
                            </div>

                            <div class="filter-group">
                                <label>AI Category</label>
                                <select class="filter-select" onchange="app.applyFilter('category', this.value)">
                                    <option value="">All Categories</option>
                                    <option value="Interested">Interested</option>
                                    <option value="Meeting Booked">Meeting Booked</option>
                                    <option value="Not Interested">Not Interested</option>
                                    <option value="Out of Office">Out of Office</option>
                                    <option value="Spam">Spam</option>
                                </select>
                            </div>

                            <div class="filter-group">
                                <label>Priority</label>
                                <select class="filter-select" onchange="app.applyFilter('priority', this.value)">
                                    <option value="">All Priorities</option>
                                    <option value="high">High</option>
                                    <option value="medium">Medium</option>
                                    <option value="low">Low</option>
                                </select>
                            </div>

                            <div class="filter-group">
                                <label>Status</label>
                                <select class="filter-select" onchange="app.applyFilter('isRead', this.value)">
                                    <option value="">All Emails</option>
                                    <option value="false">Unread</option>
                                    <option value="true">Read</option>
                                </select>
                            </div>
                        </div>

                        <div class="sidebar-section">
                            <h3>ℹ️ System Info</h3>
                            <div style="font-size: 0.9rem; color: #6b7280;">
                                <p>✅ Real-time Sync: Active</p>
                                <p>🤖 AI Categorization: Active</p>
                                <p>🔍 Elasticsearch: Connected</p>
                                <p>📧 Accounts: 2 Connected</p>
                            </div>
                        </div>
                    </aside>

                    <main class="main-content">
                        <div class="search-filters">
                            <div class="search-box">
                                <input type="text" 
                                       id="searchInput" 
                                       class="search-input" 
                                       placeholder="Search emails... (subject, body, sender)"
                                       value="${this.currentFilters.search}">
                                <button class="btn btn-primary" onclick="app.searchEmails()">
                                    🔍 Search
                                </button>
                            </div>
                            <div class="filter-row">
                                <select class="filter-select" onchange="app.applyFilter('folder', this.value)">
                                    <option value="INBOX">📥 Inbox</option>
                                    <option value="SENT">📤 Sent</option>
                                    <option value="DRAFTS">📝 Drafts</option>
                                    <option value="SPAM">🚫 Spam</option>
                                </select>
                            </div>
                        </div>

                        <div id="emailListContainer" class="email-list">
                            <!-- Email list will be rendered here -->
                        </div>

                        <div id="paginationContainer">
                            <!-- Pagination will be rendered here -->
                        </div>

                        <div id="aiReplyContainer">
                            <!-- AI Reply section will be rendered here -->
                        </div>
                    </main>
                </div>
            </div>
        `;
    }

    renderStats() {
        const container = document.getElementById('statsContainer');
        if (!container || !this.stats) return;

        container.innerHTML = `
            <div class="stat-card">
                <div class="stat-number">${this.stats.total}</div>
                <div class="stat-label">Total Emails</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${this.stats.unread}</div>
                <div class="stat-label">Unread</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${this.getCategoryCount('Interested')}</div>
                <div class="stat-label">Interested</div>
            </div>
            <div class="stat-card">
                <div class="stat-number">${this.getCategoryCount('Meeting Booked')}</div>
                <div class="stat-label">Meetings</div>
            </div>
        `;
    }

    getCategoryCount(category) {
        const categoryData = this.stats.byCategory.find(cat => cat.key === category);
        return categoryData ? categoryData.doc_count : 0;
    }

    renderEmailList() {
        const container = document.getElementById('emailListContainer');
        if (!container) return;

        if (this.currentEmails.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No emails found</h3>
                    <p>Try adjusting your search filters or check back later.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.currentEmails.map(email => this.getEmailTemplate(email)).join('');
    }

    getEmailTemplate(email) {
        const date = new Date(email.date).toLocaleDateString() + ' ' + new Date(email.date).toLocaleTimeString();
        const preview = email.body.length > 150 ? email.body.substring(0, 150) + '...' : email.body;
        
        return `
            <div class="email-item ${email.isRead ? '' : 'unread'}" onclick="app.viewEmail('${email.id}')">
                <div class="email-checkbox">
                    <input type="checkbox" onclick="event.stopPropagation(); app.toggleEmailSelection('${email.id}')">
                </div>
                <div class="email-content">
                    <div class="email-header">
                        <div class="email-sender">${this.escapeHtml(email.from)}</div>
                        <div class="email-date">${date}</div>
                    </div>
                    <div class="email-subject">
                        ${this.escapeHtml(email.subject)}
                        <span class="category-tag category-${this.getCategoryClass(email.aiCategory)}">
                            ${email.aiCategory}
                        </span>
                    </div>
                    <div class="email-preview">${this.escapeHtml(preview)}</div>
                    <div class="email-meta">
                        <span class="account-tag">${email.accountId}</span>
                        <span class="priority-${email.priority}">${email.priority} priority</span>
                        ${email.hasAttachments ? '<span>📎</span>' : ''}
                        ${!email.isRead ? '<button class="btn-mark-read" onclick="event.stopPropagation(); app.markAsRead(\'' + email.id + '\')">Mark Read</button>' : ''}
                    </div>
                </div>
            </div>
        `;
    }

    renderPagination() {
        const container = document.getElementById('paginationContainer');
        if (!container) return;

        const totalPages = Math.ceil(this.totalEmails / this.itemsPerPage);
        
        if (totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        container.innerHTML = `
            <div style="display: flex; justify-content: center; align-items: center; gap: 1rem; margin: 2rem 0;">
                <button class="btn btn-secondary" 
                        ${this.currentPage <= 1 ? 'disabled' : ''}
                        onclick="app.loadEmails(app.currentFilters, ${this.currentPage - 1})">
                    ← Previous
                </button>
                
                <span style="color: #6b7280;">
                    Page ${this.currentPage} of ${totalPages}
                </span>
                
                <button class="btn btn-secondary" 
                        ${this.currentPage >= totalPages ? 'disabled' : ''}
                        onclick="app.loadEmails(app.currentFilters, ${this.currentPage + 1})">
                    Next →
                </button>
            </div>
        `;
    }

    showAISuggestion(email, reply) {
        const container = document.getElementById('aiReplyContainer');
        if (!container) return;

        container.innerHTML = `
            <div class="ai-reply-section">
                <div class="ai-reply-header">
                    <h3>🤖 AI Suggested Reply</h3>
                    <button class="btn btn-secondary" onclick="app.hideAISuggestion()">✕ Close</button>
                </div>
                <div class="ai-reply-content">
                    <strong>Original Email:</strong><br>
                    <strong>Subject:</strong> ${this.escapeHtml(email.subject)}<br>
                    <strong>From:</strong> ${this.escapeHtml(email.from)}<br>
                    <strong>Category:</strong> ${this.escapeHtml(email.aiCategory)}<br><br>
                    
                    <strong>AI Suggested Reply:</strong><br>
                    ${this.escapeHtml(reply)}
                </div>
                <div class="reply-actions">
                    <button class="btn btn-primary" onclick="app.copyToClipboard('${this.escapeHtml(reply)}')">
                        📋 Copy to Clipboard
                    </button>
                    <button class="btn btn-success" onclick="app.useThisReply('${this.escapeHtml(reply)}')">
                        ✉️ Use This Reply
                    </button>
                </div>
            </div>
        `;
    }

    hideAISuggestion() {
        const container = document.getElementById('aiReplyContainer');
        if (container) container.innerHTML = '';
    }

    // Event Handlers
    setupEventListeners() {
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.searchEmails();
                }
            });
        }
    }

    viewEmail(emailId) {
        const email = this.currentEmails.find(e => e.id === emailId);
        if (email) {
            this.generateAISuggestion(email);
        }
    }

    toggleEmailSelection(emailId) {
        if (this.selectedEmails.has(emailId)) {
            this.selectedEmails.delete(emailId);
        } else {
            this.selectedEmails.add(emailId);
        }
    }

    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            this.showToast('Reply copied to clipboard!', 'success');
        } catch (error) {
            this.showToast('Failed to copy to clipboard', 'error');
        }
    }

    useThisReply(reply) {
        // In a real implementation, this would open a compose window
        this.showToast('Ready to use this reply!', 'success');
        console.log('Reply to use:', reply);
    }

    showSettings() {
        this.showToast('Settings panel would open here', 'info');
    }

    // Utility Methods
    showLoading(message = 'Loading...') {
        const container = document.getElementById('emailListContainer');
        if (container) {
            container.innerHTML = `
                <div class="loading">
                    <div class="loading-spinner"></div>
                    <p>${message}</p>
                </div>
            `;
        }
    }

    showError(message) {
        this.showToast(message, 'error');
        console.error('ReachInbox Error:', message);
    }

    showToast(message, type = 'info') {
        // Create toast notification
        const toast = document.createElement('div');
        toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            background: ${type === 'error' ? '#ef4444' : type === 'success' ? '#10b981' : '#3b82f6'};
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        
        toast.textContent = message;
        document.body.appendChild(toast);

        // Remove after 3 seconds
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }

    getCategoryClass(category) {
        const classes = {
            'Interested': 'interested',
            'Meeting Booked': 'meeting',
            'Not Interested': 'not-interested',
            'Out of Office': 'ooo',
            'Spam': 'spam'
        };
        return classes[category] || 'spam';
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    setupAutoRefresh() {
        // Refresh every 2 minutes
        setInterval(() => {
            this.refreshEmails();
        }, 120000);
    }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
    
    .btn-mark-read {
        background: #3b82f6;
        color: white;
        border: none;
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        font-size: 0.75rem;
        cursor: pointer;
    }
    
    .account-tag {
        background: #e5e7eb;
        color: #374151;
        padding: 0.125rem 0.5rem;
        border-radius: 12px;
        font-size: 0.75rem;
    }
`;
document.head.appendChild(style);

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ReachInboxApp();
});
