// ========================================
// FILMEBOM - Player de Vídeo (Refatorado - Premium)
// ========================================

const API_BASE = "/api";
const EMBED_BASE = "https://embedyplayer.xyz/embed";

const PROVIDERS = {
  embedy: {
    name: "Embedy",
    base: EMBED_BASE,
    buildUrl: (mediaId, type, season, episode) => {
      const cleanId = String(mediaId || "").trim();
      if (!cleanId) return null;
      if (type === "tv" && season && episode) {
        return `${EMBED_BASE}/${cleanId}/${season}/${episode}`;
      }
      return `${EMBED_BASE}/${cleanId}`;
    }
  },
  vidhide: {
    name: "VidHide",
    base: "https://vidhide.io/embed",
    buildUrl: (mediaId) => {
      const cleanId = String(mediaId || "").trim();
      return cleanId ? `https://vidhide.io/embed/${cleanId}` : null;
    }
  },
  doodstream: {
    name: "DoodStream",
    base: "https://doodstream.com/embed",
    buildUrl: (mediaId) => {
      const cleanId = String(mediaId || "").trim();
      return cleanId ? `https://doodstream.com/embed/${cleanId}` : null;
    }
  }
};

const playerState = {
  currentSource: null,
  currentProvider: "embedy",
  retryCount: 0,
  maxRetries: 3,
  isFullscreen: false,
  currentMediaId: null,
  currentEmbedUrl: null,
  episodeInfo: { type: "movie", season: null, episode: null }
};

let elements = {};

function initElements() {
  elements = {
    container: document.getElementById("playerContainer"),
    loading: document.getElementById("playerLoading"),
    error: document.getElementById("playerError"),
    errorMessage: document.getElementById("errorMessage"),
    retryBtn: document.getElementById("btnRetry"),
    posterImg: document.getElementById("posterImg"),
    posterPlaceholder: document.getElementById("posterPlaceholder"),
    posterSection: document.querySelector(".poster-section"),
    title: document.getElementById("movieTitle"),
    metaTags: document.getElementById("metaTags"),
    genres: document.getElementById("genres"),
    overview: document.getElementById("overviewText"),
    recommendations: document.getElementById("recommendations")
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

function showToast(message, duration = 4000) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.style.cssText =
      "position:fixed;bottom:20px;right:20px;background:rgba(0,0,0,0.9);color:#fff;" +
      "padding:12px 20px;border-radius:8px;font-size:14px;z-index:9999;max-width:350px;" +
      "box-shadow:0 4px 20px rgba(0,0,0,0.5);";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.display = "block";
  clearTimeout(toast.hideTimer);
  toast.hideTimer = setTimeout(() => {
    toast.style.display = "none";
  }, duration);
}

function formatDuration(minutes) {
  if (!minutes) return "Duração não disponível";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}min` : `${m}min`;
}

function formatDate(dateStr) {
  if (!dateStr) return "Data não disponível";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "Data não disponível";
  return date.toLocaleDateString("pt-BR", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });
}

function resolveMovieEmbedId(data, fallbackId, rawEmbedId) {
  if (rawEmbedId && /^tt\d+$/i.test(String(rawEmbedId).trim())) {
    return String(rawEmbedId).trim();
  }
  if (data && data.id) {
    return String(data.id);
  }
  if (rawEmbedId && /^\d+$/.test(String(rawEmbedId).trim())) {
    return String(rawEmbedId).trim();
  }
  return fallbackId ? String(fallbackId).trim() : null;
}

function buildEmbedUrl(mediaId, type = "movie", season = null, episode = null) {
  const provider = PROVIDERS[playerState.currentProvider] || PROVIDERS.embedy;
  return provider.buildUrl(mediaId, type, season, episode);
}

function switchProvider(providerKey) {
  if (!PROVIDERS[providerKey] || !playerState.currentMediaId) return;

  playerState.currentProvider = providerKey;
  const provider = PROVIDERS[providerKey];

  document.querySelectorAll(".provider-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.provider === providerKey);
  });

  const newUrl = buildEmbedUrl(
    playerState.currentMediaId,
    playerState.episodeInfo.type,
    playerState.episodeInfo.season,
    playerState.episodeInfo.episode
  );

  if (newUrl) {
    showToast(`Mudando para ${provider.name}...`, 2500);
    setupIframePlayer(newUrl);
  }
}

function renderMovieInfo(data) {
  const title = data.title || data.name || "Título não disponível";
  const poster = data.poster_path;
  const releaseDate = data.release_date || data.first_air_date;
  const runtime = data.runtime || data.episode_run_time?.[0];
  const voteAvg = data.vote_average;
  const genres = data.genres || [];
  const overview = data.overview || "Sinopse não disponível.";

  if (elements.title) elements.title.textContent = title;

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
    };

    elements.posterImg.src = `https://image.tmdb.org/t/p/w500${poster}`;
    elements.posterImg.alt = title;
  } else if (posterSection) {
    posterSection.style.display = "none";
  }

  let metaHtml = "";
  if (releaseDate) {
    metaHtml += `<span class="meta-tag"><span>Lançamento:</span> ${formatDate(releaseDate)}</span>`;
  }
  if (runtime) {
    metaHtml += `<span class="meta-tag"><span>Duração:</span> ${formatDuration(runtime)}</span>`;
  }
  if (voteAvg) {
    metaHtml += `<span class="meta-tag"><span>Avaliação:</span> ${Number(voteAvg).toFixed(1)}/10</span>`;
  }
  if (data.status) {
    metaHtml += `<span class="meta-tag"><span>Status:</span> ${data.status}</span>`;
  }
  if (elements.metaTags) elements.metaTags.innerHTML = metaHtml;

  if (elements.genres) {
    elements.genres.innerHTML =
      genres.length > 0
        ? genres.map((g) => `<span class="genre-tag">${g.name}</span>`).join("")
        : '<span class="genre-tag">Gênero não informado</span>';
  }

  if (elements.overview) {
    const safeOverview = String(overview).replace(/"/g, "&quot;");
    elements.overview.innerHTML = `
      <div class="overview-content" data-full="${safeOverview}">
        <p class="overview-text truncated">${overview}</p>
        <button type="button" class="btn-readmore" aria-expanded="false">Ler mais</button>
      </div>
    `;
    const overviewBox = elements.overview.querySelector(".overview-content");
    if (overviewBox) setupReadMore(overviewBox);
  }

  return data.id;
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
    const isExpanded = textEl.classList.toggle("truncated");
    if (isExpanded) {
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

function renderRecommendations(items) {
  if (!elements.recommendations || !Array.isArray(items) || items.length === 0) return;

  elements.recommendations.innerHTML = items
    .slice(0, 10)
    .map((item) => {
      const title = item.title || item.name || "Sem título";
      const id = item.id;
      const poster = item.poster_path
        ? `https://image.tmdb.org/t/p/w300${item.poster_path}`
        : "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwIiBoZWlnaHQ9IjI0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMWEyYTJhIi8+PC9zdmc+";
      const year = item.release_date ? new Date(item.release_date).getFullYear() : "";
      const rating = item.vote_average ? Number(item.vote_average).toFixed(1) : "";
      const link = `/filme.html?id=${id}&type=movie`;
      const safeTitle = String(title).replace(/"/g, "&quot;");

      return (
        `<article class="rec-card" onclick="location.href='${link}'">` +
        `<img src="${poster}" alt="${safeTitle}" loading="lazy">` +
        `<div class="rec-title">${safeTitle}</div>` +
        (year ? `<div class="rec-year">${year}</div>` : "") +
        (rating ? `<div class="rec-rating">⭐ ${rating}</div>` : "") +
        `</article>`
      );
    })
    .join("");
}

function renderPlayer(url) {
  if (!url) {
    handleProviderError("URL do player inválida.");
    return;
  }
  playerState.currentEmbedUrl = url;
  setupIframePlayer(url);
}

function setupIframePlayer(embedUrl) {
  if (!elements.container) return;

  elements.container.innerHTML = "";

  const loadingDiv = document.createElement("div");
  loadingDiv.className = "player-loading";
  loadingDiv.innerHTML = '<div class="spinner"></div><span>Carregando player...</span>';

  const errorDiv = document.createElement("div");
  errorDiv.className = "player-error hidden";
  errorDiv.innerHTML =
    '<h3>Vídeo não disponível</h3>' +
    '<p class="player-error-msg">Não foi possível carregar o conteúdo solicitado.</p>' +
    '<button type="button" class="btn-retry player-retry-btn">Tentar novamente</button>';

  elements.container.appendChild(loadingDiv);
  elements.container.appendChild(errorDiv);

  elements.loading = loadingDiv;
  elements.error = errorDiv;
  elements.errorMessage = errorDiv.querySelector(".player-error-msg");
  elements.retryBtn = errorDiv.querySelector(".player-retry-btn");

  if (elements.retryBtn) {
    elements.retryBtn.addEventListener("click", () => {
      if (playerState.retryCount < playerState.maxRetries) {
        playerState.retryCount++;
        setupIframePlayer(embedUrl);
      } else {
        showError("Número máximo de tentativas atingido.");
      }
    });
  }

  const iframe = document.createElement("iframe");
  iframe.src = embedUrl;
  iframe.width = "100%";
  iframe.height = "500";
  iframe.frameBorder = "0";
  iframe.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  iframe.allowFullscreen = true;
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "none";
  iframe.title = "Video Player";
  iframe.className = "player-iframe";

  let settled = false;
  const loadTimeout = setTimeout(() => {
    if (settled) return;
    settled = true;
    hideLoading();
    playerState.currentSource = "iframe";
  }, 4000);

  iframe.onload = () => {
    if (settled) return;
    settled = true;
    clearTimeout(loadTimeout);
    hideLoading();
    playerState.currentSource = "iframe";
  };

  iframe.onerror = () => {
    if (settled) return;
    settled = true;
    clearTimeout(loadTimeout);
    handleProviderError("Erro ao carregar o player de incorporação.");
  };

  elements.container.appendChild(iframe);
}

function tryNextProvider() {
  const keys = Object.keys(PROVIDERS);
  const currentIndex = keys.indexOf(playerState.currentProvider);
  const nextKey = keys[(currentIndex + 1) % keys.length];
  switchProvider(nextKey);
}

function handleProviderError(message) {
  playerState.currentSource = null;
  showError(message);

  if (elements.error && !elements.error.querySelector(".btn-next-provider")) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-retry btn-next-provider";
    btn.textContent = "Tentar outro provedor";
    btn.style.marginTop = "0.5rem";
    btn.addEventListener("click", tryNextProvider);
    elements.error.appendChild(btn);
  }
}

function setupVideoPlayer(videoUrl) {
  if (!elements.container) return;
  const video = document.createElement("video");
  video.src = videoUrl;
  video.controls = true;
  video.playsInline = true;
  video.style.width = "100%";
  video.style.height = "100%";
  if (elements.posterImg && elements.posterImg.src) {
    video.poster = elements.posterImg.src;
  }

  video.oncanplay = () => {
    hideLoading();
    playerState.currentSource = "video";
  };

  video.onerror = () => {
    handleProviderError("Erro ao reproduzir o vídeo direto.");
  };

  elements.container.appendChild(video);
}

function toggleFullscreen() {
  const container = elements.container;
  if (!container) return;
  if (!document.fullscreenElement && container.requestFullscreen) {
    container.requestFullscreen().catch(() => {
      showToast("Não foi possível entrar em tela cheia", 3000);
    });
  } else if (document.exitFullscreen) {
    document.exitFullscreen();
  }
}

function handleFullscreenChange() {
  playerState.isFullscreen = Boolean(document.fullscreenElement);
}

async function initPlayer() {
  initElements();

  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const embedId = params.get("embedId");
  const videoUrl = params.get("video");
  const type = params.get("type") || "movie";
  const season = params.get("season") ? parseInt(params.get("season"), 10) : null;
  const episode = params.get("episode") ? parseInt(params.get("episode"), 10) : null;

  playerState.episodeInfo = { type, season, episode };

  if (!id && !embedId && !videoUrl) {
    showError("ID do filme não informado.");
    return;
  }

  showLoading();

  let movieData = null;
  if (id) {
    try {
      const res = await fetch(`${API_BASE}/movie/${id}?append_to_response=external_ids`);
      if (res.ok) {
        movieData = await res.json();
        renderMovieInfo(movieData);
      }

      const recRes = await fetch(`${API_BASE}/movie/${id}/recommendations`);
      if (recRes.ok) {
        const recData = await recRes.json();
        renderRecommendations(recData.results);
      }
    } catch (e) {
      console.warn("Falha ao buscar detalhes do filme:", e);
    }
  }

  const mediaId = resolveMovieEmbedId(movieData, id, embedId);
  playerState.currentMediaId = mediaId;

  if (videoUrl) {
    setupVideoPlayer(videoUrl);
  } else if (mediaId) {
    const embedUrl = buildEmbedUrl(mediaId, type, season, episode);
    renderPlayer(embedUrl);
  } else {
    handleProviderError("Não foi possível gerar a URL do player.");
  }

  document.addEventListener("fullscreenchange", handleFullscreenChange);
  const fsBtn = document.getElementById("fullscreenBtn");
  if (fsBtn) {
    fsBtn.addEventListener("click", toggleFullscreen);
  }
}

document.addEventListener("DOMContentLoaded", initPlayer);
