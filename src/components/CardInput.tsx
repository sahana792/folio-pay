import type { InputHTMLAttributes } from 'react'
import type { CardType } from '../types/payment'
import { cardBrand } from '../utils/card'

interface CardInputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  error?: string
  brand?: CardType
  prefix?: string
  hint?: string
}

export function CardInput({ id, label, error, brand, prefix, hint, ...input }: CardInputProps) {
  const description = error ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap">
        {prefix && <span className="input-prefix" aria-hidden="true">{prefix}</span>}
        <input
          {...input}
          id={id}
          className={prefix ? 'has-prefix' : brand ? 'has-brand' : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={description}
        />
        {brand && brand !== 'unknown' && <span className="brand-badge">{cardBrand[brand]}</span>}
      </div>
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
      {hint && <p id={`${id}-hint`} className={error ? 'sr-only' : 'field-hint'}>{hint}</p>}
    </div>
  )
}
