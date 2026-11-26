// ========================================
// FILMEBOM - Aplicação Principal (Refatorado)
// ========================================

const API_BASE = '/api';
const MIN_RELEASE_YEAR = 2026;

// Estado da aplicação
const state = {
  heroMovie: null,
  searchCache: new Map(),
  searchDebounce: null,
  activeTabs: {
    popular: 'popular',
    tv: 'popular'
  }
};

// Utilitários
function formatDuration(minutes) {
  if (!minutes) return 'Duração não disponível';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}min` : `${m}min`;
}

function formatDate(dateStr) {
  if (!dateStr) return 'Data não disponível';
  const date = new Date(dateStr);
  return date.toLocaleDateString('pt-BR', { year: 'numeric', month: 'long', day: 'numeric' });
}

function getYear(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).getFullYear();
}

// Filtra itens de 2026 em diante com fallback seguro
function filterFromYear(items, dateField, minYear = MIN_RELEASE_YEAR) {
  if (!Array.isArray(items)) return [];
  const filtered = items.filter((item) => {
    const rawDate = item?.[dateField];
    if (!rawDate) return false;
    const year = parseInt(String(rawDate).slice(0, 4), 10);
    return !Number.isNaN(year) && year >= minYear;
  });
  return filtered.length > 0 ? filtered : items;
}

function sortByDateDesc(items, field) {
  return [...items].sort((a, b) => {
    const da = a[field] ? new Date(a[field]).getTime() : 0;
    const db = b[field] ? new Date(b[field]).getTime() : 0;
    return db - da;
  });
}

// Normalização para busca fuzzy
function normalizeString(str) {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Fuzzy matching com prefixo e similaridade
function fuzzyMatch(query, target) {
  const normQuery = normalizeString(query);
  const normTarget = normalizeString(target);

  if (!normQuery || !normTarget) return false;

  if (normTarget.includes(normQuery)) return true;

  const queryWords = normQuery.split(' ').filter(w => w.length > 1);
  if (queryWords.length > 1) {
    return queryWords.every(word => normTarget.includes(word));
  }

  return false;
}

function highlightMatch(text, query) {
  const normQuery = normalizeString(query);
  const words = normQuery.split(' ').filter(w => w.length > 1);

  if (words.length === 0) return text;

  let result = text;
  words.sort((a, b) => b.length - a.length);

  words.forEach(word => {
    const regex = new RegExp(`(${word})`, 'gi');
    result = result.replace(regex, '<mark>$1</mark>');
  });

  return result;
}

// Link limpo para filme ou série
function buildMediaLink(id, type = 'movie') {
  return type === 'tv'
    ? `/serie.html?id=${id}&type=tv`
    : `/filme.html?id=${id}&type=movie`;
}

// Renderização de cards
function createMovieCard(movie, type = 'movie') {
  const title = type === 'tv' ? movie.name : movie.title;
  const id = movie.id;
  const poster = movie.poster_path
    ? `https://image.tmdb.org/t/p/w300${movie.poster_path}`
    : 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMWEyYTJhIi8+PC9zdmc+';

  const releaseDate = type === 'tv' ? movie.first_air_date : movie.release_date;
  const year = releaseDate ? getYear(releaseDate) : '';
  const rating = movie.vote_average ? Number(movie.vote_average).toFixed(1) : 'N/A';
  const link = buildMediaLink(id, type);
  const safeTitle = String(title || 'Sem título').replace(/"/g, '&quot;');

  return `
    <article class="card" onclick="location.href='${link}'" data-title="${safeTitle}">
      <div class="card-img-wrapper">
        <img src="${poster}" alt="${safeTitle}" loading="lazy">
        ${rating !== 'N/A' ? `<span class="card-rating">⭐ ${rating}</span>` : ''}
      </div>
      <div class="card-info">
        <h3 class="card-title">${safeTitle}</h3>
        <div class="card-meta">
          ${year ? `<span>${year}</span>` : ''}
        </div>
      </div>
    </article>
  `;
}

function createRecCard(movie, type = 'movie') {
  const title = type === 'tv' ? movie.name : movie.title;
  const id = movie.id;
  const poster = movie.poster_path
    ? `https://image.tmdb.org/t/p/w300${movie.poster_path}`
    : 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwIiBoZWlnaHQ9IjI0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMWEyYTJhIi8+PC9zdmc+';

  const link = buildMediaLink(id, type);
  const safeTitle = String(title || 'Sem título').replace(/"/g, '&quot;');

  return `
    <article class="rec-card" onclick="location.href='${link}'">
      <img src="${poster}" alt="${safeTitle}" loading="lazy">
      <div class="rec-title">${safeTitle}</div>
    </article>
  `;
}

// Carrossel
function renderCarousel(containerId, items, type = 'movie') {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!items || items.length === 0) {
    container.innerHTML = '<p class="loading">Nenhum item encontrado</p>';
    return;
  }

  container.innerHTML = items.map(item => createMovieCard(item, type)).join('');
}

function renderRecCarousel(containerId, items, type = 'movie') {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!items || items.length === 0) {
    container.innerHTML = '<p class="loading">Nenhuma recomendação</p>';
    return;
  }

  container.innerHTML = items.map(item => createRecCard(item, type)).join('');
}

// Navegação do carrossel em looping infinito
function setupCarouselNavigation() {
  document.querySelectorAll('.carousel-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.target;
      const carousel = document.getElementById(targetId);
      if (!carousel) return;

      const isPrev = btn.classList.contains('prev');
      const cardWidth = 216;
      const step = cardWidth * 3;
      const maxScroll = Math.max(0, carousel.scrollWidth - carousel.clientWidth);

      if (maxScroll <= 0) return;

      if (isPrev) {
        if (carousel.scrollLeft <= 12) {
          carousel.scrollTo({ left: maxScroll, behavior: 'smooth' });
        } else {
          carousel.scrollBy({ left: -step, behavior: 'smooth' });
        }
      } else {
        if (carousel.scrollLeft >= maxScroll - 12) {
          carousel.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          carousel.scrollBy({ left: step, behavior: 'smooth' });
        }
      }
    });
  });
}

// Menu superior + modal de pedidos
function injectNiceMenuAndStyles() {
  if (!document.getElementById('fb-nice-menu-style')) {
    const style = document.createElement('style');
    style.id = 'fb-nice-menu-style';
    style.textContent = `
      .fb-top-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        padding: 12px 24px;
        background: rgba(12, 12, 16, 0.94);
        backdrop-filter: blur(10px);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        position: sticky;
        top: 0;
        z-index: 200;
      }
      .fb-nav-left {
        display: flex;
        align-items: center;
        gap: 24px;
        flex-wrap: wrap;
      }
      .fb-brand {
        font-weight: 900;
        font-size: 1.55rem;
        letter-spacing: 0.06em;
        color: #ff2a4b;
        text-decoration: none;
        line-height: 1;
      }
      .fb-nav-links {
        display: flex;
        align-items: center;
        gap: 8px;
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .fb-nav-links a {
        color: #e4e4e7;
        text-decoration: none;
        font-size: 0.95rem;
        font-weight: 500;
        padding: 7px 12px;
        border-radius: 8px;
        transition: background 0.2s ease, color 0.2s ease;
      }
      .fb-nav-links a:hover,
      .fb-nav-links a.active {
        background: rgba(255, 255, 255, 0.1);
        color: #ffffff;
      }
      .fb-nav-actions {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .fb-request-btn {
        background: #1f2430;
        color: #f4f4f5;
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 8px;
        padding: 8px 14px;
        font-size: 0.88rem;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.2s ease, border-color 0.2s ease;
      }
      .fb-request-btn:hover {
        background: #2b3242;
        border-color: rgba(255, 255, 255, 0.28);
      }
      .fb-filter-tabs {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin-left: 12px;
        vertical-align: middle;
      }
      .fb-tab-btn {
        background: rgba(255, 255, 255, 0.06);
        color: #d4d4d8;
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 999px;
        padding: 5px 13px;
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .fb-tab-btn:hover {
        background: rgba(255, 255, 255, 0.14);
        color: #ffffff;
      }
      .fb-tab-btn.active {
        background: #e50914;
        border-color: #e50914;
        color: #ffffff;
      }
      .fb-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.72);
        display: none;
        align-items: center;
        justify-content: center;
        z-index: 999;
        padding: 16px;
      }
      .fb-modal-backdrop.open {
        display: flex;
      }
      .fb-modal-card {
        width: 100%;
        max-width: 420px;
        background: #16181f;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 12px;
        padding: 20px;
        color: #f4f4f5;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
      }
      .fb-modal-card h3 {
        margin: 0 0 8px;
        font-size: 1.1rem;
      }
      .fb-modal-card p {
        margin: 0 0 14px;
        font-size: 0.88rem;
        color: #a1a1aa;
      }
      .fb-modal-card input,
      .fb-modal-card select {
        width: 100%;
        box-sizing: border-box;
        margin-bottom: 10px;
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: #0e1015;
        color: #ffffff;
        font-size: 0.9rem;
      }
      .fb-modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 6px;
      }
      .fb-btn-cancel {
        background: transparent;
        color: #d4d4d8;
        border: 1px solid rgba(255, 255, 255, 0.15);
        border-radius: 8px;
        padding: 8px 14px;
        cursor: pointer;
      }
      .fb-btn-submit {
        background: #e50914;
        color: #ffffff;
        border: none;
        border-radius: 8px;
        padding: 8px 16px;
        font-weight: 600;
        cursor: pointer;
      }
    `;
    document.head.appendChild(style);
  }

  const header = document.querySelector('header');
  if (header && !document.getElementById('fbTopNav')) {
    const oldHeaderContent = header.querySelector('.header-content');
    const searchForm = header.querySelector('#searchForm');
    const nav = document.createElement('nav');
    nav.id = 'fbTopNav';
    nav.className = 'fb-top-nav';

    const leftGroup = document.createElement('div');
    leftGroup.className = 'fb-nav-left';
    leftGroup.innerHTML = `
      <a href="/" class="fb-brand">FILMEBOM</a>
      <ul class="fb-nav-links">
        <li><a href="/" class="active">Início</a></li>
        <li><a href="/browse.html?type=movie">Filmes</a></li>
        <li><a href="/browse.html?type=series">Séries</a></li>
      </ul>
    `;

    const rightGroup = document.createElement('div');
    rightGroup.className = 'fb-nav-actions';

    if (searchForm) {
      rightGroup.appendChild(searchForm);
    }

    const requestBtn = document.createElement('button');
    requestBtn.type = 'button';
    requestBtn.className = 'fb-request-btn';
    requestBtn.textContent = '+ Pedidos';
    requestBtn.addEventListener('click', openRequestModal);
    rightGroup.appendChild(requestBtn);

    nav.appendChild(leftGroup);
    nav.appendChild(rightGroup);
    header.prepend(nav);

    if (oldHeaderContent) {
      oldHeaderContent.remove();
    }
  }

  if (!document.getElementById('fbRequestModal')) {
    const modal = document.createElement('div');
    modal.id = 'fbRequestModal';
    modal.className = 'fb-modal-backdrop';
    modal.innerHTML = `
      <div class="fb-modal-card">
        <h3>Pedir Filme ou Série</h3>
        <p>Informe o título para salvar seu pedido localmente.</p>
        <form id="fbRequestForm">
          <select id="fbRequestType">
            <option value="Filme">Filme</option>
            <option value="Série">Série</option>
          </select>
          <input type="text" id="fbRequestTitle" placeholder="Ex.: Interestelar ou Breaking Bad" required />
          <div class="fb-modal-actions">
            <button type="button" class="fb-btn-cancel" id="fbCancelRequest">Fechar</button>
            <button type="submit" class="fb-btn-submit">Enviar pedido</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeRequestModal();
    });
    document.getElementById('fbCancelRequest').addEventListener('click', closeRequestModal);
    document.getElementById('fbRequestForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const reqType = document.getElementById('fbRequestType').value;
      const reqTitle = document.getElementById('fbRequestTitle').value.trim();
      if (!reqTitle) return;
      const saved = JSON.parse(localStorage.getItem('fb_requests') || '[]');
      saved.push({ type: reqType, title: reqTitle, date: new Date().toISOString() });
      localStorage.setItem('fb_requests', JSON.stringify(saved));
      document.getElementById('fbRequestTitle').value = '';
      closeRequestModal();
    });
  }
}

function openRequestModal() {
  const modal = document.getElementById('fbRequestModal');
  if (modal) modal.classList.add('open');
}

function closeRequestModal() {
  const modal = document.getElementById('fbRequestModal');
  if (modal) modal.classList.remove('open');
}

// Abas rápidas nos carrosséis de Filmes e Séries
function setupSectionTabs() {
  const popularEl = document.getElementById('popular');
  if (popularEl) {
    const popularSection = popularEl.closest('.catalog, section');
    const titleEl = popularSection ? popularSection.querySelector('.section-title, h2') : null;
    if (titleEl && !document.getElementById('fbMovieTabs')) {
      const tabs = document.createElement('span');
      tabs.id = 'fbMovieTabs';
      tabs.className = 'fb-filter-tabs';
      tabs.innerHTML = `
        <button type="button" class="fb-tab-btn" data-mode="upcoming">Lançamentos</button>
        <button type="button" class="fb-tab-btn" data-mode="recent">Recentes</button>
        <button type="button" class="fb-tab-btn active" data-mode="popular">Populares</button>
      `;
      titleEl.appendChild(tabs);

      tabs.querySelectorAll('.fb-tab-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          tabs.querySelectorAll('.fb-tab-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          await loadMovieTab(btn.dataset.mode);
        });
      });
    }
  }

  const tvEl = document.getElementById('tv');
  if (tvEl) {
    const tvSection = tvEl.closest('.catalog, section');
    const tvTitleEl = tvSection ? tvSection.querySelector('.section-title, h2') : null;
    if (tvTitleEl && !document.getElementById('fbTvTabs')) {
      const tvTabs = document.createElement('span');
      tvTabs.id = 'fbTvTabs';
      tvTabs.className = 'fb-filter-tabs';
      tvTabs.innerHTML = `
        <button type="button" class="fb-tab-btn" data-mode="on_air">Novos Episódios</button>
        <button type="button" class="fb-tab-btn" data-mode="recent">Recentes</button>
        <button type="button" class="fb-tab-btn active" data-mode="popular">Populares</button>
      `;
      tvTitleEl.appendChild(tvTabs);

      tvTabs.querySelectorAll('.fb-tab-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          tvTabs.querySelectorAll('.fb-tab-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          await loadTvTab(btn.dataset.mode);
        });
      });
    }
  }
}

async function fetchJsonSafe(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function getMovies2026Plus() {
  try {
    const discoverData = await fetchJsonSafe(
      `${API_BASE}/discover/movie?sort_by=release_date.desc&primary_release_date.gte=${MIN_RELEASE_YEAR}-01-01&page=1`
    );
    const results = Array.isArray(discoverData.results) ? discoverData.results : [];
    const from2026 = filterFromYear(results, 'release_date', MIN_RELEASE_YEAR);
    if (from2026.length > 0) {
      return sortByDateDesc(from2026, 'release_date');
    }
  } catch (_) {}

  const popularData = await fetchJsonSafe(`${API_BASE}/popular`);
  const popularItems = Array.isArray(popularData.results) ? popularData.results : [];
  return sortByDateDesc(filterFromYear(popularItems, 'release_date', MIN_RELEASE_YEAR), 'release_date');
}

async function getGenreMovies2026Plus(genreId) {
  try {
    const discoverData = await fetchJsonSafe(
      `${API_BASE}/discover/movie?with_genres=${genreId}&sort_by=release_date.desc&primary_release_date.gte=${MIN_RELEASE_YEAR}-01-01&page=1`
    );
    const results = Array.isArray(discoverData.results) ? discoverData.results : [];
    const from2026 = filterFromYear(results, 'release_date', MIN_RELEASE_YEAR);
    if (from2026.length > 0) {
      return sortByDateDesc(from2026, 'release_date');
    }
  } catch (_) {}

  const genreData = await fetchJsonSafe(`${API_BASE}/genre/${genreId}`);
  const genreItems = Array.isArray(genreData.results) ? genreData.results : [];
  return sortByDateDesc(filterFromYear(genreItems, 'release_date', MIN_RELEASE_YEAR), 'release_date');
}

async function getTv2026Plus() {
  try {
    const discoverData = await fetchJsonSafe(
      `${API_BASE}/discover/tv?sort_by=first_air_date.desc&first_air_date.gte=${MIN_RELEASE_YEAR}-01-01&page=1`
    );
    const results = Array.isArray(discoverData.results) ? discoverData.results : [];
    const from2026 = filterFromYear(results, 'first_air_date', MIN_RELEASE_YEAR);
    if (from2026.length > 0) {
      return sortByDateDesc(from2026, 'first_air_date');
    }
  } catch (_) {}

  const tvData = await fetchJsonSafe(`${API_BASE}/tv/popular`);
  const tvItems = Array.isArray(tvData.results) ? tvData.results : [];
  return sortByDateDesc(filterFromYear(tvItems, 'first_air_date', MIN_RELEASE_YEAR), 'first_air_date');
}

async function loadMovieTab(mode = 'popular') {
  state.activeTabs.popular = mode;
  try {
    let items = await getMovies2026Plus();
    if (mode === 'popular') {
      items = [...items].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    } else {
      items = sortByDateDesc(items, 'release_date');
    }
    renderCarousel('popular', items.slice(0, 20), 'movie');
  } catch (e) {
    console.error('Erro ao carregar aba de filmes:', e);
  }
}

async function loadTvTab(mode = 'popular') {
  state.activeTabs.tv = mode;
  try {
    let items = await getTv2026Plus();
    if (mode === 'popular') {
      items = [...items].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    } else {
      items = sortByDateDesc(items, 'first_air_date');
    }
    renderCarousel('tv', items.slice(0, 20), 'tv');
  } catch (e) {
    console.error('Erro ao carregar aba de séries:', e);
  }
}

// Hero section (O Senhor dos Anéis: Os Anéis de Poder)
async function loadHero() {
  const heroTvId = 84773;
  try {
    let heroData = null;
    try {
      heroData = await fetchJsonSafe(`${API_BASE}/tv/${heroTvId}`);
    } catch (_) {
      const searchData = await fetchJsonSafe(`${API_BASE}/search/multi?q=${encodeURIComponent('O Senhor dos Aneis Os Aneis de Poder')}`);
      heroData = (searchData.results || []).find(item => item.media_type === 'tv' && item.id === heroTvId)
        || (searchData.results || []).find(item => item.media_type === 'tv');
    }

    if (heroData) {
      const hero = {
        ...heroData,
        id: heroData.id || heroTvId,
        name: heroData.name || 'O Senhor dos Anéis: Os Anéis de Poder',
        media_type: 'tv'
      };
      state.heroMovie = hero;
      renderHero(hero, 'tv');
    }
  } catch (e) {
    console.error('Erro ao carregar hero:', e);
  }
}

function renderHero(movie, mediaType = 'movie') {
  const titleEl = document.getElementById('heroTitle');
  const overviewEl = document.getElementById('heroOverview');
  const playBtn = document.getElementById('heroPlay');

  if (titleEl) titleEl.textContent = movie.title || movie.name || 'O Senhor dos Anéis: Os Anéis de Poder';
  if (overviewEl) overviewEl.textContent = movie.overview || 'Sinopse não disponível';

  if (playBtn) {
    playBtn.href = buildMediaLink(movie.id, mediaType);
  }

  if (movie.backdrop_path) {
    const heroSection = document.getElementById('hero');
    if (heroSection) {
      heroSection.style.backgroundImage = `linear-gradient(180deg, transparent 50%, #0a0a0a 100%), url('https://image.tmdb.org/t/p/original${movie.backdrop_path}')`;
      heroSection.style.backgroundSize = 'cover';
      heroSection.style.backgroundPosition = 'center';
    }
  }
}

// Carregar catálogos (todos filtrados 2026+ e ordenados pelos mais recentes)
async function loadCatalogs() {
  try {
    const [popular2026, action2026, comedy2026, drama2026, horror2026, tv2026] = await Promise.all([
      getMovies2026Plus(),
      getGenreMovies2026Plus(28),
      getGenreMovies2026Plus(35),
      getGenreMovies2026Plus(18),
      getGenreMovies2026Plus(27),
      getTv2026Plus()
    ]);

    renderCarousel('popular', popular2026.slice(0, 20), 'movie');
    renderCarousel('action', action2026.slice(0, 20), 'movie');
    renderCarousel('comedy', comedy2026.slice(0, 20), 'movie');
    renderCarousel('drama', drama2026.slice(0, 20), 'movie');
    renderCarousel('horror', horror2026.slice(0, 20), 'movie');
    renderCarousel('tv', tv2026.slice(0, 20), 'tv');
  } catch (e) {
    console.error('Erro ao carregar catálogos:', e);
  }
}

// Busca otimizada com fuzzy search
function setupSearch() {
  const form = document.getElementById('searchForm');
  const input = document.getElementById('search');

  if (!form || !input) return;

  let resultsContainer = document.getElementById('searchResultsDropdown');
  if (!resultsContainer) {
    resultsContainer = document.createElement('div');
    resultsContainer.id = 'searchResultsDropdown';
    resultsContainer.className = 'search-results-dropdown hidden';
    form.parentNode.style.position = 'relative';
    form.appendChild(resultsContainer);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = input.value.trim();
    if (query.length >= 2) {
      performSearch(query);
      hideSearchDropdown();
    }
  });

  input.addEventListener('input', () => {
    clearTimeout(state.searchDebounce);
    const query = input.value.trim();

    if (query.length >= 2) {
      state.searchDebounce = setTimeout(() => {
        showSearchSuggestions(query);
      }, 300);
    } else {
      hideSearchDropdown();
    }
  });

  document.addEventListener('click', (e) => {
    if (!form.contains(e.target)) {
      hideSearchDropdown();
    }
  });

  input.addEventListener('focus', () => {
    const query = input.value.trim();
    if (query.length >= 2) {
      showSearchSuggestions(query);
    }
  });
}

function hideSearchDropdown() {
  const dropdown = document.getElementById('searchResultsDropdown');
  if (dropdown) dropdown.classList.add('hidden');
}

async function showSearchSuggestions(query) {
  const dropdown = document.getElementById('searchResultsDropdown');
  const input = document.getElementById('search');

  if (!dropdown || !input) return;

  const cacheKey = normalizeString(query);
  if (state.searchCache.has(cacheKey)) {
    renderSearchDropdown(state.searchCache.get(cacheKey), query);
    return;
  }

  dropdown.innerHTML = '<div class="search-loading">Buscando...</div>';
  dropdown.classList.remove('hidden');

  try {
    const res = await fetch(`${API_BASE}/search/multi?q=${encodeURIComponent(query)}`);
    const data = await res.json();

    const filtered = (data.results || [])
      .filter(item => item.media_type === 'movie' || item.media_type === 'tv')
      .slice(0, 8);

    state.searchCache.set(cacheKey, filtered);
    renderSearchDropdown(filtered, query);
  } catch (e) {
    console.error('Erro na busca:', e);
    dropdown.innerHTML = '<div class="search-error">Erro ao buscar</div>';
  }
}

function renderSearchDropdown(results, query) {
  const dropdown = document.getElementById('searchResultsDropdown');
  if (!dropdown) return;

  if (!results || results.length === 0) {
    dropdown.innerHTML = `
      <div class="search-empty">
        <p>Nenhum resultado para "${query}"</p>
        <small>Tente buscar por "ação", "comédia", "2026", etc.</small>
      </div>
    `;
    return;
  }

  dropdown.innerHTML = results.map(item => {
    const title = item.media_type === 'tv' ? item.name : item.title;
    const year = item.media_type === 'tv' && item.first_air_date
      ? getYear(item.first_air_date)
      : item.release_date ? getYear(item.release_date) : '';
    const poster = item.poster_path
      ? `https://image.tmdb.org/t/p/w154${item.poster_path}`
      : '';
    const typeLabel = item.media_type === 'tv' ? 'Série' : 'Filme';
    const link = buildMediaLink(item.id, item.media_type);

    return `
      <a href="${link}" class="search-result-item" data-type="${item.media_type}">
        ${poster ? `<img src="${poster}" alt="${title}" loading="lazy">` : '<div class="search-result-placeholder"></div>'}
        <div class="search-result-info">
          <span class="search-result-title">${highlightMatch(title, query)}</span>
          <span class="search-result-meta">${typeLabel} ${year ? `• ${year}` : ''}</span>
        </div>
      </a>
    `;
  }).join('');
}

async function performSearch(query) {
  try {
    const res = await fetch(`${API_BASE}/search/multi?q=${encodeURIComponent(query)}`);
    const data = await res.json();

    const filtered = (data.results || []).filter(item => item.media_type === 'movie' || item.media_type === 'tv');

    const fuzzyFiltered = filtered.filter(item => {
      const title = item.media_type === 'tv' ? item.name : item.title;
      return fuzzyMatch(query, title);
    });

    renderCarousel('popular', fuzzyFiltered.slice(0, 20), 'movie');

    const popularEl = document.getElementById('popular');
    const sectionTitle = popularEl ? popularEl.closest('.catalog, section')?.querySelector('.section-title, h2') : null;
    if (sectionTitle) {
      sectionTitle.firstChild.textContent = `Resultados para "${query}" (${fuzzyFiltered.length}) `;
    }

    hideSearchDropdown();
  } catch (e) {
    console.error('Erro na busca:', e);
  }
}

// Dropdown de navegação
function setupDropdowns() {
  document.querySelectorAll('.has-dropdown').forEach(item => {
    const menu = item.querySelector('.dropdown-menu');
    if (!menu) return;
    item.addEventListener('mouseenter', () => (menu.style.display = 'block'));
    item.addEventListener('mouseleave', () => (menu.style.display = 'none'));
  });
}

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  injectNiceMenuAndStyles();
  setupSectionTabs();
  loadHero();
  loadCatalogs();
  setupCarouselNavigation();
  setupSearch();
  setupDropdowns();
});

// Exportar para uso global
window.fuzzyMatch = fuzzyMatch;
window.normalizeString = normalizeString;