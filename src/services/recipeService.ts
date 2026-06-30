import Anthropic from '@anthropic-ai/sdk'
import type { Weather, Preferences, Recipe, MealTime } from '../types'

const KEY = import.meta.env.VITE_ANTHROPIC_KEY as string | undefined

const MEAL_LABEL: Record<MealTime, string> = {
  breakfast: '아침',
  lunch: '점심',
  dinner: '저녁',
  latenight: '야식',
}

export function buildPrompt(weather: Weather, prefs: Preferences): string {
  const lines = [
    '당신은 한국어로 답하는 요리 추천 도우미입니다.',
    '아래 날씨와 사용자 정보를 바탕으로, 지금 먹기 좋은 요리 2~3개를 추천하세요.',
    '한식 위주로 추천하되 다른 요리도 괜찮습니다.',
    '',
    `현재 날씨: ${weather.city}, 기온 ${weather.tempC}도, 상태 ${weather.condition}(${weather.description}), 습도 ${weather.humidity}%`,
    `식사 시간대: ${MEAL_LABEL[prefs.mealTime]}`,
  ]
  if (prefs.dietary.length > 0) {
    lines.push(`식단 제한/선호: ${prefs.dietary.join(', ')} (반드시 지킬 것)`)
  }
  if (prefs.ingredients.trim()) {
    lines.push(`보유 재료: ${prefs.ingredients.trim()} (가능하면 활용)`)
  }
  lines.push(
    '',
    '각 요리마다 요리명, 이 날씨에 어울리는 이유, 재료 목록, 단계별 조리법을 포함하세요.',
    '반드시 다음 JSON 형식으로만 응답: {"dishes":[{"name":"","weatherFitReason":"","ingredients":[],"steps":[]}]}',
  )
  return lines.join('\n')
}

const SCHEMA = {
  type: 'object',
  properties: {
    dishes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          weatherFitReason: { type: 'string' },
          ingredients: { type: 'array', items: { type: 'string' } },
          steps: { type: 'array', items: { type: 'string' } },
        },
        required: ['name', 'weatherFitReason', 'ingredients', 'steps'],
        additionalProperties: false,
      },
    },
  },
  required: ['dishes'],
  additionalProperties: false,
} as const

function parseRecipes(text: string): Recipe[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('추천 결과를 해석하지 못했어요. 다시 시도해 주세요.')
  }
  const dishes = (data as { dishes?: unknown })?.dishes
  if (!Array.isArray(dishes) || dishes.length === 0) {
    throw new Error('추천 결과가 비어 있어요. 다시 시도해 주세요.')
  }
  return dishes.map((d) => {
    const r = d as Recipe
    return {
      name: String(r.name ?? ''),
      weatherFitReason: String(r.weatherFitReason ?? ''),
      ingredients: Array.isArray(r.ingredients) ? r.ingredients.map(String) : [],
      steps: Array.isArray(r.steps) ? r.steps.map(String) : [],
    }
  })
}

export async function fetchRecipes(
  weather: Weather,
  prefs: Preferences,
): Promise<Recipe[]> {
  if (!KEY) {
    throw new Error('Anthropic API 키가 설정되지 않았어요. .env.local을 확인해 주세요.')
  }
  const client = new Anthropic({ apiKey: KEY, dangerouslyAllowBrowser: true })

  let res
  try {
    res = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      messages: [{ role: 'user', content: buildPrompt(weather, prefs) }],
    })
  } catch {
    throw new Error('추천을 가져오지 못했어요. 잠시 후 다시 시도해 주세요.')
  }

  const block = res.content.find((b) => b.type === 'text')
  if (!block || block.type !== 'text') {
    throw new Error('추천 결과를 받지 못했어요. 다시 시도해 주세요.')
  }
  return parseRecipes(block.text)
}
