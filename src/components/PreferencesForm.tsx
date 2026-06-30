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
