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
