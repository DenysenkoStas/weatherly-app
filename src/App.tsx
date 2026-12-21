import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useCityLists } from './hooks/useCityLists'
import { useCityName } from './hooks/useCityName'
import { useCitySwipe } from './hooks/useCitySwipe'
import { useCityWeather } from './hooks/useCityWeather'
import { COMPARE_BUTTON_ID, useCompare } from './hooks/useCompare'
import { useDaySelection } from './hooks/useDaySelection'
import { useDisplayedPlace } from './hooks/useDisplayedPlace'
import { makeFavoriteId, useFavorites } from './hooks/useFavorites'
import { useFavoritesWeather } from './hooks/useFavoritesWeather'
import { useGeocoding } from './hooks/useGeocoding'
import { useLanguage } from './hooks/useLanguage'
import { MotionContext, useShouldAnimateFor } from './hooks/useMotion'
import { usePageAddress } from './hooks/usePageAddress'
import { usePlaceNames } from './hooks/usePlaceNames'
import { useRecentCities } from './hooks/useRecentCities'
import { useSettings } from './hooks/useSettings'
import { useTheme } from './hooks/useTheme'
import { ClockContext } from './hooks/useTimeFormat'
import { CityView, WeatherStatus, toCityForecast, toCityNow } from './components/CityView'
import { CompareView } from './components/CompareView'
import { EmptyState } from './components/EmptyState'
import { FavoritesList } from './components/FavoritesList'
import { Footer } from './components/Footer'
import { Header, HeaderActions } from './components/Header'
import { SearchBar } from './components/SearchBar'
import type { FavoriteCity, GeoResult } from './types'
import { getSky, parseLaunchAction } from './utils'
import layout from './styles/layout.module.scss'
import styles from './App.module.scss'

function App() {
  // A PWA shortcut; read once, the address loses it right away
  const [launchAction] = useState(() => parseLaunchAction(window.location.search))
  const { language, toggleLanguage, t } = useLanguage()
  const { theme, toggleTheme } = useTheme()
  const { units, motion, pressureUnit, clock, menu } = useSettings(language)

  const { favorites, isFavorite, toggleFavorite, removeFavorite, reorderFavorites } = useFavorites()
  const { recentCities, addRecentCity, clearRecentCities } = useRecentCities()
  const { findPlaceName, rememberPlaceName } = usePlaceNames(favorites, recentCities, language)
  const { results, loading: searching, error: searchError, search, reset } = useGeocoding(language)

  const place = useDisplayedPlace(launchAction)
  const { coords, geoCoords, isViewingLocation, geolocation, showCity, showLocation } = place
  const currentId = coords && makeFavoriteId(coords.lat, coords.lon)

  const compare = useCompare({ units, language, findPlaceName })
  const { isOpen: isComparing, setCity: setCompareCity, refresh: refreshCompared } = compare

  const { name: cityName, retryName } = useCityName(coords, findPlaceName(coords), language)
  const handleRefreshed = useCallback(() => {
    retryName()
    refreshCompared()
  }, [retryName, refreshCompared])

  const { report, airQuality, loadingAirQuality, normalHigh, highSpread, refresh } = useCityWeather(
    coords,
    units,
    handleRefreshed,
  )
  const { weather, forecast } = report
  const { selectedDayIndex, selectDay } = useDaySelection(coords, forecast?.time.length ?? 1)
  const { shownRecentCities, compareChoices } = useCityLists(favorites, recentCities, currentId)
  // Asked again with every update of the main forecast, so the chips are as fresh as the card
  const favoriteTemperatures = useFavoritesWeather(favorites, units.temperature, report.updatedAt)

  usePageAddress(coords, compare.coords)

  useEffect(() => {
    const cities = compare.coords && compare.name ? `${cityName} / ${compare.name}` : cityName
    document.title = coords && cityName ? `${cities} — ${t.appName}` : t.appName
  }, [coords, cityName, compare.coords, compare.name, t.appName])

  const handleSelectFavorite = useCallback(
    (city: FavoriteCity) => {
      rememberPlaceName(city)
      showCity(city)
    },
    [rememberPlaceName, showCity],
  )

  // The search and the favorite chips: in comparison mode they fill the second city
  const handlePickCity = useCallback(
    (city: FavoriteCity | GeoResult) => {
      rememberPlaceName(city)
      if (isComparing) setCompareCity(city)
      else showCity(city)
    },
    [rememberPlaceName, isComparing, setCompareCity, showCity],
  )

  const handleSelectResult = useCallback(
    (city: GeoResult) => {
      reset()
      addRecentCity(city)
      handlePickCity(city)
    },
    [reset, addRecentCity, handlePickCity],
  )

  const handleToggleFavorite = useCallback(() => {
    if (!coords || !currentId || !cityName) return
    toggleFavorite({ id: currentId, name: cityName, latitude: coords.lat, longitude: coords.lon })
  }, [coords, currentId, cityName, toggleFavorite])

  const swipeRef = useRef<HTMLDivElement>(null)
  const swipe = useCitySwipe(swipeRef, {
    enabled: !isComparing && !!coords,
    animate: useShouldAnimateFor(motion),
    favorites,
    locationId: geoCoords && makeFavoriteId(geoCoords.lat, geoCoords.lon),
    isViewingLocation,
    currentId,
    onSelectLocation: showLocation,
    onSelectFavorite: handleSelectFavorite,
  })

  // While re-locating from the header the current city stays visible
  const loading = report.loading || (geolocation.loading && !coords)
  // After an error nothing more is coming: no skeletons, only the message
  const waiting = !!coords && !report.error
  const loadingNow = loading || (waiting && (!weather || !cityName))
  const loadingForecast = loading || (waiting && !forecast)
  const now = useMemo(() => toCityNow(report, cityName), [report, cityName])
  const cityForecast = useMemo(() => toCityForecast(report, coords), [report, coords])
  // Labels follow the data on screen, so a pending refetch never shows °F next to °C values
  const shownUnits = report.units ?? units

  const error = report.error || (searchError === 'fetch_failed' ? searchError : null)
  const sky = weather && coords ? getSky(weather.weather_code, weather.is_day === 1) : null

  const renderMain = () => {
    if (isComparing && coords) {
      return (
        <main className={layout.layout}>
          <CompareView
            first={{
              name: now?.name ?? (report.error ? cityName : null),
              weather: now?.weather ?? null,
              forecast: cityForecast?.daily ?? null,
              hourly: cityForecast?.hourly ?? null,
              timezone: report.timezone,
              yesterday: report.yesterday,
              error: !!report.error,
            }}
            second={compare.city}
            units={shownUnits}
            selectedDayIndex={selectedDayIndex}
            onSelectDay={selectDay}
            onClose={compare.close}
            onRetry={refresh}
            focusKey={compare.focusKey}
            onRemoveSecond={compare.removeCity}
            choices={compareChoices}
            onChoose={(city) => {
              rememberPlaceName(city)
              compare.chooseCity(city)
            }}
            t={t}
          />
        </main>
      )
    }

    if (!coords && !loading && !error) {
      return (
        <main className={`${layout.layout} ${layout.empty}`}>
          <EmptyState
            canLocate={geolocation.supported}
            locationDenied={geolocation.denied}
            onLocate={place.locate}
            onSelectCity={handleSelectFavorite}
            t={t}
          />
        </main>
      )
    }

    return (
      <CityView
        now={now}
        forecast={cityForecast}
        loadingNow={loadingNow}
        loadingForecast={loadingForecast}
        error={error}
        canRetry={!!report.error}
        airQuality={airQuality}
        loadingAirQuality={loadingAirQuality}
        units={shownUnits}
        pressureUnit={pressureUnit}
        normalHigh={normalHigh}
        highSpread={highSpread}
        selectedDayIndex={selectedDayIndex}
        onSelectDay={selectDay}
        isFavorite={!!currentId && isFavorite(currentId)}
        onToggleFavorite={handleToggleFavorite}
        onRefresh={refresh}
        onCompare={compare.open}
        compareButtonId={COMPARE_BUTTON_ID}
        swipeRef={swipeRef}
        swipeStops={coords && swipe.stops}
        swipeIndex={swipe.index}
        t={t}
      />
    )
  }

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
                onSearch={search}
                onReset={reset}
                results={results}
                onSelect={handleSelectResult}
                loading={searching}
                searchError={searchError}
                searchErrorMessage={
                  searchError ? t.errors[searchError as keyof typeof t.errors] : undefined
                }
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
                activeId={currentId}
                temperatures={favoriteTemperatures}
                onSelect={handlePickCity}
                onRemove={(city) => removeFavorite(city.id)}
                onReorder={reorderFavorites}
                t={t}
              />
            }
            actions={
              <HeaderActions
                geolocation={geolocation}
                isViewingLocation={isViewingLocation}
                onLocate={place.locate}
                settings={menu}
                theme={theme}
                onToggleTheme={toggleTheme}
                onToggleLanguage={toggleLanguage}
                t={t}
              />
            }
          />

          {renderMain()}

          <Footer t={t} />

          <WeatherStatus loading={loadingNow} now={now} unit={shownUnits.temperature} t={t} />
        </div>
      </ClockContext>
    </MotionContext>
  )
}

export default App
