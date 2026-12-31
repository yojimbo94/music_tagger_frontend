import { useState } from 'react'

function clamp(n, min, max) {
  return Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n))
}

/**
 * Champ numérique qu'on peut vider pour retaper une valeur : le texte saisi
 * reste tel quel pendant la frappe, et `onChange` ne reçoit qu'un entier valide
 * dans [min, max]. En quittant le champ, une saisie vide ou hors bornes est
 * ramenée à la dernière valeur valide (ou à la borne la plus proche).
 */
function NumberField({ value, onChange, min, max, className, ...props }) {
  const [draft, setDraft] = useState(null) // null : pas en cours de saisie, on affiche `value`

  const handleChange = (e) => {
    const text = e.target.value
    setDraft(text)
    const n = Number(text)
    if (text.trim() !== '' && Number.isInteger(n) && n === clamp(n, min, max)) onChange(n)
  }

  const handleBlur = () => {
    if (draft !== null) {
      const n = Number(draft)
      if (draft.trim() !== '' && Number.isFinite(n)) {
        const fixed = clamp(Math.round(n), min, max)
        if (fixed !== value) onChange(fixed)
      }
    }
    setDraft(null)
  }

  return (
    <input
      {...props}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      value={draft ?? value}
      onChange={handleChange}
      onBlur={handleBlur}
      onFocus={(e) => e.target.select()}
      className={className}
    />
  )
}

export default NumberField
