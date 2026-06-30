export type Weather = {
  city: string
  tempC: number
  condition: string // OpenWeather "main" (예: Clear, Rain)
  description: string // 한글/영문 상세 설명
  humidity: number
}

export type MealTime = 'breakfast' | 'lunch' | 'dinner' | 'latenight'

export type Preferences = {
  mealTime: MealTime
  dietary: string[]
  ingredients: string
}

export type Recipe = {
  name: string
  weatherFitReason: string
  ingredients: string[]
  steps: string[]
}
