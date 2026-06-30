import { useState } from 'react'
import type { Weather } from '../types'

type Props = {
  onSearch: (city: string) => void
  weather: Weather | null
  loading: boolean
}

export default function WeatherPanel({ onSearch, weather, loading }: Props) {
  const [city, setCity] = useState('')
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (city.trim()) onSearch(city.trim())
        }}
        className="flex gap-2"
      >
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="도시 이름 (예: Seoul, Busan)"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-sky-600 px-4 py-2 font-medium text-white disabled:opacity-50"
        >
          {loading ? '조회 중…' : '날씨 보기'}
        </button>
      </form>
      {weather && (
        <div className="mt-4 text-slate-700">
          <p className="text-lg font-semibold">{weather.city}</p>
          <p>
            {weather.tempC}도 · {weather.description} · 습도 {weather.humidity}%
          </p>
        </div>
      )}
    </section>
  )
}
