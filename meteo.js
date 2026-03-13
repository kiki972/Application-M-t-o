const API_KEY = '8889636a8474b313c05216a5b1ab080b'; // À remplacer par votre clé API
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

document.addEventListener('DOMContentLoaded', function() {
    const villeInput = document.getElementById('villeInput');
    const rechercherBtn = document.getElementById('rechercherBtn');
    
    // Charger la météo pour Paris au démarrage
    rechercherMeteo('Paris');
    
    // Recherche avec le bouton
    rechercherBtn.addEventListener('click', function() {
        const ville = villeInput.value.trim();
        if (ville) {
            rechercherMeteo(ville);
        }
    });
    
    // Recherche avec la touche Entrée
    villeInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            const ville = villeInput.value.trim();
            if (ville) {
                rechercherMeteo(ville);
            }
        }
    });
});

async function rechercherMeteo(ville) {
    showLoading();
    hideError();
    
    try {
        // Récupérer les coordonnées de la ville
        const geoData = await getGeoData(ville);
        if (!geoData) return;
        
        // Récupérer la météo actuelle
        const weatherData = await getWeatherData(geoData.lat, geoData.lon);
        
        // Récupérer les prévisions
        const forecastData = await getForecastData(geoData.lat, geoData.lon);
        
        // Afficher les données
        displayCurrentWeather(weatherData, geoData.name);
        displayForecast(forecastData);
        
    } catch (error) {
        showError('Erreur lors de la récupération des données météo');
        console.error(error);
    }
}

async function getGeoData(ville) {
    try {
        const response = await fetch(
            `http://api.openweathermap.org/geo/1.0/direct?q=${ville}&limit=1&appid=${API_KEY}`
        );
        
        if (!response.ok) {
            throw new Error('Erreur réseau');
        }
        
        const data = await response.json();
        
        if (data.length === 0) {
            showError('Ville non trouvée');
            return null;
        }
        
        return {
            lat: data[0].lat,
            lon: data[0].lon,
            name: data[0].name,
            country: data[0].country
        };
    } catch (error) {
        showError('Erreur lors de la géolocalisation');
        throw error;
    }
}

async function getWeatherData(lat, lon) {
    const response = await fetch(
        `${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&lang=fr&appid=${API_KEY}`
    );
    
    if (!response.ok) {
        throw new Error('Erreur météo');
    }
    
    return await response.json();
}

async function getForecastData(lat, lon) {
    const response = await fetch(
        `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&units=metric&lang=fr&appid=${API_KEY}`
    );
    
    if (!response.ok) {
        throw new Error('Erreur prévisions');
    }
    
    return await response.json();
}

function displayCurrentWeather(data, cityName) {
    const meteoActuelle = document.getElementById('meteoActuelle');
    
    const weatherHtml = `
        <div class="current-weather">
            <h2>${cityName}</h2>
            <div class="d-flex justify-content-center align-items-center mb-3">
                <img src="http://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png" 
                     alt="${data.weather[0].description}" class="weather-icon">
                <div class="temperature ms-3">${Math.round(data.main.temp)}°C</div>
            </div>
            <p class="description">${data.weather[0].description}</p>
            <div class="weather-detail">
                <div class="row">
                    <div class="col-4">
                        <i class="bi bi-droplet"></i>
                        <div>${data.main.humidity}%</div>
                        <small>Humidité</small>
                    </div>
                    <div class="col-4">
                        <i class="bi bi-wind"></i>
                        <div>${Math.round(data.wind.speed * 3.6)} km/h</div>
                        <small>Vent</small>
                    </div>
                    <div class="col-4">
                        <i class="bi bi-thermometer-half"></i>
                        <div>${Math.round(data.main.feels_like)}°C</div>
                        <small>Ressenti</small>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    meteoActuelle.innerHTML = weatherHtml;
}

function displayForecast(data) {
    const previsions = document.getElementById('previsions');
    
    // Grouper les prévisions par jour
    const dailyForecasts = groupForecastsByDay(data.list);
    
    // Prendre les 5 prochains jours
    const next5Days = dailyForecasts.slice(1, 6);
    
    let forecastHtml = '<h3 class="mb-3">Prévisions 5 jours</h3><div class="row g-3">';
    
    next5Days.forEach(day => {
        const date = new Date(day.dt * 1000);
        const dayName = date.toLocaleDateString('fr-FR', { weekday: 'long' });
        
        forecastHtml += `
            <div class="col-md-6 col-lg-4">
                <div class="forecast-card">
                    <div class="day">${capitalize(dayName)}</div>
                    <img src="http://openweathermap.org/img/wn/${day.weather[0].icon}.png" 
                         alt="${day.weather[0].description}" class="forecast-icon">
                    <div class="temp">${Math.round(day.temp.max)}° / ${Math.round(day.temp.min)}°</div>
                    <small>${day.weather[0].description}</small>
                </div>
            </div>
        `;
    });
    
    forecastHtml += '</div>';
    previsions.innerHTML = forecastHtml;
}

function groupForecastsByDay(forecastList) {
    const grouped = {};
    
    forecastList.forEach(item => {
        const date = new Date(item.dt * 1000).toDateString();
        
        if (!grouped[date]) {
            grouped[date] = {
                dt: item.dt,
                temp: { min: item.main.temp, max: item.main.temp },
                weather: item.weather
            };
        } else {
            grouped[date].temp.min = Math.min(grouped[date].temp.min, item.main.temp);
            grouped[date].temp.max = Math.max(grouped[date].temp.max, item.main.temp);
        }
    });
    
    return Object.values(grouped);
}

function showLoading() {
    document.getElementById('meteoActuelle').innerHTML = `
        <div class="text-center p-5">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Chargement...</span>
            </div>
        </div>
    `;
    document.getElementById('previsions').innerHTML = '';
}

function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.textContent = message;
    errorDiv.classList.remove('d-none');
    
    document.getElementById('meteoActuelle').innerHTML = '';
    document.getElementById('previsions').innerHTML = '';
}

function hideError() {
    document.getElementById('errorMessage').classList.add('d-none');
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}