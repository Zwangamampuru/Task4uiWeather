/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from "react";
import "../Styles/global.css";
type Weather = {
  temperature: number;
  windspeed: number;
  weathercode: number;
  time: string;
  humidity?: number;
};

type Forecast = {
  time: string;
  temperature: number;
  weathercode: number;
};

type DailyForecast = {
  date: string;
  temperature: number;
  weathercode: number;
};

const WeatherApp: React.FC = () => {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [hourlyForecast, setHourlyForecast] = useState<Forecast[]>([]);
  const [dailyForecast, setDailyForecast] = useState<DailyForecast[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [city, setCity] = useState("Your Location");
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Load saved theme
  useEffect(() => {
    const saved = localStorage.getItem("theme");
    if (saved) setTheme(saved as "light" | "dark");
  }, []);

  useEffect(() => {
    document.body.className = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Auto-detect weather by geolocation
  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        await fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
      },
      (geoError) => {
        setError(geoError.message);
        setLoading(false);
      }
    );
  }, []);

  const fetchWeatherByCoords = async (lat: number, lon: number) => {
    try {
      setLoading(true);
      setError(null);

      // Fetch current + hourly + daily weather
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,weathercode,relativehumidity_2m&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`
      );
      if (!res.ok) throw new Error("Failed to fetch weather data");
      const data = await res.json();

      // Current weather
      setWeather({
        temperature: data.current_weather.temperature,
        windspeed: data.current_weather.windspeed,
        weathercode: data.current_weather.weathercode,
        time: data.current_weather.time,
        humidity: data.hourly.relativehumidity_2m[0],
      });

      // Hourly forecast for next 12 hours
      const hourlyData = data.hourly.time.slice(0, 12).map((t: string, i: number) => ({
        time: t,
        temperature: data.hourly.temperature_2m[i],
        weathercode: data.hourly.weathercode ? data.hourly.weathercode[i] : 0,
      }));
      setHourlyForecast(hourlyData);

      // Daily forecast for 7 days
      const dailyData = data.daily.time.map((t: string, i: number) => ({
        date: t,
        temperature: (data.daily.temperature_2m_max[i] + data.daily.temperature_2m_min[i]) / 2,
        weathercode: data.daily.weathercode[i],
      }));
      setDailyForecast(dailyData);

      // Reverse geocoding
      const geoRes = await fetch(
        `https://geocode.maps.co/reverse?lat=${lat}&lon=${lon}`
      );
      const geoData = await geoRes.json();
      if (geoData && geoData.address) {
        setCity(
          geoData.address.city ||
          geoData.address.town ||
          geoData.address.village ||
          "Unknown"
        );
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchWeatherByCity = async (cityName: string) => {
    try {
      setLoading(true);
      setError(null);

      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${cityName}&count=1`
      );
      const geoData = await geoRes.json();
      if (!geoData.results || geoData.results.length === 0) throw new Error("City not found");

      const { latitude, longitude, name } = geoData.results[0];
      setCity(name);
      await fetchWeatherByCoords(latitude, longitude);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getWeatherIcon = (code: number) => {
    if ([0].includes(code)) return "☀️";
    if ([1, 2, 3].includes(code)) return "⛅";
    if ([45, 48].includes(code)) return "🌫";
    if ([51, 53, 55, 61, 63, 65].includes(code)) return "🌧";
    if ([71, 73, 75, 77].includes(code)) return "❄️";
    if ([95, 96, 99].includes(code)) return "⛈";
    return "🌡";
  };

  return (
    <div className={`wrapper ${theme}`}>
      <div className="sidebar">
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) {
              fetchWeatherByCity(query);
              setQuery("");
            }
          }}
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city..."
          />
          <button type="submit">🔍</button>
        </form>

        {weather && (
          <>
            <div className="weather-icon">
              <span style={{ fontSize: "3rem" }}>
                {getWeatherIcon(weather.weathercode)}
              </span>
            </div>

            <div className="temperature">
              <h1 id="temp">{Math.round(weather.temperature)}</h1>
              <span className="temp-unit">°C</span>
            </div>

            <div className="date-time">
              <p>{new Date(weather.time).toLocaleString()}</p>
            </div>

            <div className="highlights">
              <div className="card2">
                <div className="card-heading">Temperature</div>
                <div className="content">
                  <p>{Math.round(weather.temperature)} °C</p>
                </div>
              </div>
              <div className="card2">
                <div className="card-heading">Humidity</div>
                <div className="content">
                  <p>{weather.humidity ?? "N/A"} %</p>
                </div>
              </div>
              <div className="card2">
                <div className="card-heading">Wind Speed</div>
                <div className="content">
                  <p>{weather.windspeed} km/h</p>
                </div>
              </div>
              <div className="card2">
                <div className="card-heading">Condition</div>
                <div className="content">
                  <p>{getWeatherIcon(weather.weathercode)}</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="main">
        <nav>
          <button
            className="theme-toggle"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          >
            Toggle {theme === "light" ? "🌙 Dark" : "☀️ Light"} Mode
          </button>
        </nav>

        <h1>🌦 Weather App - {city}</h1>

        {loading && <p>Loading...</p>}
        {error && <p style={{ color: "red" }}>❌ {error}</p>}

        {hourlyForecast.length > 0 && (
          <>
            <h2 className="highlights heading">Next 12 Hours</h2>
            <div className="cards">
              {hourlyForecast.map((f, idx) => (
                <div className="card" key={idx}>
                  <h2>{new Date(f.time).getHours()}:00</h2>
                  <div className="card-icon" style={{ fontSize: "1.5rem" }}>
                    {getWeatherIcon(f.weathercode)}
                  </div>
                  <div className="day-temp">{Math.round(f.temperature)} °C</div>
                </div>
              ))}
            </div>
          </>
        )}

        {dailyForecast.length > 0 && (
          <>
            <h2 className="highlights heading">7-Day Forecast</h2>
            <div className="cards">
              {dailyForecast.map((d, idx) => (
                <div className="card" key={idx}>
                  <h2>{new Date(d.date).toLocaleDateString(undefined, { weekday: "short" })}</h2>
                  <div className="card-icon" style={{ fontSize: "1.5rem" }}>
                    {getWeatherIcon(d.weathercode)}
                  </div>
                  <div className="day-temp">{Math.round(d.temperature)} °C</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default WeatherApp;
