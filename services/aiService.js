const axios = require('axios');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'AIzaSyBtis3RBjyNyfV30HDbFUjBArNer1ewjB8';
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent`;

class AIService {
  constructor() {
    this.apiKey = GEMINI_API_KEY;
    this.baseURL = GEMINI_API_URL;
  }

  async categorizeEmail(emailData) {
    try {
      const prompt = {
        contents: [{
          parts: [{
            text: `Analyze this email and categorize it into exactly ONE of these categories: Interested, Meeting Booked, Not Interested, Spam, Out of Office.

EMAIL CONTENT:
Subject: ${emailData.subject}
From: ${emailData.from}
Body: ${emailData.body.substring(0, 1500)}

CRITERIA:
- Interested: Shows positive interest, wants to proceed, scheduling discussions
- Meeting Booked: Confirmed meeting, calendar invitation, scheduled call
- Not Interested: Rejection, not moving forward, negative response  
- Spam: Promotional, scam, irrelevant, mass marketing
- Out of Office: Auto-reply, vacation response, unavailable notice

Return ONLY the category name.`
          }]
        }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 10,
        }
      };

      const response = await axios.post(
        `${this.baseURL}?key=${this.apiKey}`,
        prompt,
        { 
          headers: { 'Content-Type': 'application/json' },
          timeout: 10000
        }
      );

      const category = response.data.candidates[0].content.parts[0].text.trim();
      const validatedCategory = this.validateCategory(category);
      
      console.log(`🤖 AI Categorized: "${emailData.subject.substring(0, 50)}..." -> ${validatedCategory}`);
      return validatedCategory;

    } catch (error) {
      console.error('❌ AI categorization failed:', error.message);
      // Fallback categorization based on content
      return this.fallbackCategorize(emailData);
    }
  }

  validateCategory(category) {
    const validCategories = ['Interested', 'Meeting Booked', 'Not Interested', 'Spam', 'Out of Office'];
    const cleanCategory = category.replace(/[^a-zA-Z\s]/g, '').trim();
    
    for (const validCat of validCategories) {
      if (cleanCategory.toLowerCase().includes(validCat.toLowerCase())) {
        return validCat;
      }
    }
    
    return 'Uncategorized';
  }

  fallbackCategorize(emailData) {
    const subject = emailData.subject.toLowerCase();
    const body = emailData.body.toLowerCase();

    // Keyword-based fallback categorization
    if (subject.includes('interview') || subject.includes('meeting') || body.includes('schedule') || body.includes('call')) {
      return 'Meeting Booked';
    }
    if (subject.includes('reject') || body.includes('not moving forward') || body.includes('other candidates')) {
      return 'Not Interested';
    }
    if (subject.includes('out of office') || body.includes('vacation') || body.includes('away from')) {
      return 'Out of Office';
    }
    if (subject.includes('won') || subject.includes('prize') || subject.includes('urgent')) {
      return 'Spam';
    }
    if (subject.includes('follow up') || subject.includes('opportunity') || body.includes('interested')) {
      return 'Interested';
    }

    return 'Uncategorized';
  }

  async generateSuggestedReply(emailData, context = null) {
    try {
      const systemContext = context || "I am applying for job positions. If the lead is interested, share the meeting booking link: https://cal.com/example";

      const prompt = {
        contents: [{
          parts: [{
            text: `Generate a professional email reply based on the context and original email.

CONTEXT: ${systemContext}

ORIGINAL EMAIL:
Subject: ${emailData.subject}
From: ${emailData.from}
Body: ${emailData.body.substring(0, 2000)}

AI CATEGORY: ${emailData.aiCategory}

INSTRUCTIONS:
- Write a professional, concise reply
- Acknowledge the original email appropriately
- Be polite and professional
- If it's an "Interested" or "Meeting Booked" category, include availability for a call
- Keep it under 150 words
- Use appropriate tone based on the category

REPLY:`
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 500,
        }
      };

      const response = await axios.post(
        `${this.baseURL}?key=${this.apiKey}`,
        prompt,
        { 
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000
        }
      );

      const suggestedReply = response.data.candidates[0].content.parts[0].text.trim();
      console.log(`🤖 AI Generated reply for: ${emailData.subject.substring(0, 50)}...`);
      
      return this.cleanReply(suggestedReply);

    } catch (error) {
      console.error('❌ AI reply generation failed:', error.message);
      return this.getFallbackReply(emailData);
    }
  }

  cleanReply(reply) {
    // Remove any potential markdown formatting and clean up the response
    return reply
      .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold
      .replace(/\*(.*?)\*/g, '$1')     // Remove italic
      .replace(/`(.*?)`/g, '$1')       // Remove code blocks
      .trim();
  }

  getFallbackReply(emailData) {
    const baseReply = `Thank you for your email regarding "${emailData.subject}".

I appreciate you reaching out and would be happy to discuss this further.`;

    const categorySpecific = {
      'Interested': `Based on your message, I believe scheduling a meeting would be most efficient. 

You can book a convenient time at: https://cal.com/example

Looking forward to our conversation!`,
      
      'Meeting Booked': `Thank you for confirming the meeting details.

I have added it to my calendar and look forward to our discussion.`,
      
      'Not Interested': `Thank you for the update and for considering my application.

I appreciate you taking the time to review my background.`,
      
      'Out of Office': `Thank you for your auto-reply. I will follow up when you return.`,
      
      'Spam': ``
    };

    const specificSection = categorySpecific[emailData.aiCategory] || 
      `I would be happy to discuss this further. Please let me know what would be the best way to proceed.`;

    return `${baseReply}\n\n${specificSection}\n\nBest regards,\n[Your Name]`;
  }

  async analyzeEmailSentiment(emailData) {
    try {
      const prompt = {
        contents: [{
          parts: [{
            text: `Analyze the sentiment of this email and return a score from 1-10 where:
- 1-3: Negative (rejection, disappointment)
- 4-6: Neutral (informational, factual)  
- 7-10: Positive (excitement, agreement, interest)

Email: "${emailData.subject} - ${emailData.body.substring(0, 1000)}"

Return ONLY the number score.`
          }]
        }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 5,
        }
      };

      const response = await axios.post(
        `${this.baseURL}?key=${this.apiKey}`,
        prompt,
        { timeout: 8000 }
      );

      const score = parseInt(response.data.candidates[0].content.parts[0].text.trim());
      return Math.min(10, Math.max(1, isNaN(score) ? 5 : score));

    } catch (error) {
      console.error('❌ Sentiment analysis failed:', error.message);
      return 5; // Default neutral
    }
  }

  async extractKeyInformation(emailData) {
    try {
      const prompt = {
        contents: [{
          parts: [{
            text: `Extract key information from this email as JSON:
{
  "action_items": ["list of required actions"],
  "deadlines": ["list of dates or timelines mentioned"],
  "contact_info": {"name": "", "position": "", "company": ""},
  "key_topics": ["main topics discussed"]
}

Email: "${emailData.subject} - ${emailData.body.substring(0, 1500)}"

Return ONLY valid JSON.`
          }]
        }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 500,
        }
      };

      const response = await axios.post(
        `${this.baseURL}?key=${this.apiKey}`,
        prompt,
        { timeout: 10000 }
      );

      const jsonText = response.data.candidates[0].content.parts[0].text.trim();
      return JSON.parse(jsonText);

    } catch (error) {
      console.error('❌ Information extraction failed:', error.message);
      return {
        action_items: [],
        deadlines: [],
        contact_info: {},
        key_topics: []
      };
    }
  }
}

module.exports = new AIService();
