import { ArrowUpRight, History, ReceiptText, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { MAX_ATTEMPTS, usePaymentStore } from '../store/paymentStore'
import type { Transaction, TransactionStatus } from '../types/payment'
import { cardBrand } from '../utils/card'
import { formatAmount } from '../utils/payment'

const statusLabel: Record<TransactionStatus, string> = {
  processing: 'Processing',
  success: 'Success',
  failed: 'Failed',
  timeout: 'Timeout',
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function StatusBadge({ status }: { status: TransactionStatus }) {
  return <span className={`status-badge badge-${status}`}>{statusLabel[status]}</span>
}

function TransactionDetails({ transaction, close }: { transaction: Transaction | undefined; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    if (transaction && element && !element.open) element.showModal()
    else if (!transaction && element?.open) element.close()
  }, [transaction])

  return (
    <dialog className="details-dialog" ref={dialog} onClose={close} aria-labelledby="details-heading">
      {transaction && <>
        <header>
          <h2 id="details-heading">Transaction details</h2>
          <form method="dialog">
            <button className="icon-button" type="submit" aria-label="Close transaction details"><X size={21} /></button>
          </form>
        </header>
        <dl>
          <div><dt>Transaction ID</dt><dd className="full-id">{transaction.id}</dd></div>
          <div><dt>Amount</dt><dd>{formatAmount(transaction.amountMinor, transaction.currency)} {transaction.currency}</dd></div>
          <div><dt>Status</dt><dd><StatusBadge status={transaction.status} /></dd></div>
          <div><dt>Timestamp</dt><dd><time dateTime={transaction.timestamp}>{dateFormat.format(new Date(transaction.timestamp))}</time></dd></div>
          <div><dt>Card</dt><dd>{cardBrand[transaction.cardType]} •••• {transaction.lastFour}</dd></div>
          <div><dt>Attempts</dt><dd>{transaction.attempt} of {MAX_ATTEMPTS}</dd></div>
          {transaction.reason && <div><dt>Reason</dt><dd>{transaction.reason}</dd></div>}
        </dl>
      </>}
    </dialog>
  )
}

export function TransactionHistory() {
  const history = usePaymentStore((state) => state.history)
  const selectedId = usePaymentStore((state) => state.selectedId)
  const select = usePaymentStore((state) => state.selectTransaction)
  const selected = history.find((transaction) => transaction.id === selectedId)

  return (
    <section className="history" aria-labelledby="history-heading">
      <div className="panel-heading history-heading">
        <span className="section-icon"><History size={21} aria-hidden="true" /></span>
        <div>
          <h2 id="history-heading">Transaction history</h2>
          <p>Mock payments saved on this device.</p>
        </div>
      </div>
      {history.length === 0 ? (
        <div className="panel empty-history">
          <span className="empty-icon"><ReceiptText size={23} aria-hidden="true" /></span>
          <div>
            <h3>No transactions yet</h3>
            <p>Your payment activity will appear here.</p>
          </div>
        </div>
      ) : (
        <div className="panel history-list">
          <div className="history-grid column-headings" aria-hidden="true">
            <span>Transaction ID</span><span>Amount</span><span>Status</span><span>Last attempt</span><span />
          </div>
          <ul>
            {history.map((transaction) => (
              <li key={transaction.id}>
                <button type="button" className="history-grid history-row" onClick={() => select(transaction.id)}
                  aria-haspopup="dialog">
                  <span className="transaction-id" title={transaction.id}>
                    <span className="sr-only">Transaction {transaction.id}</span>
                    <span aria-hidden="true">{transaction.id}</span>
                  </span>
                  <strong>{formatAmount(transaction.amountMinor, transaction.currency)} {transaction.currency}</strong>
                  <StatusBadge status={transaction.status} />
                  <time dateTime={transaction.timestamp}>{dateFormat.format(new Date(transaction.timestamp))}</time>
                  <ArrowUpRight size={17} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <TransactionDetails transaction={selected} close={() => select(null)} />
    </section>
  )
}
