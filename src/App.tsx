import { useState } from 'react'
import type { Weather, Preferences, Recipe } from './types'
import { fetchWeatherByCity } from './services/weatherService'
import { fetchRecipes } from './services/recipeService'
import WeatherPanel from './components/WeatherPanel'
import PreferencesForm from './components/PreferencesForm'
import RecommendationList from './components/RecommendationList'

function guessMealTime(): Preferences['mealTime'] {
  const h = new Date().getHours()
  if (h < 11) return 'breakfast'
  if (h < 15) return 'lunch'
  if (h < 21) return 'dinner'
  return 'latenight'
}

export default function App() {
  const [weather, setWeather] = useState<Weather | null>(null)
  const [weatherLoading, setWeatherLoading] = useState(false)
  const [prefs, setPrefs] = useState<Preferences>({
    mealTime: guessMealTime(),
    dietary: [],
    ingredients: '',
  })
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [recipesLoading, setRecipesLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSearch(city: string) {
    setError('')
    setRecipes([])
    setWeatherLoading(true)
    try {
      const w = await fetchWeatherByCity(city)
      setWeather(w)
    } catch (e) {
      setWeather(null)
      setError(e instanceof Error ? e.message : '오류가 발생했어요.')
    } finally {
      setWeatherLoading(false)
    }
  }

  async function handleRecommend() {
    if (!weather) return
    setError('')
    setRecipesLoading(true)
    try {
      const r = await fetchRecipes(weather, prefs)
      setRecipes(r)
    } catch (e) {
      setRecipes([])
      setError(e instanceof Error ? e.message : '오류가 발생했어요.')
    } finally {
      setRecipesLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-bold">날씨와 음식</h1>
        <p className="mt-1 text-slate-600">날씨에 어울리는 음식과 레시피를 추천해 드려요.</p>

        <div className="mt-6">
          <WeatherPanel onSearch={handleSearch} weather={weather} loading={weatherLoading} />

          {weather && (
            <PreferencesForm
              prefs={prefs}
              onChange={setPrefs}
              onSubmit={handleRecommend}
              disabled={recipesLoading}
            />
          )}

          {error && (
            <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-red-700">{error}</p>
          )}

          {recipesLoading && (
            <p className="mt-4 text-slate-600">맛있는 추천을 준비하고 있어요…</p>
          )}

          <RecommendationList recipes={recipes} />
        </div>
      </div>
    </div>
  )
}
