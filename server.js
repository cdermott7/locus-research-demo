import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const LOCUS_API_KEY = process.env.LOCUS_API_KEY;
const LOCUS_API_BASE = 'https://beta-api.paywithlocus.com/api';

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'locus-research-demo' });
});

// Create checkout session for research request
app.post('/api/checkout/create', async (req, res) => {
  try {
    const { topic, email } = req.body;
    
    // Create a checkout session via Locus
    const response = await fetch(`${LOCUS_API_BASE}/checkout/sessions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOCUS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        amount: 0.50, // $0.50 per research request
        currency: 'USDC',
        description: `AI Research: ${topic.substring(0, 50)}`,
        metadata: { topic, email },
        successUrl: `${req.headers.origin || 'https://svc-demo.buildwithlocus.com'}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${req.headers.origin || 'https://svc-demo.buildwithlocus.com'}/`
      })
    });
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

// Demo: Firecrawl web scraping
app.post('/api/demo/scrape', async (req, res) => {
  try {
    const { url } = req.body;
    
    const response = await fetch(`${LOCUS_API_BASE}/wrapped/firecrawl/scrape`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOCUS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        url,
        formats: ['markdown'],
        onlyMainContent: true
      })
    });
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Scrape error:', error);
    res.status(500).json({ error: 'Failed to scrape URL' });
  }
});

// Demo: Exa AI search
app.post('/api/demo/search', async (req, res) => {
  try {
    const { query } = req.body;
    
    const response = await fetch(`${LOCUS_API_BASE}/wrapped/exa/search`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOCUS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query,
        numResults: 5,
        type: 'neural'
      })
    });
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search' });
  }
});

// Demo: Gemini AI chat
app.post('/api/demo/chat', async (req, res) => {
  try {
    const { message } = req.body;
    
    const response = await fetch(`${LOCUS_API_BASE}/wrapped/gemini/chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOCUS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gemini-2.0-flash',
        messages: [
          { role: 'user', content: message }
        ]
      })
    });
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to chat' });
  }
});

// Demo: IP geolocation
app.get('/api/demo/ip/:ip', async (req, res) => {
  try {
    const { ip } = req.params;
    
    const response = await fetch(`${LOCUS_API_BASE}/wrapped/abstract-ip-geolocation/lookup`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOCUS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ ip_address: ip })
    });
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('IP lookup error:', error);
    res.status(500).json({ error: 'Failed to lookup IP' });
  }
});

// Demo: Email validation
app.post('/api/demo/validate-email', async (req, res) => {
  try {
    const { email } = req.body;
    
    const response = await fetch(`${LOCUS_API_BASE}/wrapped/abstract-email-validation/validate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOCUS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email })
    });
    
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Email validation error:', error);
    res.status(500).json({ error: 'Failed to validate email' });
  }
});

// Full research flow (combines multiple WAPIs)
app.post('/api/research', async (req, res) => {
  try {
    const { topic } = req.body;
    
    // Step 1: Search for relevant content
    const searchResp = await fetch(`${LOCUS_API_BASE}/wrapped/exa/search`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOCUS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query: topic,
        numResults: 3,
        type: 'neural'
      })
    });
    const searchData = await searchResp.json();
    
    // Step 2: Scrape top result
    let scrapedContent = '';
    if (searchData.success && searchData.data?.results?.[0]?.url) {
      const scrapeResp = await fetch(`${LOCUS_API_BASE}/wrapped/firecrawl/scrape`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOCUS_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          url: searchData.data.results[0].url,
          formats: ['markdown'],
          onlyMainContent: true
        })
      });
      const scrapeData = await scrapeResp.json();
      scrapedContent = scrapeData.data?.markdown?.substring(0, 3000) || '';
    }
    
    // Step 3: Summarize with AI
    const chatResp = await fetch(`${LOCUS_API_BASE}/wrapped/gemini/chat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOCUS_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gemini-2.0-flash',
        messages: [
          { 
            role: 'user', 
            content: `Provide a concise research summary on: "${topic}"\n\nBased on this source:\n${scrapedContent}\n\nGive key insights, main points, and conclusions.`
          }
        ]
      })
    });
    const chatData = await chatResp.json();
    
    res.json({
      success: true,
      topic,
      sources: searchData.data?.results?.slice(0, 3).map(r => ({ title: r.title, url: r.url })) || [],
      summary: chatData.data?.choices?.[0]?.message?.content || chatData.data?.content || 'Research complete'
    });
  } catch (error) {
    console.error('Research error:', error);
    res.status(500).json({ error: 'Research failed' });
  }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
