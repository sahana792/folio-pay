import type { PaymentPayload, PaymentResult } from '../types/payment'

export const NETWORK_TIMEOUT_MS = 6_000

const declineReasons = [
  'Insufficient funds.',
  'Transaction declined.',
  'Bank authorization failed.',
]

export function mockGateway(payload: PaymentPayload, signal: AbortSignal): Promise<PaymentResult> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason)
      return
    }

    const roll = Math.random()
    const delayed = roll >= 0.85
    const result: PaymentResult = roll < 0.6 || delayed
      ? { status: 'success' }
      : { status: 'failed', reason: declineReasons[Math.floor(Math.random() * declineReasons.length)] }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      if (!payload.transactionId || globalThis.navigator?.onLine === false) {
        reject(new Error('Gateway unavailable'))
        return
      }
      resolve(result)
    }, delayed ? 8_000 : 2_000)

    function abort() {
      clearTimeout(timer)
      reject(signal.reason)
    }

    signal.addEventListener('abort', abort, { once: true })
  })
}
