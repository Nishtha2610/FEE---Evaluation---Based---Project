import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaShoppingBag, FaTrashAlt, FaUsers, FaPaperPlane, FaCheckCircle, FaUtensils, FaReceipt, FaStar, FaConciergeBell, FaCreditCard, FaFilePdf, FaTicketAlt, FaTimesCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import DiningFeedbackModal from './DiningFeedbackModal';
import PaymentModal from './PaymentModal';
import { downloadOrderInvoicePdf } from '../utils/invoicePdf';
import { validateAndCalculateCoupon } from '../utils/giftsAndCoupons';

/**
 * OrderSidebar Component
 * Manages the Table Lifecycle across Ordering, Served, and Billed views.
 * Service Charge of ₹10, 5% GST tax, dynamic cumulative billing,
 * N-way split bill calculation, and dining feedback submission.
 */
export default function OrderSidebar({ 
  cartItems = [], 
  servedItems = [],
  billedHistory = [],
  onAddToCart, 
  onRemoveFromCart, 
  onClearTable,
  selectedTableInfo = { id: 1, type: 'Nuclear', capacity: 4 },
  tableStatus = 'Ordering',
  setTableStatus,
  onSendToKitchen,
  onCompletePayment,
  onOpenCouponsModal,
  activeGuest
}) {
  const navigate = useNavigate();
  const safeCart = Array.isArray(cartItems) ? cartItems : [];
  const safeServed = Array.isArray(servedItems) ? servedItems : [];
  const safeBilled = Array.isArray(billedHistory) ? billedHistory : [];

  const [splitCount, setSplitCount] = useState(1);
  const [orderNote, setOrderNote] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');

  // Reset split count to 1 when table changes
  useEffect(() => {
    setSplitCount(1);
  }, [selectedTableInfo?.id]);

  // Financial calculations for Ordering Draft
  const draftSubtotal = safeCart.reduce((acc, item) => acc + (Number(item?.price || 0) * Number(item?.quantity || 1)), 0);
  const draftGstTax = Math.round(draftSubtotal * 0.05); // 5% GST
  const draftServiceCharge = draftSubtotal > 0 ? 10 : 0; // ₹10 Service Charge
  const draftGrandTotal = draftSubtotal + draftGstTax + draftServiceCharge;
  const draftPerPersonAmount = splitCount > 0 ? (draftGrandTotal / splitCount).toFixed(2) : draftGrandTotal;

  // Financial calculations for Cumulative Billed History (Items sent to kitchen)
  const billedSubtotal = safeBilled.reduce((acc, item) => acc + (Number(item?.price || 0) * Number(item?.quantity || 1)), 0);
  const billedGstTax = Math.round(billedSubtotal * 0.05); // 5% GST
  const billedServiceCharge = billedSubtotal > 0 ? 10 : 0; // ₹10 Service Charge

  // Re-evaluate applied coupon against current billedSubtotal
  const couponValidation = appliedCoupon
    ? validateAndCalculateCoupon(appliedCoupon.code, billedSubtotal)
    : { valid: false, discountAmount: 0 };
  const billedDiscount = couponValidation.valid ? couponValidation.discountAmount : 0;
  const billedGrandTotal = Math.max(0, billedSubtotal + billedGstTax + billedServiceCharge - billedDiscount);
  const billedPerPersonAmount = splitCount > 0 ? (billedGrandTotal / splitCount).toFixed(2) : billedGrandTotal;

  const handleApplyCoupon = () => {
    setCouponError('');
    const res = validateAndCalculateCoupon(couponInput, billedSubtotal);
    if (!res.valid) {
      setCouponError(res.error);
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon(res.coupon);
    toast.success(`Offer ${res.coupon.code} applied! Saved ₹${res.discountAmount}`, {
      icon: '🎟️',
      autoClose: 2500
    });
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
  };

  const handlePlaceOrder = () => {
    if (cartItems.length === 0) return;
    onSendToKitchen(cartItems, orderNote);
    setOrderNote('');
    setOrderSuccess(true);
    
    // Clickable notification that navigates straight to Kitchen Display System (KDS)
    toast.success(`Order sent to Kitchen for Table #${selectedTableInfo.id}! Click to open KDS ➔`, {
      icon: '👨‍🍳',
      position: 'top-right',
      autoClose: 4000,
      onClick: () => navigate('/Kitchen'),
      style: { cursor: 'pointer' }
    });

    setTimeout(() => setOrderSuccess(false), 3000);
  };

  const handleClearWithToast = () => {
    onClearTable();
    toast.info(`Table #${selectedTableInfo.id} reset & cleared. Click to view Floor Plan ➔`, {
      icon: '🧹',
      position: 'top-right',
      autoClose: 3000,
      onClick: () => navigate('/tables'),
      style: { cursor: 'pointer' }
    });
  };

  const handleDownloadSidebarInvoice = () => {
    if (safeBilled.length === 0) return;
    const fileName = downloadOrderInvoicePdf({
      invoiceId: `TBL${selectedTableInfo.id}-${Date.now().toString().slice(-5)}`,
      tableNumber: selectedTableInfo.id,
      guestName: activeGuest?.name || 'Guest',
      guestPhone: activeGuest?.fullPhone || activeGuest?.phone || 'N/A',
      items: safeBilled,
      subtotal: billedSubtotal,
      gstTax: billedGstTax,
      serviceCharge: billedServiceCharge,
      couponCode: billedDiscount > 0 && appliedCoupon ? appliedCoupon.code : '',
      discountAmount: billedDiscount,
      grandTotal: billedGrandTotal,
      splitCount,
      paymentMethod: 'Active Table Bill'
    });
    toast.success(`Invoice PDF downloaded: ${fileName}`, { icon: '📄', autoClose: 2500 });
  };

  const handlePaymentSuccessInternal = (paymentInfo) => {
    setIsPaymentOpen(false);
    if (onCompletePayment) {
      onCompletePayment({
        ...paymentInfo,
        tableNumber: selectedTableInfo.id,
        items: safeBilled,
        subtotal: billedSubtotal,
        gstTax: billedGstTax,
        serviceCharge: billedServiceCharge,
        couponCode: billedDiscount > 0 && appliedCoupon ? appliedCoupon.code : '',
        discountAmount: billedDiscount,
        grandTotal: billedGrandTotal,
        splitCount
      });
    }
    setAppliedCoupon(null);
    setCouponInput('');
    // Automatically open Feedback popup right after payment!
    setTimeout(() => {
      setIsFeedbackOpen(true);
    }, 250);
  };

  return (
    <aside id="order-sidebar-section" className="order-sidebar">
      <div className="sidebar-header">
        <div className="sidebar-title">
          <FaShoppingBag size={18} />
          <h2>Running Order</h2>
        </div>
        <div className="table-badge-group">
          <span className="table-badge">Table #{selectedTableInfo.id}</span>
          <span className="table-zone-badge">{selectedTableInfo.type}</span>
        </div>
      </div>

      {/* Guest Identification Pill if active */}
      {activeGuest && (
        <div className="sidebar-guest-bar">
          <span>Diner: <strong>{activeGuest.name}</strong></span>
          <span className="guest-diet-tag">{activeGuest.dietary}</span>
        </div>
      )}

      {/* Premium Table Lifecycle Status Segmented Stepper */}
      <div className="status-stepper-container">
        <div className="status-stepper-segmented">
          <button 
            type="button"
            className={`stepper-pill-btn ${tableStatus === 'Ordering' ? 'active-ordering' : ''}`}
            onClick={() => setTableStatus('Ordering')}
          >
            <span className="step-num">1</span>
            <FaUtensils className="step-icon" size={12} />
            <span className="step-text">Ordering</span>
          </button>

          <button 
            type="button"
            className={`stepper-pill-btn ${tableStatus === 'Served' ? 'active-served' : ''}`}
            onClick={() => setTableStatus('Served')}
          >
            <span className="step-num">2</span>
            <FaConciergeBell className="step-icon" size={12} />
            <span className="step-text">Served</span>
          </button>

          <button 
            type="button"
            className={`stepper-pill-btn ${tableStatus === 'Billed' ? 'active-billed' : ''}`}
            onClick={() => setTableStatus('Billed')}
          >
            <span className="step-num">3</span>
            <FaReceipt className="step-icon" size={12} />
            <span className="step-text">Billed</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: ORDERING STATUS VIEW */}
      {tableStatus === 'Ordering' && (
        <>
          <div className="cart-items-container">
            {cartItems.length === 0 ? (
              <div className="empty-cart">
                <FaShoppingBag size={42} className="empty-icon" />
                <p>Your table draft is empty.</p>
                <span>Select dishes from the menu to build your running order.</span>
              </div>
            ) : (
              <div className="cart-list">
                {cartItems.map(item => (
                  <div key={item.id} className="cart-item">
                    <div className="cart-item-info">
                      <h4>{item.name}</h4>
                      <span className="cart-item-unit">₹{item.price} each</span>
                    </div>

                    <div className="cart-item-controls">
                      <div className="quantity-controls compact">
                        <button className="qty-btn" onClick={() => onRemoveFromCart(item.id)}>-</button>
                        <span className="qty-count">{item.quantity}</span>
                        <button className="qty-btn" onClick={() => onAddToCart(item)}>+</button>
                      </div>
                      <span className="cart-item-subtotal">₹{item.price * item.quantity}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Kitchen Notes */}
          {cartItems.length > 0 && (
            <div className="order-notes-section">
              <label>Kitchen Notes:</label>
              <input 
                type="text"
                placeholder="e.g. Extra spicy, no onions..."
                value={orderNote}
                onChange={(e) => setOrderNote(e.target.value)}
                className="text-input"
              />
            </div>
          )}

          {/* Live Draft Bill Breakdown */}
          {cartItems.length > 0 && (
            <div className="bill-summary">
              <div className="bill-row">
                <span>Subtotal ({cartItems.reduce((a, c) => a + c.quantity, 0)} items)</span>
                <span>₹{draftSubtotal}</span>
              </div>
              <div className="bill-row">
                <span>GST (5%)</span>
                <span>+₹{draftGstTax}</span>
              </div>
              <div className="bill-row">
                <span>Service Charge</span>
                <span>+₹{draftServiceCharge}</span>
              </div>
              <div className="bill-divider"></div>
              <div className="bill-row grand-total">
                <span>Estimated Total</span>
                <span>₹{draftGrandTotal}</span>
              </div>

              {/* Split Bill Calculator */}
              <div className="split-bill-box">
                <div className="split-header">
                  <span><FaUsers size={14} /> Split Bill By:</span>
                  <div className="split-counter">
                    <button onClick={() => setSplitCount(prev => Math.max(1, prev - 1))}>-</button>
                    <span>{splitCount} {splitCount === 1 ? 'Guest' : 'Guests'}</span>
                    <button onClick={() => setSplitCount(prev => Math.min(10, prev + 1))}>+</button>
                  </div>
                </div>
                <div className="split-result">
                  ₹{draftPerPersonAmount} <small>/ person</small>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {cartItems.length > 0 && (
            <div className="sidebar-actions">
              <button className="btn-primary place-order-btn" onClick={handlePlaceOrder}>
                <FaPaperPlane size={14} /> Send to Kitchen
              </button>
            </div>
          )}
        </>
      )}

      {/* VIEW 2: SERVED STATUS VIEW */}
      {tableStatus === 'Served' && (
        <div className="served-items-view">
          {servedItems.length === 0 ? (
            <div className="empty-cart">
              <FaUtensils size={42} className="empty-icon" />
              <p>No dishes served yet for Table #{selectedTableInfo.id}.</p>
              <span>Dishes marked as "Served" in Kitchen View will appear here.</span>
            </div>
          ) : (
            <div className="cart-list">
              <div className="status-heading">
                <FaCheckCircle color="#22c55e" size={16} />
                <span>Dishes Prepared & Served</span>
              </div>
              {servedItems.map((item, idx) => (
                <div key={idx} className="cart-item served-item-row">
                  <div className="cart-item-info">
                    <h4>{item.name}</h4>
                    <span className="cart-item-unit">₹{item.price} • Served</span>
                  </div>
                  <div className="served-qty-badge">
                    {item.quantity}x
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: BILLED STATUS VIEW */}
      {tableStatus === 'Billed' && (
        <div className="billed-summary-view">
          {billedHistory.length === 0 ? (
            <div className="empty-cart">
              <FaReceipt size={42} className="empty-icon" />
              <p>No active bill for Table #{selectedTableInfo.id}.</p>
              <span>Orders sent to kitchen generate active table bills.</span>
            </div>
          ) : (
            <>
              <div className="status-heading">
                <FaReceipt color="#f59e0b" size={16} />
                <span>Active Cumulative Bill</span>
              </div>

              <div className="cart-list">
                {billedHistory.map(item => (
                  <div key={item.id} className="cart-item">
                    <div className="cart-item-info">
                      <h4>{item.name}</h4>
                      <span className="cart-item-unit">₹{item.price} × {item.quantity}</span>
                    </div>
                    <span className="cart-item-subtotal">₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>

              {/* Billed Summary Box */}
              <div className="bill-summary">
                <div className="bill-row">
                  <span>Subtotal ({billedHistory.reduce((a, c) => a + c.quantity, 0)} items)</span>
                  <span>₹{billedSubtotal}</span>
                </div>
                <div className="bill-row">
                  <span>GST (5%)</span>
                  <span>+₹{billedGstTax}</span>
                </div>
                <div className="bill-row">
                  <span>Service Charge</span>
                  <span>+₹{billedServiceCharge}</span>
                </div>
                {billedDiscount > 0 && appliedCoupon && (
                  <div className="bill-row" style={{ color: '#4ade80', fontWeight: 700 }}>
                    <span>Offer ({appliedCoupon.code})</span>
                    <span>-₹{billedDiscount}</span>
                  </div>
                )}
                <div className="bill-divider"></div>
                <div className="bill-row grand-total">
                  <span>Total Bill Amount</span>
                  <span>₹{billedGrandTotal}</span>
                </div>

                {/* Coupon & Santa Gift Application Box */}
                <div className="coupon-apply-box">
                  <div className="coupon-apply-header">
                    <span><FaTicketAlt size={12} /> Have a Santa Coupon?</span>
                    {onOpenCouponsModal && (
                      <button
                        type="button"
                        className="view-coupons-inline-btn"
                        onClick={onOpenCouponsModal}
                      >
                        Coupons &amp; Gifts
                      </button>
                    )}
                  </div>
                  <div className="coupon-input-row">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Paste code (e.g. ROYAL10)"
                      className="text-input coupon-code-input"
                    />
                    {appliedCoupon ? (
                      <button type="button" className="coupon-remove-btn" onClick={handleRemoveCoupon} title="Remove coupon">
                        <FaTimesCircle />
                      </button>
                    ) : (
                      <button type="button" className="coupon-apply-btn" onClick={handleApplyCoupon}>
                        Apply
                      </button>
                    )}
                  </div>
                  {couponError && <small className="coupon-error-text">{couponError}</small>}
                  {appliedCoupon && billedDiscount > 0 && (
                    <small className="coupon-success-text">
                      ✓ {appliedCoupon.title} applied (-₹{billedDiscount})
                    </small>
                  )}
                </div>

                {/* Split Bill Calculator */}
                <div className="split-bill-box">
                  <div className="split-header">
                    <span><FaUsers size={14} /> Split Bill By:</span>
                    <div className="split-counter">
                      <button onClick={() => setSplitCount(prev => Math.max(1, prev - 1))}>-</button>
                      <span>{splitCount} {splitCount === 1 ? 'Guest' : 'Guests'}</span>
                      <button onClick={() => setSplitCount(prev => Math.min(10, prev + 1))}>+</button>
                    </div>
                  </div>
                  <div className="split-result">
                    ₹{billedPerPersonAmount} <small>/ person</small>
                  </div>
                </div>

                {/* Payment, Invoice PDF & Dining Feedback CTA Buttons */}
                <div className="feedback-cta-container" style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <button
                    type="button"
                    className="bk-primary-btn"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => setIsPaymentOpen(true)}
                  >
                    <FaCreditCard /> Pay ₹{billedGrandTotal} (UPI / Card / Cash)
                  </button>

                  <button
                    type="button"
                    className="kds-invoice-btn full-width"
                    onClick={handleDownloadSidebarInvoice}
                  >
                    <FaFilePdf /> Get Invoice (PDF)
                  </button>

                  <button 
                    type="button" 
                    className="feedback-trigger-btn"
                    onClick={() => setIsFeedbackOpen(true)}
                  >
                    <FaStar className="star-gold-icon" /> Rate Experience & Leave Feedback
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Clear Table Action Button (Always available to reset Table) */}
      <div className="sidebar-actions clear-table-footer">
        <button className="btn-secondary clear-btn" onClick={handleClearWithToast}>
          <FaTrashAlt size={14} /> Clear & Reset Table #{selectedTableInfo.id}
        </button>
      </div>

      {orderSuccess && (
        <div className="success-banner">
          <FaCheckCircle size={16} /> Order sent to Kitchen Display!
        </div>
      )}

      {/* Payment Modal (UPI QR / Card / Cash) */}
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        amount={billedGrandTotal}
        splitCount={splitCount}
        tableId={selectedTableInfo.id}
        guestName={activeGuest ? activeGuest.name : 'Guest'}
        onPaymentSuccess={handlePaymentSuccessInternal}
      />

      {/* Dining Feedback Modal */}
      <DiningFeedbackModal 
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        tableId={selectedTableInfo.id}
        guestName={activeGuest ? activeGuest.name : null}
      />
    </aside>
  );
}
