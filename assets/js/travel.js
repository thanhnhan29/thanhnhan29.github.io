(() => {
  const mapElement = document.querySelector('.travel-map');
  const viewer = document.querySelector('.travel-viewer');
  if (!mapElement || !viewer || !window.L) return;
  const links = [...document.querySelectorAll('.travel-photos a')];
  const image = viewer.querySelector('img');
  const title = viewer.querySelector('#travel-viewer-title');
  const albumTitle = viewer.querySelector('#travel-viewer-album');
  const place = viewer.querySelector('.travel-viewer-place');
  const count = viewer.querySelector('.travel-viewer-count');
  const previous = viewer.querySelector('[data-direction="-1"]');
  const next = viewer.querySelector('[data-direction="1"]');
  let photos = [], index = 0;
  const render = () => {
    const link = photos[index];
    image.src = link.href;
    image.alt = link.dataset.alt;
    title.textContent = link.textContent;
    albumTitle.textContent = link.dataset.albumTitle;
    place.textContent = `${link.dataset.place} · ${link.dataset.date}`;
    count.textContent = `${index + 1} / ${photos.length}`;
    previous.disabled = index === 0;
    next.disabled = index === photos.length - 1;
  };
  const move = (direction) => {
    const position = index + direction;
    if (position < 0 || position >= photos.length) return;
    index = position;
    render();
  };
  const openPhoto = link => {
    photos = links.filter(photo => photo.dataset.album === link.dataset.album);
    index = photos.indexOf(link);
    render();
    viewer.showModal();
    document.body.classList.add('travel-viewer-open');
  };
  viewer.querySelector('.travel-viewer-close').addEventListener('click', () => viewer.close());
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  document.addEventListener('keydown', event => {
    if (!viewer.open) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
  });
  viewer.addEventListener('close', () => document.body.classList.remove('travel-viewer-open'));

  const pinIcon = (link, count, label) => {
    const pin = document.createElement('div');
    pin.className = 'travel-pin';
    const thumb = document.createElement('img');
    thumb.src = link.dataset.pin;
    thumb.alt = '';
    pin.append(thumb);
    if (count > 1) {
      const badge = document.createElement('span');
      badge.className = 'travel-pin-count';
      badge.textContent = count;
      pin.append(badge);
    }
    if (label) {
      const place = document.createElement('span');
      place.className = 'travel-pin-place';
      place.textContent = label;
      pin.append(place);
    }
    return L.divIcon({className: 'travel-pin-wrap', html: pin, iconSize: [60, 68], iconAnchor: [30, 68]});
  };
  const sharedPlace = cluster => {
    const places = new Set(cluster.getAllChildMarkers().map(marker => marker.options.link.dataset.place));
    return places.size === 1 ? [...places][0] : '';
  };
  const map = L.map(mapElement, {worldCopyJump: true, minZoom: 1, maxZoom: 18});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);
  const pins = L.markerClusterGroup({
    maxClusterRadius: 60,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: false,
    spiderfyOnMaxZoom: false,
    spiderfyDistanceMultiplier: 5,
    iconCreateFunction: cluster => pinIcon(cluster.getAllChildMarkers()[0].options.link, cluster.getChildCount(), sharedPlace(cluster))
  });
  // Photos from one place fan out; anything wider zooms in.
  pins.on('clusterclick', ({layer}) => {
    if (sharedPlace(layer)) layer.spiderfy();
    else layer.zoomToBounds({padding: [90, 100]});
  });
  links.forEach(link => {
    const {lat, lng, place} = link.dataset;
    L.marker([lat, lng], {link, icon: pinIcon(link, 1, place), alt: `${link.textContent}, ${place}`})
      .on('click', () => openPhoto(link))
      .addTo(pins);
  });
  map.addLayer(pins);
  const updateLabels = () => mapElement.classList.toggle('travel-map-labels', map.getZoom() >= 8);
  map.on('zoomend', updateLabels);
  map.fitBounds(pins.getBounds(), {padding: [40, 60], maxZoom: 2});
  updateLabels();
})();
