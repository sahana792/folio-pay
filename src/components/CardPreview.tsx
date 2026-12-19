import { FlaskConical, Wifi } from 'lucide-react'
import type { CardType, PaymentFields } from '../types/payment'
import { cardBrand, maskedCard } from '../utils/card'

export function CardPreview({ fields, brand }: { fields: PaymentFields; brand: CardType }) {
  return (
    <aside className="panel preview" aria-labelledby="preview-heading">
      <div className="preview-heading">
        <h2 id="preview-heading">Card preview</h2>
        <p>Updates as you enter your card details.</p>
      </div>
      <div className="payment-card">
        <div className="card-rings" aria-hidden="true"><span /><span /><span /><span /><span /></div>
        <div className="card-top">
          <span className="card-wordmark">folio<span>pay</span></span>
          {brand === 'unknown'
            ? <Wifi className="contactless" size={23} aria-hidden="true" />
            : <span className="card-network">{cardBrand[brand]}</span>}
        </div>
        <div className="card-chip" aria-hidden="true"><span /></div>
        <p className="masked-number">{maskedCard(fields.cardNumber, brand)}</p>
        <div className="card-bottom">
          <div className="card-owner"><span>Cardholder</span><strong>{fields.cardholder.trim() || 'Your name'}</strong></div>
          <div><span>Expires</span><strong>{fields.expiry || 'MM/YY'}</strong></div>
        </div>
      </div>
      <div className="demo-note">
        <span className="note-icon"><FlaskConical size={18} aria-hidden="true" /></span>
        <div>
          <h3>Test cards only</h3>
          <p>Use a test card such as <span className="test-number">4242 4242 4242 4242</span> with a future expiry date and any 3-digit CVV.</p>
        </div>
      </div>
    </aside>
  )
}
