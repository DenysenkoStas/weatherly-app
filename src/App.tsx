import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useLanguage } from './hooks/useLanguage'
import { useTheme } from './hooks/useTheme'
import { useGeocoding } from './hooks/useGeocoding'
import { useWeather } from './hooks/useWeather'
import { useGeolocation } from './hooks/useGeolocation'
import { useReverseGeocoding } from './hooks/useReverseGeocoding'
import { loadLastLocation, saveLastLocation } from './hooks/useLastLocation'
import { useRefreshWhenStale } from './hooks/useRefreshWhenStale'
import { useAirQuality } from './hooks/useAirQuality'
import { useUnits } from './hooks/useUnits'
import { MotionContext, useMotion } from './hooks/useMotion'
import { ClockContext, getClock, useTimeFormat } from './hooks/useTimeFormat'
import { usePressureUnit } from './hooks/usePressureUnit'
import { Header, HeaderActions } from './components/Header'
import { CityView } from './components/CityView'
import type { CityForecast, CityNow } from './components/CityView'
import { SearchBar } from './components/SearchBar'
import { FavoritesList } from './components/FavoritesList'
import { SwipeDots } from './components/SwipeDots'
import { EmptyState } from './components/EmptyState'
import { Footer } from './components/Footer'
import { CompareView } from './components/CompareView'
import { useFavorites, makeFavoriteId } from './hooks/useFavorites'
import { useFavoritesWeather } from './hooks/useFavoritesWeather'
import { useRecentCities } from './hooks/useRecentCities'
import { useHighSpread } from './hooks/useHighSpread'
import { useNormalHigh } from './hooks/useNormalHigh'
import { useSwipe } from './hooks/useSwipe'
import type { SwipeStep } from './hooks/useSwipe'
import { useMediaQuery } from './hooks/useMediaQuery'
import { useShouldAnimateFor } from './hooks/useMotion'
import { getSwipeIndex, getSwipeStops, getSwipeTarget } from './utils/swipeStops'
import type { Coords, FavoriteCity, GeoResult } from './types'
import {
  getPlaceName,
  getSky,
  getWeatherLabel,
  parseCompareParam,
  parseLaunchAction,
  parseLocationParams,
  withCompareParam,
  withLocationParams,
  withoutLaunchAction,
} from './utils'
import a11y from './styles/a11y.module.scss'
import layout from './styles/layout.module.scss'
import styles from './App.module.scss'

const MOBILE_QUERY = '(max-width: 1079px)'

const MAX_RECENT_SHOWN = 5

const COMPARE_BUTTON_ID = 'compare-open'

function App() {
  // A PWA shortcut; read once, the address loses it right away
  const [launchAction] = useState(() => parseLaunchAction(window.location.search))
  // On start: a city from the link, then the last viewed city, then geolocation
  const [initialLocation] = useState(
    () => parseLocationParams(window.location.search) ?? loadLastLocation(),
  )
  const { language, toggleLanguage, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const { units, setTemperatureUnit, setWindUnit } = useUnits()
  const { motion, setMotion } = useMotion()
  const { timeFormat, setTimeFormat } = useTimeFormat()
  const { pressureUnit, setPressureUnit } = usePressureUnit()
  const clock = useMemo(() => getClock(timeFormat, language), [timeFormat, language])
  const { results, loading: geoLoading, error: geoError, search, reset } = useGeocoding(language)
  const {
    weather,
    forecast,
    hourly,
    minutely,
    timezone,
    updatedAt,
    units: weatherUnits,
    fromCache: weatherFromCache,
    yesterday,
    loading: weatherLoading,
    refreshing: weatherRefreshing,
    error: weatherError,
    fetch: fetchWeather,
  } = useWeather()
  const {
    latitude,
    longitude,
    loading: geolocLoading,
    denied: geolocDenied,
    supported: geolocSupported,
    request: requestGeolocation,
  } = useGeolocation({ auto: !initialLocation || launchAction === 'locate' })
  const { cityName: fetchedName, fetchCityName } = useReverseGeocoding(language)
  const { airQuality, loading: airQualityLoading, fetch: fetchAirQuality } = useAirQuality()
  const { favorites, isFavorite, toggleFavorite, removeFavorite, reorderFavorites } = useFavorites()
  const { recentCities, addRecentCity, clearRecentCities } = useRecentCities()

  // Names of the places the user picked, by place id: they win over the reverse geocoding (see
  // `placeNames`). Kept when the recent cities are cleared or a favorite is removed; a search
  // pick wins over an older favorite's name
  const [placeNames, setPlaceNames] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      [...favorites, ...[...recentCities].reverse()].map((city) => [
        makeFavoriteId(city.latitude, city.longitude),
        city.name,
      ]),
    ),
  )
  const rememberPlaceName = useCallback(
    (city: { latitude: number; longitude: number; name: string }) => {
      const id = makeFavoriteId(city.latitude, city.longitude)
      setPlaceNames((prev) => (prev[id] === city.name ? prev : { ...prev, [id]: city.name }))
    },
    [],
  )

  const [selectedCoords, setSelectedCoords] = useState<Coords | null>(initialLocation)

  // Comparison mode: null — off; { coords: null } — the second city is being chosen
  // `focus`: changed when the button the user pressed is gone (open, choose, remove), so the
  // comparison takes the focus; 0 for a change from elsewhere (a link, the search, a chip)
  const [compare, setCompare] = useState<{ coords: Coords | null; focus?: number } | null>(() => {
    const coords = parseCompareParam(window.location.search)
    return coords ? { coords } : null
  })
  const compareCoords = compare?.coords ?? null
  const {
    weather: secondWeather,
    forecast: secondForecast,
    hourly: secondHourly,
    timezone: secondTimezone,
    yesterday: secondYesterday,
    loading: secondLoading,
    error: secondError,
    fetch: fetchSecondWeather,
  } = useWeather()
  const { cityName: secondFetchedName, fetchCityName: fetchSecondName } =
    useReverseGeocoding(language)
  const secondKnownName = getPlaceName(
    placeNames,
    compareCoords ? makeFavoriteId(compareCoords.lat, compareCoords.lon) : null,
    language,
  )
  const secondName = secondKnownName ?? secondFetchedName

  // The "My location" shortcut: the last city stays on screen until the position arrives,
  // like after the location button; a city picked meanwhile cancels it
  const [followLocation, setFollowLocation] = useState(
    launchAction === 'locate' && !!initialLocation,
  )

  const geoCoords = useMemo<Coords | null>(
    () => (latitude !== null && longitude !== null ? { lat: latitude, lon: longitude } : null),
    [latitude, longitude],
  )

  if (followLocation && !geolocLoading) {
    setFollowLocation(false)
    if (geoCoords) setSelectedCoords(null)
  }

  const displayCoords = useMemo(() => selectedCoords ?? geoCoords, [selectedCoords, geoCoords])
  const knownName = getPlaceName(
    placeNames,
    displayCoords ? makeFavoriteId(displayCoords.lat, displayCoords.lon) : null,
    language,
  )
  const cityName = knownName ?? fetchedName

  const locationKey = displayCoords ? `${displayCoords.lat}:${displayCoords.lon}` : ''
  const [daySelection, setDaySelection] = useState({ locationKey: '', index: 0 })

  if (locationKey !== daySelection.locationKey) {
    setDaySelection({ locationKey, index: 0 })
  }

  // A refresh may bring fewer days than were on screen
  const selectedDayIndex = Math.min(daySelection.index, (forecast?.time.length ?? 1) - 1)
  const setSelectedDayIndex = useCallback((index: number) => {
    setDaySelection((prev) => ({ ...prev, index }))
  }, [])

  // Units the weather was last requested in: a city change reads them without refetching on unit changes
  const unitsRef = useRef(units)

  // New units: refetch the same place in the background, the open-meteo API converts for us
  useEffect(() => {
    if (unitsRef.current === units) return
    unitsRef.current = units
    if (!displayCoords) return
    // While a new city is still loading, keep its skeleton instead of the previous city's data
    void fetchWeather(displayCoords.lat, displayCoords.lon, { silent: !weatherLoading, units })
  }, [units, displayCoords, weatherLoading, fetchWeather])

  useEffect(() => {
    if (!compareCoords) return
    void fetchSecondWeather(compareCoords.lat, compareCoords.lon, { units })
  }, [compareCoords, units, fetchSecondWeather])

  useEffect(() => {
    if (!compareCoords || secondKnownName) return
    void fetchSecondName(compareCoords.lat, compareCoords.lon)
  }, [compareCoords, secondKnownName, fetchSecondName])

  useEffect(() => {
    if (!displayCoords) return
    void fetchWeather(displayCoords.lat, displayCoords.lon, { units: unitsRef.current })
    void fetchAirQuality(displayCoords.lat, displayCoords.lon)
    saveLastLocation(displayCoords)
  }, [displayCoords, fetchWeather, fetchAirQuality])

  // Keep the address bar shareable; replaceState, so city changes don't flood the history
  useEffect(() => {
    const href = withCompareParam(
      withLocationParams(withoutLaunchAction(window.location.href), displayCoords),
      compareCoords,
    )
    if (href !== window.location.href) {
      window.history.replaceState(window.history.state, '', href)
    }
  }, [displayCoords, compareCoords])

  useEffect(() => {
    const place = compareCoords && secondName ? `${cityName} / ${secondName}` : cityName
    document.title = displayCoords && cityName ? `${place} — ${t.appName}` : t.appName
  }, [displayCoords, cityName, compareCoords, secondName, t.appName])

  useEffect(() => {
    if (!displayCoords || knownName) return
    void fetchCityName(displayCoords.lat, displayCoords.lon)
  }, [displayCoords, knownName, fetchCityName])

  const handleSearch = useCallback(
    (query: string) => {
      void search(query)
    },
    [search],
  )

  const handleSelectCity = useCallback(
    (city: GeoResult) => {
      reset()
      addRecentCity(city)
      rememberPlaceName(city)
      if (compare) {
        setCompare({ coords: { lat: city.latitude, lon: city.longitude } })
        return
      }
      setFollowLocation(false)
      setSelectedCoords({ lat: city.latitude, lon: city.longitude })
    },
    [reset, addRecentCity, rememberPlaceName, compare],
  )

  const currentFavoriteId = displayCoords
    ? makeFavoriteId(displayCoords.lat, displayCoords.lon)
    : null

  // The city on screen and the favorites next to the search are already at hand
  const shownRecentCities = useMemo(
    () =>
      recentCities
        .filter((city) => {
          const id = makeFavoriteId(city.latitude, city.longitude)
          return id !== currentFavoriteId && !isFavorite(id)
        })
        .slice(0, MAX_RECENT_SHOWN),
    [recentCities, currentFavoriteId, isFavorite],
  )

  const handleToggleFavorite = useCallback(() => {
    if (!displayCoords || !cityName) return
    const city: FavoriteCity = {
      id: makeFavoriteId(displayCoords.lat, displayCoords.lon),
      name: cityName,
      latitude: displayCoords.lat,
      longitude: displayCoords.lon,
    }
    toggleFavorite(city)
  }, [displayCoords, cityName, toggleFavorite])

  // Keep the current city on screen until the new position arrives
  const handleLocate = useCallback(() => {
    requestGeolocation(() => setSelectedCoords(null))
  }, [requestGeolocation])

  const isViewingLocation = !selectedCoords && !!geoCoords

  const handleSelectFavorite = useCallback(
    (city: FavoriteCity) => {
      rememberPlaceName(city)
      setFollowLocation(false)
      setSelectedCoords({ lat: city.latitude, lon: city.longitude })
    },
    [rememberPlaceName],
  )

  // Back to the city's cards, with the focus on the button that opened the comparison
  // The focus goes back to the ⇄ button once it is rendered again: the city's card may still be
  // a skeleton (e.g. opened from a link with `vs`), and after Escape React renders after the next
  // animation frame. Not if the focus went somewhere else meanwhile
  const focusCompareButtonRef = useRef(false)
  const handleCloseCompare = useCallback(() => {
    focusCompareButtonRef.current = true
    setCompare(null)
  }, [])
  // A render with the comparison still open (begun before the close) only waits
  useEffect(() => {
    if (!focusCompareButtonRef.current || compare) return
    const button = document.getElementById(COMPARE_BUTTON_ID)
    if (document.activeElement && document.activeElement !== document.body) {
      focusCompareButtonRef.current = false
    } else if (button) {
      focusCompareButtonRef.current = false
      button.focus()
    }
  })

  // In comparison mode a favorite chip fills the second city
  const handleChipSelect = useCallback(
    (city: FavoriteCity) => {
      if (compare) {
        rememberPlaceName(city)
        setCompare({ coords: { lat: city.latitude, lon: city.longitude } })
      } else handleSelectFavorite(city)
    },
    [compare, handleSelectFavorite, rememberPlaceName],
  )

  // Mobile: a swipe on the current weather goes through the location and the favorites
  const swipeRef = useRef<HTMLDivElement>(null)
  const swipeStops = useMemo(
    () => getSwipeStops(geoCoords && makeFavoriteId(geoCoords.lat, geoCoords.lon), favorites),
    [geoCoords, favorites],
  )
  const swipeIndex = getSwipeIndex(swipeStops, isViewingLocation, currentFavoriteId)
  const isMobileLayout = useMediaQuery(MOBILE_QUERY)
  const swipeAnimates = useShouldAnimateFor(motion)
  const canSwipe = useCallback(
    (step: SwipeStep) => getSwipeTarget(swipeStops, swipeIndex, step) !== null,
    [swipeStops, swipeIndex],
  )
  const handleSwipe = useCallback(
    (step: SwipeStep) => {
      const target = getSwipeTarget(swipeStops, swipeIndex, step)
      if (target === null) return
      const stop = swipeStops[target]
      if (stop.kind === 'location') setSelectedCoords(null)
      else handleSelectFavorite(stop.city)
    },
    [swipeStops, swipeIndex, handleSelectFavorite],
  )
  useSwipe(swipeRef, {
    enabled: isMobileLayout && !compare && !!displayCoords && swipeStops.length > 0,
    animate: swipeAnimates,
    canSwipe,
    onSwipe: handleSwipe,
  })

  const error = weatherError || (geoError === 'fetch_failed' ? geoError : null)
  const searchErrorMessage = geoError ? t.errors[geoError as keyof typeof t.errors] : undefined

  // Same place: keep the data on screen and refresh in the background
  const handleRefresh = useCallback(() => {
    if (!displayCoords || weatherLoading) return
    void fetchWeather(displayCoords.lat, displayCoords.lon, { silent: true, units })
    void fetchAirQuality(displayCoords.lat, displayCoords.lon, { silent: true })
    if (compareCoords) {
      void fetchSecondWeather(compareCoords.lat, compareCoords.lon, { silent: true, units })
    }
  }, [
    displayCoords,
    weatherLoading,
    units,
    fetchWeather,
    fetchAirQuality,
    compareCoords,
    fetchSecondWeather,
  ])

  useRefreshWhenStale(updatedAt, handleRefresh)

  // Showing the offline copy: refresh as soon as the network is back
  useEffect(() => {
    if (!weatherFromCache) return
    window.addEventListener('online', handleRefresh)
    return () => window.removeEventListener('online', handleRefresh)
  }, [weatherFromCache, handleRefresh])

  // While re-locating from the header the current city stays visible
  const locatingFromScratch = geolocLoading && !displayCoords
  // Labels follow the data on screen, so a pending refetch never shows °F next to °C values
  const shownUnits = weatherUnits ?? units
  // Asked again with every update of the main forecast, so the chips are as fresh as the card
  const favoriteTemperatures = useFavoritesWeather(favorites, units.temperature, updatedAt)
  const normalHigh = useNormalHigh(displayCoords, forecast?.time[0])
  const highSpread = useHighSpread(displayCoords, updatedAt)
  const loadingNow =
    weatherLoading || locatingFromScratch || (!!displayCoords && (!weather || !cityName))
  const loadingForecast = weatherLoading || locatingFromScratch || (!!displayCoords && !forecast)
  const cityNow: CityNow | null =
    weather && cityName && updatedAt && !weatherLoading
      ? {
          name: cityName,
          weather,
          updatedAt,
          minutely,
          offline: weatherFromCache,
          refreshing: weatherRefreshing,
        }
      : null
  const cityForecast: CityForecast | null =
    forecast && hourly && timezone && displayCoords && !weatherLoading
      ? { daily: forecast, hourly, yesterday, timezone, coords: displayCoords }
      : null

  // Second-city candidates: favorites, then recent cities, without the city on screen
  const compareChoices = useMemo(() => {
    const recent: FavoriteCity[] = recentCities.map((city) => ({
      id: makeFavoriteId(city.latitude, city.longitude),
      name: city.name,
      latitude: city.latitude,
      longitude: city.longitude,
    }))
    const seen = new Set([currentFavoriteId])
    return [...favorites, ...recent]
      .filter((city) => {
        if (seen.has(city.id)) return false
        seen.add(city.id)
        return true
      })
      .slice(0, 8)
  }, [favorites, recentCities, currentFavoriteId])

  const showEmptyState = !displayCoords && !weatherLoading && !geolocLoading && !error

  // Read out by screen readers whenever it changes: loading, then the weather of the new place
  const weatherStatus = loadingNow
    ? t.loading_weather
    : cityNow
      ? [
          cityNow.name,
          `${Math.round(cityNow.weather.temperature_2m)}${t.temp_units[shownUnits.temperature]}`,
          getWeatherLabel(cityNow.weather.weather_code, t.weather, t.weather_unknown),
          cityNow.offline && t.offline,
        ]
          .filter(Boolean)
          .join(', ')
      : ''

  const sky = weather && displayCoords ? getSky(weather.weather_code, weather.is_day === 1) : null

  return (
    <MotionContext value={motion}>
      <ClockContext value={clock}>
        <div className={styles.app} data-sky={sky ?? undefined}>
          <Header
            title={t.appName}
            search={
              <SearchBar
                autoFocus={launchAction === 'search'}
                placeholder={t.searchPlaceholder}
                onSearch={handleSearch}
                onReset={reset}
                results={results}
                onSelect={handleSelectCity}
                loading={geoLoading}
                searchError={geoError}
                searchErrorMessage={searchErrorMessage}
                resultsMessage={t.cities_found}
                recentCities={shownRecentCities}
                onClearRecent={clearRecentCities}
                recentLabel={t.recent_cities}
                clearRecentLabel={t.clear_recent}
              />
            }
            favorites={
              <FavoritesList
                favorites={favorites}
                activeId={currentFavoriteId}
                temperatures={favoriteTemperatures}
                onSelect={handleChipSelect}
                onRemove={(city) => removeFavorite(city.id)}
                onReorder={reorderFavorites}
                t={t}
              />
            }
            actions={
              <HeaderActions
                geolocation={{
                  supported: geolocSupported,
                  denied: geolocDenied,
                  loading: geolocLoading,
                }}
                isViewingLocation={isViewingLocation}
                onLocate={handleLocate}
                settings={{
                  units,
                  onTemperatureChange: setTemperatureUnit,
                  onWindChange: setWindUnit,
                  pressureUnit,
                  onPressureChange: setPressureUnit,
                  timeFormat,
                  onTimeFormatChange: setTimeFormat,
                  motion,
                  onMotionChange: setMotion,
                }}
                theme={theme}
                onToggleTheme={toggleTheme}
                onToggleLanguage={toggleLanguage}
                t={t}
              />
            }
          />

          {compare && displayCoords ? (
            <main className={layout.layout}>
              <CompareView
                first={{
                  name: cityNow?.name ?? null,
                  weather: cityNow?.weather ?? null,
                  forecast: cityForecast?.daily ?? null,
                  hourly: cityForecast?.hourly ?? null,
                  timezone,
                  yesterday,
                }}
                second={
                  compare.coords
                    ? {
                        name: secondLoading ? null : secondName,
                        weather: secondLoading ? null : secondWeather,
                        forecast: secondLoading ? null : secondForecast,
                        hourly: secondLoading ? null : secondHourly,
                        timezone: secondLoading ? null : secondTimezone,
                        yesterday: secondLoading ? null : secondYesterday,
                        error: !!secondError,
                      }
                    : null
                }
                units={shownUnits}
                selectedDayIndex={selectedDayIndex}
                onSelectDay={setSelectedDayIndex}
                onClose={handleCloseCompare}
                focusKey={compare.focus ?? 0}
                onRemoveSecond={() =>
                  setCompare((prev) => ({ coords: null, focus: (prev?.focus ?? 0) + 1 }))
                }
                choices={compareChoices}
                onChoose={(city) => {
                  rememberPlaceName(city)
                  setCompare((prev) => ({
                    coords: { lat: city.latitude, lon: city.longitude },
                    focus: (prev?.focus ?? 0) + 1,
                  }))
                }}
                t={t}
              />
            </main>
          ) : showEmptyState ? (
            <main className={`${layout.layout} ${layout.empty}`}>
              <EmptyState
                canLocate={geolocSupported}
                locationDenied={geolocDenied}
                onLocate={handleLocate}
                onSelectCity={handleSelectFavorite}
                t={t}
              />
            </main>
          ) : (
            <CityView
              now={cityNow}
              forecast={cityForecast}
              loadingNow={loadingNow}
              loadingForecast={loadingForecast}
              error={error}
              airQuality={airQuality}
              loadingAirQuality={airQualityLoading}
              units={shownUnits}
              pressureUnit={pressureUnit}
              normalHigh={normalHigh}
              highSpread={highSpread}
              selectedDayIndex={selectedDayIndex}
              onSelectDay={setSelectedDayIndex}
              isFavorite={currentFavoriteId ? isFavorite(currentFavoriteId) : false}
              onToggleFavorite={handleToggleFavorite}
              onRefresh={handleRefresh}
              onCompare={() => setCompare({ coords: null, focus: 1 })}
              compareButtonId={COMPARE_BUTTON_ID}
              swipeRef={swipeRef}
              swipeDots={displayCoords && <SwipeDots stops={swipeStops} index={swipeIndex} />}
              t={t}
            />
          )}

          <Footer t={t} />

          <p className={a11y.visuallyHidden} role="status">
            {weatherStatus}
          </p>
        </div>
      </ClockContext>
    </MotionContext>
  )
}

export default App
