# 날씨와 음식 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 현재 날씨에 어울리는 음식을 추천하고 레시피를 보여주는 로컬용 웹 앱 프로토타입을 만든다.

**Architecture:** Vite + React + TypeScript 단일 페이지 앱(백엔드 없음). 브라우저에서 OpenWeatherMap으로 날씨를 조회하고, Anthropic SDK(`dangerouslyAllowBrowser`)로 Claude를 호출해 추천 요리 2~3개를 JSON으로 받아 렌더링한다.

**Tech Stack:** Vite, React 18, TypeScript, Tailwind CSS, `@anthropic-ai/sdk`, OpenWeatherMap REST API.

## Global Constraints

- 로컬·개인용 전용. API 키는 `.env.local`에만 두고 절대 커밋하지 않는다(`.gitignore`에 `.env.local` 포함).
- Vite 환경변수는 `VITE_` 접두사 필수, 브라우저에서 `import.meta.env.VITE_OPENWEATHER_KEY` / `import.meta.env.VITE_ANTHROPIC_KEY`로 접근.
- Claude 모델 ID는 정확히 `claude-sonnet-4-6` (날짜 접미사 금지).
- Anthropic 호출은 `new Anthropic({ apiKey, dangerouslyAllowBrowser: true })`.
- 정식 자동 테스트 스위트는 만들지 않는다. 각 태스크 끝에 수동 동작 확인.
- UI는 한국어. 요리는 한식 위주(+다른 요리 가능).
- 모든 외부 호출(날씨·Claude)은 try/catch로 감싸고 사용자에게 한국어 안내 메시지를 보여준다.

---

### Task 1: 프로젝트 스캐폴드 + Tailwind + 기본 실행

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `tailwind.config.js`, `postcss.config.js`, `.env.local.example`
- Modify: `.gitignore` (이미 `node_modules/`, `.env.local`, `dist/` 포함 — 확인만)

**Interfaces:**
- Consumes: 없음
- Produces: 실행 가능한 빈 Vite+React+TS+Tailwind 앱. `App.tsx`가 화면에 제목을 렌더링.

- [ ] **Step 1: Vite React-TS 프로젝트 생성**

작업 디렉토리(`/Users/changkyuneun/날씨와 음식`)에서:

```bash
npm create vite@latest . -- --template react-ts
```

이미 파일(`docs/`, `.gitignore`)이 있어 "디렉토리가 비어있지 않다"고 물으면 기존 파일 유지(Ignore files and continue)를 선택한다.

- [ ] **Step 2: 의존성 설치**

```bash
npm install
npm install @anthropic-ai/sdk
npm install -D tailwindcss@^3 postcss autoprefixer
npx tailwindcss init -p
```

- [ ] **Step 3: Tailwind 설정**

`tailwind.config.js`의 `content`를 설정:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
}
```

`src/index.css` 전체를 다음으로 교체:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 4: App.tsx를 최소 화면으로 교체**

`src/App.tsx` 전체를 다음으로 교체:

```tsx
export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-bold">날씨와 음식</h1>
        <p className="mt-2 text-slate-600">날씨에 어울리는 음식과 레시피를 추천해 드려요.</p>
      </div>
    </div>
  )
}
```

`src/App.css`가 import되어 있으면 `App.tsx`에서 해당 import 줄을 제거한다.

- [ ] **Step 5: 환경변수 예시 파일 작성**

`.env.local.example` 생성:

```
VITE_OPENWEATHER_KEY=여기에_OpenWeatherMap_API_키
VITE_ANTHROPIC_KEY=여기에_Anthropic_API_키
```

`.gitignore`에 `.env.local`이 포함돼 있는지 확인(없으면 추가). `.env.local.example`는 커밋 대상이다.

- [ ] **Step 6: 실행 확인**

```bash
npm run dev
```

브라우저에서 표시되는 로컬 주소(예: http://localhost:5173)를 열어 "날씨와 음식" 제목과 안내 문구가 보이는지 확인한다. 확인 후 dev 서버 종료.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "Scaffold Vite+React+TS app with Tailwind

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 2: 공유 타입과 날씨 서비스

**Files:**
- Create: `src/types.ts`, `src/services/weatherService.ts`

**Interfaces:**
- Consumes: `import.meta.env.VITE_OPENWEATHER_KEY`
- Produces:
  - `types.ts`: `export type Weather = { city: string; tempC: number; condition: string; description: string; humidity: number }`
  - `types.ts`: `export type MealTime = 'breakfast' | 'lunch' | 'dinner' | 'latenight'`
  - `types.ts`: `export type Preferences = { mealTime: MealTime; dietary: string[]; ingredients: string }`
  - `types.ts`: `export type Recipe = { name: string; weatherFitReason: string; ingredients: string[]; steps: string[] }`
  - `weatherService.ts`: `export async function fetchWeatherByCity(city: string): Promise<Weather>` — 도시명을 받아 현재 날씨를 반환. 도시 못 찾으면 `throw new Error('도시를 찾을 수 없어요. 도시 이름을 확인해 주세요.')`, 키 없으면 `throw new Error('날씨 API 키가 설정되지 않았어요. .env.local을 확인해 주세요.')`.

- [ ] **Step 1: 공유 타입 정의**

`src/types.ts` 생성:

```ts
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
```

- [ ] **Step 2: 날씨 서비스 작성**

`src/services/weatherService.ts` 생성:

```ts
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
```

- [ ] **Step 3: 타입 체크**

```bash
npx tsc --noEmit
```

Expected: 에러 없이 통과.

- [ ] **Step 4: 수동 동작 확인**

`src/App.tsx`에 임시로 호출 코드를 넣어 확인한다. `App.tsx`를 다음으로 임시 교체:

```tsx
import { useEffect } from 'react'
import { fetchWeatherByCity } from './services/weatherService'

export default function App() {
  useEffect(() => {
    fetchWeatherByCity('Seoul')
      .then((w) => console.log('weather ok', w))
      .catch((e) => console.error('weather err', e.message))
  }, [])
  return <div className="p-8">날씨 서비스 확인 중 (콘솔 보기)</div>
}
```

`.env.local`에 실제 `VITE_OPENWEATHER_KEY`를 넣고 `npm run dev` 실행 후 브라우저 콘솔에서 `weather ok { city: 'Seoul', tempC: ..., ... }`가 찍히는지 확인. 잘못된 도시(`'asdfqwer'`)로 바꿔 `도시를 찾을 수 없어요` 메시지도 확인. 확인 후 임시 코드는 다음 태스크에서 교체되므로 그대로 둔다(Step 5에서 커밋 전 되돌리지 않아도 됨 — Task 5에서 App 전체 재작성).

> 참고: `.env.local`이 없거나 키가 비어 있으면 `날씨 API 키가 설정되지 않았어요` 메시지가 정상 동작 확인이다.

- [ ] **Step 5: Commit**

```bash
git add src/types.ts src/services/weatherService.ts
git commit -m "Add shared types and OpenWeatherMap weather service

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 3: 프롬프트 빌더 + Claude 레시피 서비스

**Files:**
- Create: `src/services/recipeService.ts`

**Interfaces:**
- Consumes:
  - `import.meta.env.VITE_ANTHROPIC_KEY`
  - `Weather`, `Preferences`, `Recipe` from `../types`
- Produces:
  - `export function buildPrompt(weather: Weather, prefs: Preferences): string` — 날씨+입력을 한국어 지시문으로 변환.
  - `export async function fetchRecipes(weather: Weather, prefs: Preferences): Promise<Recipe[]>` — Claude 호출 후 검증된 `Recipe[]` (2~3개) 반환. 키 없으면 `throw new Error('Anthropic API 키가 설정되지 않았어요. .env.local을 확인해 주세요.')`.

- [ ] **Step 1: 레시피 서비스 작성**

`src/services/recipeService.ts` 생성:

```ts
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
      output_config: { format: { type: 'json_schema', schema: SCHEMA } },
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
```

> 참고: `output_config`는 SDK 타입에 따라 인식되지 않을 수 있다. tsc에서 해당 속성 에러가 나면 `messages.create({ ... } as any)`가 아니라, `output_config`를 객체에서 빼고 대신 프롬프트 마지막에 `'반드시 다음 JSON 형식으로만 응답: {"dishes":[{"name","weatherFitReason","ingredients":[],"steps":[]}]}'`를 추가하는 방식으로 대체한다. 우선 위 코드로 타입 체크를 시도하고, 에러가 나면 이 fallback을 적용한다.

- [ ] **Step 2: 타입 체크**

```bash
npx tsc --noEmit
```

Expected: 통과. 만약 `output_config` 관련 타입 에러가 나면 위 참고의 fallback(프롬프트에 JSON 형식 명시 + `output_config` 제거)을 적용하고 다시 `npx tsc --noEmit` 실행해 통과시킨다.

- [ ] **Step 3: 수동 동작 확인**

`App.tsx`를 임시로 다음으로 교체해 확인:

```tsx
import { useEffect } from 'react'
import { fetchRecipes } from './services/recipeService'

export default function App() {
  useEffect(() => {
    fetchRecipes(
      { city: 'Seoul', tempC: 3, condition: 'Snow', description: '눈', humidity: 80 },
      { mealTime: 'dinner', dietary: [], ingredients: '' },
    )
      .then((r) => console.log('recipes ok', r))
      .catch((e) => console.error('recipes err', e.message))
  }, [])
  return <div className="p-8">레시피 서비스 확인 중 (콘솔 보기)</div>
}
```

`.env.local`에 실제 `VITE_ANTHROPIC_KEY`를 넣고 `npm run dev` 후 콘솔에서 `recipes ok [{ name, weatherFitReason, ingredients, steps }, ...]` (2~3개)가 찍히는지 확인. 키를 비워 `Anthropic API 키가 설정되지 않았어요`도 확인.

- [ ] **Step 4: Commit**

```bash
git add src/services/recipeService.ts
git commit -m "Add prompt builder and Claude recipe service

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 4: 표시 컴포넌트 (WeatherPanel, PreferencesForm, RecipeCard, RecommendationList)

**Files:**
- Create: `src/components/WeatherPanel.tsx`, `src/components/PreferencesForm.tsx`, `src/components/RecipeCard.tsx`, `src/components/RecommendationList.tsx`

**Interfaces:**
- Consumes: `Weather`, `Preferences`, `MealTime`, `Recipe` from `../types`
- Produces:
  - `WeatherPanel`: props `{ onSearch: (city: string) => void; weather: Weather | null; loading: boolean }` — 도시 입력창 + 검색 버튼 + 현재 날씨 표시.
  - `PreferencesForm`: props `{ prefs: Preferences; onChange: (p: Preferences) => void; onSubmit: () => void; disabled: boolean }` — 시간대 선택, 식단 제한 칩, 보유 재료 입력, "추천받기" 버튼.
  - `RecipeCard`: props `{ recipe: Recipe }` — 펼침 가능한 카드.
  - `RecommendationList`: props `{ recipes: Recipe[] }` — `RecipeCard` 목록.

- [ ] **Step 1: WeatherPanel 작성**

`src/components/WeatherPanel.tsx` 생성:

```tsx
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
```

- [ ] **Step 2: PreferencesForm 작성**

`src/components/PreferencesForm.tsx` 생성:

```tsx
import type { Preferences, MealTime } from '../types'

type Props = {
  prefs: Preferences
  onChange: (p: Preferences) => void
  onSubmit: () => void
  disabled: boolean
}

const MEALS: { value: MealTime; label: string }[] = [
  { value: 'breakfast', label: '아침' },
  { value: 'lunch', label: '점심' },
  { value: 'dinner', label: '저녁' },
  { value: 'latenight', label: '야식' },
]

const DIET_OPTIONS = ['채식', '비건', '매운맛 선호', '저당', '글루텐프리']

export default function PreferencesForm({ prefs, onChange, onSubmit, disabled }: Props) {
  function toggleDiet(option: string) {
    const next = prefs.dietary.includes(option)
      ? prefs.dietary.filter((d) => d !== option)
      : [...prefs.dietary, option]
    onChange({ ...prefs, dietary: next })
  }

  return (
    <section className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
      <div>
        <p className="font-medium">식사 시간대</p>
        <div className="mt-2 flex gap-2">
          {MEALS.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => onChange({ ...prefs, mealTime: m.value })}
              className={
                'rounded-lg px-3 py-1.5 text-sm ' +
                (prefs.mealTime === m.value
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-700')
              }
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <p className="font-medium">식단 제한·선호</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DIET_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => toggleDiet(opt)}
              className={
                'rounded-full px-3 py-1.5 text-sm ' +
                (prefs.dietary.includes(opt)
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700')
              }
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <p className="font-medium">보유 재료 (선택)</p>
        <input
          value={prefs.ingredients}
          onChange={(e) => onChange({ ...prefs, ingredients: e.target.value })}
          placeholder="예: 두부, 김치, 대파"
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2"
        />
      </div>

      <button
        type="button"
        onClick={onSubmit}
        disabled={disabled}
        className="mt-4 w-full rounded-lg bg-orange-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50"
      >
        추천받기
      </button>
    </section>
  )
}
```

- [ ] **Step 3: RecipeCard 작성**

`src/components/RecipeCard.tsx` 생성:

```tsx
import { useState } from 'react'
import type { Recipe } from '../types'

export default function RecipeCard({ recipe }: { recipe: Recipe }) {
  const [open, setOpen] = useState(false)
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="text-lg font-bold">{recipe.name}</h3>
      <p className="mt-1 text-slate-600">{recipe.weatherFitReason}</p>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mt-3 text-sm font-medium text-sky-600"
      >
        {open ? '레시피 접기' : '레시피 보기'}
      </button>
      {open && (
        <div className="mt-3 space-y-3">
          <div>
            <p className="font-medium">재료</p>
            <ul className="mt-1 list-disc pl-5 text-slate-700">
              {recipe.ingredients.map((ing, i) => (
                <li key={i}>{ing}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium">조리법</p>
            <ol className="mt-1 list-decimal pl-5 text-slate-700">
              {recipe.steps.map((s, i) => (
                <li key={i} className="mb-1">
                  {s}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </article>
  )
}
```

- [ ] **Step 4: RecommendationList 작성**

`src/components/RecommendationList.tsx` 생성:

```tsx
import type { Recipe } from '../types'
import RecipeCard from './RecipeCard'

export default function RecommendationList({ recipes }: { recipes: Recipe[] }) {
  if (recipes.length === 0) return null
  return (
    <section className="mt-4 space-y-3">
      {recipes.map((r, i) => (
        <RecipeCard key={i} recipe={r} />
      ))}
    </section>
  )
}
```

- [ ] **Step 5: 타입 체크**

```bash
npx tsc --noEmit
```

Expected: 통과. (컴포넌트들이 아직 App에서 쓰이지 않아 "선언했지만 사용 안 함" 에러는 나지 않음 — export default 컴포넌트이므로 무방.)

- [ ] **Step 6: Commit**

```bash
git add src/components
git commit -m "Add WeatherPanel, PreferencesForm, RecipeCard, RecommendationList

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

### Task 5: App 통합 + 상태·에러 처리 + 전체 흐름 확인

**Files:**
- Modify: `src/App.tsx` (전체 교체)

**Interfaces:**
- Consumes: `fetchWeatherByCity`, `fetchRecipes`, 모든 컴포넌트, `Weather`/`Preferences`/`Recipe` 타입
- Produces: 완성된 단일 화면 앱 — 도시 검색 → 날씨 표시 → 입력 → 추천 → 레시피.

- [ ] **Step 1: App.tsx 전체 작성**

`src/App.tsx` 전체를 다음으로 교체:

```tsx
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
```

- [ ] **Step 2: 타입 체크**

```bash
npx tsc --noEmit
```

Expected: 통과.

- [ ] **Step 3: 프로덕션 빌드 확인**

```bash
npm run build
```

Expected: 빌드 성공(에러 없이 `dist/` 생성).

- [ ] **Step 4: 전체 흐름 수동 확인**

`.env.local`에 두 키가 모두 설정된 상태에서 `npm run dev` 실행 후 브라우저에서:
1. 도시 `Seoul` 입력 → "날씨 보기" → 현재 날씨가 표시되는지
2. 시간대/식단 칩/보유 재료를 바꾼 뒤 "추천받기" → 2~3개 요리 카드가 뜨는지
3. 카드의 "레시피 보기"로 재료·조리법이 펼쳐지는지
4. 식단 제한(예: 채식)·보유 재료를 넣었을 때 추천에 반영되는지(이유 문구/재료 확인)
5. 잘못된 도시(`asdfqwer`) → 빨간 안내 메시지
6. (선택) `.env.local`의 한 키를 비우고 해당 경로에서 키 안내 메시지가 뜨는지

확인 후 dev 서버 종료.

- [ ] **Step 5: README 작성**

`README.md` 생성:

```md
# 날씨와 음식

날씨에 어울리는 음식과 레시피를 추천하는 로컬용 웹 앱.

## 주의
**로컬·개인용 전용입니다.** API 키가 브라우저 번들에 포함되므로 공개 배포하지 마세요.

## 실행
1. `.env.local.example`를 복사해 `.env.local`을 만들고 키를 채웁니다.
   - `VITE_OPENWEATHER_KEY`: https://openweathermap.org 에서 발급
   - `VITE_ANTHROPIC_KEY`: https://console.anthropic.com 에서 발급
2. 의존성 설치 및 실행:
   ```bash
   npm install
   npm run dev
   ```
3. 표시되는 로컬 주소를 브라우저에서 엽니다.
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "Integrate full weather-to-recipe flow with error handling and README

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Self-Review Notes

- Spec 모든 섹션 커버: 기술 스택(Task 1), 날씨 서비스(Task 2), Claude 추천+스키마(Task 3), 컴포넌트(Task 4), 데이터 흐름·에러 처리·동작 확인(Task 5).
- 타입 일관성: `Weather`/`Preferences`/`MealTime`/`Recipe`가 Task 2에서 정의되고 Task 3·4·5에서 동일 시그니처로 소비됨.
- 키 노출 제약은 Global Constraints와 README에 명시.
- 정식 테스트 스위트 없음(사용자 결정) — 각 태스크에 수동 확인 단계 포함.
