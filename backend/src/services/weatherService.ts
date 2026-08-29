export type WeatherIcon =
  | "clear"
  | "clouds"
  | "rain"
  | "drizzle"
  | "thunderstorm"
  | "snow"
  | "mist";

export interface Weather {
  temperature: number;
  location: string;
  condition: string;
  icon: WeatherIcon;
  humidity: number;
  windSpeed: number;
  feelsLike: number;
}

const location = process.env.WEATHER_LOCATION || "Quezon City, PH";
const apiKey = process.env.OPENWEATHER_API_KEY;

/**
 * Returns weather matching the API contract shape. Defaults to a plausible
 * demo reading. If OPENWEATHER_API_KEY is set, a real provider call can
 * replace the mock below without touching the route/controller.
 */
export async function getWeather(): Promise<Weather> {
  if (apiKey) {
    // TODO: real OpenWeather fetch, e.g.:
    // const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(location)}&units=metric&appid=${apiKey}`;
    // const res = await fetch(url);
    // const data = await res.json();
    // ...map `data` to the Weather shape below, with the same mock as a catch-fallback.
    // Falling through to the mock keeps this endpoint reliable until that's wired up.
  }

  return getMockWeather();
}

function getMockWeather(): Weather {
  return {
    temperature: 25.2,
    location,
    condition: "Overcast clouds",
    icon: "clouds",
    humidity: 94,
    windSpeed: 5.8,
    feelsLike: 26.3,
  };
}
