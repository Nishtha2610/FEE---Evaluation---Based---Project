import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  FaTimes,
  FaQrcode,
  FaCreditCard,
  FaMoneyBillWave,
  FaCheckCircle,
  FaLock,
  FaExclamationCircle
} from 'react-icons/fa';

/**
 * PaymentModal Component
 * Teleported via React Portal into document.body.
 * Supports 3 payment modes:
 * 1. UPI with Dummy QR Code
 * 2. Credit / Debit Card
 * 3. Cash
 * Automatically triggers the Dining Feedback popup upon payment completion.
 */
export default function PaymentModal({
  isOpen,
  onClose,
  amount = 0,
  splitCount = 1,
  tableId = 1,
  guestName = 'Guest',
  onPaymentSuccess
}) {
  const [mode, setMode] = useState('upi'); // 'upi' | 'card' | 'cash'
  const [upiRef, setUpiRef] = useState('');
  const [cardName, setCardName] = useState(guestName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode('upi');
      setUpiRef('');
      setCardName(guestName && guestName !== 'Guest' ? guestName : '');
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setError('');
    }
  }, [isOpen, guestName]);

  if (!isOpen) return null;

  const formatCardNumber = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiry = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handleConfirmPayment = (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'card') {
      const cleanCard = cardNumber.replace(/\D/g, '');
      if (!cardName.trim() || cardName.trim().length < 2) {
        setError('Please enter the cardholder name.');
        return;
      }
      if (cleanCard.length !== 16) {
        setError('Please enter a valid 16-digit Credit/Debit card number.');
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry)) {
        setError('Please enter a valid expiry date in MM/YY format.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv)) {
        setError('Please enter a valid 3 or 4 digit CVV.');
        return;
      }
    }

    const modeLabel =
      mode === 'upi'
        ? 'UPI (QR Scan)'
        : mode === 'card'
        ? `Card (•••• ${cardNumber.replace(/\D/g, '').slice(-4) || '0000'})`
        : 'Cash (Table Settlement)';

    const reference =
      mode === 'upi'
        ? upiRef.trim() || `UPI-${Date.now().toString().slice(-6)}`
        : mode === 'card'
        ? `CARD-${Date.now().toString().slice(-6)}`
        : `CASH-${Date.now().toString().slice(-6)}`;

    onPaymentSuccess({
      paymentMethod: modeLabel,
      paymentModeKey: mode,
      reference,
      amount,
      paidAt: Date.now()
    });
  };

  const perPerson = splitCount > 1 ? (amount / splitCount).toFixed(2) : null;

  return createPortal(
    <div className="modal-overlay feedback-portal-overlay" onClick={onClose}>
      <div className="payment-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          title="Close Payment"
          aria-label="Close"
        >
          <FaTimes size={18} />
        </button>

        <div className="payment-modal-header">
          <div className="payment-amount-pill">
            <span>Table #{tableId} Total Payable</span>
            <strong>₹{amount}</strong>
            {perPerson && <small>({splitCount} guests • ₹{perPerson} / person)</small>}
          </div>
          <h2>Settle Your Royal Bill</h2>
          <p>Choose your preferred payment method below</p>
        </div>

        {/* 3 Payment Mode Tabs */}
        <div className="payment-mode-tabs">
          <button
            type="button"
            className={`payment-tab-btn ${mode === 'upi' ? 'active' : ''}`}
            onClick={() => { setMode('upi'); setError(''); }}
          >
            <FaQrcode size={16} />
            <span>UPI / QR</span>
          </button>

          <button
            type="button"
            className={`payment-tab-btn ${mode === 'card' ? 'active' : ''}`}
            onClick={() => { setMode('card'); setError(''); }}
          >
            <FaCreditCard size={16} />
            <span>Credit / Debit Card</span>
          </button>

          <button
            type="button"
            className={`payment-tab-btn ${mode === 'cash' ? 'active' : ''}`}
            onClick={() => { setMode('cash'); setError(''); }}
          >
            <FaMoneyBillWave size={16} />
            <span>Cash</span>
          </button>
        </div>

        {error && (
          <div className="auth-error-box">
            <FaExclamationCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleConfirmPayment} className="payment-form-body">
          {/* MODE 1: UPI WITH DUMMY QR CODE */}
          {mode === 'upi' && (
            <div className="upi-qr-panel">
              <div className="dummy-qr-box" aria-label="Dummy UPI QR Code">
                <svg viewBox="0 0 120 120" width="150" height="150" role="img" aria-label="Queen's Kitchen UPI QR">
                  <rect width="120" height="120" fill="#ffffff" rx="8" />
                  {/* Top-left finder */}
                  <rect x="10" y="10" width="30" height="30" fill="#0f172a" />
                  <rect x="15" y="15" width="20" height="20" fill="#ffffff" />
                  <rect x="20" y="20" width="10" height="10" fill="#0f172a" />
                  {/* Top-right finder */}
                  <rect x="80" y="10" width="30" height="30" fill="#0f172a" />
                  <rect x="85" y="15" width="20" height="20" fill="#ffffff" />
                  <rect x="90" y="20" width="10" height="10" fill="#0f172a" />
                  {/* Bottom-left finder */}
                  <rect x="10" y="80" width="30" height="30" fill="#0f172a" />
                  <rect x="15" y="85" width="20" height="20" fill="#ffffff" />
                  <rect x="20" y="90" width="10" height="10" fill="#0f172a" />
                  {/* Pattern blocks */}
                  <rect x="48" y="12" width="8" height="8" fill="#0f172a" />
                  <rect x="62" y="12" width="10" height="8" fill="#0f172a" />
                  <rect x="48" y="26" width="12" height="8" fill="#0f172a" />
                  <rect x="66" y="26" width="8" height="14" fill="#0f172a" />
                  <rect x="12" y="48" width="10" height="10" fill="#0f172a" />
                  <rect x="28" y="48" width="14" height="8" fill="#0f172a" />
                  <rect x="48" y="48" width="24" height="24" fill="#d97706" rx="4" />
                  <text x="60" y="64" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">QK</text>
                  <rect x="78" y="48" width="10" height="12" fill="#0f172a" />
                  <rect x="94" y="50" width="14" height="8" fill="#0f172a" />
                  <rect x="14" y="64" width="16" height="8" fill="#0f172a" />
                  <rect x="82" y="68" width="12" height="10" fill="#0f172a" />
                  <rect x="48" y="80" width="10" height="12" fill="#0f172a" />
                  <rect x="64" y="80" width="12" height="10" fill="#0f172a" />
                  <rect x="82" y="84" width="10" height="14" fill="#0f172a" />
                  <rect x="98" y="82" width="12" height="12" fill="#0f172a" />
                  <rect x="50" y="98" width="18" height="10" fill="#0f172a" />
                  <rect x="74" y="100" width="14" height="8" fill="#0f172a" />
                  <rect x="96" y="100" width="12" height="10" fill="#0f172a" />
                </svg>
              </div>
              <div className="upi-details">
                <span className="upi-id-badge">UPI ID: <strong>queenskitchen@royalupi</strong></span>
                <p>Scan with GPay, PhonePe, Paytm, or any BHIM UPI app to pay <strong>₹{amount}</strong>.</p>
                <input
                  type="text"
                  value={upiRef}
                  onChange={(e) => setUpiRef(e.target.value)}
                  placeholder="Optional: UPI Reference / UTR No."
                  className="text-input"
                />
              </div>
            </div>
          )}

          {/* MODE 2: CREDIT / DEBIT CARD */}
          {mode === 'card' && (
            <div className="card-payment-panel">
              <div className="form-group">
                <label>Cardholder Name *</label>
                <input
                  type="text"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  placeholder="Name on Card"
                  required
                />
              </div>
              <div className="form-group">
                <label>Card Number (16 Digits) *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  placeholder="1234 5678 9012 3456"
                  maxLength={19}
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group half">
                  <label>Expiry (MM/YY) *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                    placeholder="08/29"
                    maxLength={5}
                    required
                  />
                </div>
                <div className="form-group half">
                  <label>CVV *</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="•••"
                    maxLength={4}
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* MODE 3: CASH */}
          {mode === 'cash' && (
            <div className="cash-payment-panel">
              <FaMoneyBillWave size={36} className="cash-icon" />
              <h4>Pay Cash at Table or Billing Counter</h4>
              <p>
                Please keep <strong>₹{amount}</strong> ready for our royal steward at <strong>Table #{tableId}</strong>.
                Click below to confirm cash settlement and receive your digital invoice.
              </p>
            </div>
          )}

          <button type="submit" className="feedback-submit-btn payment-confirm-btn">
            <FaCheckCircle /> Pay ₹{amount} & Complete Order
          </button>

          <div className="payment-security-note">
            <FaLock size={11} /> 256-bit Encrypted Demo Checkout • Opens Feedback Form Next
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
