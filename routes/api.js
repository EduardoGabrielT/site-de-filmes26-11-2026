const express = require('express');
const router = express.Router();
const { getPopularMovies, searchMovies, getMovieDetails, getMovieRecommendations, getMoviesByGenre, getPopularTV, getTVDetails } = require('../services/tmdb');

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

module.exports = router;
