import type { Currency, PaymentFields, PaymentPayload } from '../types/payment'
import { detectCard, digitsOnly, passesLuhn } from './card'

export type FieldErrors = Partial<Record<keyof PaymentFields, string>>

export const initialFields: PaymentFields = {
  cardholder: '',
  cardNumber: '',
  expiry: '',
  cvv: '',
  amount: '',
  currency: 'INR',
}

export function toMinorUnits(value: string): number | null {
  const match = /^(\d*)(?:\.(\d{0,2}))?$/.exec(value.trim())
  if (!match) return null
  const minor = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
  return Number.isSafeInteger(minor) && minor > 0 ? minor : null
}

export function formatAmount(amountMinor: number, currency: Currency): string {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
  }).format(amountMinor / 100)
}

export function validatePayment(fields: PaymentFields, now = new Date()): FieldErrors {
  const errors: FieldErrors = {}
  const digits = digitsOnly(fields.cardNumber)
  const brand = detectCard(digits)
  const cardLength = brand === 'amex' ? 15 : 16
  const cvvLength = brand === 'amex' ? 4 : 3

  if (!fields.cardholder.trim()) errors.cardholder = 'Enter the name on the card.'
  if (!digits) errors.cardNumber = 'Enter a card number.'
  else if (brand === 'unknown') errors.cardNumber = 'Enter a Visa, Mastercard, or Amex number.'
  else if (digits.length !== cardLength || !passesLuhn(digits)) {
    errors.cardNumber = `Enter a valid ${cardLength}-digit card number.`
  }

  const expiry = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(fields.expiry)
  if (!expiry) errors.expiry = 'Enter a date in MM/YY format.'
  else {
    const month = Number(expiry[1])
    const year = 2000 + Number(expiry[2])
    if (year * 12 + month < now.getFullYear() * 12 + now.getMonth() + 1) {
      errors.expiry = 'This card has expired.'
    }
  }

  if (!/^\d+$/.test(fields.cvv) || fields.cvv.length !== cvvLength) {
    errors.cvv = `Enter the ${cvvLength}-digit security code.`
  }
  if (toMinorUnits(fields.amount) === null) {
    errors.amount = 'Enter a positive amount with up to 2 decimal places.'
  }
  if (fields.currency !== 'INR' && fields.currency !== 'USD') {
    errors.currency = 'Select a supported currency.'
  }
  return errors
}

export function createPayload(fields: PaymentFields): PaymentPayload | null {
  const amountMinor = toMinorUnits(fields.amount)
  if (amountMinor === null || Object.keys(validatePayment(fields)).length > 0) return null
  return {
    transactionId: crypto.randomUUID(),
    cardholder: fields.cardholder.trim(),
    cardNumber: digitsOnly(fields.cardNumber),
    expiry: fields.expiry,
    cvv: fields.cvv,
    amountMinor,
    currency: fields.currency,
  }
}
