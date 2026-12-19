import { useState } from 'react'
import type { PaymentFields } from '../types/payment'
import { digitsOnly, formatCardNumber, formatExpiry } from '../utils/card'
import { initialFields, validatePayment } from '../utils/payment'

export function usePaymentForm() {
  const [fields, setFields] = useState(initialFields)
  const [touched, setTouched] = useState<Partial<Record<keyof PaymentFields, true>>>({})
  const errors = validatePayment(fields)

  function touch(field: keyof PaymentFields) {
    setTouched((previous) => ({ ...previous, [field]: true }))
  }

  function update(field: keyof PaymentFields, value: string) {
    touch(field)
    switch (field) {
      case 'cardNumber':
        setFields((previous) => ({ ...previous, cardNumber: formatCardNumber(value) }))
        break
      case 'expiry':
        setFields((previous) => ({ ...previous, expiry: formatExpiry(value) }))
        break
      case 'cvv':
        setFields((previous) => ({ ...previous, cvv: digitsOnly(value).slice(0, 4) }))
        break
      case 'currency':
        if (value === 'INR' || value === 'USD') setFields((previous) => ({ ...previous, currency: value }))
        break
      default:
        setFields((previous) => ({ ...previous, [field]: value }))
    }
  }

  function reset() {
    setFields(initialFields)
    setTouched({})
  }

  return {
    fields,
    update,
    touch,
    reset,
    valid: Object.keys(errors).length === 0,
    error: (field: keyof PaymentFields) => touched[field] ? errors[field] : undefined,
  }
}
