# Weatherly

A weather web app built with React and TypeScript. Search for a city or use your current location to see the weather now, an hourly and 16-day forecast, what to wear, and air quality. Save favorite cities, compare two cities side by side, share a link to a city, and install the app to use it offline.

**[Live demo](https://denysenkostas.github.io/weatherly-app/)**

![Weatherly on a desktop in the dark theme](docs/screenshots/desktop-dark.png)

## Features

**Weather**

- Current weather: temperature, feels like, humidity, wind speed, gusts and direction, pressure, UV index, visibility (poor, moderate, good)
- Comparison with yesterday at the same hour ("3° colder than yesterday")
- Today's high against the climate normal for the date (1991–2020), when it differs by 3°C or more
- Rain and snow in the next 2 hours ("Rain expected around 14:15")
- Hazards in the next two days: icy roads, strong gusts, thunderstorms, heavy rain or snow, severe cold, extreme heat, frost (the app's own estimate from the forecast, not official warnings)
- Sunrise, sunset, and daylight progress; the moon phase (calculated locally)
- 16-day forecast with daily highs, lows, and chance of precipitation
- 16-day overview: each day's low–high range as a bar on one temperature scale, with the current temperature on today's bar
- Days with an uncertain high, marked with "≈" and a range ("High from -2° to 5°"), when the runs of an ensemble forecast differ by 5°C or more
- Summary of the selected day: sunrise and sunset (or polar night / polar day), highest UV index, total precipitation with a link to the precipitation map of that day, strongest wind and gusts
- What to wear: for the morning, afternoon, and evening of the selected day by the "feels like" temperature, plus an umbrella, waterproof shoes, a hood, or sun protection when the forecast calls for them
- Hourly forecast for each day with a chart: temperature, feels like, wind (speed and direction), or precipitation in mm
- The best hours of a day to be outside, marked in the hourly forecast when the conditions differ noticeably during the day
- Air quality: European AQI, PM2.5, PM10, and pollen in season (Europe), with color bars for the next 24 hours when the air or pollen gets worse
- Day and night weather icons, background tinted by the current sky

**Cities**

- City search with debounced autocomplete and keyboard navigation; Ukrainian queries also find places that are only listed in Latin script (official transliteration)
- Recent cities when you focus the empty search field
- Current location via the browser's geolocation
- Opens the last viewed city on start
- Shareable links: the city is kept in the address (`?lat=…&lon=…`); the Share button opens the system share sheet or copies the link
- Favorite cities with their current temperature: remove from the chip, reorder by dragging (or Alt + ←/→)
- On phones, swipe the weather card to go between your location and favorite cities
- Comparison of two cities side by side: the weather now, an hourly temperature chart (in each city's local time), and the 16-day ranges; the second city is kept in the link too (`&vs=…`)

**App**

- Installable PWA; the app and the last forecast work offline. Home screen shortcuts (Android, desktop): My location and Search for a city
- Refreshes stale data when you return to the tab
- °C / °F, m/s / km/h, and hPa / mmHg units; 12- or 24-hour clock (auto: by the app language)
- Keyboard shortcuts: `/` focuses the search, ← / → select the previous or next day
- Animation setting: auto (follows the system's reduced motion), on, or off
- Light and dark themes, EN / UA languages
- Responsive layout from phones to wide desktops
- Skeletons that match the loaded cards, so nothing jumps
- About window with the features and data sources

## Screenshots

| Light theme | Comparison of two cities |
|-------------|--------------------------|
| ![Weatherly on a desktop in the light theme](docs/screenshots/desktop-light.png) | ![Poltava and Kyiv compared side by side](docs/screenshots/compare.png) |

![Weatherly on a phone: the dark theme and the 16-day overview in the light theme](docs/screenshots/mobile.png)

Screenshots are taken with made-up weather data.

## Tech Stack

- React 19
- TypeScript
- Vite
- SCSS Modules
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) (Workbox) for the service worker and manifest
- [@meteocons/svg](https://github.com/basmilius/meteocons) and [@meteocons/svg-static](https://github.com/basmilius/meteocons) for weather icons (still copies when animation is off)
- Vitest and Testing Library for tests
- Playwright for end-to-end tests (in the installed Chrome, against mocked APIs)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173/weatherly-app/](http://localhost:5173/weatherly-app/) in your browser.

The service worker is only active in a production build: use `npm run build` and `npm run preview`, then open [http://localhost:4173/weatherly-app/](http://localhost:4173/weatherly-app/).

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview production build locally |
| `npm test` | Run tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:e2e` | Build, then run the end-to-end tests (Playwright) |
| `npm run lint` | Run ESLint |
| `npm run format` | Format source files with Prettier |
| `npm run format:check` | Check formatting with Prettier |

## APIs

No API keys required.

| Service | Purpose |
|---------|---------|
| [Open-Meteo Forecast](https://open-meteo.com/) | Current weather, precipitation for the next 2 hours, hourly and daily forecast, yesterday's temperatures |
| [Open-Meteo Historical Weather](https://open-meteo.com/en/docs/historical-weather-api) | Daily highs of 1991–2020 (ERA5) for the climate normal |
| [Open-Meteo Ensemble](https://open-meteo.com/en/docs/ensemble-api) | 51 runs of the ECMWF ensemble for the uncertainty of the daily highs |
| [Open-Meteo Air Quality](https://open-meteo.com/en/docs/air-quality-api) | European AQI, particulate matter, and pollen |
| [Open-Meteo Geocoding](https://open-meteo.com/en/docs/geocoding-api) | City search |
| [Nominatim](https://nominatim.openstreetmap.org/) | Reverse geocoding (city name from coordinates) |

## Project Structure

```
e2e/              # End-to-end tests and the fake API answers they use
docs/screenshots/ # Screenshots for this README
public/           # Favicon, PWA icons, shortcut icons, and the link preview image
src/
├── components/   # UI components, each in its own folder with a skeleton where needed
├── hooks/        # Data fetching and app state (weather, favorites, units, theme…)
├── locales/      # EN / UA translations
├── styles/       # Shared SCSS: breakpoints, skeleton and scrollbar mixins
├── test/         # Test setup
├── types/        # TypeScript interfaces
└── utils/        # Weather codes and icons, charts, coordinates, air quality…
```

Tests live next to the code they cover (`*.test.ts`, `*.test.tsx`).

## Deployment

Every push to `master` and every pull request run GitHub Actions: lint, formatting check, tests, end-to-end tests, and build; a push to `master` then deploys to GitHub Pages. Dependabot opens monthly pull requests with dependency and GitHub Actions updates. The base path is configured in `vite.config.ts` as `/weatherly-app/`.

## License

[MIT](LICENSE) © Stanislav Denysenko
