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
