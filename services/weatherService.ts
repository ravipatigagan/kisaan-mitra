import { WeatherData } from "../types";

export async function getCurrentWeather(lat: number, lon: number): Promise<WeatherData> {
  try {
    // Open-Meteo is a free weather API that requires no key.
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,precipitation&daily=precipitation_probability_max&timezone=auto`;
    
    const response = await fetch(url);
    if (!response.ok) throw new Error("Weather service unavailable");
    
    const data = await response.json();
    
    // Simple WMO weather code mapping
    const code = data.current.weather_code;
    let condition = "Clear";
    if (code > 0 && code < 3) condition = "Partly Cloudy";
    else if (code >= 3 && code < 45) condition = "Cloudy/Foggy";
    else if (code >= 45 && code < 51) condition = "Drizzle";
    else if (code >= 51 && code < 80) condition = "Rain";
    else if (code >= 80 && code < 95) condition = "Showers";
    else if (code >= 95) condition = "Thunderstorm";

    return {
      temp: data.current.temperature_2m,
      condition: condition,
      rainProb: data.daily.precipitation_probability_max?.[0] || 0,
      humidity: data.current.relative_humidity_2m
    };
  } catch (e) {
    console.error("Weather fetch failed, using fallback", e);
    // Fallback if offline or API fails
    return {
      temp: 30,
      condition: 'Sunny (Offline)',
      rainProb: 0,
      humidity: 50
    };
  }
}