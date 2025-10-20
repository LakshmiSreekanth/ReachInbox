const express = require('express')
const cors = require('cors')
const path = require('path')
const axios = require('axios')

const app = express()
const PORT = process.env.PORT || 3000

// Middleware
app.use(cors())
app.use(express.json())
app.use(express.static(path.join(__dirname, 'public')))

// Mock email data with all features
const mockEmails = [
  {
    id: 'email_1',
    accountId: 'account1',
    folder: 'INBOX',
    subject: '🎯 Interview Invitation - Backend Engineer Position',
    body: `Dear Candidate,

We are impressed with your application for the Backend Engineer position at ReachInbox. 
Your experience with Node.js and real-time systems aligns perfectly with our requirements.

We would like to invite you for a technical interview next week. 
Please let us know your availability.

Best regards,
Talent Acquisition Team
ReachInbox`,
    from: 'careers@reachinbox.com',
    to: 'candidate@gmail.com',
    date: new Date('2024-01-15T10:00:00Z'),
    aiCategory: 'Interested',
    hasAttachments: false,
    isRead: true,
    priority: 'high',
    labels: ['job', 'interview', 'technical'],
  },
  {
    id: 'email_2',
    accountId: 'account1',
    folder: 'INBOX',
    subject: 'Meeting Confirmed: Technical Interview - ReachInbox',
    body: `Your technical interview has been scheduled:

Date: January 20, 2024
Time: 2:00 PM - 3:00 PM EST
Meeting Link: https://meet.google.com/abc-def-ghi
Interviewer: John Smith (Tech Lead)

Please ensure you have:
1. Stable internet connection
2. Code editor ready
3. Camera enabled

We look forward to our conversation!`,
    from: 'calendar@reachinbox.com',
    to: 'candidate@gmail.com',
    date: new Date('2024-01-16T14:30:00Z'),
    aiCategory: 'Meeting Booked',
    hasAttachments: true,
    isRead: false,
    priority: 'high',
    labels: ['interview', 'scheduled', 'technical'],
  },
  {
    id: 'email_3',
    accountId: 'account2',
    folder: 'INBOX',
    subject: 'Out of Office: Limited Availability Until Jan 25',
    body: `Thank you for your email. I am currently out of the office with limited access to email.

I will return on January 25, 2024.

For urgent matters, please contact my colleague:
- Sarah Johnson: sarah@company.com
- Phone: +1-555-0123

For all other inquiries, I will respond upon my return.

Best regards,
Michael Chen
Senior Engineering Manager`,
    from: 'michael.chen@company.com',
    to: 'you@example.com',
    date: new Date('2024-01-14T09:15:00Z'),
    aiCategory: 'Out of Office',
    hasAttachments: false,
    isRead: true,
    priority: 'low',
    labels: ['auto-reply', 'vacation'],
  },
  {
    id: 'email_4',
    accountId: 'account1',
    folder: 'INBOX',
    subject: 'Update on Your Application - TechCorp Inc.',
    body: `Thank you for your interest in the Senior Backend Developer position at TechCorp.

After careful consideration of all applications, we have decided to move forward with candidates whose experience more closely matches our current needs.

We were impressed with your background and will keep your resume on file for future opportunities that may be a better fit.

We wish you the best in your job search.

Sincerely,
Recruitment Team
TechCorp Inc.`,
    from: 'noreply@techcorp.com',
    to: 'candidate@gmail.com',
    date: new Date('2024-01-13T16:45:00Z'),
    aiCategory: 'Not Interested',
    hasAttachments: false,
    isRead: true,
    priority: 'medium',
    labels: ['rejection', 'job-application'],
  },
  {
    id: 'email_5',
    accountId: 'account2',
    folder: 'INBOX',
    subject: 'URGENT: You Won $1,000,000! Claim Now!',
    body: `CONGRATULATIONS! You have been selected as the winner of $1,000,000!

This is a limited time offer. Click here to claim your prize: http://fake-spam-site.com/claim

Don't miss this once in a lifetime opportunity!`,
    from: 'winner@lottery-scam.com',
    to: 'you@example.com',
    date: new Date('2024-01-17T20:30:00Z'),
    aiCategory: 'Spam',
    hasAttachments: false,
    isRead: false,
    priority: 'low',
    labels: ['spam', 'scam'],
  },
  {
    id: 'email_6',
    accountId: 'account1',
    folder: 'INBOX',
    subject: 'Follow-up: Backend Engineer Role at StartupXYZ',
    body: `Hi there,

I wanted to follow up on our previous conversation about the Backend Engineer position.

We were particularly impressed with your experience in real-time systems and would love to explore how you could contribute to our scaling challenges.

Would you be available for a quick chat next week to discuss this further?

Best,
Emily Rodriguez
CTO, StartupXYZ`,
    from: 'emily.rodriguez@startupxyz.com',
    to: 'candidate@gmail.com',
    date: new Date('2024-01-18T11:20:00Z'),
    aiCategory: 'Interested',
    hasAttachments: false,
    isRead: false,
    priority: 'high',
    labels: ['follow-up', 'opportunity'],
  },
]

// Smart fallback reply generator
function generateSmartReply(email) {
  const baseReply = `Thank you for your email regarding "${email.subject}".\n\n`

  const categoryReplies = {
    Interested: `I appreciate you reaching out and would be delighted to discuss this further.\n\nBased on your message, I believe scheduling a meeting would be the most efficient way to move forward. You can book a convenient time using my calendar link:\n\n📅 Schedule a meeting: https://cal.com/reachinbox-interview\n\nPlease feel free to suggest an alternative time if none of the available slots work for you.\n\nLooking forward to our conversation!`,

    'Meeting Booked': `Thank you for confirming the meeting details.\n\nI have added the meeting to my calendar and look forward to our discussion on ${new Date(
      email.date,
    ).toLocaleDateString()}.\n\nI'll make sure to be prepared with my code editor and stable internet connection as requested.\n\nSee you then!`,

    'Not Interested': `Thank you for the update and for considering my application.\n\nI appreciate you taking the time to review my background, and I understand that you've decided to move forward with other candidates whose experience more closely matches your current needs.\n\nI wish you and the team at ${
      email.from.split('@')[1]?.split('.')[0] || 'your company'
    } the best moving forward.`,

    'Out of Office': `Thank you for your auto-reply. I understand you are currently out of the office with limited availability until ${new Date(
      new Date().setDate(new Date().getDate() + 7),
    ).toLocaleDateString()}.\n\nI will follow up when you return, or contact your colleague if the matter is urgent.\n\nEnjoy your time away!`,

    Spam: `I believe this email may have been sent in error or is promotional in nature.\n\nIf this is a legitimate business inquiry, please respond with more details about your offer.\n\nOtherwise, I will not be responding further to this message.`,
  }

  const specificReply =
    categoryReplies[email.aiCategory] ||
    `I appreciate you reaching out and would be happy to discuss this further.\n\nPlease let me know what would be the best way to proceed with this conversation.\n\nBest regards,\n[Your Name]`

  return baseReply + specificReply + `\n\nBest regards,\n[Your Name]`
}

// API Routes
app.get('/api/email', (req, res) => {
  const {
    page = 1,
    limit = 20,
    category,
    accountId,
    priority,
    isRead,
    search,
  } = req.query

  let results = [...mockEmails]

  // Apply search
  if (search) {
    const searchTerm = search.toLowerCase()
    results = results.filter(
      email =>
        email.subject.toLowerCase().includes(searchTerm) ||
        email.body.toLowerCase().includes(searchTerm) ||
        email.from.toLowerCase().includes(searchTerm),
    )
  }

  // Apply filters
  if (category) results = results.filter(email => email.aiCategory === category)
  if (accountId)
    results = results.filter(email => email.accountId === accountId)
  if (priority) results = results.filter(email => email.priority === priority)
  if (isRead !== undefined)
    results = results.filter(email => email.isRead === (isRead === 'true'))

  // Pagination
  const start = (page - 1) * limit
  const end = start + parseInt(limit)
  const paginatedResults = results.slice(start, end)

  res.json({
    success: true,
    data: {
      emails: paginatedResults,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: results.length,
        pages: Math.ceil(results.length / limit),
      },
    },
  })
})

app.get('/api/email/accounts/list', (req, res) => {
  res.json({
    success: true,
    data: [
      {
        id: 'account1',
        email: 'primary@reachinbox.com',
        name: 'Primary Account',
        type: 'Demo',
        status: 'active',
      },
      {
        id: 'account2',
        email: 'secondary@reachinbox.com',
        name: 'Secondary Account',
        type: 'Demo',
        status: 'active',
      },
    ],
  })
})

app.get('/api/search', (req, res) => {
  const {q: query, category, accountId} = req.query

  let results = [...mockEmails]

  if (query) {
    const searchTerm = query.toLowerCase()
    results = results.filter(
      email =>
        email.subject.toLowerCase().includes(searchTerm) ||
        email.body.toLowerCase().includes(searchTerm) ||
        email.from.toLowerCase().includes(searchTerm),
    )
  }

  if (category) results = results.filter(email => email.aiCategory === category)
  if (accountId)
    results = results.filter(email => email.accountId === accountId)

  res.json({
    success: true,
    data: {
      emails: results,
      total: results.length,
      query: query || null,
    },
  })
})

app.post('/api/ai/suggest-reply', async (req, res) => {
  try {
    const {emailData} = req.body

    if (!emailData) {
      return res.status(400).json({
        success: false,
        error: 'Email data is required',
      })
    }

    console.log('🤖 Generating AI reply for:', emailData.subject)

    // Try Gemini AI first
    let aiReply
    try {
      const GEMINI_API_KEY = 'AIzaSyBtis3RBjyNyfV30HDbFUjBArNer1ewjB8'
      const prompt = {
        contents: [
          {
            parts: [
              {
                text: `Generate a professional email reply based on this email:

ORIGINAL EMAIL:
Subject: ${emailData.subject}
From: ${emailData.from}
Body: ${emailData.body.substring(0, 1500)}
AI Category: ${emailData.aiCategory}

INSTRUCTIONS:
- Write a professional, concise reply
- Acknowledge the original email appropriately
- Be polite and professional
- If it's an "Interested" or "Meeting Booked" category, include availability for a call
- Keep it under 150 words
- Use appropriate tone based on the category

REPLY:`,
              },
            ],
          },
        ],
      }

      const response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`,
        prompt,
        {
          headers: {'Content-Type': 'application/json'},
          timeout: 10000, // 10 second timeout
        },
      )

      // Check if response is valid JSON and has the expected structure
      if (
        response.data &&
        response.data.candidates &&
        response.data.candidates[0]
      ) {
        aiReply = response.data.candidates[0].content.parts[0].text.trim()
        console.log('✅ AI Reply generated successfully')
      } else {
        throw new Error('Invalid response structure from AI API')
      }
    } catch (aiError) {
      console.log('⚠️ AI API failed, using smart fallback:', aiError.message)
      // Use smart fallback if AI fails
      aiReply = generateSmartReply(emailData)
    }

    res.json({
      success: true,
      data: {
        suggestedReply: aiReply,
        emailId: emailData.id,
        subject: emailData.subject,
        generatedAt: new Date().toISOString(),
        source:
          aiReply === generateSmartReply(emailData)
            ? 'smart_fallback'
            : 'gemini_ai',
      },
    })
  } catch (error) {
    console.error('❌ Reply generation error:', error.message)

    // Ultimate fallback - always return a reply
    const fallbackReply = generateSmartReply(req.body.emailData || {})

    res.json({
      success: true,
      data: {
        suggestedReply: fallbackReply,
        emailId: req.body.emailData?.id || 'unknown',
        subject: req.body.emailData?.subject || 'Unknown',
        generatedAt: new Date().toISOString(),
        source: 'fallback',
        note: 'Used fallback due to server error',
      },
    })
  }
})

app.get('/api/email/stats/overview', (req, res) => {
  const stats = {
    total: mockEmails.length,
    unread: mockEmails.filter(email => !email.isRead).length,
    byCategory: [
      {
        key: 'Interested',
        doc_count: mockEmails.filter(e => e.aiCategory === 'Interested').length,
      },
      {
        key: 'Meeting Booked',
        doc_count: mockEmails.filter(e => e.aiCategory === 'Meeting Booked')
          .length,
      },
      {
        key: 'Not Interested',
        doc_count: mockEmails.filter(e => e.aiCategory === 'Not Interested')
          .length,
      },
      {
        key: 'Out of Office',
        doc_count: mockEmails.filter(e => e.aiCategory === 'Out of Office')
          .length,
      },
      {
        key: 'Spam',
        doc_count: mockEmails.filter(e => e.aiCategory === 'Spam').length,
      },
    ],
    byAccount: [
      {
        key: 'account1',
        doc_count: mockEmails.filter(e => e.accountId === 'account1').length,
      },
      {
        key: 'account2',
        doc_count: mockEmails.filter(e => e.accountId === 'account2').length,
      },
    ],
  }

  res.json({success: true, data: stats})
})

app.patch('/api/email/:id/read', (req, res) => {
  const {isRead = true} = req.body
  const emailId = req.params.id

  const email = mockEmails.find(e => e.id === emailId)
  if (email) {
    email.isRead = isRead
    res.json({
      success: true,
      message: `Email marked as ${isRead ? 'read' : 'unread'}`,
    })
  } else {
    res.status(404).json({
      success: false,
      error: 'Email not found',
    })
  }
})

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    services: {
      api: 'active',
      ai: 'active',
      database: 'active',
    },
  })
})

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'))
})

// Start server
app.listen(PORT, () => {
  console.log('🚀 ReachInbox Server running on port', PORT)
  console.log('🌐 Open your browser: http://localhost:' + PORT)
  console.log('\n📧 Features Available:')
  console.log('   • AI-powered email categorization')
  console.log('   • Advanced search and filtering')
  console.log('   • AI reply suggestions (Gemini AI + Smart Fallback)')
  console.log('   • Email statistics and analytics')
  console.log('   • Beautiful web interface')
  console.log('\n🎯 Demo data loaded with', mockEmails.length, 'sample emails')
  console.log(
    '\n💡 Tip: Click any email to get AI-generated reply suggestions!',
  )
})
