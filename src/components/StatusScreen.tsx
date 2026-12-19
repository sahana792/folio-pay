import { Check, Clock3, LoaderCircle, RotateCcw, X } from 'lucide-react'
import type { RefObject } from 'react'
import { MAX_ATTEMPTS } from '../store/paymentStore'
import type { Transaction, TransactionStatus } from '../types/payment'
import { formatAmount } from '../utils/payment'

const statusContent = {
  processing: { title: 'Processing payment', icon: LoaderCircle },
  success: { title: 'Payment successful', icon: Check },
  failed: { title: 'Payment failed', icon: X },
  timeout: { title: 'Payment timed out', icon: Clock3 },
}

function statusMessage(transaction: Transaction) {
  switch (transaction.status) {
    case 'processing':
      return 'Waiting for the simulated gateway. This can take up to 6 seconds.'
    case 'success':
      return 'The simulated payment is complete. You can find the details in your history.'
    default:
      return transaction.reason
  }
}

interface StatusScreenProps {
  transaction: Transaction
  heading: RefObject<HTMLHeadingElement | null>
  onRetry: () => Promise<void>
  onReset: () => void
}

export function StatusScreen({ transaction, heading, onRetry, onReset }: StatusScreenProps) {
  const status: TransactionStatus = transaction.status
  const { title, icon: Icon } = statusContent[status]
  const headingText = transaction.failureKind === 'network' ? 'Connection error'
    : transaction.failureKind === 'aborted' ? 'Payment interrupted' : title
  const retryable = status === 'failed' || status === 'timeout'
  const exhausted = retryable && transaction.attempt >= MAX_ATTEMPTS

  return (
    <section className={`panel status-screen status-${status}`} aria-labelledby="status-heading">
      <span className="result-icon"><Icon size={32} aria-hidden="true" /></span>
      <h2 id="status-heading" tabIndex={-1} ref={heading}>{headingText}</h2>
      <p className="status-amount">{formatAmount(transaction.amountMinor, transaction.currency)} <span>{transaction.currency}</span></p>
      <p className="status-message">{statusMessage(transaction)}</p>
      <p className="attempt">Attempt {transaction.attempt} of {MAX_ATTEMPTS}</p>
      {exhausted && <p className="final-error">All 3 attempts were unsuccessful. Start a new payment to try again.</p>}
      {(retryable || status === 'success') && (
        <div className="status-actions">
          {retryable && <button type="button" className="button primary" disabled={exhausted} onClick={() => void onRetry()}>
            <RotateCcw size={17} aria-hidden="true" /> Retry payment
          </button>}
          <button type="button" className={`button ${status === 'success' || exhausted ? 'primary' : 'secondary'}`}
            onClick={onReset}>New payment</button>
        </div>
      )}
    </section>
  )
}
