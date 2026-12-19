import { describe, expect, it } from 'vitest'
import { detectCard, formatCardNumber, formatExpiry, maskedCard } from '../src/utils/card'
import { initialFields, toMinorUnits, validatePayment } from '../src/utils/payment'
import type { PaymentFields } from '../src/types/payment'

const now = new Date(2026, 5, 16)
const valid: PaymentFields = {
  ...initialFields,
  cardholder: 'Alex Morgan',
  cardNumber: '4242 4242 4242 4242',
  expiry: '06/26',
  cvv: '123',
  amount: '12.50',
}

describe('card input', () => {
  it.each([
    ['4242', 'visa'],
    ['5555', 'mastercard'],
    ['2221', 'mastercard'],
    ['2720', 'mastercard'],
    ['2721', 'unknown'],
    ['3782', 'amex'],
  ])('detects %s as %s', (number, brand) => {
    expect(detectCard(number)).toBe(brand)
  })

  it('formats pasted card and expiry and masks the preview', () => {
    expect(formatCardNumber('378282-246310005')).toBe('3782 8224 6310 005')
    expect(formatExpiry('0626')).toBe('06/26')
    expect(maskedCard('4242424242424567', 'visa')).toBe('•••• •••• •••• 4567')
    expect(maskedCard('378282246310005', 'amex').replaceAll(' ', '')).toBe('•••••••••••0005')
    expect(maskedCard('4242', 'visa')).not.toContain('4242')
  })
})

describe('payment validation', () => {
  it('accepts the current expiry month and both currencies', () => {
    expect(validatePayment(valid, now)).toEqual({})
    expect(validatePayment({ ...valid, currency: 'USD' }, now)).toEqual({})
  })

  it('identifies malformed and expired dates', () => {
    expect(validatePayment({ ...valid, expiry: '13/26' }, now).expiry).toMatch(/MM\/YY/)
    expect(validatePayment({ ...valid, expiry: '05/26' }, now).expiry).toMatch(/expired/)
  })

  it('checks brand-specific card lengths, CVV lengths, and checksum', () => {
    const amex = { ...valid, cardNumber: '3782 8224 6310 005' }
    expect(validatePayment(amex, now).cvv).toMatch(/4-digit/)
    expect(validatePayment({ ...amex, cvv: '1234' }, now)).toEqual({})
    expect(validatePayment({ ...valid, cvv: '1234' }, now).cvv).toMatch(/3-digit/)
    expect(validatePayment({ ...valid, cardNumber: '4242 4242 4242 4243' }, now).cardNumber).toBeDefined()
  })

  it('rejects empty required fields and invalid amounts', () => {
    expect(Object.keys(validatePayment(initialFields, now))).toHaveLength(5)
    for (const amount of ['0', '-1', '1.234', 'Infinity', '1e2', 'NaN', '90071992547409999']) {
      expect(toMinorUnits(amount)).toBeNull()
    }
    expect(toMinorUnits('12.05')).toBe(1205)
    expect(toMinorUnits('.50')).toBe(50)
  })
})
