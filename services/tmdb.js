const fetch = (...args)=>import('node-fetch').then(({default:f})=>f(...args));
const API_KEY = process.env.TMDB_API_KEY;

// In-memory cache for letter index (5 min TTL)
const letterIndexCache = { movie: null, tv: null, timestamp: 0 };
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

async function getPopularMovies() {
  const url = `https://api.themoviedb.org/3/movie/popular?api_key=${API_KEY}&language=pt-BR`;
  const res = await fetch(url);
  return res.json();
}

async function searchMovies(query) {
  const url = `https://api.themoviedb.org/3/search/movie?api_key=${API_KEY}&language=pt-BR&query=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  return res.json();
}

async function searchMulti(query) {
  const url = `https://api.themoviedb.org/3/search/multi?api_key=${API_KEY}&language=pt-BR&query=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  return res.json();
}

async function getMovieDetails(id) {
  const url = `https://api.themoviedb.org/3/movie/${id}?api_key=${API_KEY}&language=pt-BR&append_to_response=external_ids`;
  const res = await fetch(url);
  return res.json();
}

async function getMovieRecommendations(id) {
  const url = `https://api.themoviedb.org/3/movie/${id}/recommendations?api_key=${API_KEY}&language=pt-BR`;
  const res = await fetch(url);
  return res.json();
}

async function getMoviesByGenre(genreId) {
  const url = `https://api.themoviedb.org/3/discover/movie?api_key=${API_KEY}&language=pt-BR&with_genres=${genreId}`;
  const res = await fetch(url);
  return res.json();
}

async function getPopularTV() {
  const url = `https://api.themoviedb.org/3/tv/popular?api_key=${API_KEY}&language=pt-BR`;
  const res = await fetch(url);
  return res.json();
}

async function getTVDetails(id) {
  const url = `https://api.themoviedb.org/3/tv/${id}?api_key=${API_KEY}&language=pt-BR&append_to_response=external_ids`;
  const res = await fetch(url);
  return res.json();
}

async function getTVSeason(id, seasonNumber) {
  const url = `https://api.themoviedb.org/3/tv/${id}/season/${seasonNumber}?api_key=${API_KEY}&language=pt-BR`;
  const res = await fetch(url);
  return res.json();
}

async function getTVSeasons(id) {
  const url = `https://api.themoviedb.org/3/tv/${id}?api_key=${API_KEY}&language=pt-BR`;
  const res = await fetch(url);
  return res.json();
}

async function getMovieGenres() {
  const url = `https://api.themoviedb.org/3/genre/movie/list?api_key=${API_KEY}&language=pt-BR`;
  const res = await fetch(url);
  return res.json();
}

async function getTVGenres() {
  const url = `https://api.themoviedb.org/3/genre/tv/list?api_key=${API_KEY}&language=pt-BR`;
  const res = await fetch(url);
  return res.json();
}

async function discoverMovies(params = {}) {
  const query = new URLSearchParams({ api_key: API_KEY, language: 'pt-BR', ...params });
  const url = `https://api.themoviedb.org/3/discover/movie?${query.toString()}`;
  const res = await fetch(url);
  return res.json();
}

async function discoverTV(params = {}) {
  const query = new URLSearchParams({ api_key: API_KEY, language: 'pt-BR', ...params });
  const url = `https://api.themoviedb.org/3/discover/tv?${query.toString()}`;
  const res = await fetch(url);
  return res.json();
}

/**
 * Normalize title for letter grouping
 */
function normalizeTitleForLetter(title) {
  if (!title) return "#";
  const normalized = title.trim()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/^(a|o|os|as|the|an|um|uma|uns|umas)\s+/i, "");
  const firstChar = normalized.charAt(0).toLowerCase();
  if (/[a-z]/.test(firstChar)) return firstChar;
  if (/[0-9]/.test(firstChar)) return "#";
  return "#";
}

/**
 * Build letter index by aggregating multiple TMDB pages
 * Cached for 5 minutes to respect rate limits
 */
async function buildLetterIndex(type = 'movie') {
  const now = Date.now();
  if (letterIndexCache[type] && (now - letterIndexCache.timestamp < 5 * 60 * 1000)) {
    return letterIndexCache[type];
  }

  const discoverFn = type === 'movie' ? discoverMovies : discoverTV;
  const titleField = type === 'movie' ? 'title' : 'name';
  const dateField = type === 'movie' ? 'release_date' : 'first_air_date';
  
  const index = {};
  const pagesToFetch = 10; // Aggregate 10 pages = ~200 items per letter group
  const allItems = [];

  // Fetch multiple pages in parallel (batches of 3 to respect rate limits)
  const batchSize = 3;
  for (let batchStart = 1; batchStart <= pagesToFetch; batchStart += batchSize) {
    const batchEnd = Math.min(batchStart + batchSize - 1, pagesToFetch);
    const promises = [];
    
    for (let page = batchStart; page <= batchEnd; page++) {
      promises.push(
        (async () => {
          try {
            const data = await (type === 'movie' ? discoverMovies({ page, sort_by: 'popularity.desc' }) : discoverTV({ page, sort_by: 'popularity.desc' }));
            return data.results || [];
          } catch (e) {
            console.warn(`Failed to fetch ${type} page ${page}:`, e.message);
            return [];
          }
        })()
      );
    }
    
    const batchResults = await Promise.all(promises);
    batchResults.forEach(items => allItems.push(...items));
  }

  // Group by normalized first letter
  allItems.forEach(item => {
    const title = item[titleField];
    const letter = normalizeTitleForLetter(title);
    if (!index[letter]) index[letter] = [];
    index[letter].push(item);
  });

  // Sort each letter's items by popularity (descending)
  Object.keys(index).forEach(letter => {
    index[letter].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
  });

  // Cache the result
  letterIndexCache[type] = index;
  letterIndexCache.timestamp = Date.now();

  return index;
}

async function getLetterIndex(type = 'movie') {
  return buildLetterIndex(type);
}

async function getTitlesByLetter(letter, type = 'movie', page = 1, limit = 20) {
  const index = await getLetterIndex(type);
  const items = index[letter] || [];
  const start = (page - 1) * limit;
  return {
    results: items.slice(start, start + limit),
    total_results: items.length,
    total_pages: Math.ceil(items.length / limit),
    page
  };
}

module.exports = { 
  getPopularMovies, 
  searchMovies, 
  searchMulti, 
  getMovieDetails, 
  getMovieRecommendations, 
  getMoviesByGenre, 
  getPopularTV, 
  getTVDetails, 
  getTVSeason, 
  getTVSeasons, 
  getMovieGenres, 
  getTVGenres, 
  discoverMovies, 
  discoverTV,
  getLetterIndex,
  getTitlesByLetter,
  normalizeTitleForLetter
};
