import { create } from 'zustand'
import { mockGateway, NETWORK_TIMEOUT_MS } from '../services/mockGateway'
import type { FailureKind, PaymentFields, PaymentPayload, PaymentStatus, Transaction } from '../types/payment'
import { detectCard } from '../utils/card'
import { createPayload } from '../utils/payment'
import { readHistory, saveHistory } from './historyStorage'

export const MAX_ATTEMPTS = 3

interface PaymentStore {
  status: PaymentStatus
  current: Transaction | null
  history: Transaction[]
  selectedId: string | null
  pay: (fields: PaymentFields) => Promise<void>
  retry: () => Promise<void>
  reset: () => void
  abort: () => void
  selectTransaction: (id: string | null) => void
}

export function createPaymentStore(gateway = mockGateway) {
  let retryPayload: PaymentPayload | null = null
  let activeController: AbortController | null = null

  return create<PaymentStore>((set, get) => {
    function record(transaction: Transaction) {
      const history = [transaction, ...get().history.filter(({ id }) => id !== transaction.id)]
      set({ status: transaction.status, current: transaction, history })
      saveHistory(history)
    }

    async function attempt(payload: PaymentPayload, number: number) {
      const controller = new AbortController()
      activeController = controller
      let timedOut = false
      const timeout = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, NETWORK_TIMEOUT_MS)
      const pending: Transaction = {
        id: payload.transactionId,
        amountMinor: payload.amountMinor,
        currency: payload.currency,
        status: 'processing',
        attempt: number,
        timestamp: new Date().toISOString(),
        cardType: detectCard(payload.cardNumber),
        lastFour: payload.cardNumber.slice(-4),
      }
      record(pending)

      function finish(status: Transaction['status'], reason?: string, failureKind?: FailureKind) {
        if (status === 'success' || number >= MAX_ATTEMPTS) retryPayload = null
        record({ ...pending, status, reason, failureKind })
      }

      try {
        const result = await gateway(payload, controller.signal)
        controller.signal.throwIfAborted()
        if (result.status === 'success') finish('success')
        else finish('failed', result.reason, 'gateway')
      } catch {
        if (timedOut) finish('timeout', 'The gateway took longer than 6 seconds to respond.', 'timeout')
        else if (controller.signal.aborted) finish('failed', 'The payment was interrupted.', 'aborted')
        else finish('failed', 'Connection lost. Check your connection and try again.', 'network')
      } finally {
        clearTimeout(timeout)
        activeController = null
      }
    }

    return {
      status: 'idle',
      current: null,
      history: readHistory(),
      selectedId: null,
      pay: async (fields) => {
        if (get().status !== 'idle') return
        const payload = createPayload(fields)
        if (!payload) return
        retryPayload = payload
        await attempt(payload, 1)
      },
      retry: async () => {
        const { status, current } = get()
        if ((status !== 'failed' && status !== 'timeout') || !current || !retryPayload) return
        if (current.attempt >= MAX_ATTEMPTS) return
        await attempt(retryPayload, current.attempt + 1)
      },
      reset: () => {
        if (get().status === 'processing') return
        retryPayload = null
        set({ status: 'idle', current: null })
      },
      abort: () => activeController?.abort(),
      selectTransaction: (id) => set({ selectedId: id }),
    }
  })
}

export const usePaymentStore = createPaymentStore()
