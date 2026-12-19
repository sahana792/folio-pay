import { ArrowRight, ChevronDown, CreditCard } from 'lucide-react'
import type { FormEvent, RefObject } from 'react'
import type { CardType, PaymentFields } from '../types/payment'
import type { usePaymentForm } from '../hooks/usePaymentForm'
import { formatAmount, toMinorUnits } from '../utils/payment'
import { CardInput } from './CardInput'

interface PaymentFormProps {
  form: ReturnType<typeof usePaymentForm>
  brand: CardType
  heading: RefObject<HTMLHeadingElement | null>
  onPay: (fields: PaymentFields) => Promise<void>
}

export function PaymentForm({ form, brand, heading, onPay }: PaymentFormProps) {
  const { fields, valid, update, touch, error } = form
  const amount = toMinorUnits(fields.amount)
  const currencyError = error('currency')
  const securityDigits = brand === 'amex' ? 4 : 3

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (valid) void onPay(fields)
  }

  function inputProps(field: Exclude<keyof PaymentFields, 'currency'>) {
    return {
      id: field,
      value: fields[field],
      error: error(field),
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => update(field, event.target.value),
      onBlur: () => touch(field),
      required: true,
    }
  }

  return (
    <section className="panel checkout" aria-labelledby="payment-heading">
      <div className="panel-heading">
        <span className="section-icon"><CreditCard size={21} aria-hidden="true" /></span>
        <div>
          <h2 id="payment-heading" ref={heading} tabIndex={-1}>Payment details</h2>
          <p>Fill in the information on your test card.</p>
        </div>
      </div>

      <form onSubmit={submit} noValidate autoComplete="off">
        <CardInput {...inputProps('cardholder')} label="Cardholder name" maxLength={100} placeholder="e.g. Alex Morgan" />
        <CardInput {...inputProps('cardNumber')} label="Card number" inputMode="numeric"
          placeholder="0000 0000 0000 0000" brand={brand} />
        <div className="field-row">
          <CardInput {...inputProps('expiry')} label="Expiry date" inputMode="numeric" placeholder="MM/YY" />
          <CardInput {...inputProps('cvv')} label="CVV" type="password" inputMode="numeric"
            placeholder={'•'.repeat(securityDigits)} hint={`${securityDigits} digits on your card`} />
        </div>
        <div className="field-row amount-row">
          <CardInput {...inputProps('amount')} label="Amount" inputMode="decimal"
            placeholder="0.00" prefix={fields.currency === 'INR' ? '₹' : '$'} />
          <div className="field">
            <label htmlFor="currency">Currency</label>
            <div className="select-wrap">
              <select id="currency" value={fields.currency} required
                onChange={(event) => update('currency', event.target.value)}
                onBlur={() => touch('currency')}
                aria-invalid={currencyError ? true : undefined}
                aria-describedby={currencyError ? 'currency-error' : undefined}>
                <option value="INR">INR · Indian Rupee</option>
                <option value="USD">USD · US Dollar</option>
              </select>
              <ChevronDown size={17} aria-hidden="true" />
            </div>
            {currencyError && <p id="currency-error" className="field-error">{currencyError}</p>}
          </div>
        </div>
        <button className="button primary pay-button" type="submit" disabled={!valid}>
          <span>{amount === null ? 'Pay now' : `Pay ${formatAmount(amount, fields.currency)}`}</span>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>
    </section>
  )
}
