const router = require('express').Router();
const axios  = require('axios');

const SERP_KEY = process.env.SERPAPI_KEY;

// Built-in fallback: 10 well-known Indian engineering colleges
const INDIAN_FALLBACK = [
  { name: 'Indian Institute of Technology Delhi',      country: 'India', state: 'Delhi',         type: 'Government', website: 'https://home.iitd.ac.in',       domains: ['iitd.ac.in'],           alpha_two_code: 'IN' },
  { name: 'Indian Institute of Technology Bombay',     country: 'India', state: 'Maharashtra',   type: 'Government', website: 'https://www.iitb.ac.in',        domains: ['iitb.ac.in'],           alpha_two_code: 'IN' },
  { name: 'National Institute of Technology Trichy',   country: 'India', state: 'Tamil Nadu',    type: 'Government', website: 'https://www.nitt.edu',          domains: ['nitt.edu'],             alpha_two_code: 'IN' },
  { name: 'Birla Institute of Technology and Science, Pilani', country: 'India', state: 'Rajasthan', type: 'Private', website: 'https://www.bits-pilani.ac.in', domains: ['bits-pilani.ac.in'],  alpha_two_code: 'IN' },
  { name: 'Vellore Institute of Technology',           country: 'India', state: 'Tamil Nadu',    type: 'Private',    website: 'https://vit.ac.in',             domains: ['vit.ac.in'],            alpha_two_code: 'IN' },
  { name: 'Delhi Technological University',            country: 'India', state: 'Delhi',         type: 'Government', website: 'https://dtu.ac.in',             domains: ['dtu.ac.in'],            alpha_two_code: 'IN' },
  { name: 'Chitkara University',                       country: 'India', state: 'Punjab',        type: 'Private',    website: 'https://chitkara.edu.in',       domains: ['chitkara.edu.in'],      alpha_two_code: 'IN' },
  { name: 'Thapar Institute of Engineering and Technology', country: 'India', state: 'Punjab',   type: 'Private',    website: 'https://www.thapar.edu',        domains: ['thapar.edu'],           alpha_two_code: 'IN' },
  { name: 'Punjab Engineering College',                country: 'India', state: 'Punjab',        type: 'Government', website: 'https://pec.ac.in',             domains: ['pec.ac.in'],            alpha_two_code: 'IN' },
  { name: 'International Institute of Information Technology Hyderabad', country: 'India', state: 'Telangana', type: 'Government', website: 'https://www.iiit.ac.in', domains: ['iiit.ac.in'], alpha_two_code: 'IN' },
];

// Helper: fetch from Hipolabs (8 s timeout, https)
async function searchHipolabs(query, country) {
  const params = new URLSearchParams({ name: query });
  if (country) params.append('country', country);
  const { data } = await axios.get(
    `https://universities.hipolabs.com/search?${params}`,
    { timeout: 8000 }
  );
  return Array.isArray(data) ? data.slice(0, 60) : [];
}

// Helper: apply fallback list filtered by search + country
function getFallback(search, country) {
  const q = (search || '').trim().toLowerCase();
  const c = (country || '').trim().toLowerCase();
  return INDIAN_FALLBACK.filter(col => {
    const matchCountry = !c || col.country.toLowerCase() === c;
    if (!matchCountry) return false;

    if (!q || q === 'engineering') return true;

    const textToMatch = [
      col.name,
      col.state,
      col.country,
      ...(col.domains || []),
    ].join(' ').toLowerCase();

    if (textToMatch.includes(q)) return true;

    const words = q.split(/\s+/);
    return words.every(w => {
      if (textToMatch.includes(w)) return true;
      if (w === 'iit' && col.name.toLowerCase().includes('indian institute of technology')) return true;
      if (w === 'nit' && col.name.toLowerCase().includes('national institute of technology')) return true;
      if (w === 'iiit' && col.name.toLowerCase().includes('information technology')) return true;
      if (w === 'bits' && col.name.toLowerCase().includes('birla institute of technology')) return true;
      if (w === 'vit' && col.name.toLowerCase().includes('vellore institute of technology')) return true;
      if (w === 'dtu' && col.name.toLowerCase().includes('delhi technological university')) return true;
      if (w === 'pec' && col.name.toLowerCase().includes('punjab engineering college')) return true;
      return false;
    });
  });
}

// Helper: map a raw Hipolabs entry to our response shape
function mapHipo(c, i) {
  return {
    id: i + 1,
    name: c.name,
    country: c.country,
    state: c['state-province'] || '',
    type: c.name.match(/IIT|NIT|AIIMS|Government|National|Central/i) ? 'Government' : 'Private',
    website: c.web_pages?.[0] || '#',
    domains: c.domains || [],
    alpha_two_code: c.alpha_two_code,
  };
}

// GET /colleges?search=&country=&page=1&limit=12
router.get('/', async (req, res) => {
  try {
    const { search = 'engineering', country, page = 1, limit = 12 } = req.query;

    let raw = [];
    try {
      raw = await searchHipolabs(search, country);
    } catch {
      // Hipolabs unreachable — raw stays empty; fallback applied below
    }

    let colleges;
    if (raw && raw.length > 0) {
      colleges = raw.map(mapHipo);
    } else {
      // API down or returned nothing — use built-in fallback
      const fallback = getFallback(search, country);
      colleges = fallback.map((c, i) => ({ id: i + 1, ...c }));
    }

    const total     = colleges.length;
    const start     = (page - 1) * limit;
    const paginated = colleges.slice(start, start + parseInt(limit));

    res.json({
      colleges: paginated,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit) || 1,
    });
  } catch {
    // Never return 500 for this list endpoint
    const fallback = getFallback(req.query?.search, req.query?.country);
    const colleges = fallback.map((c, i) => ({ id: i + 1, ...c }));
    res.json({
      colleges,
      total: colleges.length,
      page: 1,
      totalPages: 1,
    });
  }
});

// GET /colleges/:name/details  — enriched SerpAPI details for one college
router.get('/:name/details', async (req, res) => {
  try {
    if (!SERP_KEY) return res.json({ snippet: '', knowledgeGraph: {} });
    const { data } = await axios.get('https://serpapi.com/search', {
      params: {
        engine: 'google',
        q: `${decodeURIComponent(req.params.name)} college fees ranking courses admission`,
        api_key: SERP_KEY,
        num: 3,
      },
      timeout: 8000,
    });
    res.json({
      snippet: data.organic_results?.[0]?.snippet || '',
      knowledgeGraph: data.knowledge_graph || {},
    });
  } catch {
    res.json({ snippet: '', knowledgeGraph: {} });
  }
});

module.exports = router;