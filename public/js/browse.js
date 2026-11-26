// ========================================
// FILMEBOM - Navegação por Gênero, Letra, Ano (Refatorado)
// ========================================

const API_BASE = "/api";

// Estado da aplicação
const state = {
  currentType: "movie", // movie | tv
  currentFilters: {
    genre: null,
    letter: null,
    year: null,
    sort: null
  },
  currentPage: 1,
  totalPages: 1,
  genresCache: null,
  yearsCache: null,
  letterIndexCache: null,
  searchDebounce: null,
  searchCache: new Map()
};

// Mapeamento de gêneros TMDB
const GENRE_MAP = {
  28: { slug: "acao", name: "Ação" },
  12: { slug: "aventura", name: "Aventura" },
  16: { slug: "animacao", name: "Animação" },
  35: { slug: "comedia", name: "Comédia" },
  80: { slug: "crime", name: "Crime" },
  99: { slug: "documentario", name: "Documentário" },
  18: { slug: "drama", name: "Drama" },
  10751: { slug: "familia", name: "Família" },
  14: { slug: "fantasia", name: "Fantasia" },
  36: { slug: "historia", name: "História" },
  27: { slug: "terror", name: "Terror" },
  10402: { slug: "musica", name: "Música" },
  9648: { slug: "misterio", name: "Mistério" },
  10749: { slug: "romance", name: "Romance" },
  878: { slug: "ficcao-cientifica", name: "Ficção Científica" },
  10770: { slug: "cinema-tv", name: "Cinema TV" },
  53: { slug: "suspense", name: "Suspense" },
  10752: { slug: "guerra", name: "Guerra" },
  37: { slug: "faroeste", name: "Faroeste" }
};

const GENRE_IDS = Object.keys(GENRE_MAP).map(Number);
const GENRE_SLUGS = Object.fromEntries(
  Object.entries(GENRE_MAP).map(([id, v]) => [v.slug, Number(id)])
);

// Elementos DOM - serão inicializados no DOMContentLoaded
let elements = {};

function hasActiveFilters() {
  return Boolean(
    state.currentFilters.genre ||
    state.currentFilters.letter ||
    state.currentFilters.year ||
    state.currentFilters.sort
  );
}

// Utilitários
function showLoading() {
  if (!elements.loadingState) return;
  elements.loadingState.classList.remove("hidden");
  if (elements.errorState) {
    elements.errorState.classList.add("hidden");
    elements.errorState.style.display = "none";
  }
  if (elements.resultsSection) elements.resultsSection.style.display = "none";
  if (elements.genreIndex) elements.genreIndex.style.display = "none";
  if (elements.yearIndex) elements.yearIndex.style.display = "none";
}

function hideLoading() {
  if (elements.loadingState) elements.loadingState.classList.add("hidden");
  if (hasActiveFilters() && elements.resultsSection) {
    elements.resultsSection.style.display = "block";
  }
}

function showError(message) {
  if (elements.loadingState) elements.loadingState.classList.add("hidden");
  if (elements.errorState) {
    elements.errorState.textContent = message;
    elements.errorState.classList.remove("hidden");
    elements.errorState.style.display = "block";
  }
}

function formatDuration(minutes) {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? h + "h " + m + "min" : m + "min";
}

function formatDate(dateStr) {
  if (!dateStr) return "Data não disponível";
  const date = new Date(dateStr);
  return date.toLocaleDateString("pt-BR", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

function getYear(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).getFullYear();
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Normalização para busca fuzzy
function normalizeString(str) {
  if (!str) return "";
  return String(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function fuzzyMatch(query, target) {
  const normQuery = normalizeString(query);
  const normTarget = normalizeString(target);

  if (!normQuery || !normTarget) return false;
  if (normTarget.includes(normQuery)) return true;

  const queryWords = normQuery.split(" ").filter((w) => w.length > 1);
  if (queryWords.length > 1) {
    return queryWords.every((word) => normTarget.includes(word));
  }

  return false;
}

function highlightMatch(text, query) {
  const normQuery = normalizeString(query);
  const words = normQuery.split(" ").filter((w) => w.length > 1);

  if (words.length === 0) return text;

  let result = text;
  words.sort((a, b) => b.length - a.length);

  words.forEach((word) => {
    const regex = new RegExp(`(${word})`, "gi");
    result = result.replace(regex, "<mark>$1</mark>");
  });

  return result;
}

// Render cards
function createBrowseCard(item, type) {
  const title = type === "tv" ? item.name : item.title;
  const id = item.id;
  const poster = item.poster_path
    ? "https://image.tmdb.org/t/p/w300" + item.poster_path
    : "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMWEyYTJhIi8+PC9zdmc+";

  const year = getYear(type === "tv" ? item.first_air_date : item.release_date);
  const rating = item.vote_average ? item.vote_average.toFixed(1) : "";
  const page = type === "tv" ? "serie.html" : "filme.html";
  const safeTitle = String(title || "Sem título").replace(/"/g, "&quot;");

  return (
    '<article class="card" onclick="location.href=\'/' +
    page +
    "?id=" +
    id +
    "&type=" +
    type +
    '\'" data-title="' +
    safeTitle +
    '">' +
    '<div class="card-img-wrapper"><img src="' +
    poster +
    '" alt="' +
    safeTitle +
    '" loading="lazy">' +
    (rating ? '<span class="card-rating">⭐ ' + rating + "</span>" : "") +
    "</div>" +
    '<div class="card-info">' +
    '<h3 class="card-title">' +
    safeTitle +
    "</h3>" +
    '<div class="card-meta">' +
    (year ? "<span>" + year + "</span>" : "") +
    "</div></div></article>"
  );
}

function renderCarousel(container, items, type) {
  if (!container) return;

  if (!items || items.length === 0) {
    container.innerHTML = '<p class="loading">Nenhum item encontrado</p>';
    return;
  }

  container.innerHTML = items.map((item) => createBrowseCard(item, type)).join("");
}

function renderPagination() {
  if (!elements.pagination) return;

  let html = "";
  const maxVisible = 5;
  let start = Math.max(1, state.currentPage - Math.floor(maxVisible / 2));
  let end = Math.min(state.totalPages, start + maxVisible - 1);

  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1);
  }

  if (state.currentPage > 1) {
    html +=
      '<button class="page-btn" data-page="' +
      (state.currentPage - 1) +
      '" aria-label="Página anterior">‹</button>';
  }

  if (start > 1) {
    html += '<button class="page-btn" data-page="1">1</button>';
    if (start > 2) html += '<span class="page-ellipsis">…</span>';
  }

  for (let i = start; i <= end; i++) {
    html +=
      '<button class="page-btn' +
      (i === state.currentPage ? " active" : "") +
      '" data-page="' +
      i +
      '">' +
      i +
      "</button>";
  }

  if (end < state.totalPages) {
    if (end < state.totalPages - 1) html += '<span class="page-ellipsis">…</span>';
    html +=
      '<button class="page-btn" data-page="' +
      state.totalPages +
      '">' +
      state.totalPages +
      "</button>";
  }

  if (state.currentPage < state.totalPages) {
    html +=
      '<button class="page-btn" data-page="' +
      (state.currentPage + 1) +
      '" aria-label="Próxima página">›</button>';
  }

  elements.pagination.innerHTML = html;

  elements.pagination.querySelectorAll(".page-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.currentPage = parseInt(btn.dataset.page, 10);
      applyFilters();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function renderActiveFilters() {
  if (!elements.activeFilters) return;

  const chips = [];
  if (state.currentFilters.genre) {
    const genre = GENRE_MAP[state.currentFilters.genre];
    if (genre) {
      chips.push({
        label: genre.name,
        remove: () => {
          state.currentFilters.genre = null;
          state.currentPage = 1;
          applyFilters();
        }
      });
    }
  }
  if (state.currentFilters.letter) {
    chips.push({
      label:
        state.currentFilters.letter === "#"
          ? "#"
          : state.currentFilters.letter.toUpperCase(),
      remove: () => {
        state.currentFilters.letter = null;
        state.currentPage = 1;
        applyFilters();
      }
    });
  }
  if (state.currentFilters.year) {
    chips.push({
      label: String(state.currentFilters.year),
      remove: () => {
        state.currentFilters.year = null;
        state.currentPage = 1;
        applyFilters();
      }
    });
  }
  if (state.currentFilters.sort) {
    const sortLabels = {
      "release_date.desc": "Lançamentos",
      "popularity.desc": "Populares",
      "first_air_date.desc": "Novos Episódios"
    };
    chips.push({
      label: sortLabels[state.currentFilters.sort] || "Ordenação",
      remove: () => {
        state.currentFilters.sort = null;
        state.currentPage = 1;
        applyFilters();
      }
    });
  }

  if (chips.length === 0) {
    elements.activeFilters.innerHTML = "";
    return;
  }

  elements.activeFilters.innerHTML =
    '<div class="filter-chips">' +
    chips
      .map(
        (chip) =>
          '<div class="filter-chip"><span>' +
          chip.label +
          '</span><button type="button" aria-label="Remover filtro ' +
          chip.label +
          '">×</button></div>'
      )
      .join("") +
    "</div>";

  elements.activeFilters.querySelectorAll(".filter-chip button").forEach((btn, i) => {
    btn.addEventListener("click", chips[i].remove);
  });
}

// Load genres for index
async function loadGenresIndex() {
  try {
    const res = await fetch(
      API_BASE + "/genres/" + (state.currentType === "tv" ? "tv" : "movie")
    );
    if (!res.ok) throw new Error("Erro ao buscar gêneros");
    const data = await res.json();
    state.genresCache = data.genres || [];
    renderGenreIndex();
  } catch (e) {
    console.error("Erro ao carregar gêneros:", e);
  }
}

function renderGenreIndex() {
  if (!elements.genreGrid || !state.genresCache || !elements.genreIndex) return;

  const relevantGenres = state.genresCache.filter((g) => GENRE_IDS.includes(g.id));

  elements.genreGrid.innerHTML = relevantGenres
    .map(
      (genre) =>
        '<a href="/browse.html?type=' +
        state.currentType +
        "&genre=" +
        genre.id +
        '" class="genre-card">' +
        '<span class="genre-card-name">' +
        genre.name +
        "</span>" +
        "</a>"
    )
    .join("");

  if (!hasActiveFilters()) {
    elements.genreIndex.style.display = "block";
  }
}

// Load available years
async function loadAvailableYears() {
  try {
    const res = await fetch(
      API_BASE +
        "/discover/" +
        (state.currentType === "tv" ? "tv" : "movie") +
        "?sort_by=popularity.desc&page=1"
    );
    if (!res.ok) throw new Error("Erro ao buscar anos");
    const data = await res.json();

    const years = new Set();
    (data.results || []).forEach((item) => {
      const date =
        state.currentType === "tv" ? item.first_air_date : item.release_date;
      if (date) years.add(new Date(date).getFullYear());
    });

    state.yearsCache = Array.from(years)
      .sort((a, b) => b - a)
      .slice(0, 20);
    renderYearIndex();
  } catch (e) {
    console.error("Erro ao carregar anos:", e);
  }
}

function renderYearIndex() {
  if (!elements.yearGrid || !state.yearsCache || !elements.yearIndex) return;

  elements.yearGrid.innerHTML = state.yearsCache
    .map(
      (year) =>
        '<a href="/browse.html?type=' +
        state.currentType +
        "&year=" +
        year +
        '" class="year-card">' +
        year +
        "</a>"
    )
    .join("");

  if (!hasActiveFilters()) {
    elements.yearIndex.style.display = "block";
  }
}

// A-Z Bar
function setupAZBar() {
  if (!elements.azBar) return;

  elements.azBar.querySelectorAll(".az-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const letter = btn.dataset.letter;
      state.currentFilters.letter = letter === "all" ? null : letter;
      state.currentPage = 1;

      elements.azBar
        .querySelectorAll(".az-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
      applyFilters();
    });
  });
}

// Apply filters
async function applyFilters() {
  const type = state.currentType;
  const { genre, letter, year } = state.currentFilters;

  if (elements.pageTitle) {
    elements.pageTitle.textContent = type === "tv" ? "Séries" : "Filmes";
  }

  if (elements.pageSubtitle) {
    const parts = [];
    if (genre) parts.push(GENRE_MAP[genre]?.name);
    if (letter)
      parts.push(letter === "#" ? "Números" : "Letra " + letter.toUpperCase());
    if (year) parts.push(year);
    elements.pageSubtitle.textContent = parts.length
      ? parts.join(" • ")
      : "Todos os títulos";
  }

  const active = hasActiveFilters();
  if (elements.genreIndex)
    elements.genreIndex.style.display = active ? "none" : "block";
  if (elements.yearIndex)
    elements.yearIndex.style.display = active ? "none" : "block";
  if (elements.resultsSection)
    elements.resultsSection.style.display = active ? "block" : "none";
  if (elements.azBarContainer)
    elements.azBarContainer.style.display = active ? "block" : "none";

  if (!active) {
    hideLoading();
    return;
  }

  showLoading();
  renderActiveFilters();

  if (elements.resultsTitle) {
    const typeLabel = type === "tv" ? "Séries" : "Filmes";
    const parts = [];
    if (genre) parts.push(GENRE_MAP[genre]?.name);
    if (letter)
      parts.push(letter === "#" ? "Números" : "Letra " + letter.toUpperCase());
    if (year) parts.push(year);
    elements.resultsTitle.textContent = parts.length
      ? typeLabel + ": " + parts.join(" • ")
      : typeLabel;
  }

  try {
    let data;
    let items = [];

    if (letter) {
      const res = await fetch(
        API_BASE +
          "/by-letter/" +
          type +
          "/" +
          encodeURIComponent(letter) +
          "?page=" +
          state.currentPage
      );
      if (!res.ok) throw new Error("Erro ao buscar títulos por letra");
      data = await res.json();
      items = data.results || [];
      state.totalPages = data.total_pages || 1;
    } else {
      const sortBy = state.currentFilters.sort || "popularity.desc";
      const params = new URLSearchParams({
        page: state.currentPage,
        sort_by: sortBy
      });
      if (genre) params.append("with_genres", genre);
      if (year) {
        if (type === "movie") params.append("primary_release_year", year);
        else params.append("first_air_date_year", year);
      }

      const res = await fetch(
        API_BASE + "/discover/" + type + "?" + params.toString()
      );
      if (!res.ok) throw new Error("Erro ao buscar títulos");
      data = await res.json();
      items = data.results || [];
      state.totalPages = data.total_pages || 1;
    }

    renderCarousel(elements.resultsCarousel, items, type);
    renderPagination();
    hideLoading();
  } catch (e) {
    console.error("Erro ao aplicar filtros:", e);
    showError("Erro ao carregar resultados: " + e.message);
  }
}

// Navigation dropdowns
function setupDropdowns() {
  document.querySelectorAll(".has-dropdown").forEach((item) => {
    const menu = item.querySelector(".dropdown-menu");
    if (!menu) return;

    item.addEventListener("mouseenter", () => (menu.style.display = "block"));
    item.addEventListener("mouseleave", () => (menu.style.display = "none"));
  });
}

// Search with fuzzy matching
function setupSearch() {
  if (!elements.searchForm) return;

  const input = elements.searchForm.querySelector("#search");
  if (!input) return;

  let debounceTimer;
  elements.searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const query = input.value.trim();
    if (query.length >= 2) {
      window.location.href =
        "/browse.html?type=" +
        state.currentType +
        "&q=" +
        encodeURIComponent(query);
    }
  });

  input.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    const query = input.value.trim();
    if (query.length >= 2) {
      debounceTimer = setTimeout(() => showSearchSuggestions(query, input), 300);
    } else {
      hideSearchDropdown();
    }
  });

  input.addEventListener("focus", () => {
    const query = input.value.trim();
    if (query.length >= 2) {
      showSearchSuggestions(query, input);
    }
  });

  document.addEventListener("click", (e) => {
    if (!elements.searchForm.contains(e.target)) {
      hideSearchDropdown();
    }
  });
}

function hideSearchDropdown() {
  const existing = document.getElementById("searchSuggestions");
  if (existing) existing.remove();
}

async function showSearchSuggestions(query, input) {
  hideSearchDropdown();

  const cacheKey = normalizeString(query);
  if (state.searchCache.has(cacheKey)) {
    renderSearchDropdown(state.searchCache.get(cacheKey), query);
    return;
  }

  const dropdown = document.createElement("div");
  dropdown.id = "searchSuggestions";
  dropdown.className = "search-suggestions-dropdown";
  dropdown.innerHTML = '<div class="search-loading">Buscando...</div>';
  document.body.appendChild(dropdown);

  const rect = input.getBoundingClientRect();
  dropdown.style.top = rect.bottom + window.scrollY + "px";
  dropdown.style.left = rect.left + "px";
  dropdown.style.width = rect.width + "px";

  try {
    const res = await fetch(
      API_BASE + "/search/multi?q=" + encodeURIComponent(query)
    );
    const data = await res.json();

    const filtered = (data.results || [])
      .filter((item) => item.media_type === "movie" || item.media_type === "tv")
      .slice(0, 8);

    state.searchCache.set(cacheKey, filtered);
    renderSearchDropdown(filtered, query);
  } catch (e) {
    console.error("Erro na busca:", e);
    dropdown.innerHTML = '<div class="search-error">Erro ao buscar</div>';
  }
}

function renderSearchDropdown(results, query) {
  const dropdown = document.getElementById("searchSuggestions");
  if (!dropdown) return;

  if (!results || results.length === 0) {
    dropdown.innerHTML = `
      <div class="search-empty">
        <p>Nenhum resultado para "${query}"</p>
        <small>Tente buscar por "ação", "comédia", "2024", etc.</small>
      </div>
    `;
    return;
  }

  dropdown.innerHTML = results
    .map((item) => {
      const title = item.media_type === "tv" ? item.name : item.title;
      const year =
        item.media_type === "tv" && item.first_air_date
          ? getYear(item.first_air_date)
          : item.release_date
          ? getYear(item.release_date)
          : "";
      const poster = item.poster_path
        ? "https://image.tmdb.org/t/p/w154" + item.poster_path
        : "";
      const typeLabel = item.media_type === "tv" ? "Série" : "Filme";
      const link =
        item.media_type === "tv"
          ? "/serie.html?id=" + item.id + "&type=tv"
          : "/filme.html?id=" + item.id + "&type=movie";

      return (
        '<a href="' +
        link +
        '" class="search-result-item" data-type="' +
        item.media_type +
        '">' +
        (poster
          ? '<img src="' + poster + '" alt="' + title + '" loading="lazy">'
          : '<div class="search-result-placeholder"></div>') +
        '<div class="search-result-info">' +
        '<span class="search-result-title">' +
        highlightMatch(title, query) +
        "</span>" +
        '<span class="search-result-meta">' +
        typeLabel +
        (year ? " • " + year : "") +
        "</span>" +
        "</div></a>"
      );
    })
    .join("");
}

// Init
async function initBrowse() {
  elements = {
    pageTitle: document.getElementById("pageTitle"),
    pageSubtitle: document.getElementById("pageSubtitle"),
    genreIndex: document.getElementById("genreIndex"),
    genreGrid: document.getElementById("genreGrid"),
    yearIndex: document.getElementById("yearIndex"),
    yearGrid: document.getElementById("yearGrid"),
    resultsSection: document.getElementById("resultsSection"),
    resultsTitle: document.getElementById("resultsTitle"),
    resultsCarousel: document.getElementById("resultsCarousel"),
    pagination: document.getElementById("pagination"),
    activeFilters: document.getElementById("activeFilters"),
    azBar: document.getElementById("azBar"),
    azBarContainer: document.getElementById("azBarContainer"),
    loadingState: document.getElementById("loadingState"),
    errorState: document.getElementById("errorState"),
    searchForm: document.getElementById("searchForm")
  };

  const params = new URLSearchParams(location.search);
  const tipoParam = (
    params.get("tipo") ||
    params.get("type") ||
    "movie"
  ).toLowerCase();
  state.currentType =
    tipoParam === "series" || tipoParam === "tv" ? "tv" : "movie";

  const tipoMap = {
    lancamentos: { sort: "release_date.desc" },
    recentes: { sort: "release_date.desc" },
    populares: { sort: "popularity.desc" },
    novos: { sort: "first_air_date.desc" }
  };

  if (tipoMap[tipoParam]) {
    state.currentFilters.sort = tipoMap[tipoParam].sort;
  }

  const generoParam = params.get("genero") || params.get("genre");
  const letraParam = params.get("letra") || params.get("letter");
  const anoParam = params.get("ano") || params.get("year");
  const pageParam = params.get("page");

  if (generoParam) state.currentFilters.genre = parseInt(generoParam, 10);
  if (letraParam) state.currentFilters.letter = letraParam;
  if (anoParam) state.currentFilters.year = parseInt(anoParam, 10);
  if (pageParam) state.currentPage = parseInt(pageParam, 10);

  document.querySelectorAll(".nav-link").forEach((link) => {
    const href = link.getAttribute("href");
    if (href && location.pathname.startsWith(href.replace(".html", ""))) {
      link.classList.add("active");
    }
  });

  setupDropdowns();
  setupAZBar();
  setupSearch();

  document.querySelectorAll(".carousel-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const scrollAmount = btn.classList.contains("prev") ? -630 : 630;
      target.scrollBy({ left: scrollAmount, behavior: "smooth" });
    });
  });

  try {
    await Promise.all([loadGenresIndex(), loadAvailableYears()]);
  } catch (e) {
    console.error("Erro ao carregar índices iniciais:", e);
  }

  applyFilters();
}

document.addEventListener("DOMContentLoaded", initBrowse);