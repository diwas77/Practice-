
// ===================================
// ATMOS WEATHER FORECAST APPLICATION
// ===================================

// Selecting HTML elements
const searchForm = document.querySelector(".search");
const searchInput = document.querySelector(".search input");

const place = document.querySelector(".current h1");
const dateText = document.querySelector(".date");
const temperature = document.querySelector(".temperature");
const condition = document.querySelector(".condition");
const weatherIcon = document.querySelector(".weather-icon");
const highLow = document.querySelector(".high-low");

const stats = document.querySelectorAll(".stat h3");
const hourlyContainer = document.querySelector(".hourly");
const weeklyContainer = document.querySelector(".bottom .card");
const sunrise = document.querySelector(".sun-times div:first-child h3");
const sunset = document.querySelector(".sun-times div:last-child h3");

// Status message
const status = document.createElement("p");
status.style.cssText = "font-size:12px;color:#91a3b8;margin-top:12px;";
document.querySelector(".current").appendChild(status);


// ===================================
// WEATHER CONDITION FUNCTION
// ===================================

function getWeatherInfo(code) {

    const weather = {
        0: ["Clear Sky", "☀️"],
        1: ["Mainly Clear", "🌤️"],
        2: ["Partly Cloudy", "⛅"],
        3: ["Overcast", "☁️"],
        45: ["Foggy", "🌫️"],
        48: ["Foggy", "🌫️"],
        51: ["Light Drizzle", "🌦️"],
        53: ["Drizzle", "🌦️"],
        55: ["Heavy Drizzle", "🌧️"],
        61: ["Light Rain", "🌦️"],
        63: ["Moderate Rain", "🌧️"],
        65: ["Heavy Rain", "🌧️"],
        71: ["Light Snow", "🌨️"],
        73: ["Snow", "❄️"],
        75: ["Heavy Snow", "❄️"],
        80: ["Rain Showers", "🌦️"],
        81: ["Rain Showers", "🌧️"],
        82: ["Heavy Showers", "🌧️"],
        95: ["Thunderstorm", "⛈️"],
        96: ["Thunderstorm", "⛈️"],
        99: ["Heavy Thunderstorm", "⛈️"]
    };

    return weather[code] || ["Variable Weather", "🌤️"];
}


// ===================================
// SEARCH CITY AND GET COORDINATES
// ===================================

async function getCityCoordinates(city) {

    const url =
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to search for this city.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Try another city.");
    }

    return data.results[0];
}


// ===================================
// GET WEATHER DATA
// ===================================

async function getWeather(latitude, longitude) {

    const url = new URL(
        "https://api.open-meteo.com/v1/forecast"
    );

    url.search = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,

        current:
            "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",

        hourly:
            "temperature_2m,precipitation_probability,weather_code",

        daily:
            "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset",

        timezone: "auto",
        forecast_days: "7"
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to fetch weather information.");
    }

    return await response.json();
}


// ===================================
// UPDATE CURRENT WEATHER
// ===================================

function updateCurrentWeather(data, city) {

    const current = data.current;
    const daily = data.daily;

    const [description, icon] =
        getWeatherInfo(current.weather_code);

    place.textContent =
        `${city.name}, ${city.country}`;

    dateText.textContent =
        new Date(current.time).toLocaleString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });

    temperature.innerHTML =
        `${Math.round(current.temperature_2m)}<small>°C</small>`;

    condition.textContent = description;
    weatherIcon.textContent = icon;

    highLow.textContent =
        `H: ${Math.round(daily.temperature_2m_max[0])}° · L: ${Math.round(daily.temperature_2m_min[0])}°`;

    // Weather highlights

    stats[0].textContent =
        `${current.relative_humidity_2m}%`;

    stats[1].textContent =
        `${Math.round(current.wind_speed_10m)} km/h`;

    stats[2].textContent =
        `${Math.round(current.apparent_temperature)}°C`;

    const currentHourIndex = data.hourly.time.findIndex(
        time => time === current.time.slice(0, 13) + ":00"
    );

    const index = currentHourIndex >= 0 ? currentHourIndex : 0;

    stats[3].textContent =
        `${data.hourly.precipitation_probability[index] ?? 0}%`;

    // Sunrise and sunset

    sunrise.textContent =
        formatTime(daily.sunrise[0]);

    sunset.textContent =
        formatTime(daily.sunset[0]);
}


// ===================================
// FORMAT TIME
// ===================================

function formatTime(value) {

    return new Date(value).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit"
    });
}


// ===================================
// UPDATE HOURLY FORECAST
// ===================================

function updateHourlyForecast(data) {

    const current = data.current;

    let startIndex = data.hourly.time.findIndex(
        time => time === current.time.slice(0, 13) + ":00"
    );

    if (startIndex < 0) startIndex = 0;

    hourlyContainer.innerHTML = "";

    for (let i = startIndex; i < startIndex + 6; i++) {

        const [description, icon] =
            getWeatherInfo(data.hourly.weather_code[i]);

        const time = i === startIndex
            ? "Now"
            : new Date(data.hourly.time[i]).toLocaleTimeString(
                "en-US",
                { hour: "numeric" }
            );

        const hourCard = document.createElement("div");

        hourCard.className = "hour";

        hourCard.innerHTML = `
            <p>${time}</p>
            <span title="${description}">${icon}</span>
            <h3>${Math.round(data.hourly.temperature_2m[i])}°</h3>
        `;

        hourlyContainer.appendChild(hourCard);
    }
}


// ===================================
// UPDATE WEEKLY FORECAST
// ===================================

function updateWeeklyForecast(data) {

    const daily = data.daily;

    weeklyContainer.innerHTML = `
        <div class="eyebrow">Daily outlook</div>
    `;

    for (let i = 0; i < daily.time.length; i++) {

        const [description, icon] =
            getWeatherInfo(daily.weather_code[i]);

        const day = i === 0
            ? "Today"
            : new Date(daily.time[i] + "T12:00:00")
                .toLocaleDateString("en-US", {
                    weekday: "long"
                });

        const row = document.createElement("div");

        row.className = "week-row";

        row.innerHTML = `
            <span>${day}</span>
            <span title="${description}">${icon}</span>
            <span>${Math.round(daily.temperature_2m_min[i])}°</span>
            <strong>${Math.round(daily.temperature_2m_max[i])}°</strong>
        `;

        weeklyContainer.appendChild(row);
    }
}


// ===================================
// MAIN WEATHER FUNCTION
// ===================================

async function loadWeather(cityName) {

    try {

        status.textContent = "Loading weather information...";

        // Get city coordinates

        const city = await getCityCoordinates(cityName);

        // Get actual weather

        const weatherData = await getWeather(
            city.latitude,
            city.longitude
        );

        // Update frontend

        updateCurrentWeather(weatherData, city);

        updateHourlyForecast(weatherData);

        updateWeeklyForecast(weatherData);

        status.textContent = "Live weather updated successfully.";

    }

    catch (error) {

        status.textContent = error.message;

        console.error(error);

    }
}


// ===================================
// SEARCH BUTTON EVENT
// ===================================

searchForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const city = searchInput.value.trim();

    if (city) {

        loadWeather(city);

    }

});


// ===================================
// DEFAULT CITY
// ===================================

loadWeather("Itahari");
