// ========================================
// FILMEBOM - Página de Série (Temporadas/Episódios)
// ========================================

const API_BASE = "/api";
const EMBED_BASE = "https://embedyplayer.xyz/embed";

const playerState = {
  currentSource: null,
  retryCount: 0,
  maxRetries: 2
};

const elements = {
  container: document.getElementById("playerContainer"),
  loading: document.getElementById("playerLoading"),
  error: document.getElementById("playerError"),
  errorMessage: document.getElementById("errorMessage"),
  retryBtn: document.getElementById("btnRetry"),
  posterImg: document.getElementById("posterImg"),
  posterPlaceholder: document.getElementById("posterPlaceholder"),
  title: document.getElementById("seriesTitle"),
  metaTags: document.getElementById("metaTags"),
  genres: document.getElementById("genres"),
  overview: document.getElementById("overviewText"),
  seasonTabs: document.getElementById("seasonTabs"),
  currentSeasonTitle: document.getElementById("currentSeasonTitle"),
  episodesList: document.getElementById("episodesList")
};

let seriesData = null;
let currentSeasonNumber = 1;

console.log("Serie.js loaded", elements);

function showLoading() {
  console.log("showLoading");
  elements.loading.classList.remove("hidden");
  elements.error.classList.add("hidden");
}

function hideLoading() {
  console.log("hideLoading");
  elements.loading.classList.add("hidden");
}

function showError(message) {
  console.log("showError:", message);
  hideLoading();
  elements.errorMessage.textContent = message;
  elements.error.classList.remove("hidden");
}

function formatDate(dateStr) {
  if (!dateStr) return "Data nao disponivel";
  const date = new Date(dateStr);
  return date.toLocaleDateString("pt-BR", { year: "numeric", month: "long", day: "numeric" });
}

function formatDuration(minutes) {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? h + "h " + m + "min" : m + "min";
}

function renderSeriesInfo(data) {
  console.log("renderSeriesInfo", data);
  seriesData = data;
  
  const title = data.name || "Titulo nao disponivel";
  const poster = data.poster_path;
  const firstAirDate = data.first_air_date;
  const lastAirDate = data.last_air_date;
  const voteAvg = data.vote_average;
  const numberOfSeasons = data.number_of_seasons || 0;
  const numberOfEpisodes = data.number_of_episodes || 0;
  const genres = data.genres || [];
  const overview = data.overview || "Sinopse nao disponivel.";
  
  elements.title.textContent = title;
  
  if (poster) {
    elements.posterImg.src = "https://image.tmdb.org/t/p/w500" + poster;
    elements.posterImg.alt = title;
    elements.posterImg.classList.remove("hidden");
    elements.posterPlaceholder.classList.add("hidden");
  } else {
    elements.posterImg.classList.add("hidden");
    elements.posterPlaceholder.classList.remove("hidden");
  }
  
  let metaHtml = "";
  if (firstAirDate) {
    metaHtml += '<span class="meta-tag"><span>Estréia:</span> ' + formatDate(firstAirDate) + "</span>";
  }
  if (lastAirDate && lastAirDate !== firstAirDate) {
    metaHtml += '<span class="meta-tag"><span>Final:</span> ' + formatDate(lastAirDate) + "</span>";
  }
  metaHtml += '<span class="meta-tag"><span>Temporadas:</span> ' + numberOfSeasons + "</span>";
  metaHtml += '<span class="meta-tag"><span>Episódios:</span> ' + numberOfEpisodes + "</span>";
  if (voteAvg) {
    metaHtml += '<span class="meta-tag"><span>Avaliação:</span> ' + voteAvg.toFixed(1) + "/10</span>";
  }
  elements.metaTags.innerHTML = metaHtml;
  
  if (genres.length > 0) {
    elements.genres.innerHTML = genres.map(g => '<span class="genre-tag">' + g.name + "</span>").join("");
  } else {
    elements.genres.innerHTML = '<span class="genre-tag">Genero nao informado</span>';
  }
  
  elements.overview.textContent = overview;
  
  // Criar tabs de temporadas
  renderSeasonTabs(data);
}

function renderSeasonTabs(data) {
  const seasons = data.seasons || [];
  if (!seasons.length) {
    elements.seasonTabs.innerHTML = '<p class="loading">Nenhuma temporada disponivel</p>';
    return;
  }
  
  // Ordenar por season_number (ignorar season 0 = especiais)
  const validSeasons = seasons.filter(s => s.season_number > 0).sort((a, b) => a.season_number - b.season_number);
  
  elements.seasonTabs.innerHTML = validSeasons.map(season => 
    '<button class="season-tab' + (season.season_number === 1 ? " active" : "") + '" data-season="' + season.season_number + '">Temporada ' + season.season_number + '</button>'
  ).join("");
  
  // Event listeners para tabs
  document.querySelectorAll(".season-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      const seasonNum = parseInt(tab.dataset.season, 10);
      switchSeason(seasonNum);
    });
  });
  
  // Carregar primeira temporada por padrão
  if (validSeasons.length > 0) {
    loadSeasonEpisodes(validSeasons[0].season_number);
  }
}

async function loadSeasonEpisodes(seasonNumber) {
  if (!seriesData) return;
  
  const seriesId = seriesData.id;
  currentSeasonNumber = seasonNumber;
  
  // Atualizar UI de tabs
  document.querySelectorAll(".season-tab").forEach(tab => {
    tab.classList.toggle("active", parseInt(tab.dataset.season, 10) === seasonNumber);
  });
  
  elements.currentSeasonTitle.textContent = "Temporada " + seasonNumber + " - Episodios";
  elements.episodesList.innerHTML = '<p class="loading">Carregando episodios...</p>';
  
  try {
    const res = await fetch(API_BASE + "/tv/" + seriesId + "/season/" + seasonNumber);
    if (!res.ok) throw new Error("Temporada nao encontrada");
    const data = await res.json();
    renderEpisodes(data.episodes || []);
  } catch (e) {
    console.error("Erro ao carregar temporada:", e);
    elements.episodesList.innerHTML = '<p class="error-message">Erro ao carregar episodios.</p>';
  }
}

function renderEpisodes(episodes) {
  if (!episodes || episodes.length === 0) {
    elements.episodesList.innerHTML = '<p class="loading">Nenhum episodio nesta temporada</p>';
    return;
  }
  
  elements.episodesList.innerHTML = episodes.map(ep => {
    const epNum = ep.episode_number;
    const epTitle = ep.name || "Episodio " + epNum;
    const epOverview = ep.overview || "Sinopse nao disponivel.";
    const airDate = ep.air_date ? formatDate(ep.air_date) : "";
    const runtime = ep.runtime ? formatDuration(ep.runtime) : "";
    const still = ep.still_path ? "https://image.tmdb.org/t/p/w300" + ep.still_path : "";
    
    // Embedyplayer para séries: id/temporada/episodio
    const embedUrl = EMBED_BASE + "/" + seriesData.id + "/" + currentSeasonNumber + "/" + epNum;
    
    return '<article class="episode-card" onclick="playEpisode(' + epNum + ', \'' + embedUrl + '\', \'' + epTitle.replace(/'/g, "\\'") + '\')">' +
      (still ? '<img class="episode-thumb" src="' + still + '" alt="' + epTitle + '" loading="lazy">' : "") +
      '<div class="episode-info">' +
      '<h4 class="episode-title">Episodio ' + epNum + ': ' + epTitle + '</h4>' +
      (airDate ? '<span class="episode-date">' + airDate + '</span>' : "") +
      (runtime ? '<span class="episode-runtime">' + runtime + '</span>' : "") +
      '<p class="episode-overview">' + epOverview + '</p>' +
      '<span class="episode-play">▶ Assistir</span>' +
      '</div>' +
      '</article>';
  }).join("");
}

function playEpisode(episodeNumber, embedUrl, episodeTitle) {
  console.log("playEpisode:", episodeNumber, embedUrl);
  
  // Atualizar título do player
  document.title = seriesData.name + " - Ep " + episodeNumber + " - " + episodeTitle;
  
  // Carregar player
  showLoading();
  setupIframePlayer(embedUrl);
}

function setupIframePlayer(embedId) {
  console.log("setupIframePlayer:", embedId);
  
  const iframe = document.createElement("iframe");
  iframe.src = embedId;
  iframe.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  iframe.allowFullscreen = true;
  iframe.loading = "lazy";
  iframe.style.width = "100%";
  iframe.style.height = "100%";
  iframe.style.border = "none";
  
  iframe.onload = () => {
    console.log("iframe onload - pagina de selecao carregada");
    hideLoading();
    playerState.currentSource = "iframe";
    
    const overlay = document.createElement("div");
    overlay.id = "playerOverlay";
    overlay.style.cssText = 
      "position:absolute;" +
      "top:0;left:0;right:0;bottom:0;" +
      "background:rgba(0,0,0,0.7);" +
      "color:#fff;" +
      "display:flex;" +
      "flex-direction:column;" +
      "align-items:center;" +
      "justify-content:center;" +
      "padding:20px;" +
      "text-align:center;" +
      "z-index:10;" +
      "pointer-events:none;" +
      "font-family:inherit;";
    
    overlay.innerHTML = 
      '<div style="max-width:400px;">' +
      '<div style="font-size:24px;margin-bottom:10px;">▶</div>' +
      '<h3 style="margin:0 0 10px;font-size:18px;">Player carregado</h3>' +
      '<p style="margin:0;font-size:14px;opacity:0.9;">Selecione um player na lista acima para iniciar a reprodução.</p>' +
      '<p style="margin:10px 0 0;font-size:12px;opacity:0.7;">O player requer interacao do usuario para carregar o video.</p>' +
      '</div>';
    
    iframe.parentElement.style.position = "relative";
    iframe.parentElement.appendChild(overlay);
    
    iframe.addEventListener("mouseenter", () => {
      const existingOverlay = document.getElementById("playerOverlay");
      if (existingOverlay) {
        existingOverlay.style.opacity = "0";
        existingOverlay.style.transition = "opacity 0.3s";
        setTimeout(() => existingOverlay.remove(), 300);
      }
    });
  };
  
  iframe.onerror = () => {
    console.log("iframe onerror");
    handlePlayerError("Erro ao carregar o player de incorporacao.");
  };
  
  setTimeout(() => {
    if (playerState.currentSource !== "iframe" && !elements.loading.classList.contains("hidden")) {
      handlePlayerError("O player demorou muito para carregar. Verifique sua conexao ou tente novamente.");
    }
  }, 20000);
  
  elements.container.appendChild(iframe);
}

function setupVideoPlayer(videoUrl) {
  console.log("setupVideoPlayer:", videoUrl);
  const video = document.createElement("video");
  video.src = videoUrl;
  video.controls = true;
  video.playsInline = true;
  video.style.width = "100%";
  video.style.height = "100%";
  video.poster = elements.posterImg.src || "";
  
  video.oncanplay = () => {
    console.log("video oncanplay");
    hideLoading();
    playerState.currentSource = "video";
  };
  
  video.onerror = () => {
    console.log("video onerror");
    const error = video.error;
    let message = "Erro ao reproduzir o video.";
    if (error) {
      switch (error.code) {
        case MediaError.MEDIA_ERR_ABORTED:
          message = "Carregamento do video foi abortado.";
          break;
        case MediaError.MEDIA_ERR_NETWORK:
          message = "Erro de rede ao carregar o video.";
          break;
        case MediaError.MEDIA_ERR_DECODE:
          message = "Erro ao decodificar o video.";
          break;
        case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
          message = "Formato de video nao suportado pelo navegador.";
          break;
      }
    }
    handlePlayerError(message);
  };
  
  elements.container.appendChild(video);
}

function handlePlayerError(message) {
  playerState.currentSource = null;
  showError(message);
}

function switchSeason(seasonNumber) {
  loadSeasonEpisodes(seasonNumber);
}

async function initSerie() {
  console.log("initSerie");
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  
  console.log("params:", { id });
  
  if (!id) {
    showError("ID da serie nao informado.");
    return;
  }
  
  showLoading();
  
  try {
    const res = await fetch(API_BASE + "/tv/" + id);
    console.log("serie fetch response:", res.status);
    if (!res.ok) throw new Error("Serie nao encontrada");
    const data = await res.json();
    console.log("serie data:", data);
    renderSeriesInfo(data);
  } catch (e) {
    console.error("Erro ao carregar serie:", e);
    elements.title.textContent = "Erro ao carregar";
    elements.overview.textContent = "Nao foi possivel carregar as informacoes da serie.";
    hideLoading();
  }
  
  elements.retryBtn.addEventListener("click", () => {
    if (playerState.retryCount < playerState.maxRetries) {
      playerState.retryCount++;
      elements.container.innerHTML = '<div class="player-loading" id="playerLoading"><div class="spinner"></div><span>Carregando player...</span></div><div class="player-error hidden" id="playerError"><h3>Video nao disponivel</h3><p id="errorMessage">Nao foi possivel carregar o conteudo solicitado.</p><button class="btn-retry" id="btnRetry">Tentar novamente</button></div>';
      elements.loading = document.getElementById("playerLoading");
      elements.error = document.getElementById("playerError");
      elements.errorMessage = document.getElementById("errorMessage");
      elements.retryBtn = document.getElementById("btnRetry");
      // Manter episódio atual se houver
    } else {
      showError("Numero maximo de tentativas atingido. O conteudo pode nao estar disponivel.");
    }
  });
}

document.addEventListener("DOMContentLoaded", initSerie);
