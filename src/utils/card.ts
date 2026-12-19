import type { CardType } from '../types/payment'

export const cardBrand: Record<CardType, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'Amex',
  unknown: '',
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '')
}

export function detectCard(value: string): CardType {
  const digits = digitsOnly(value)
  if (digits.startsWith('4')) return 'visa'
  if (/^3[47]/.test(digits)) return 'amex'
  const firstFour = Number(digits.slice(0, 4))
  if (/^5[1-5]/.test(digits) || (firstFour >= 2221 && firstFour <= 2720)) {
    return 'mastercard'
  }
  return 'unknown'
}

export function formatCardNumber(value: string): string {
  return digitsOnly(value).slice(0, 16).match(/.{1,4}/g)?.join(' ') ?? ''
}

export function formatExpiry(value: string): string {
  const digits = digitsOnly(value).slice(0, 4)
  return digits.length > 2 ? digits.replace(/^(\d{2})(\d+)/, '$1/$2') : digits
}

export function maskedCard(value: string, type: CardType): string {
  const length = type === 'amex' ? 15 : 16
  const digits = digitsOnly(value).slice(0, length)
  const masked = digits
    ? '•'.repeat(Math.min(digits.length, length - 4)) + digits.slice(length - 4) + '·'.repeat(length - digits.length)
    : '•'.repeat(length)
  return masked.match(/.{1,4}/g)?.join(' ') ?? ''
}

export function passesLuhn(digits: string): boolean {
  let sum = 0
  let double = false
  for (const digit of [...digits].reverse()) {
    const value = Number(digit) * (double ? 2 : 1)
    sum += value > 9 ? value - 9 : value
    double = !double
  }
  return sum % 10 === 0
}
