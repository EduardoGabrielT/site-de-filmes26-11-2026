// ========================================
// FILMEBOM - Carousel Module (Reusable)
// ========================================

/**
 * Creates a horizontal scrollable carousel
 * @param {HTMLElement} container - The carousel container element
 * @param {Array} items - Array of data items to render
 * @param {Function} renderCard - Function(item) => HTML string for one card
 * @param {Object} options - Configuration options
 */
export function createCarousel(container, items, renderCard, options = {}) {
  if (!container) return;
  
  const {
    cardWidth = 180,
    gap = 12,
    visibleCount = 4,
    showArrows = true,
    infinite = false,
    onCardClick = null
  } = options;

  // Clear container
  container.innerHTML = '';
  
  if (!items || items.length === 0) {
    container.innerHTML = '<p class="carousel-empty">Nenhum título encontrado</p>';
    return;
  }

  // Create inner track
  const track = document.createElement('div');
  track.className = 'carousel-track';
  track.style.cssText = `
    display: flex;
    gap: ${gap}px;
    overflow-x: auto;
    scroll-behavior: smooth;
    scroll-snap-type: x mandatory;
    padding: ${gap}px ${gap}px ${gap + 20}px;
    scrollbar-width: thin;
    scrollbar-color: var(--border) transparent;
  `;

  // Render cards
  items.forEach(item => {
    const cardHTML = renderCard(item);
    const wrapper = document.createElement('div');
    wrapper.className = 'carousel-card-wrapper';
    wrapper.style.cssText = `
      flex: 0 0 auto;
      width: ${180}px;
      scroll-snap-align: start;
    `;
    wrapper.innerHTML = cardHTML;
    track.appendChild(wrapper);
  });

  container.appendChild(track);

  // Scroll buttons
  if (showArrows && container.parentElement) {
    const parent = container.parentElement;
    
    // Remove existing arrows if any
    parent.querySelectorAll('.carousel-arrow').forEach(el => el.remove());

    const prevBtn = document.createElement('button');
    prevBtn.className = 'carousel-arrow carousel-arrow-prev';
    prevBtn.innerHTML = '‹';
    prevBtn.setAttribute('aria-label', 'Anterior');
    prevBtn.style.cssText = `
      position: absolute;
      top: 50%;
      left: -40px;
      transform: translateY(-50%);
      width: 40px;
      height: 40px;
      background: var(--bg-secondary);
      border: 1px solid var(--border);
      border-radius: 50%;
      color: var(--text-primary);
      font-size: 1.5rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      transition: opacity 0.2s, background 0.2s;
      z-index: 10;
    `;

    const nextBtn = document.createElement('button');
    nextBtn.className = 'carousel-arrow carousel-arrow-next';
    nextBtn.innerHTML = '›';
    nextBtn.setAttribute('aria-label', 'Próximo');
    nextBtn.style.cssText = `
      position: absolute;
      top: 50%;
      right: -40px;
      transform: translateY(-50%);
      width: 40px;
      height: 40px;
      background: var(--bg-secondary);
      border: 1px solid var(--border);
      border-radius: 50%;
      color: var(--text-primary);
      font-size: 1.5rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      transition: opacity 0.2s, background 0.2s;
      z-index: 10;
    `;

    // Scroll amount = 3 cards
    const scrollAmount = 180 * 3 + 12 * 3;

    prevBtn.addEventListener('click', () => {
      container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    });

    nextBtn.addEventListener('click', () => {
      container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    });

    // Show arrows on hover
    parent.addEventListener('mouseenter', () => {
      prevBtn.style.opacity = '1';
      nextBtn.style.opacity = '1';
    });
    parent.addEventListener('mouseleave', () => {
      prevBtn.style.opacity = '0';
      nextBtn.style.opacity = '0';
    });

    parent.appendChild(prevBtn);
    parent.appendChild(nextBtn);
  }

  // Keyboard navigation
  container.addEventListener('keydown', (e) => {
    const scrollAmount = 180 * 3 + 12 * 3;
    if (e.key === 'ArrowLeft') {
      container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
    } else if (e.key === 'ArrowRight') {
      container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  });

  // Touch scroll indicators (hide scrollbar on mobile)
  container.style.setProperty('--scrollbar-hidden', 'none');

  return {
    track,
    scrollTo: (index) => {
      const cardWidth = 180 + 12;
      container.scrollTo({ left: index * cardWidth, behavior: 'smooth' });
    },
    prepend: (items) => {
      items.reverse().forEach(item => {
        const wrapper = document.createElement('div');
        wrapper.className = 'carousel-card-wrapper';
        wrapper.style.cssText = `
          flex: 0 0 auto;
          width: 180px;
          scroll-snap-align: start;
        `;
        wrapper.innerHTML = renderCard(item);
        track.prepend(wrapper);
      });
    },
    append: (items) => {
      items.forEach(item => {
        const wrapper = document.createElement('div');
        wrapper.className = 'carousel-card-wrapper';
        wrapper.style.cssText = `
          flex: 0 0 auto;
          width: 180px;
          scroll-snap-align: start;
        `;
        wrapper.innerHTML = renderCard(item);
        track.appendChild(wrapper);
      });
    }
  };
}

/**
 * Creates a card for browse/catalog views
 * @param {Object} item - TMDB movie/TV item
 * @param {string} type - 'movie' | 'tv'
 * @returns {string} HTML string
 */
export function createCatalogCard(item, type = 'movie') {
  const title = type === 'tv' ? item.name : item.title;
  const id = item.id;
  const poster = item.poster_path
    ? `https://image.tmdb.org/t/p/w300${item.poster_path}`
    : 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTgwIiBoZWlnaHQ9IjI3MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMWEyYTJhIi8+PC9zdmc+';
  
  const year = item.release_date 
    ? new Date(item.release_date).getFullYear() 
    : (item.first_air_date ? new Date(item.first_air_date).getFullYear() : '');
  const rating = item.vote_average ? item.vote_average.toFixed(1) : '';
  const page = type === 'tv' ? 'serie.html' : 'filme.html';
  
  return `
    <article class="carousel-card" onclick="location.href='/${page}?id=${id}&type=${type}'" tabindex="0" role="button" aria-label="${title}">
      <div class="carousel-card-img-wrapper">
        <img src="${poster}" alt="${title}" loading="lazy" onerror="this.onerror=null;this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTgwIiBoZWlnaHQ9IjI3MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMWEyYTJhIi8+PC9zdmc+';">
      </div>
      <div class="carousel-card-info">
        <h3 class="carousel-card-title">${title}</h3>
        <div class="carousel-card-meta">
          ${year ? `<span class="carousel-card-year">${year}</span>` : ''}
          ${rating ? `<span class="carousel-card-rating">? ${rating}</span>` : ''}
        </div>
      </div>
    </article>
  `;
}

/**
 * Creates a recommendation card (smaller variant)
 */
export function createRecCard(item, type = 'movie') {
  const title = type === 'tv' ? item.name : item.title;
  const id = item.id;
  const poster = item.poster_path
    ? `https://image.tmdb.org/t/p/w300${item.poster_path}`
    : 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwIiBoZWlnaHQ9IjI0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMWEyYTJhIi8+PC9zdmc+';
  
  const year = item.release_date 
    ? new Date(item.release_date).getFullYear() 
    : (item.first_air_date ? new Date(item.first_air_date).getFullYear() : '');
  const rating = item.vote_average ? item.vote_average.toFixed(1) : '';
  const page = type === 'tv' ? 'serie.html' : 'filme.html';
  
  return `
    <article class="rec-card" onclick="location.href='/${page}?id=${id}&type=${type}'" tabindex="0" role="button" aria-label="${title}">
      <img src="${poster}" alt="${title}" loading="lazy" onerror="this.onerror=null;this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwIiBoZWlnaHQ9IjI0MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMWEyYTJhIi8+PC9zdmc+';">
      <div class="rec-card-info">
        <h4 class="rec-card-title">${title}</h4>
        <div class="rec-card-meta">
          ${year ? `<span class="rec-card-year">${year}</span>` : ''}
          ${rating ? `<span class="rec-card-rating">? ${rating}</span>` : ''}
        </div>
      </div>
    </article>
  `;
}

/**
 * Initialize all carousels on a page
 */
export function initAllCarousels() {
  // This will be called by each page's init function
  console.log('Carousel module loaded');
}

// Export for ES modules and global
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createCarousel, createCatalogCard, createRecCard, initAllCarousels };
}

// Also attach to window for non-module scripts
if (typeof window !== 'undefined') {
  window.FilmeBOMCarousel = { createCarousel, createCatalogCard, createRecCard, initAllCarousels };
}
