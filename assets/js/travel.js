(async () => {
  const globeEl = document.getElementById('travel-globe');
  const viewer = document.querySelector('.travel-viewer');
  const links = [...document.querySelectorAll('.travel-photos a')];
  if (!globeEl || !viewer || !links.length) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // =========================================================================
  // Lightbox Viewer
  // =========================================================================
  const viewerImg = viewer.querySelector('.travel-viewer-image img');
  const viewerTitle = viewer.querySelector('#travel-viewer-title');
  const viewerAlbum = viewer.querySelector('#travel-viewer-album');
  const viewerPlace = viewer.querySelector('.travel-viewer-place');
  const viewerCoords = viewer.querySelector('.travel-viewer-coords');
  const viewerCount = viewer.querySelector('.travel-viewer-count');
  const viewerThumbs = viewer.querySelector('.travel-viewer-thumbs');
  const prevBtn = viewer.querySelector('[data-direction="-1"]');
  const nextBtn = viewer.querySelector('[data-direction="1"]');

  let activeAlbumPhotos = [];
  let activeIndex = 0;

  const formatCoords = (lat, lng) => {
    const latNum = Number(lat);
    const lngNum = Number(lng);
    const ns = latNum >= 0 ? 'N' : 'S';
    const ew = lngNum >= 0 ? 'E' : 'W';
    return `${Math.abs(latNum).toFixed(2)}°${ns}, ${Math.abs(lngNum).toFixed(2)}°${ew}`;
  };

  const renderThumbs = () => {
    viewerThumbs.innerHTML = '';
    activeAlbumPhotos.forEach((link, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'travel-viewer-thumb' + (idx === activeIndex ? ' is-active' : '');
      btn.setAttribute('aria-label', `${link.textContent} (${idx + 1}/${activeAlbumPhotos.length})`);
      const img = document.createElement('img');
      img.src = link.dataset.pin;
      img.alt = '';
      btn.append(img);
      btn.addEventListener('click', () => {
        activeIndex = idx;
        renderPhoto();
      });
      viewerThumbs.append(btn);
    });
  };

  const renderPhoto = () => {
    const link = activeAlbumPhotos[activeIndex];
    if (!link) return;
    viewerImg.src = link.href;
    viewerImg.alt = link.dataset.alt;
    viewerTitle.textContent = link.textContent;
    viewerAlbum.textContent = link.dataset.albumTitle;
    viewerPlace.textContent = `${link.dataset.place} · ${link.dataset.date}`;
    viewerCoords.textContent = formatCoords(link.dataset.lat, link.dataset.lng);
    viewerCount.textContent = `${activeIndex + 1} / ${activeAlbumPhotos.length}`;
    prevBtn.disabled = activeIndex === 0;
    nextBtn.disabled = activeIndex === activeAlbumPhotos.length - 1;
    // Fetch the next photo early so the arrow feels instant.
    if (!nextBtn.disabled) new Image().src = activeAlbumPhotos[activeIndex + 1].href;

    viewerThumbs.querySelectorAll('.travel-viewer-thumb').forEach((thumb, idx) => {
      const current = idx === activeIndex;
      thumb.classList.toggle('is-active', current);
      if (current) thumb.scrollIntoView({ block: 'nearest', inline: 'center', behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  };

  const movePhoto = delta => {
    const next = activeIndex + delta;
    if (next < 0 || next >= activeAlbumPhotos.length) return;
    activeIndex = next;
    renderPhoto();
  };

  const openPhoto = link => {
    activeAlbumPhotos = links.filter(item => item.dataset.album === link.dataset.album);
    activeIndex = Math.max(0, activeAlbumPhotos.indexOf(link));
    renderThumbs();
    renderPhoto();
    if (!viewer.open) viewer.showModal();
  };

  viewer.querySelector('.travel-viewer-close').addEventListener('click', () => viewer.close());
  prevBtn.addEventListener('click', () => movePhoto(-1));
  nextBtn.addEventListener('click', () => movePhoto(1));

  document.addEventListener('keydown', event => {
    if (!viewer.open) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      movePhoto(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      viewer.close();
    }
  });

  // =========================================================================
  // WebGL Support & Graceful Fallback
  // =========================================================================
  const hasWebGL = () => {
    try {
      const canvas = document.createElement('canvas');
      return !!(window.WebGL2RenderingContext && canvas.getContext('webgl2')) ||
             !!(window.WebGLRenderingContext && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
    } catch {
      return false;
    }
  };

  const ACCENT = '#2a4d7a';

  // Style and world overview, generated by scripts/build_travel_map.cjs.
  const loadBasemap = async () => {
    const response = await fetch(globeEl.dataset.map);
    if (!response.ok) throw new Error(`Basemap: ${response.status}`);
    return response.json();
  };

  const showFallback = () => {
    const fallback = document.getElementById('travel-fallback');
    links.forEach(link => {
      const card = document.createElement('button');
      card.type = 'button';
      const img = document.createElement('img');
      img.src = link.dataset.pin;
      img.alt = '';
      const label = document.createElement('span');
      label.textContent = link.textContent;
      card.append(img, label);
      card.addEventListener('click', () => openPhoto(link));
      fallback.append(card);
    });
    fallback.hidden = false;
    globeEl.hidden = true;
    document.querySelector('.travel-trips').hidden = true;
    document.getElementById('travel-trip-note').textContent = 'The globe could not load. Select a photo to open it.';
  };

  let basemap;
  try {
    if (!window.maplibregl || !hasWebGL()) throw new Error('WebGL unavailable');
    basemap = await loadBasemap();
  } catch {
    showFallback();
    return;
  }

  // =========================================================================
  // GeoJSON Builders (Photos + Great-Circle Journey Arcs)
  // =========================================================================
  const photoFeatures = links.map((link, idx) => ({
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: [Number(link.dataset.lng), Number(link.dataset.lat)]
    },
    properties: {
      idx,
      id: link.dataset.id,
      album: link.dataset.album,
      place: link.dataset.place,
      lat: Number(link.dataset.lat),
      lng: Number(link.dataset.lng)
    }
  }));

  const greatCircleArc = (from, to, steps = 56) => {
    const toRad = d => (d * Math.PI) / 180;
    const toDeg = r => (r * 180) / Math.PI;
    const lat1 = toRad(from[1]), lon1 = toRad(from[0]);
    const lat2 = toRad(to[1]), lon2 = toRad(to[0]);
    const x1 = Math.cos(lat1) * Math.cos(lon1), y1 = Math.cos(lat1) * Math.sin(lon1), z1 = Math.sin(lat1);
    const x2 = Math.cos(lat2) * Math.cos(lon2), y2 = Math.cos(lat2) * Math.sin(lon2), z2 = Math.sin(lat2);
    const dot = Math.min(1, Math.max(-1, x1 * x2 + y1 * y2 + z1 * z2));
    const omega = Math.acos(dot);
    if (omega < 1e-6) return [from, to];
    const sinOmega = Math.sin(omega);
    const coords = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = Math.sin((1 - t) * omega) / sinOmega;
      const b = Math.sin(t * omega) / sinOmega;
      const x = a * x1 + b * x2;
      const y = a * y1 + b * y2;
      const z = a * z1 + b * z2;
      coords.push([toDeg(Math.atan2(y, x)), toDeg(Math.atan2(z, Math.hypot(x, y)))]);
    }
    return coords;
  };

  const homeBase = [106.7, 10.79]; // Ho Chi Minh City
  const routeDestinations = [
    [109.196, 12.246], // Nha Trang (MAPR & SOICT)
    [135.486, 34.69],  // Osaka / Kansai (ACCV 2026)
    [12.993, 55.604]   // Malmö / Copenhagen (ECCV 2026)
  ];

  const routesGeoJSON = {
    type: 'FeatureCollection',
    features: routeDestinations.map(dest => ({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: greatCircleArc(homeBase, dest)
      },
      properties: {}
    }))
  };

  // =========================================================================
  // MapLibre GL v5 3D Globe Initialization
  // =========================================================================
  // Fit the whole sphere on screen at any size.
  const overviewCamera = () => ({
    center: [78, 30],
    zoom: 2.1 + Math.log2(Math.min(globeEl.clientWidth, globeEl.clientHeight) * 0.86 / 650),
    pitch: 0,
    bearing: 0
  });

  const initialView = overviewCamera();

  Object.assign(basemap.sources, {
    routes: {
      type: 'geojson',
      data: routesGeoJSON
    },
    photos: {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: photoFeatures },
      cluster: true,
      clusterMaxZoom: 14,
      clusterRadius: 56,
      clusterProperties: {
        coverIdx: ['min', ['get', 'idx']],
        minLat: ['min', ['get', 'lat']],
        maxLat: ['max', ['get', 'lat']],
        minLng: ['min', ['get', 'lng']],
        maxLng: ['max', ['get', 'lng']]
      }
    }
  });
  basemap.layers.push(
    {
      id: 'routes-line',
      type: 'line',
      source: 'routes',
      maxzoom: 6,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ACCENT,
        'line-width': 1.5,
        'line-opacity': 0.55,
        'line-dasharray': [2, 2.5]
      }
    },
    {
      id: 'photos-hit',
      type: 'circle',
      source: 'photos',
      paint: {
        'circle-radius': 1,
        'circle-opacity': 0
      }
    }
  );

  const map = new maplibregl.Map({
    container: globeEl,
    center: initialView.center,
    zoom: initialView.zoom,
    pitch: initialView.pitch,
    bearing: initialView.bearing,
    minZoom: 0,
    maxZoom: 17.5,
    attributionControl: { compact: true },
    style: basemap
  });

  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

  // =========================================================================
  // Photo HTML Markers Synced with GeoJSON Clusters
  // =========================================================================
  let markersOnScreen = new Map();

  const createPinElement = (link, count, label) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'travel-pin-wrap';
    button.setAttribute('aria-label', count > 1
      ? `${count} photos${label ? ` at ${label}` : ''}`
      : `${link.textContent}, ${link.dataset.place}`);

    const pin = document.createElement('div');
    pin.className = 'travel-pin';

    const img = document.createElement('img');
    img.src = link.dataset.pin;
    img.alt = '';
    pin.append(img);

    if (count > 1) {
      const badge = document.createElement('span');
      badge.className = 'travel-pin-count';
      badge.textContent = count;
      pin.append(badge);
    }

    if (label) {
      const placeEl = document.createElement('span');
      placeEl.className = 'travel-pin-place';
      placeEl.textContent = label;
      pin.append(placeEl);
    }

    button.append(pin);
    return button;
  };

  const syncMarkers = () => {
    if (!map.isSourceLoaded('photos')) return;
    const features = map.querySourceFeatures('photos');
    const seen = new Set();
    const nextMarkers = new Map();

    for (const feature of features) {
      const coords = feature.geometry.coordinates;
      const props = feature.properties;
      const isCluster = Boolean(props.cluster);
      const key = isCluster ? `cluster-${props.cluster_id}` : `photo-${props.id}`;
      if (seen.has(key)) continue;
      seen.add(key);

      let marker = markersOnScreen.get(key);
      if (!marker) {
        const leadLink = isCluster ? links[props.coverIdx] : links[props.idx];
        if (!leadLink) continue;
        const count = isCluster ? props.point_count : 1;
        const isTightSpot = isCluster &&
          (Math.abs(props.maxLat - props.minLat) < 0.004) &&
          (Math.abs(props.maxLng - props.minLng) < 0.004);
        const label = isCluster ? (isTightSpot ? leadLink.dataset.place : '') : leadLink.dataset.place;

        const el = createPinElement(leadLink, count, label);
        const ariaLabel = el.getAttribute('aria-label');
        el.addEventListener('click', async event => {
          event.stopPropagation();
          if (!isCluster || isTightSpot) {
            openPhoto(leadLink);
            return;
          }
          try {
            const source = map.getSource('photos');
            const expansionZoom = await source.getClusterExpansionZoom(props.cluster_id);
            map.flyTo({
              center: coords,
              zoom: Math.min(Math.max(expansionZoom + 0.6, map.getZoom() + 2), 14.5),
              pitch: 0,
              duration: prefersReducedMotion ? 0 : 950,
              essential: true
            });
          } catch {
            openPhoto(leadLink);
          }
        });

        marker = new maplibregl.Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '0' })
          .setLngLat(coords)
          .addTo(map);
        // MapLibre replaces the label with "Map marker" when the marker is added.
        el.setAttribute('aria-label', ariaLabel);
      }

      nextMarkers.set(key, marker);
    }

    for (const [key, marker] of markersOnScreen.entries()) {
      if (!nextMarkers.has(key)) marker.remove();
    }
    markersOnScreen = nextMarkers;
  };

  const updateLabelVisibility = () => {
    globeEl.classList.toggle('show-pin-labels', map.getZoom() >= 7.5);
  };

  map.on('load', () => {
    syncMarkers();
    updateLabelVisibility();
  });
  map.on('sourcedata', event => {
    if (event.sourceId === 'photos' && event.isSourceLoaded) syncMarkers();
  });
  map.on('moveend', () => {
    syncMarkers();
    updateLabelVisibility();
  });
  map.on('zoomend', () => {
    syncMarkers();
    updateLabelVisibility();
  });

  // =========================================================================
  // Trip Filter
  // =========================================================================
  const tripTitle = document.getElementById('travel-trip-title');
  const tripMeta = document.getElementById('travel-trip-meta');
  const tripNote = document.getElementById('travel-trip-note');
  const tripOpenBtn = document.getElementById('travel-trip-open');
  const tripButtons = [...document.querySelectorAll('[data-trip]')];
  const overviewText = [tripTitle.textContent, tripMeta.textContent, tripNote.textContent];
  const duration = prefersReducedMotion ? 0 : 1300;
  let selectedLinks = [];

  // On phones the map controls sit above the caption, whose height varies by trip.
  const caption = document.querySelector('.travel-caption');
  new ResizeObserver(() => {
    globeEl.style.setProperty('--caption-height', `${caption.offsetHeight}px`);
  }).observe(caption);

  tripOpenBtn.addEventListener('click', () => {
    if (selectedLinks.length) openPhoto(selectedLinks[0]);
  });

  const selectTrip = btn => {
    tripButtons.forEach(item => {
      item.classList.toggle('is-active', item === btn);
      item.setAttribute('aria-pressed', String(item === btn));
    });
    const isAll = btn.dataset.trip === 'all';
    selectedLinks = isAll ? [] : links.filter(link => link.dataset.album === btn.dataset.trip);
    [tripTitle.textContent, tripMeta.textContent, tripNote.textContent] = isAll
      ? overviewText
      : [btn.dataset.tripTitle, btn.dataset.tripMeta, btn.dataset.tripNote];
    tripOpenBtn.hidden = isAll;
    if (isAll) {
      map.flyTo({ ...overviewCamera(), duration });
      return;
    }
    tripOpenBtn.textContent = `View ${selectedLinks.length} photo${selectedLinks.length === 1 ? '' : 's'}`;
    const bounds = new maplibregl.LngLatBounds();
    selectedLinks.forEach(link => bounds.extend([Number(link.dataset.lng), Number(link.dataset.lat)]));
    const spot = bounds.getCenter();
    if (bounds.getEast() - bounds.getWest() < 0.01 && bounds.getNorth() - bounds.getSouth() < 0.01) {
      map.flyTo({ center: spot, zoom: 11, duration });
      return;
    }
    const small = globeEl.clientWidth < 768;
    const side = small ? 80 : 140;
    // Leave room for the floating trip bar, the caption, and the pins above their coordinates.
    map.fitBounds(bounds, { padding: { top: 150, bottom: caption.offsetHeight + 60, left: side, right: side }, maxZoom: 11, duration });
  };

  tripButtons.forEach(btn => btn.addEventListener('click', () => selectTrip(btn)));
})();
