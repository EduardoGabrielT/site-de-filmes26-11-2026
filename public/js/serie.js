// ========================================
// FILMEBOM - Página de Série (Refatorado - Premium)
// ========================================

const API_BASE = "/api";
const DEFAULT_SERIES_ID = 84773;

const PROVIDERS = {
  embedy: {
    name: "Embedy",
    base: "https://embedyplayer.xyz/embed",
    buildUrl: (tmdbId, type, season, episode) => {
      if (type === "tv" && season && episode) {
        return `https://embedyplayer.xyz/embed/${tmdbId}/${season}/${episode}`;
      }
      return `https://embedyplayer.xyz/embed/${tmdbId}`;
    }
  },
  vidhide: {
    name: "VidHide",
    base: "https://vidhide.io/embed",
    buildUrl: (id) => `https://vidhide.io/embed/${id}`
  },
  doodstream: {
    name: "DoodStream",
    base: "https://doodstream.com/embed",
    buildUrl: (id) => `https://doodstream.com/embed/${id}`
  }
};

const playerState = {
  currentSource: null,
  currentProvider: "embedy",
  retryCount: 0,
  maxRetries: 3,
  isFullscreen: false,
  currentSeriesId: null,
  episodeInfo: null
};

let elements = {};
let seriesData = null;
let currentSeasonNumber = 1;

function initElements() {
  elements = {
    playerTitleBar: document.getElementById("playerTitleBar"),
    container: document.getElementById("playerContainer"),
    loading: document.getElementById("playerLoading"),
    error: document.getElementById("playerError"),
    errorMessage: document.getElementById("errorMessage"),
    retryBtn: document.getElementById("btnRetry"),
    posterImg: document.getElementById("posterImg"),
    posterPlaceholder: document.getElementById("posterPlaceholder"),
    posterSection: document.querySelector(".poster-section"),
    title: document.getElementById("seriesTitle"),
    metaTags: document.getElementById("metaTags"),
    genres: document.getElementById("genres"),
    overview: document.getElementById("overviewText"),
    seasonTabs: document.getElementById("seasonTabs"),
    currentSeasonTitle: document.getElementById("currentSeasonTitle"),
    episodesList: document.getElementById("episodesList")
  };
}

function showLoading() {
  if (elements.loading) elements.loading.classList.remove("hidden");
  if (elements.error) elements.error.classList.add("hidden");
}

function hideLoading() {
  if (elements.loading) elements.loading.classList.add("hidden");
}

function showError(message) {
  hideLoading();
  if (elements.errorMessage) elements.errorMessage.textContent = message;
  if (elements.error) elements.error.classList.remove("hidden");
}

function showToast(message, duration = 5000) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.style.cssText =
      "position:fixed;" +
      "bottom:20px;" +
      "right:20px;" +
      "background:rgba(0,0,0,0.9);" +
      "color:#fff;" +
      "padding:12px 20px;" +
      "border-radius:8px;" +
      "font-size:14px;" +
      "z-index:9999;" +
      "max-width:350px;" +
      "box-shadow:0 4px 20px rgba(0,0,0,0.5);" +
      "animation:slideIn 0.3s ease;";
    document.body.appendChild(toast);

    if (!document.getElementById("toast-style")) {
      const style = document.createElement("style");
      style.id = "toast-style";
      style.textContent =
        "@keyframes slideIn { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }";
      document.head.appendChild(style);
    }
  }
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(toast.hideTimer);
  toast.hideTimer = setTimeout(() => {
    toast.style.display = "none";
  }, duration);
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

function formatDuration(minutes) {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}min` : `${m}min`;
}

function buildEmbedUrl(seriesId, type, season, episode) {
  const provider = PROVIDERS[playerState.currentProvider];
  if (!provider || !seriesId) return null;
  return provider.buildUrl(seriesId, type, season, episode);
}

function renderSeriesInfo(data) {
  seriesData = data;
  playerState.currentSeriesId = data.id;

  const title = data.name || "Título não disponível";
  const poster = data.poster_path;
  const firstAirDate = data.first_air_date;
  const lastAirDate = data.last_air_date;
  const voteAvg = data.vote_average;
  const numberOfSeasons = data.number_of_seasons || 0;
  const numberOfEpisodes = data.number_of_episodes || 0;
  const genres = data.genres || [];
  const overview = data.overview || "Sinopse não disponível.";

  if (elements.title) elements.title.textContent = title;
  if (elements.playerTitleBar) elements.playerTitleBar.textContent = title;

  const posterSection = elements.posterSection || document.querySelector(".poster-section");

  if (poster && elements.posterImg) {
    elements.posterImg.onload = () => {
      elements.posterImg.classList.remove("hidden");
      if (elements.posterPlaceholder) elements.posterPlaceholder.classList.add("hidden");
      if (posterSection) posterSection.style.display = "";
    };

    elements.posterImg.onerror = () => {
      elements.posterImg.classList.add("hidden");
      if (elements.posterPlaceholder) elements.posterPlaceholder.classList.add("hidden");
      if (posterSection) posterSection.style.display = "none";
      const detailsGrid = document.querySelector(".details-grid, .series-info-grid");
      if (detailsGrid) detailsGrid.style.gridTemplateColumns = "1fr";
    };

    elements.posterImg.src = `https://image.tmdb.org/t/p/w500${poster}`;
    elements.posterImg.alt = title;
    elements.posterImg.classList.remove("hidden");
    if (elements.posterPlaceholder) elements.posterPlaceholder.classList.add("hidden");
    if (posterSection) posterSection.style.display = "";
  } else if (elements.posterImg) {
    elements.posterImg.classList.add("hidden");
    if (elements.posterPlaceholder) elements.posterPlaceholder.classList.add("hidden");
    if (posterSection) posterSection.style.display = "none";
    const detailsGrid = document.querySelector(".details-grid, .series-info-grid");
    if (detailsGrid) detailsGrid.style.gridTemplateColumns = "1fr";
  }

  let metaHtml = "";
  if (firstAirDate) {
    metaHtml += `<span class="meta-tag"><span>Estreia:</span> ${formatDate(firstAirDate)}</span>`;
  }
  if (lastAirDate && lastAirDate !== firstAirDate) {
    metaHtml += `<span class="meta-tag"><span>Final:</span> ${formatDate(lastAirDate)}</span>`;
  }
  metaHtml += `<span class="meta-tag"><span>Temporadas:</span> ${numberOfSeasons}</span>`;
  metaHtml += `<span class="meta-tag"><span>Episódios:</span> ${numberOfEpisodes}</span>`;
  if (voteAvg) {
    metaHtml += `<span class="meta-tag"><span>Avaliação:</span> ${voteAvg.toFixed(1)}/10</span>`;
  }
  if (data.status) {
    metaHtml += `<span class="meta-tag"><span>Status:</span> ${data.status}</span>`;
  }
  if (elements.metaTags) elements.metaTags.innerHTML = metaHtml;

  if (elements.genres) {
    if (genres.length > 0) {
      elements.genres.innerHTML = genres
        .map((g) => `<span class="genre-tag">${g.name}</span>`)
        .join("");
    } else {
      elements.genres.innerHTML = '<span class="genre-tag">Gênero não informado</span>';
    }
  }

  if (elements.overview) {
    elements.overview.innerHTML = `
      <div class="overview-content">
        <p class="overview-text truncated"></p>
        <button class="btn-readmore" aria-expanded="false">Ler mais</button>
      </div>
    `;
    const overviewContent = elements.overview.querySelector(".overview-content");
    overviewContent.dataset.full = overview;
    overviewContent.querySelector(".overview-text").textContent = overview;
    setupReadMore(overviewContent);
  }

  renderSeasonTabs(data);
}

function setupReadMore(container) {
  const textEl = container.querySelector(".overview-text");
  const btn = container.querySelector(".btn-readmore");
  const fullText = container.dataset.full;

  if (!textEl || !btn || !fullText) return;

  const lineHeight = parseInt(getComputedStyle(textEl).lineHeight, 10) || 24;
  const maxHeight = lineHeight * 5;

  textEl.style.webkitLineClamp = "unset";
  textEl.style.maxHeight = "none";
  const scrollHeight = textEl.scrollHeight;

  if (scrollHeight <= maxHeight) {
    btn.style.display = "none";
    textEl.style.webkitLineClamp = "5";
    textEl.style.maxHeight = `${maxHeight}px`;
    return;
  }

  textEl.style.webkitLineClamp = "5";
  textEl.style.maxHeight = `${maxHeight}px`;
  textEl.classList.add("truncated");

  btn.addEventListener("click", () => {
    const isTruncated = textEl.classList.toggle("truncated");
    if (isTruncated) {
      textEl.style.webkitLineClamp = "5";
      textEl.style.maxHeight = `${maxHeight}px`;
      btn.textContent = "Ler mais";
      btn.setAttribute("aria-expanded", "false");
    } else {
      textEl.style.webkitLineClamp = "unset";
      textEl.style.maxHeight = "none";
      btn.textContent = "Ler menos";
      btn.setAttribute("aria-expanded", "true");
    }
  });
}

function renderSeasonTabs(data) {
  const seasons = data.seasons || [];
  if (!seasons.length) {
    if (elements.seasonTabs) {
      elements.seasonTabs.innerHTML = '<p class="loading">Nenhuma temporada disponível</p>';
    }
    return;
  }

  const validSeasons = seasons
    .filter((s) => s.season_number > 0)
    .sort((a, b) => a.season_number - b.season_number);

  if (elements.seasonTabs) {
    elements.seasonTabs.innerHTML = validSeasons
      .map(
        (season) =>
          `<button class="season-tab${season.season_number === 1 ? " active" : ""}" data-season="${season.season_number}" aria-label="Temporada ${season.season_number}">` +
          `<span class="season-number">Temporada ${season.season_number}</span>` +
          (season.episode_count
            ? `<span class="season-ep-count">${season.episode_count} eps</span>`
            : "") +
          `</button>`
      )
      .join("");
  }

  document.querySelectorAll(".season-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const seasonNum = parseInt(tab.dataset.season, 10);
      switchSeason(seasonNum);
    });
  });

  if (validSeasons.length > 0) {
    loadSeasonEpisodes(validSeasons[0].season_number);
  }
}

async function loadSeasonEpisodes(seasonNumber) {
  if (!seriesData) return;

  const seriesId = seriesData.id;
  currentSeasonNumber = seasonNumber;

  document.querySelectorAll(".season-tab").forEach((tab) => {
    tab.classList.toggle("active", parseInt(tab.dataset.season, 10) === seasonNumber);
  });

  if (elements.currentSeasonTitle) {
    elements.currentSeasonTitle.textContent = `Temporada ${seasonNumber} - Episódios`;
  }
  if (elements.episodesList) {
    elements.episodesList.innerHTML = '<p class="loading">Carregando episódios...</p>';
  }

  try {
    const res = await fetch(`${API_BASE}/tv/${seriesId}/season/${seasonNumber}`);
    if (!res.ok) throw new Error("Temporada não encontrada");
    const data = await res.json();
    renderEpisodesAccordion(data.episodes || [], seasonNumber);
  } catch (e) {
    console.error("Erro ao carregar temporada:", e);
    if (elements.episodesList) {
      elements.episodesList.innerHTML = '<p class="error-message">Erro ao carregar episódios.</p>';
    }
  }
}

function renderEpisodesAccordion(episodes, seasonNumber) {
  if (!episodes || episodes.length === 0) {
    if (elements.episodesList) {
      elements.episodesList.innerHTML = '<p class="loading">Nenhum episódio nesta temporada</p>';
    }
    return;
  }

  elements.episodesList.innerHTML = episodes
    .map((ep) => {
      const epNum = ep.episode_number;
      const epTitle = ep.name || `Episódio ${epNum}`;
      const epOverview = ep.overview || "Sinopse não disponível.";
      const airDate = ep.air_date ? formatDate(ep.air_date) : "";
      const runtime = ep.runtime ? formatDuration(ep.runtime) : "";
      const still = ep.still_path ? `https://image.tmdb.org/t/p/w300${ep.still_path}` : "";
      const voteAvg = ep.vote_average ? ep.vote_average.toFixed(1) : "";
      const safeTitle = epTitle.replace(/"/g, "&quot;");

      return `
        <article class="episode-accordion" data-episode="${epNum}">
          <button class="episode-accordion-header" aria-expanded="false" aria-controls="ep-content-${seasonNumber}-${epNum}">
            <div class="episode-header-main">
              <span class="episode-number">EP ${String(epNum).padStart(2, "0")}</span>
              <h4 class="episode-title">${epTitle}</h4>
              <div class="episode-meta">
                ${airDate ? `<span class="episode-date">${airDate}</span>` : ""}
                ${runtime ? `<span class="episode-runtime">${runtime}</span>` : ""}
                ${voteAvg ? `<span class="episode-rating">⭐ ${voteAvg}</span>` : ""}
              </div>
            </div>
            <span class="episode-chevron" aria-hidden="true">▼</span>
          </button>
          <div class="episode-accordion-content hidden" id="ep-content-${seasonNumber}-${epNum}" role="region">
            <div class="episode-details">
              ${still ? `<img class="episode-thumb" src="${still}" alt="${safeTitle}" loading="lazy">` : ""}
              <div class="episode-info">
                <p class="episode-overview">${epOverview}</p>
                <div class="episode-actions">
                  <button class="btn-play-episode btn-primary" data-ep-num="${epNum}" data-ep-title="${safeTitle}">
                    ▶ Assistir Episódio ${epNum}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  setupEpisodeAccordions();
  setupEpisodePlayButtons();

  const firstEp = episodes[0];
  if (firstEp) {
    playEpisode(firstEp.episode_number, firstEp.name || `Episódio ${firstEp.episode_number}`);
  }
}

function setupEpisodeAccordions() {
  document.querySelectorAll(".episode-accordion-header").forEach((header) => {
    header.addEventListener("click", () => {
      const accordion = header.closest(".episode-accordion");
      const content = accordion.querySelector(".episode-accordion-content");
      const chevron = header.querySelector(".episode-chevron");
      const isExpanded = header.getAttribute("aria-expanded") === "true";

      header.setAttribute("aria-expanded", String(!isExpanded));
      content.classList.toggle("hidden");
      if (chevron) {
        chevron.style.transform = isExpanded ? "rotate(0deg)" : "rotate(180deg)";
      }
    });

    header.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        header.click();
      }
    });
  });
}

function setupEpisodePlayButtons() {
  document.querySelectorAll(".btn-play-episode").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const epNum = parseInt(btn.dataset.epNum, 10);
      const epTitle = btn.dataset.epTitle;
      playEpisode(epNum, epTitle);
      elements.container?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
}

function playEpisode(episodeNumber, episodeTitle) {
  if (!seriesData) return;

  const epNum = parseInt(episodeNumber, 10);
  const label = `${seriesData.name} - T${currentSeasonNumber}E${epNum} - ${episodeTitle}`;
  document.title = label;
  if (elements.playerTitleBar) {
    elements.playerTitleBar.textContent = label;
  }

  showLoading();

  playerState.currentSeriesId = seriesData.id;
  playerState.episodeInfo = {
    type: "tv",
    season: currentSeasonNumber,
    episode: epNum
  };

  const embedUrl = buildEmbedUrl(seriesData.id, "tv", currentSeasonNumber, epNum);
  if (embedUrl) {
    setupIframePlayer(embedUrl);
  }
}

function setupIframePlayer(embedUrl) {
  elements.container.innerHTML = "";

  elements.loading = document.createElement("div");
  elements.loading.className = "player-loading";
  elements.loading.innerHTML =
    '<div class="spinner"></div><span>Carregando player...</span>';

  elements.error = document.createElement("div");
  elements.error.className = "player-error hidden";
  elements.error.innerHTML =
    '<h3>Episódio não disponível</h3><p id="errorMessage">Não foi possível carregar o conteúdo solicitado.</p><button class="btn-retry" id="btnRetry">Tentar novamente</button>';
  elements.errorMessage = elements.error.querySelector("#errorMessage");
  elements.retryBtn = elements.error.querySelector("#btnRetry");

  elements.container.appendChild(elements.loading);
  elements.container.appendChild(elements.error);

  elements.loading.classList.remove("hidden");
  elements.error.classList.add("hidden");

  const iframe = document.createElement("iframe");
  iframe.src = embedUrl;
  iframe.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  iframe.allowFullscreen = true;
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "none";
  iframe.title = "Video Player";
  iframe.className = "player-iframe";

  let hasLoaded = false;

  const fallbackTimer = setTimeout(() => {
    if (!hasLoaded) {
      hideLoading();
      playerState.currentSource = "iframe";
    }
  }, 4000);

  iframe.onload = () => {
    clearTimeout(fallbackTimer);
    if (hasLoaded) return;
    hasLoaded = true;
    hideLoading();
    playerState.currentSource = "iframe";
  };

  iframe.onerror = () => {
    clearTimeout(fallbackTimer);
    if (!hasLoaded) {
      handleProviderError("Erro ao carregar o player de incorporação.");
    }
  };

  elements.container.appendChild(iframe);
}

function tryNextProvider() {
  const providers = Object.keys(PROVIDERS);
  const currentIndex = providers.indexOf(playerState.currentProvider);
  const nextIndex = (currentIndex + 1) % providers.length;

  const nextProvider = providers[nextIndex];
  showToast(`Tentando ${PROVIDERS[nextProvider].name}...`, 3000);

  playerState.currentProvider = nextProvider;
  const newUrl = buildEmbedUrl(
    playerState.currentSeriesId,
    playerState.episodeInfo?.type || "tv",
    playerState.episodeInfo?.season,
    playerState.episodeInfo?.episode
  );

  if (newUrl) {
    setupIframePlayer(newUrl);
  }
}

function handleProviderError(message) {
  playerState.currentSource = null;
  showError(message);

  const errorEl = elements.error;
  if (errorEl && !errorEl.querySelector(".btn-next-provider")) {
    const btn = document.createElement("button");
    btn.className = "btn-retry btn-next-provider";
    btn.textContent = "Tentar outro provider";
    btn.style.marginTop = "0.5rem";
    btn.addEventListener("click", tryNextProvider);
    errorEl.appendChild(btn);
  }

  showToast(message, 6000);
}

function toggleFullscreen() {
  const container = elements.container;
  if (!playerState.isFullscreen) {
    if (container.requestFullscreen) {
      container.requestFullscreen().catch(() => {
        showToast("Não foi possível entrar em tela cheia", 3000);
      });
    }
  } else if (document.exitFullscreen) {
    document.exitFullscreen();
  }
}

function handleFullscreenChange() {
  playerState.isFullscreen = !!document.fullscreenElement;
  const btn = document.getElementById("fullscreenBtn");
  if (btn) {
    btn.title = playerState.isFullscreen ? "Minimizar" : "Expandir";
  }
}

function switchSeason(seasonNumber) {
  loadSeasonEpisodes(seasonNumber);
}

async function initSerie() {
  initElements();
  const params = new URLSearchParams(location.search);
  const id = params.get("id") || DEFAULT_SERIES_ID;

  showLoading();

  try {
    const res = await fetch(`${API_BASE}/tv/${id}`);
    if (!res.ok) throw new Error("Série não encontrada");
    const data = await res.json();
    renderSeriesInfo(data);
  } catch (e) {
    console.error("Erro ao carregar série:", e);
    if (elements.title) elements.title.textContent = "Erro ao carregar";
    if (elements.playerTitleBar) elements.playerTitleBar.textContent = "Erro ao carregar";
    if (elements.overview) {
      elements.overview.textContent = "Não foi possível carregar as informações da série.";
    }
    showError("Não foi possível carregar a série.");
  }

  if (elements.retryBtn) {
    elements.retryBtn.addEventListener("click", () => {
      if (playerState.retryCount < playerState.maxRetries) {
        playerState.retryCount++;
        initSerie();
      } else {
        showError("Número máximo de tentativas atingido. O conteúdo pode não estar disponível.");
      }
    });
  }

  document.addEventListener("fullscreenchange", handleFullscreenChange);

  const fsBtn = document.getElementById("fullscreenBtn");
  if (fsBtn) {
    fsBtn.addEventListener("click", toggleFullscreen);
  }
}

document.addEventListener("DOMContentLoaded", initSerie);