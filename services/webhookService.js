const axios = require('axios');

class WebhookService {
  constructor() {
    this.slackWebhookUrl = process.env.SLACK_WEBHOOK_URL;
    this.genericWebhookUrl = process.env.WEBHOOK_SITE_URL;
  }

  async triggerInterestedWebhooks(emailData) {
    console.log('🔔 Triggering webhooks for Interested email...');
    
    const promises = [];
    
    // Slack notification
    if (this.slackWebhookUrl) {
      promises.push(this.sendToSlack(emailData));
    }
    
    // Generic webhook
    if (this.genericWebhookUrl) {
      promises.push(this.sendToGenericWebhook(emailData));
    }
    
    // Internal analytics (always enabled)
    promises.push(this.logToAnalytics(emailData));
    
    try {
      await Promise.allSettled(promises);
      console.log('✅ All webhooks processed');
    } catch (error) {
      console.error('❌ Some webhooks failed:', error.message);
    }
  }

  async sendToSlack(emailData) {
    try {
      const message = {
        text: '🎯 *New Interested Lead!*',
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: '🎯 New Interested Lead',
              emoji: true
            }
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*From:*\n${emailData.from}`
              },
              {
                type: 'mrkdwn',
                text: `*Subject:*\n${emailData.subject}`
              }
            ]
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*Account:*\n${emailData.accountId}`
              },
              {
                type: 'mrkdwn',
                text: `*Received:*\n${new Date(emailData.date).toLocaleString()}`
              }
            ]
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*Preview:* ${emailData.body.substring(0, 200)}...`
            }
          },
          {
            type: 'actions',
            elements: [
              {
                type: 'button',
                text: {
                  type: 'plain_text',
                  text: 'View Email',
                  emoji: true
                },
                style: 'primary',
                action_id: 'view_email'
              }
            ]
          }
        ]
      };

      const response = await axios.post(this.slackWebhookUrl, message, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 5000
      });

      console.log('✅ Slack notification sent');
      return response.data;

    } catch (error) {
      console.error('❌ Slack webhook failed:', error.message);
      throw error;
    }
  }

  async sendToGenericWebhook(emailData) {
    try {
      const payload = {
        event: 'interested_lead_detected',
        timestamp: new Date().toISOString(),
        source: 'reachinbox_ai',
        data: {
          email: {
            id: emailData.id,
            subject: emailData.subject,
            from: emailData.from,
            received_at: emailData.date,
            account: emailData.accountId,
            category: emailData.aiCategory,
            body_preview: emailData.body.substring(0, 300),
            priority: emailData.priority
          },
          actions: {
            suggested_reply_available: true,
            meeting_scheduling_recommended: true,
            follow_up_required: true
          },
          metadata: {
            processed_at: new Date().toISOString(),
            system_version: '1.0.0'
          }
        }
      };

      // Only send if it's a real webhook URL (not the placeholder)
      if (this.genericWebhookUrl && this.genericWebhookUrl.startsWith('http')) {
        const response = await axios.post(this.genericWebhookUrl, payload, {
          headers: { 'Content-Type': 'application/json' },
          timeout: 5000
        });

        console.log('✅ Generic webhook sent');
        return response.data;
      } else {
        console.log('📋 Webhook payload (not sent):', JSON.stringify(payload, null, 2));
        return { status: 'logged_locally' };
      }

    } catch (error) {
      console.error('❌ Generic webhook failed:', error.message);
      throw error;
    }
  }

  async logToAnalytics(emailData) {
    try {
      // In a real implementation, this would log to your analytics service
      const analyticsData = {
        event: 'email_categorized_interested',
        email_id: emailData.id,
        category: emailData.aiCategory,
        account_id: emailData.accountId,
        subject_length: emailData.subject.length,
        body_length: emailData.body.length,
        has_attachments: emailData.hasAttachments,
        timestamp: new Date().toISOString()
      };

      console.log('📊 Analytics logged:', analyticsData);
      return { status: 'analytics_logged' };

    } catch (error) {
      console.error('❌ Analytics logging failed:', error.message);
      throw error;
    }
  }

  async triggerMeetingScheduledWebhooks(emailData, meetingDetails) {
    try {
      const payload = {
        event: 'meeting_scheduled',
        timestamp: new Date().toISOString(),
        data: {
          email: {
            id: emailData.id,
            subject: emailData.subject,
            from: emailData.from
          },
          meeting: meetingDetails,
          scheduled_at: new Date().toISOString()
        }
      };

      console.log('📅 Meeting scheduled webhook:', payload);
      return { status: 'meeting_webhook_triggered' };

    } catch (error) {
      console.error('❌ Meeting webhook failed:', error.message);
      throw error;
    }
  }

  async triggerEmailRepliedWebhooks(emailData, replyContent) {
    try {
      const payload = {
        event: 'email_replied',
        timestamp: new Date().toISOString(),
        data: {
          original_email: {
            id: emailData.id,
            subject: emailData.subject,
            from: emailData.from
          },
          reply: {
            content_preview: replyContent.substring(0, 100),
            length: replyContent.length,
            sent_at: new Date().toISOString()
          }
        }
      };

      console.log('📧 Email replied webhook:', payload);
      return { status: 'reply_webhook_triggered' };

    } catch (error) {
      console.error('❌ Reply webhook failed:', error.message);
      throw error;
    }
  }

  getWebhookStatus() {
    return {
      slack_configured: !!this.slackWebhookUrl,
      generic_webhook_configured: !!this.genericWebhookUrl,
      webhooks_enabled: !!(this.slackWebhookUrl || this.genericWebhookUrl)
    };
  }
}

module.exports = new WebhookService();
