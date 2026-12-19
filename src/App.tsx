import { CreditCard, FlaskConical } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { CardPreview } from './components/CardPreview'
import { PaymentForm } from './components/PaymentForm'
import { StatusScreen } from './components/StatusScreen'
import { TransactionHistory } from './components/TransactionHistory'
import { usePaymentForm } from './hooks/usePaymentForm'
import { usePaymentStore } from './store/paymentStore'
import { detectCard } from './utils/card'

export function App() {
  const form = usePaymentForm()
  const status = usePaymentStore((state) => state.status)
  const transaction = usePaymentStore((state) => state.current)
  const pay = usePaymentStore((state) => state.pay)
  const retry = usePaymentStore((state) => state.retry)
  const reset = usePaymentStore((state) => state.reset)
  const abort = usePaymentStore((state) => state.abort)
  const heading = useRef<HTMLHeadingElement>(null)
  const previous = useRef(status)
  const brand = detectCard(form.fields.cardNumber)

  useEffect(() => {
    if (previous.current === status) return
    previous.current = status
    if (document.querySelector('dialog[open]')) return
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'nearest' })
  }, [status])

  useEffect(() => {
    window.addEventListener('pagehide', abort)
    return () => window.removeEventListener('pagehide', abort)
  }, [abort])

  function startOver() {
    form.reset()
    reset()
  }

  return (
    <>
      <header className="topbar">
        <div className="page-width topbar-inner">
          <div className="identity"><span className="brand-icon"><CreditCard size={21} strokeWidth={2.4} aria-hidden="true" /></span>
            <span>folio<span className="pay-word">pay</span></span>
          </div>
          <span className="environment"><FlaskConical size={15} aria-hidden="true" /> Demo environment</span>
        </div>
      </header>

      <main className="page-width">
        <div className="intro">
          <h1>Make a payment</h1>
          <p>Simulate a card payment. No money will be charged.</p>
        </div>

        <div className="checkout-grid">
          {transaction
            ? <StatusScreen transaction={transaction} heading={heading} onRetry={retry} onReset={startOver} />
            : <PaymentForm form={form} brand={brand} heading={heading} onPay={pay} />}
          <CardPreview fields={form.fields} brand={brand} />
        </div>
        <TransactionHistory />
      </main>
    </>
  )
}
