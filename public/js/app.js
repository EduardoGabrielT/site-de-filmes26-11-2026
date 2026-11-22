// ========================================
// FILMEBOM - Aplicação Principal
// ========================================

const API_BASE = '/api';

// Estado da aplicação
const state = {
  heroMovie: null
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

// Renderização de cards
function createMovieCard(movie, type = 'movie') {
  const title = type === 'tv' ? movie.name : movie.title;
  const id = movie.id;
  const poster = movie.poster_path 
    ? `https://image.tmdb.org/t/p/w300${movie.poster_path}` 
    : 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMWEyYTJhIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzY2NiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkltYWdlbSBnw6FyZW1pcywgZGlzcG9uaXZlbC48L3RleHQ+PC9zdmc+';
  
  const year = type === 'tv' && movie.first_air_date 
    ? getYear(movie.first_air_date)
    : movie.release_date 
      ? getYear(movie.release_date)
      : '';
  
  const rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A';
  
  // Link para página correta baseada no tipo
  const link = type === 'tv' 
    ? `/serie.html?id=${id}`
    : `/filme.html?id=${id}&embedId=tt${id}&type=movie`;
  
  return `
    <article class="card" onclick="location.href='${link}'">
      <div class="card-img-wrapper">
        <img src="${poster}" alt="${title}" loading="lazy">
      </div>
      <div class="card-info">
        <h3 class="card-title">${title}</h3>
        <div class="card-meta">
          ${year ? `<span>${year}</span>` : ''}
          <span>⭐ ${rating}</span>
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
  
  const link = type === 'tv'
    ? `/serie.html?id=${id}`
    : `/filme.html?id=${id}&embedId=tt${id}&type=movie`;
  
  return `
    <article class="rec-card" onclick="location.href='${link}'">
      <img src="${poster}" alt="${title}" loading="lazy">
      <div class="rec-title">${title}</div>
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

// Navegação do carrossel
function setupCarouselNavigation() {
  document.querySelectorAll('.carousel-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.target;
      const carousel = document.getElementById(targetId);
      if (!carousel) return;
      
      const cardWidth = 210; // card width + gap
      const scrollAmount = btn.classList.contains('prev') ? -cardWidth * 3 : cardWidth * 3;
      carousel.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    });
  });
}

// Hero section
async function loadHero() {
  try {
    const res = await fetch(`${API_BASE}/popular`);
    const data = await res.json();
    if (data.results && data.results.length > 0) {
      const hero = data.results[0];
      state.heroMovie = hero;
      renderHero(hero);
    }
  } catch (e) {
    console.error('Erro ao carregar hero:', e);
  }
}

function renderHero(movie) {
  const titleEl = document.getElementById('heroTitle');
  const overviewEl = document.getElementById('heroOverview');
  const playBtn = document.getElementById('heroPlay');
  
  if (titleEl) titleEl.textContent = movie.title || movie.name || 'Filme em Destaque';
  if (overviewEl) overviewEl.textContent = movie.overview || 'Sinopse não disponível';
  
  if (playBtn) {
    const id = movie.id;
    const embedId = 'tt' + id;
    playBtn.href = `/filme.html?id=${id}&embedId=${embedId}&type=movie`;
  }
  
  // Background hero
  if (movie.backdrop_path) {
    const heroSection = document.getElementById('hero');
    if (heroSection) {
      heroSection.style.backgroundImage = `linear-gradient(180deg, transparent 50%, #0a0a0a 100%), url('https://image.tmdb.org/t/p/original${movie.backdrop_path}')`;
      heroSection.style.backgroundSize = 'cover';
      heroSection.style.backgroundPosition = 'center';
    }
  }
}

// Carregar catálogos
async function loadCatalogs() {
  try {
    // Populares
    const popularRes = await fetch(`${API_BASE}/popular`);
    const popularData = await popularRes.json();
    renderCarousel('popular', popularData.results?.slice(0, 20) || []);
    
    // Ação (genre 28)
    const actionRes = await fetch(`${API_BASE}/genre/28`);
    const actionData = await actionRes.json();
    renderCarousel('action', actionData.results?.slice(0, 20) || []);
    
    // Comédia (genre 35)
    const comedyRes = await fetch(`${API_BASE}/genre/35`);
    const comedyData = await comedyRes.json();
    renderCarousel('comedy', comedyData.results?.slice(0, 20) || []);
    
    // Drama (genre 18)
    const dramaRes = await fetch(`${API_BASE}/genre/18`);
    const dramaData = await dramaRes.json();
    renderCarousel('drama', dramaData.results?.slice(0, 20) || []);
    
    // Terror (genre 27)
    const horrorRes = await fetch(`${API_BASE}/genre/27`);
    const horrorData = await horrorRes.json();
    renderCarousel('horror', horrorData.results?.slice(0, 20) || []);
    
    // Séries Populares
    const tvRes = await fetch(`${API_BASE}/tv/popular`);
    const tvData = await tvRes.json();
    renderCarousel('tv', tvData.results?.slice(0, 20) || [], 'tv');
    
  } catch (e) {
    console.error('Erro ao carregar catálogos:', e);
  }
}

// Busca
function setupSearch() {
  const form = document.getElementById('searchForm');
  const input = document.getElementById('search');
  
  if (!form || !input) return;
  
  let debounceTimer;
  
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = input.value.trim();
    if (query.length >= 2) {
      performSearch(query);
    }
  });
  
  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const query = input.value.trim();
    if (query.length >= 3) {
      debounceTimer = setTimeout(() => performSearch(query), 300);
    }
  });
}

async function performSearch(query) {
  try {
    // Usar busca multi para filmes e séries
    const res = await fetch(`${API_BASE}/search/multi?q=${encodeURIComponent(query)}`);
    const data = await res.json();
    
    // Filtrar apenas filmes e séries
    const filtered = (data.results || []).filter(item => item.media_type === 'movie' || item.media_type === 'tv');
    renderCarousel('popular', filtered.slice(0, 20));
    
    // Atualizar título da seção
    const sectionTitle = document.querySelector('#popular').closest('.catalog').querySelector('.section-title');
    if (sectionTitle) {
      sectionTitle.textContent = `Resultados para "${query}"`;
    }
  } catch (e) {
    console.error('Erro na busca:', e);
  }
}

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  loadHero();
  loadCatalogs();
  setupCarouselNavigation();
  setupSearch();
});
