// Configuration de l'application
const DEEZER_API = 'https://api.deezer.com';
const APP_NAME = 'DeezerMusicPlayer';
const FAVORITES_KEY = `${APP_NAME}_favorites`;

// Éléments DOM
const searchInput = document.getElementById('searchInput');
const searchButton = document.getElementById('searchButton');
const resultsGrid = document.getElementById('resultsGrid');
const resultsTitle = document.getElementById('resultsTitle');
const resultsCount = document.getElementById('resultsCount');
const loading = document.getElementById('loading');
const noResults = document.getElementById('noResults');
const audioElement = document.getElementById('audioElement');
const volumeControl = document.getElementById('volumeControl');
const playerTitle = document.getElementById('playerTitle');
const playerArtist = document.getElementById('playerArtist');
const playerAlbumCover = document.getElementById('playerAlbumCover');
const tabs = document.querySelectorAll('.tab');
const favoritesCount = document.getElementById('favoritesCount');
const exampleButtons = document.querySelectorAll('.example-btn');
const detailsModal = document.getElementById('detailsModal');
const modalClose = document.getElementById('modalClose');
const modalBody = document.getElementById('modalBody');

// Variables d'état
let currentTab = 'tracks';
let currentSearch = '';
let currentResults = [];
let favorites = JSON.parse(localStorage.getItem(FAVORITES_KEY)) || [];
let currentPlayingTrack = null;

// Initialisation
document.addEventListener('DOMContentLoaded', initApp);

function initApp() {
    // Écouteurs d'événements
    searchButton.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });
    
    exampleButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            searchInput.value = btn.getAttribute('data-query');
            performSearch();
        });
    });
    
    tabs.forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.getAttribute('data-tab')));
    });
    
    volumeControl.addEventListener('input', (e) => {
        audioElement.volume = e.target.value;
    });
    
    audioElement.addEventListener('ended', () => {
        playerTitle.textContent = 'Aucune musique en lecture';
        playerArtist.textContent = 'Sélectionnez un morceau';
        playerAlbumCover.src = 'https://e-cdns-images.dzcdn.net/images/cover/placeholder/264x264-000000-80-0-0.jpg';
        currentPlayingTrack = null;
    });
    
    modalClose.addEventListener('click', () => {
        detailsModal.classList.remove('active');
    });
    
    detailsModal.addEventListener('click', (e) => {
        if (e.target === detailsModal) {
            detailsModal.classList.remove('active');
        }
    });
    
    // Mettre à jour le compteur de favoris
    updateFavoritesCount();
    
    // Charger les favoris si on est sur l'onglet favoris
    if (currentTab === 'favorites') {
        displayFavorites();
    }
}

// Recherche
async function performSearch() {
    currentSearch = searchInput.value.trim();
    
    if (!currentSearch) {
        showMessage('Veuillez entrer un terme de recherche', 'error');
        return;
    }
    
    showLoading(true);
    clearResults();
    
    try {
        let endpoint;
        switch(currentTab) {
            case 'tracks':
                endpoint = `${DEEZER_API}/search/track?q=${encodeURIComponent(currentSearch)}&limit=30`;
                break;
            case 'albums':
                endpoint = `${DEEZER_API}/search/album?q=${encodeURIComponent(currentSearch)}&limit=30`;
                break;
            case 'artists':
                endpoint = `${DEEZER_API}/search/artist?q=${encodeURIComponent(currentSearch)}&limit=30`;
                break;
            default:
                endpoint = `${DEEZER_API}/search?q=${encodeURIComponent(currentSearch)}&limit=30`;
        }
        
        const response = await fetch(endpoint);
        const data = await response.json();
        
        currentResults = data.data || [];
        
        if (currentResults.length > 0) {
            displayResults(currentResults);
            resultsTitle.textContent = `Résultats pour "${currentSearch}"`;
        } else {
            showNoResults();
            resultsTitle.textContent = `Aucun résultat pour "${currentSearch}"`;
        }
        
        resultsCount.textContent = currentResults.length;
        
    } catch (error) {
        console.error('Erreur lors de la recherche:', error);
        showMessage('Erreur lors de la recherche. Veuillez réessayer.', 'error');
        showNoResults();
    } finally {
        showLoading(false);
    }
}

// Affichage des résultats
function displayResults(results) {
    clearResults();
    noResults.style.display = 'none';
    
    results.forEach(item => {
        const card = createCard(item);
        resultsGrid.appendChild(card);
    });
}

// Création d'une carte
function createCard(item) {
    const card = document.createElement('div');
    card.className = 'music-card';
    
    let imageUrl, title, subtitle, type;
    
    if (item.type === 'track') {
        imageUrl = item.album?.cover_medium || 'https://e-cdns-images.dzcdn.net/images/cover/placeholder/264x264-000000-80-0-0.jpg';
        title = item.title;
        subtitle = item.artist?.name || 'Artiste inconnu';
        type = 'track';
    } else if (item.type === 'album') {
        imageUrl = item.cover_medium || 'https://e-cdns-images.dzcdn.net/images/cover/placeholder/264x264-000000-80-0-0.jpg';
        title = item.title;
        subtitle = item.artist?.name || 'Artiste inconnu';
        type = 'album';
    } else if (item.type === 'artist') {
        imageUrl = item.picture_medium || 'https://e-cdns-images.dzcdn.net/images/artist/placeholder/264x264-000000-80-0-0.jpg';
        title = item.name;
        subtitle = `${item.nb_fan?.toLocaleString() || 0} fans`;
        type = 'artist';
    }
    
    // Vérifier si l'élément est dans les favoris
    const isFavorite = favorites.some(fav => fav.id === item.id && fav.type === type);
    
    card.innerHTML = `
        <img src="${imageUrl}" alt="${title}" class="card-image">
        <div class="card-content">
            <h3 class="card-title">${title}</h3>
            <p class="card-subtitle">${subtitle}</p>
            <div class="card-actions">
                <button class="play-btn" data-id="${item.id}" data-type="${type}">
                    <i class="fas fa-play"></i> ${type === 'track' ? 'Écouter' : 'Voir détails'}
                </button>
                <button class="favorite-btn ${isFavorite ? 'active' : ''}" data-id="${item.id}" data-type="${type}">
                    <i class="fas fa-heart"></i>
                </button>
            </div>
        </div>
    `;
    
    // Écouteurs d'événements pour la carte
    const playBtn = card.querySelector('.play-btn');
    const favoriteBtn = card.querySelector('.favorite-btn');
    
    playBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (type === 'track') {
            playTrack(item);
        } else {
            showDetails(item, type);
        }
    });
    
    favoriteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(item, type, favoriteBtn);
    });
    
    card.addEventListener('click', () => {
        showDetails(item, type);
    });
    
    return card;
}

// Lecture d'un morceau
function playTrack(track) {
    if (!track.preview) {
        showMessage('Aucun extrait disponible pour ce morceau', 'error');
        return;
    }
    
    audioElement.src = track.preview;
    audioElement.play();
    
    playerTitle.textContent = track.title;
    playerArtist.textContent = track.artist?.name || 'Artiste inconnu';
    playerAlbumCover.src = track.album?.cover_medium || 'https://e-cdns-images.dzcdn.net/images/cover/placeholder/264x264-000000-80-0-0.jpg';
    
    currentPlayingTrack = track;
    
    // Mettre en surbrillance la carte en cours de lecture
    highlightPlayingCard(track.id);
}

// Mettre en surbrillance la carte en cours de lecture
function highlightPlayingCard(trackId) {
    document.querySelectorAll('.music-card').forEach(card => {
        card.classList.remove('playing');
        const playBtn = card.querySelector('.play-btn');
        if (playBtn && playBtn.getAttribute('data-id') == trackId) {
            card.classList.add('playing');
            playBtn.innerHTML = '<i class="fas fa-pause"></i> En lecture';
        } else {
            const playBtn = card.querySelector('.play-btn');
            if (playBtn && playBtn.getAttribute('data-type') === 'track') {
                playBtn.innerHTML = '<i class="fas fa-play"></i> Écouter';
            }
        }
    });
}

// Basculer favori
function toggleFavorite(item, type, button) {
    const favoriteIndex = favorites.findIndex(fav => fav.id === item.id && fav.type === type);
    
    if (favoriteIndex === -1) {
        // Ajouter aux favoris
        const favoriteItem = {
            id: item.id,
            type: type,
            title: item.title || item.name,
            artist: item.artist?.name || '',
            image: item.album?.cover_medium || item.cover_medium || item.picture_medium || '',
            preview: item.preview || ''
        };
        
        favorites.push(favoriteItem);
        button.classList.add('active');
        showMessage('Ajouté aux favoris', 'success');
    } else {
        // Retirer des favoris
        favorites.splice(favoriteIndex, 1);
        button.classList.remove('active');
        showMessage('Retiré des favoris', 'info');
    }
    
    // Mettre à jour le localStorage
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    
    // Mettre à jour le compteur
    updateFavoritesCount();
    
    // Si on est sur l'onglet favoris, mettre à jour l'affichage
    if (currentTab === 'favorites') {
        displayFavorites();
    }
}

// Afficher les favoris
function displayFavorites() {
    clearResults();
    
    if (favorites.length === 0) {
        showNoResults('Aucun favori pour le moment');
        resultsTitle.textContent = 'Mes favoris';
        resultsCount.textContent = '0';
        return;
    }
    
    resultsTitle.textContent = 'Mes favoris';
    resultsCount.textContent = favorites.length;
    
    // Convertir les favoris en format similaire à l'API Deezer
    const favoriteItems = favorites.map(fav => {
        return {
            id: fav.id,
            type: fav.type,
            title: fav.title,
            artist: { name: fav.artist },
            album: { cover_medium: fav.image },
            cover_medium: fav.image,
            picture_medium: fav.image,
            preview: fav.preview,
            name: fav.title
        };
    });
    
    displayResults(favoriteItems);
}

// Changer d'onglet
function switchTab(tab) {
    // Mettre à jour les onglets actifs
    tabs.forEach(t => {
        if (t.getAttribute('data-tab') === tab) {
            t.classList.add('active');
        } else {
            t.classList.remove('active');
        }
    });
    
    currentTab = tab;
    
    // Si on est sur l'onglet favoris, afficher les favoris
    if (tab === 'favorites') {
        displayFavorites();
        return;
    }
    
    // Sinon, effectuer une recherche si un terme est déjà saisi
    if (currentSearch) {
        performSearch();
    } else {
        clearResults();
        resultsTitle.textContent = 'Résultats de recherche';
        resultsCount.textContent = '0';
        noResults.style.display = 'block';
    }
}

// Afficher les détails
async function showDetails(item, type) {
    showLoading(true);
    
    try {
        let endpoint, details;
        
        switch(type) {
            case 'track':
                endpoint = `${DEEZER_API}/track/${item.id}`;
                break;
            case 'album':
                endpoint = `${DEEZER_API}/album/${item.id}`;
                break;
            case 'artist':
                endpoint = `${DEEZER_API}/artist/${item.id}`;
                break;
        }
        
        const response = await fetch(endpoint);
        details = await response.json();
        
        // Récupérer les titres de l'album si c'est un album
        let tracks = [];
        if (type === 'album' && details.tracks) {
            tracks = details.tracks.data;
        }
        
        // Récupérer les albums de l'artiste si c'est un artiste
        let albums = [];
        if (type === 'artist') {
            const albumsResponse = await fetch(`${DEEZER_API}/artist/${item.id}/albums`);
            const albumsData = await albumsResponse.json();
            albums = albumsData.data || [];
        }
        
        modalBody.innerHTML = createModalContent(details, type, tracks, albums);
        detailsModal.classList.add('active');
        
        // Ajouter des écouteurs d'événements pour les boutons dans la modale
        setTimeout(() => {
            const modalPlayButtons = modalBody.querySelectorAll('.play-btn');
            modalPlayButtons.forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    const trackId = btn.getAttribute('data-id');
                    const trackResponse = await fetch(`${DEEZER_API}/track/${trackId}`);
                    const trackData = await trackResponse.json();
                    playTrack(trackData);
                });
            });
            
            const modalFavoriteButtons = modalBody.querySelectorAll('.favorite-btn');
            modalFavoriteButtons.forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    const itemId = btn.getAttribute('data-id');
                    const itemType = btn.getAttribute('data-type');
                    
                    let itemData;
                    if (itemType === 'track') {
                        const response = await fetch(`${DEEZER_API}/track/${itemId}`);
                        itemData = await response.json();
                        itemData.type = 'track';
                    }
                    
                    toggleFavorite(itemData, itemType, btn);
                });
            });
        }, 100);
        
    } catch (error) {
        console.error('Erreur lors du chargement des détails:', error);
        showMessage('Erreur lors du chargement des détails', 'error');
    } finally {
        showLoading(false);
    }
}

// Créer le contenu de la modale
function createModalContent(details, type, tracks = [], albums = []) {
    let content = '';
    
    if (type === 'track') {
        content = `
            <div class="modal-track">
                <div class="modal-header">
                    <img src="${details.album?.cover_xl || 'https://e-cdns-images.dzcdn.net/images/cover/placeholder/500x500-000000-80-0-0.jpg'}" 
                         alt="${details.title}" class="modal-image">
                    <div class="modal-header-info">
                        <h2>${details.title}</h2>
                        <p class="modal-artist">${details.artist?.name || 'Artiste inconnu'}</p>
                        <p class="modal-album">Album: ${details.album?.title || 'Inconnu'}</p>
                        <p class="modal-duration">Durée: ${formatDuration(details.duration)}</p>
                        <div class="modal-actions">
                            <button class="play-btn" data-id="${details.id}" data-type="track">
                                <i class="fas fa-play"></i> Écouter l'extrait
                            </button>
                            <button class="favorite-btn ${isItemFavorite(details.id, 'track') ? 'active' : ''}" 
                                    data-id="${details.id}" data-type="track">
                                <i class="fas fa-heart"></i>
                            </button>
                        </div>
                    </div>
                </div>
                <div class="modal-details">
                    <h3>Informations</h3>
                    <p><strong>Date de sortie:</strong> ${details.release_date || 'Non disponible'}</p>
                    <p><strong>Popularité:</strong> ${details.rank || 0}</p>
                    <p><strong>Lien Deezer:</strong> <a href="${details.link}" target="_blank">Ouvrir sur Deezer</a></p>
                </div>
            </div>
        `;
    } else if (type === 'album') {
        content = `
            <div class="modal-album">
                <div class="modal-header">
                    <img src="${details.cover_xl || 'https://e-cdns-images.dzcdn.net/images/cover/placeholder/500x500-000000-80-0-0.jpg'}" 
                         alt="${details.title}" class="modal-image">
                    <div class="modal-header-info">
                        <h2>${details.title}</h2>
                        <p class="modal-artist">${details.artist?.name || 'Artiste inconnu'}</p>
                        <p class="modal-tracks">${details.nb_tracks || tracks.length} titres</p>
                        <p class="modal-release">Sortie: ${details.release_date || 'Date inconnue'}</p>
                        <div class="modal-actions">
                            <button class="favorite-btn ${isItemFavorite(details.id, 'album') ? 'active' : ''}" 
                                    data-id="${details.id}" data-type="album">
                                <i class="fas fa-heart"></i> Favori
                            </button>
                        </div>
                    </div>
                </div>
                ${tracks.length > 0 ? `
                <div class="modal-tracks-list">
                    <h3>Liste des titres</h3>
                    <div class="tracks-container">
                        ${tracks.slice(0, 10).map((track, index) => `
                            <div class="track-item">
                                <span class="track-number">${index + 1}.</span>
                                <span class="track-title">${track.title}</span>
                                <span class="track-duration">${formatDuration(track.duration)}</span>
                                <button class="play-btn small" data-id="${track.id}" data-type="track">
                                    <i class="fas fa-play"></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>
                ` : ''}
            </div>
        `;
    } else if (type === 'artist') {
        content = `
            <div class="modal-artist">
                <div class="modal-header">
                    <img src="${details.picture_xl || 'https://e-cdns-images.dzcdn.net/images/artist/placeholder/500x500-000000-80-0-0.jpg'}" 
                         alt="${details.name}" class="modal-image">
                    <div class="modal-header-info">
                        <h2>${details.name}</h2>
                        <p class="modal-fans">${details.nb_fan?.toLocaleString() || 0} fans</p>
                        <p class="modal-albums">${details.nb_album || albums.length} albums</p>
                        <div class="modal-actions">
                            <button class="favorite-btn ${isItemFavorite(details.id, 'artist') ? 'active' : ''}" 
                                    data-id="${details.id}" data-type="artist">
                                <i class="fas fa-heart"></i> Favori
                            </button>
                        </div>
                    </div>
                </div>
                ${albums.length > 0 ? `
                <div class="modal-albums-list">
                    <h3>Albums populaires</h3>
                    <div class="albums-grid">
                        ${albums.slice(0, 6).map(album => `
                            <div class="album-item">
                                <img src="${album.cover_medium}" alt="${album.title}" class="album-cover">
                                <p class="album-title">${album.title}</p>
                                <p class="album-year">${album.release_date?.split('-')[0] || ''}</p>
                            </div>
                        `).join('')}
                    </div>
                </div>
                ` : ''}
            </div>
        `;
    }
    
    // Ajouter des styles pour la modale
    content += `
        <style>
            .modal-header {
                display: flex;
                gap: 30px;
                margin-bottom: 30px;
                flex-wrap: wrap;
            }
            .modal-image {
                width: 200px;
                height: 200px;
                border-radius: 10px;
                object-fit: cover;
            }
            .modal-header-info {
                flex: 1;
                min-width: 300px;
            }
            .modal-header-info h2 {
                font-size: 2rem;
                margin-bottom: 10px;
                color: white;
            }
            .modal-artist, .modal-album, .modal-duration, .modal-tracks, .modal-release, .modal-fans, .modal-albums {
                color: var(--gray-color);
                margin-bottom: 8px;
                font-size: 1.1rem;
            }
            .modal-actions {
                display: flex;
                gap: 15px;
                margin-top: 20px;
            }
            .modal-details, .modal-tracks-list, .modal-albums-list {
                margin-top: 30px;
                padding-top: 20px;
                border-top: 1px solid rgba(255, 255, 255, 0.1);
            }
            .modal-details h3, .modal-tracks-list h3, .modal-albums-list h3 {
                font-size: 1.5rem;
                margin-bottom: 15px;
                color: white;
            }
            .tracks-container {
                background: rgba(255, 255, 255, 0.05);
                border-radius: 10px;
                padding: 15px;
            }
            .track-item {
                display: flex;
                align-items: center;
                padding: 12px 15px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.05);
                transition: var(--transition);
            }
            .track-item:hover {
                background: rgba(255, 255, 255, 0.03);
            }
            .track-item:last-child {
                border-bottom: none;
            }
            .track-number {
                width: 30px;
                color: var(--gray-color);
            }
            .track-title {
                flex: 1;
                margin: 0 15px;
            }
            .track-duration {
                color: var(--gray-color);
                margin-right: 15px;
            }
            .play-btn.small {
                padding: 8px 15px;
                font-size: 0.9rem;
            }
            .albums-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
                gap: 20px;
            }
            .album-item {
                text-align: center;
            }
            .album-cover {
                width: 100%;
                aspect-ratio: 1;
                object-fit: cover;
                border-radius: 10px;
                margin-bottom: 10px;
            }
            .album-title {
                font-size: 0.9rem;
                margin-bottom: 5px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .album-year {
                color: var(--gray-color);
                font-size: 0.8rem;
            }
            @media (max-width: 768px) {
                .modal-header {
                    flex-direction: column;
                }
                .modal-image {
                    width: 100%;
                    height: auto;
                    max-height: 300px;
                }
            }
        </style>
    `;
    
    return content;
}

// Vérifier si un élément est dans les favoris
function isItemFavorite(id, type) {
    return favorites.some(fav => fav.id == id && fav.type === type);
}

// Mettre à jour le compteur de favoris
function updateFavoritesCount() {
    favoritesCount.textContent = favorites.length;
}

// Formater la durée (secondes -> mm:ss)
function formatDuration(seconds) {
    if (!seconds) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

// Afficher un message
function showMessage(message, type = 'info') {
    // Créer un élément de message temporaire
    const messageEl = document.createElement('div');
    messageEl.className = `message ${type}`;
    messageEl.textContent = message;
    messageEl.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background: ${type === 'error' ? 'var(--danger-color)' : type === 'success' ? 'var(--success-color)' : 'var(--primary-color)'};
        color: white;
        border-radius: var(--border-radius);
        z-index: 1001;
        box-shadow: var(--shadow);
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(messageEl);
    
    setTimeout(() => {
        messageEl.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(messageEl);
        }, 300);
    }, 3000);
}

// Effacer les résultats
function clearResults() {
    resultsGrid.innerHTML = '';
    noResults.style.display = 'none';
}

// Afficher "aucun résultat"
function showNoResults(message = 'Aucun résultat trouvé') {
    clearResults();
    noResults.innerHTML = `
        <i class="fas fa-music no-results-icon"></i>
        <h3>${message}</h3>
        <p>Essayez avec d'autres termes de recherche</p>
    `;
    noResults.style.display = 'block';
}

// Afficher/masquer le chargement
function showLoading(show) {
    if (show) {
        loading.classList.add('active');
    } else {
        loading.classList.remove('active');
    }
}

// Ajouter des styles d'animation pour les messages
const styleSheet = document.createElement('style');
styleSheet.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .music-card.playing {
        border-color: var(--primary-color);
        box-shadow: 0 0 0 2px var(--primary-color);
    }
`;
document.head.appendChild(styleSheet);

// Recherche initiale (optionnelle - pour montrer des résultats au chargement)
window.onload = () => {
    // Recherche d'exemple au chargement
    searchInput.value = 'Daft Punk';
    setTimeout(() => {
        performSearch();
    }, 500);
};