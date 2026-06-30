import type { Weather } from '../types'

const KEY = import.meta.env.VITE_OPENWEATHER_KEY as string | undefined

export async function fetchWeatherByCity(city: string): Promise<Weather> {
  if (!KEY) {
    throw new Error('날씨 API 키가 설정되지 않았어요. .env.local을 확인해 주세요.')
  }
  const url = new URL('https://api.openweathermap.org/data/2.5/weather')
  url.searchParams.set('q', city)
  url.searchParams.set('appid', KEY)
  url.searchParams.set('units', 'metric')
  url.searchParams.set('lang', 'kr')

  let res: Response
  try {
    res = await fetch(url.toString())
  } catch {
    throw new Error('날씨 정보를 가져오지 못했어요. 인터넷 연결을 확인해 주세요.')
  }

  if (res.status === 404) {
    throw new Error('도시를 찾을 수 없어요. 도시 이름을 확인해 주세요.')
  }
  if (res.status === 401) {
    throw new Error('날씨 API 키가 올바르지 않아요. .env.local을 확인해 주세요.')
  }
  if (!res.ok) {
    throw new Error('날씨 정보를 가져오지 못했어요. 잠시 후 다시 시도해 주세요.')
  }

  const data = await res.json()
  return {
    city: data.name as string,
    tempC: Math.round(data.main.temp as number),
    condition: data.weather?.[0]?.main ?? 'Unknown',
    description: data.weather?.[0]?.description ?? '',
    humidity: data.main.humidity as number,
  }
}
