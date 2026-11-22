const fetch = (...args)=>import('node-fetch').then(({default:f})=>f(...args));
const API_KEY = process.env.TMDB_API_KEY;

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

module.exports = { getPopularMovies, searchMovies, searchMulti, getMovieDetails, getMovieRecommendations, getMoviesByGenre, getPopularTV, getTVDetails, getTVSeason, getTVSeasons };
