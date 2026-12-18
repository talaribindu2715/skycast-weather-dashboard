
// ======================================
// SKYCAST - ADVANCED WEATHER DASHBOARD
// ======================================

const API_URL = "https://api.open-meteo.com/v1/forecast";
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";

// HTML ELEMENTS
const cityInput = document.getElementById("cityInput");
const searchForm = document.getElementById("searchForm");
const locationBtn = document.getElementById("locationBtn");
const unitToggle = document.getElementById("unitToggle");

const statusMessage = document.getElementById("statusMessage");

let currentUnit = "C";
let currentWeatherData = null;
let recentCities = JSON.parse(
    localStorage.getItem("recentCities") || "[]"
);

// WEATHER CODE INFORMATION
function getWeatherInfo(code) {

    const weatherCodes = {
        0: ["Clear Sky", "☀️"],
        1: ["Mainly Clear", "🌤️"],
        2: ["Partly Cloudy", "⛅"],
        3: ["Overcast", "☁️"],
        45: ["Foggy", "🌫️"],
        48: ["Rime Fog", "🌫️"],
        51: ["Light Drizzle", "🌦️"],
        53: ["Moderate Drizzle", "🌦️"],
        55: ["Heavy Drizzle", "🌧️"],
        56: ["Freezing Drizzle", "🌧️"],
        57: ["Heavy Freezing Drizzle", "🌧️"],
        61: ["Light Rain", "🌦️"],
        63: ["Moderate Rain", "🌧️"],
        65: ["Heavy Rain", "🌧️"],
        66: ["Freezing Rain", "🌧️"],
        67: ["Heavy Freezing Rain", "🌧️"],
        71: ["Light Snow", "🌨️"],
        73: ["Moderate Snow", "❄️"],
        75: ["Heavy Snow", "❄️"],
        77: ["Snow Grains", "❄️"],
        80: ["Rain Showers", "🌦️"],
        81: ["Moderate Showers", "🌧️"],
        82: ["Heavy Showers", "⛈️"],
        85: ["Snow Showers", "🌨️"],
        86: ["Heavy Snow Showers", "❄️"],
        95: ["Thunderstorm", "⛈️"],
        96: ["Thunderstorm with Hail", "⛈️"],
        99: ["Severe Thunderstorm", "⛈️"]
    };

    return weatherCodes[code] || ["Unknown Weather", "🌤️"];
}

// TEMPERATURE CONVERSION
function convertTemperature(value) {

    if (currentUnit === "F") {
        return Math.round((value * 9 / 5) + 32);
    }

    return Math.round(value);
}

function formatTemperature(value) {
    return convertTemperature(value) + "°";
}

// DATE FORMAT
function formatTime(time) {
    if (!time) return "--:--";

    return new Date(time).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function formatHour(time) {

    return new Date(time).toLocaleTimeString([], {
        hour: "numeric",
        hour12: true
    });
}

function formatDay(date, index) {

    if (index === 0) return "Today";
    if (index === 1) return "Tomorrow";

    return new Date(date).toLocaleDateString("en-US", {
        weekday: "long"
    });
}

// STATUS MESSAGE
function showStatus(message, isError = false) {

    statusMessage.textContent = message;

    statusMessage.style.color = isError
        ? "#ff8585"
        : "#91a2bb";
}

// ======================================
// CITY SEARCH
// ======================================

async function searchCity(city) {

    if (!city.trim()) {
        showStatus("Please enter a city name.", true);
        return;
    }

    try {

        showStatus("Searching for city...");

        const url = `${GEO_URL}?name=${encodeURIComponent(city)}&count=5&language=en&format=json`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Unable to search for this city.");
        }

        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            throw new Error("City not found. Try another city.");
        }

        // Select the first matching result
        const place = data.results[0];

        await loadWeather(
            place.latitude,
            place.longitude,
            place.name,
            place.country || "Unknown Country",
            place.timezone
        );

    } catch (error) {

        showStatus(error.message, true);
    }
}

// ======================================
// WEATHER API
// ======================================

async function loadWeather(lat, lon, city, country, timezone) {

    try {

        showStatus("Fetching live weather information...");

        const params = new URLSearchParams({

            latitude: lat,
            longitude: lon,

            current: [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "is_day",
                "precipitation",
                "weather_code",
                "wind_speed_10m",
                "wind_direction_10m"
            ].join(","),

            hourly: [
                "temperature_2m",
                "precipitation_probability",
                "weather_code"
            ].join(","),

            daily: [
                "weather_code",
                "temperature_2m_max",
                "temperature_2m_min",
                "sunrise",
                "sunset",
                "uv_index_max",
                "precipitation_probability_max"
            ].join(","),

            timezone: timezone || "auto",
            forecast_days: "7"
        });

        const response = await fetch(`${API_URL}?${params}`);

        if (!response.ok) {
            throw new Error("Weather service is unavailable.");
        }

        const data = await response.json();

        currentWeatherData = {
            data,
            city,
            country
        };

        // Save recent city
        saveRecentCity(city, country, lat, lon, timezone);

        // Update dashboard
        renderDashboard();

        showStatus("Weather information updated successfully.");

    } catch (error) {

        showStatus(error.message, true);
    }
}

// ======================================
// DISPLAY MAIN WEATHER
// ======================================

function renderDashboard() {

    if (!currentWeatherData) return;

    const { data, city, country } = currentWeatherData;

    const current = data.current;
    const daily = data.daily;

    const weather = getWeatherInfo(current.weather_code);

    document.getElementById("cityName").textContent = city;

    document.getElementById("countryName").textContent = country;

    document.getElementById("temperature").textContent =
        convertTemperature(current.temperature_2m);

    document.getElementById("degreeSymbol").textContent =
        currentUnit === "C" ? "°C" : "°F";

    document.getElementById("weatherDescription").textContent =
        weather[0];

    document.getElementById("weatherIcon").textContent =
        weather[1];

    document.getElementById("feelsLike").textContent =
        `Feels like ${formatTemperature(current.apparent_temperature)}`;

    document.getElementById("humidity").textContent =
        current.relative_humidity_2m + "%";

    document.getElementById("windSpeed").textContent =
        Math.round(current.wind_speed_10m) + " km/h";

    document.getElementById("uvIndex").textContent =
        daily.uv_index_max[0];

    document.getElementById("rainChance").textContent =
        daily.precipitation_probability_max[0] + "%";

    document.getElementById("sunrise").textContent =
        formatTime(daily.sunrise[0]);

    document.getElementById("sunset").textContent =
        formatTime(daily.sunset[0]);

    document.getElementById("todayDate").textContent =
        new Date().toLocaleDateString("en-US", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("weatherDay").textContent =
        new Date().toLocaleDateString("en-US", {
            weekday: "long"
        });

    renderHourly(data);
    renderWeekly(data);
    renderRecentCities();
}

// ======================================
// HOURLY FORECAST
// ======================================

function renderHourly(data) {

    const container = document.getElementById("hourlyForecast");

    const hourly = data.hourly;

    const now = new Date();

    const currentIndex = hourly.time.findIndex(time => {
        return new Date(time) >= now;
    });

    const startIndex = Math.max(0, currentIndex);

    const hours = hourly.time.slice(startIndex, startIndex + 8);

    if (hours.length === 0) {
        container.textContent = "Hourly forecast unavailable.";
        return;
    }

    container.innerHTML = "";

    hours.forEach((time, index) => {

        const i = startIndex + index;

        const weather = getWeatherInfo(hourly.weather_code[i]);

        const card = document.createElement("div");

        card.className = "hour-card";

        const timeText = index === 0
            ? "Now"
            : formatHour(time);

        const timeElement = document.createElement("p");
        timeElement.textContent = timeText;

        const iconElement = document.createElement("div");
        iconElement.className = "hour-icon";
        iconElement.textContent = weather[1];

        const temperatureElement = document.createElement("h3");
        temperatureElement.textContent =
            formatTemperature(hourly.temperature_2m[i]);

        const rainElement = document.createElement("p");
        rainElement.style.marginTop = "10px";
        rainElement.textContent =
            (hourly.precipitation_probability[i] ?? 0) + "% rain";

        card.append(
            timeElement,
            iconElement,
            temperatureElement,
            rainElement
        );

        container.appendChild(card);
    });
}

// ======================================
// WEEKLY FORECAST
// ======================================

function renderWeekly(data) {

    const container = document.getElementById("weeklyForecast");

    const daily = data.daily;

    container.innerHTML = "";

    daily.time.forEach((date, index) => {

        const weather = getWeatherInfo(daily.weather_code[index]);

        const row = document.createElement("div");

        row.className = "week-row";

        const day = document.createElement("div");
        day.className = "week-day";
        day.textContent = formatDay(date, index);

        const condition = document.createElement("div");
        condition.className = "week-weather";
        condition.textContent = weather[0];

        const icon = document.createElement("div");
        icon.className = "week-icon";
        icon.textContent = weather[1];

        const temperature = document.createElement("div");
        temperature.className = "week-temp";

        temperature.textContent =
            `${formatTemperature(daily.temperature_2m_max[index])} / ${formatTemperature(daily.temperature_2m_min[index])}`;

        row.append(day, condition, icon, temperature);

        container.appendChild(row);
    });
}

// ======================================
// RECENT CITY HISTORY
// ======================================

function saveRecentCity(city, country, lat, lon, timezone) {

    recentCities = recentCities.filter(
        item => item.city.toLowerCase() !== city.toLowerCase()
    );

    recentCities.unshift({
        city,
        country,
        lat,
        lon,
        timezone
    });

    recentCities = recentCities.slice(0, 5);

    localStorage.setItem(
        "recentCities",
        JSON.stringify(recentCities)
    );
}

function renderRecentCities() {

    const container = document.getElementById("recentCities");

    container.innerHTML = "";

    if (recentCities.length === 0) {

        container.textContent = "No recent searches";

        return;
    }

    recentCities.forEach(place => {

        const button = document.createElement("button");

        button.className = "recent-city";
        button.textContent = `📍 ${place.city}`;

        button.addEventListener("click", () => {

            loadWeather(
                place.lat,
                place.lon,
                place.city,
                place.country,
                place.timezone
            );

        });

        container.appendChild(button);
    });
}

// ======================================
// TEMPERATURE UNIT TOGGLE
// ======================================

unitToggle.addEventListener("click", () => {

    currentUnit = currentUnit === "C" ? "F" : "C";

    unitToggle.textContent =
        currentUnit === "C" ? "°C / °F" : "°F / °C";

    if (currentWeatherData) {
        renderDashboard();
    }
});

// ======================================
// SEARCH BUTTON
// ======================================

searchForm.addEventListener("submit", event => {

    event.preventDefault();

    searchCity(cityInput.value.trim());

});

// ======================================
// CURRENT LOCATION
// ======================================

locationBtn.addEventListener("click", () => {

    if (!navigator.geolocation) {

        showStatus("Geolocation is not supported by your browser.", true);

        return;
    }

    showStatus("Getting your current location...");

    navigator.geolocation.getCurrentPosition(

        async position => {

            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            try {

                const url =
                    `${GEO_URL}?latitude=${lat}&longitude=${lon}&count=1&language=en&format=json`;

                const response = await fetch(url);

                const data = await response.json();

                const place = data.results?.[0];

                await loadWeather(
                    lat,
                    lon,
                    place?.name || "My Location",
                    place?.country || "Current Location",
                    place?.timezone
                );

            } catch (error) {

                await loadWeather(
                    lat,
                    lon,
                    "My Location",
                    "Current Location",
                    "auto"
                );
            }
        },

        error => {

            showStatus(
                "Location access denied or unavailable. Search a city instead.",
                true
            );

        }
    );
});

// ======================================
// CLEAR SEARCH HISTORY
// ======================================

document.getElementById("clearHistory").addEventListener("click", () => {

    recentCities = [];

    localStorage.removeItem("recentCities");

    renderRecentCities();

});

// ======================================
// INITIALIZE DASHBOARD
// ======================================

renderRecentCities();

searchCity("Kadapa");
