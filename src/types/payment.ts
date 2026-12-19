export type CardType = 'visa' | 'mastercard' | 'amex' | 'unknown'
export type Currency = 'INR' | 'USD'
export type PaymentStatus = 'idle' | 'processing' | 'success' | 'failed' | 'timeout'
export type TransactionStatus = Exclude<PaymentStatus, 'idle'>
export type FailureKind = 'gateway' | 'network' | 'aborted' | 'timeout'

export interface PaymentFields {
  cardholder: string
  cardNumber: string
  expiry: string
  cvv: string
  amount: string
  currency: Currency
}

export interface PaymentPayload {
  transactionId: string
  cardholder: string
  cardNumber: string
  expiry: string
  cvv: string
  amountMinor: number
  currency: Currency
}

export interface Transaction {
  id: string
  amountMinor: number
  currency: Currency
  status: TransactionStatus
  timestamp: string
  attempt: number
  cardType: CardType
  lastFour: string
  failureKind?: FailureKind
  reason?: string
}

export type PaymentResult = { status: 'success' } | { status: 'failed'; reason: string }
