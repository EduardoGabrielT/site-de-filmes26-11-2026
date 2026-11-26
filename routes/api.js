const express = require('express');
const router = express.Router();
const { getPopularMovies, searchMovies, searchMulti, getMovieDetails, getMovieRecommendations, getMoviesByGenre, getPopularTV, getTVDetails, getTVSeason, getTVSeasons, getMovieGenres, getTVGenres, discoverMovies, discoverTV, getLetterIndex, getTitlesByLetter, normalizeTitleForLetter } = require('../services/tmdb');

router.get('/popular', async (req, res) => {
  try {
    const data = await getPopularMovies();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/search', async (req, res) => {
  try {
    const query = req.query.q || '';
    const data = await searchMovies(query);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/search/multi', async (req, res) => {
  try {
    const query = req.query.q || '';
    const data = await searchMulti(query);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/movie/:id', async (req, res) => {
  try {
    const data = await getMovieDetails(req.params.id);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/movie/:id/recommendations', async (req, res) => {
  try {
    const data = await getMovieRecommendations(req.params.id);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/genre/:id', async (req, res) => {
  try {
    const data = await getMoviesByGenre(req.params.id);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/tv/popular', async (req, res) => {
  try {
    const data = await getPopularTV();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/tv/:id', async (req, res) => {
  try {
    const data = await getTVDetails(req.params.id);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/tv/:id/seasons', async (req, res) => {
  try {
    const data = await getTVSeasons(req.params.id);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/tv/:id/season/:seasonNumber', async (req, res) => {
  try {
    const data = await getTVSeason(req.params.id, req.params.seasonNumber);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Genre routes
router.get('/genres/movie', async (req, res) => {
  try {
    const data = await getMovieGenres();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/genres/tv', async (req, res) => {
  try {
    const data = await getTVGenres();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Discover with filters
router.get('/discover/movie', async (req, res) => {
  try {
    const { genre, year, page = 1 } = req.query;
    const params = { page, sort_by: 'popularity.desc' };
    if (genre) params.with_genres = genre;
    if (year) params.primary_release_year = year;
    const data = await discoverMovies(params);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/discover/tv', async (req, res) => {
  try {
    const { genre, year, page = 1 } = req.query;
    const params = { page, sort_by: 'popularity.desc' };
    if (genre) params.with_genres = genre;
    if (year) params.first_air_date_year = year;
    const data = await discoverTV(params);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Letter index routes (for A-Z browsing)
router.get('/letter-index/:type', async (req, res) => {
  try {
    const type = req.params.type === 'tv' ? 'tv' : 'movie';
    const index = await getLetterIndex(type);
    // Return summary: letter -> count
    const summary = {};
    Object.keys(index).forEach(letter => {
      summary[letter] = index[letter].length;
    });
    res.json({ type, index: summary, letters: Object.keys(index).sort() });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/by-letter/:type/:letter', async (req, res) => {
  try {
    const type = req.params.type === 'tv' ? 'tv' : 'movie';
    const letter = req.params.letter;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const data = await getTitlesByLetter(letter, type, page, 50);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Genre routes
router.get('/genres/movie', async (req, res) => {
  try {
    const data = await getMovieGenres();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/genres/tv', async (req, res) => {
  try {
    const data = await getTVGenres();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Discover with filters
router.get('/discover/movie', async (req, res) => {
  try {
    const { genre, year, page = 1 } = req.query;
    const params = { page, sort_by: 'popularity.desc' };
    if (genre) params.with_genres = genre;
    if (year) params.primary_release_year = year;
    const data = await discoverMovies(params);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/discover/tv', async (req, res) => {
  try {
    const { genre, year, page = 1 } = req.query;
    const params = { page, sort_by: 'popularity.desc' };
    if (genre) params.with_genres = genre;
    if (year) params.first_air_date_year = year;
    const data = await discoverTV(params);
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
