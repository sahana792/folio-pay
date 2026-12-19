import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockGateway } from '../src/services/mockGateway'
import { createPaymentStore } from '../src/store/paymentStore'
import type { PaymentFields } from '../src/types/payment'
import { createPayload, initialFields } from '../src/utils/payment'

const valid: PaymentFields = {
  ...initialFields,
  cardholder: 'Alex Morgan',
  cardNumber: '4242 4242 4242 4242',
  expiry: '12/99',
  cvv: '789',
  amount: '24.05',
  currency: 'USD',
}

beforeEach(() => {
  vi.useFakeTimers()
  const entries = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('mock gateway', () => {
  it.each([
    [0, 'success'],
    [0.599, 'success'],
    [0.6, 'failed'],
    [0.849, 'failed'],
  ] as const)('settles the %s roll after 2 seconds', async (roll, status) => {
    vi.spyOn(Math, 'random').mockReturnValue(roll)
    const payload = createPayload(valid)!
    const settled = vi.fn()
    const result = mockGateway(payload, new AbortController().signal).then(settled)

    await vi.advanceTimersByTimeAsync(1999)
    expect(settled).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    await result
    expect(settled).toHaveBeenCalledWith(status === 'success'
      ? { status }
      : { status, reason: expect.any(String) })
  })

  it('resolves the delayed response at 8 seconds if the caller does not abort', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.85)
    const settled = vi.fn()
    const result = mockGateway(createPayload(valid)!, new AbortController().signal).then(settled)
    await vi.advanceTimersByTimeAsync(7999)
    expect(settled).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    await result
    expect(settled).toHaveBeenCalledWith({ status: 'success' })
  })

  it('rejects cancellation before and during the delay', async () => {
    const payload = createPayload(valid)!
    const controller = new AbortController()
    const request = expect(mockGateway(payload, controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
    controller.abort()
    await request
    await expect(mockGateway(payload, controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('payment lifecycle', () => {
  it('rejects invalid data and suppresses duplicate submits and retries during processing', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.2)
    const gateway = vi.fn(mockGateway)
    const store = createPaymentStore(gateway)
    await store.getState().pay(initialFields)
    expect(store.getState().status).toBe('idle')
    expect(gateway).not.toHaveBeenCalled()

    const payment = store.getState().pay(valid)
    expect(store.getState().status).toBe('processing')
    await store.getState().pay(valid)
    await store.getState().retry()
    expect(gateway).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2000)
    await payment

    const { status, current, history } = store.getState()
    expect(status).toBe('success')
    expect(current?.attempt).toBe(1)
    expect(current?.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(history).toHaveLength(1)
    expect(vi.getTimerCount()).toBe(0)
    await store.getState().retry()
    expect(gateway).toHaveBeenCalledTimes(1)
  })

  it('aborts the slow request at 6 seconds and retries on the original transaction', async () => {
    vi.spyOn(Math, 'random').mockReturnValueOnce(0.99).mockReturnValue(0.1)
    const guardedGateway = vi.fn(mockGateway)
    const store = createPaymentStore(guardedGateway)
    const first = store.getState().pay(valid)
    await vi.advanceTimersByTimeAsync(5999)
    expect(store.getState().status).toBe('processing')
    await vi.advanceTimersByTimeAsync(1)
    await first
    expect(guardedGateway.mock.calls[0][1].aborted).toBe(true)
    expect(store.getState().status).toBe('timeout')
    expect(vi.getTimerCount()).toBe(0)

    const retry = store.getState().retry()
    expect(store.getState().current?.attempt).toBe(2)
    expect(guardedGateway.mock.calls[1][0].transactionId).toBe(guardedGateway.mock.calls[0][0].transactionId)
    await vi.advanceTimersByTimeAsync(2000)
    await retry
    expect(store.getState().status).toBe('success')
    expect(store.getState().history).toHaveLength(1)
  })

  it('limits declines to 3 attempts and restores safe history after a refresh', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.75)
    const gateway = vi.fn(mockGateway)
    const store = createPaymentStore(gateway)
    const first = store.getState().pay(valid)
    await vi.advanceTimersByTimeAsync(2000)
    await first
    expect(store.getState().current).toMatchObject({ status: 'failed', failureKind: 'gateway', reason: expect.any(String) })

    for (const attempt of [2, 3]) {
      const retry = store.getState().retry()
      expect(store.getState().current?.attempt).toBe(attempt)
      await vi.advanceTimersByTimeAsync(2000)
      await retry
    }
    await store.getState().retry()
    expect(gateway).toHaveBeenCalledTimes(3)
    expect(new Set(gateway.mock.calls.map(([payload]) => payload.transactionId)).size).toBe(1)
    expect(store.getState().history).toHaveLength(1)
    const restored = createPaymentStore(gateway).getState()
    expect(restored.status).toBe('idle')
    expect(restored.history).toEqual(store.getState().history)
    const persisted = localStorage.getItem('folio-pay-transactions-v1')!
    expect(persisted).not.toMatch(/cardNumber|cardholder|cvv|expiry|4242424242424242/)
    expect(restored.history[0].lastFour).toBe('4242')

    store.getState().reset()
    const next = store.getState().pay(valid)
    expect(store.getState().current?.id).not.toBe(restored.history[0].id)
    await vi.advanceTimersByTimeAsync(2000)
    await next
    expect(store.getState().history).toHaveLength(2)
  })

  it('shows a friendly network error separately from a decline', async () => {
    const store = createPaymentStore(async () => { throw new Error('internal credentials') })
    await store.getState().pay(valid)
    expect(store.getState().current).toMatchObject({ status: 'failed', failureKind: 'network' })
    expect(store.getState().current?.reason).not.toContain('internal credentials')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('recovers unfinished history and distinguishes an explicit abort from a timeout', async () => {
    const store = createPaymentStore()
    const payment = store.getState().pay(valid)
    const recovered = createPaymentStore().getState()
    expect(recovered.history[0]).toMatchObject({ status: 'failed', failureKind: 'aborted' })
    store.getState().abort()
    await payment
    expect(store.getState().current).toMatchObject({ status: 'failed', failureKind: 'aborted' })
    expect(vi.getTimerCount()).toBe(0)
  })
})
