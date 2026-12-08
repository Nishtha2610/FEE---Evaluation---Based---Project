import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FaTimes, FaGift, FaCopy, FaCheck, FaTicketAlt, FaInfoCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { getUserWonCoupons, claimSantaGiftForUser } from '../utils/giftsAndCoupons';
import { triggerConfettiBurst } from '../utils/confetti';

/**
 * SantaGiftModal Component
 * Displays either the newly unwrapped Santa Gift (with Terms & Conditions box)
 * or the user's "Coupons & Gifts" wallet with 1-click code copy for billing.
 */
export default function SantaGiftModal({
  isOpen,
  onClose,
  mode = 'gift', // 'gift' | 'wallet'
  giftData = null,
  activeGuest
}) {
  const [copiedCode, setCopiedCode] = useState('');
  const [walletCoupons, setWalletCoupons] = useState([]);
  const [activeTab, setActiveTab] = useState(mode);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(mode);
      setCopiedCode('');
      setWalletCoupons(getUserWonCoupons(activeGuest));
    }
  }, [isOpen, mode, activeGuest]);

  if (!isOpen) return null;

  const displayedGift = giftData || walletCoupons[0] || null;

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // fallback if clipboard blocked
    }
    setCopiedCode(code);
    toast.success(`Coupon "${code}" copied! Paste it at billing in Order Sidebar.`, {
      icon: '🎟️',
      autoClose: 2800
    });
    setTimeout(() => setCopiedCode(''), 2500);
  };

  const handleUnwrapFromWallet = () => {
    triggerConfettiBurst();
    const res = claimSantaGiftForUser(activeGuest);
    setWalletCoupons(res.allCoupons);
    setActiveTab('gift');
  };

  return createPortal(
    <div className="modal-overlay feedback-portal-overlay" onClick={onClose}>
      <div className="santa-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          title="Close"
          aria-label="Close"
        >
          <FaTimes size={18} />
        </button>

        {/* Modal Top Tabs */}
        <div className="santa-modal-tabs">
          <button
            type="button"
            className={`santa-tab-btn ${activeTab === 'gift' ? 'active' : ''}`}
            onClick={() => setActiveTab('gift')}
          >
            <FaGift size={14} /> Santa&apos;s Gift
          </button>
          <button
            type="button"
            className={`santa-tab-btn ${activeTab === 'wallet' ? 'active' : ''}`}
            onClick={() => {
              setWalletCoupons(getUserWonCoupons(activeGuest));
              setActiveTab('wallet');
            }}
          >
            <FaTicketAlt size={14} /> Coupons &amp; Gifts ({walletCoupons.length})
          </button>
        </div>

        {activeTab === 'gift' && displayedGift ? (
          <div className="santa-gift-reveal-body">
            <div className="santa-gift-badge-top">
              <span className="santa-gift-emoji">{displayedGift.emoji}</span>
              <span className="santa-gift-pill">{displayedGift.shortBadge}</span>
            </div>

            <h2 className="santa-gift-heading">
              Ho Ho Ho! Dear Santa Brought You:
            </h2>
            <p className="santa-gift-title-highlight">{displayedGift.title}</p>
            <p className="santa-gift-recipient">
              Exclusively unlocked for{' '}
              <strong>{activeGuest ? activeGuest.name : 'Our Royal Guest'}</strong>
            </p>

            {/* Copyable Coupon Code Box */}
            <div className="santa-coupon-code-box">
              <div>
                <span className="coupon-box-label">YOUR COUPON CODE</span>
                <div className="coupon-code-value">{displayedGift.code}</div>
              </div>
              <button
                type="button"
                className="bk-primary-btn copy-coupon-btn"
                onClick={() => handleCopyCode(displayedGift.code)}
              >
                {copiedCode === displayedGift.code ? (
                  <><FaCheck /> Copied!</>
                ) : (
                  <><FaCopy /> Copy Code</>
                )}
              </button>
            </div>

            {/* Terms & Conditions Box inside the same popup */}
            <div className="santa-tnc-box">
              <div className="santa-tnc-header">
                <FaInfoCircle size={14} />
                <span>Terms &amp; Conditions ({displayedGift.code})</span>
              </div>
              <ul>
                {displayedGift.terms.map((t, idx) => (
                  <li key={idx}>{t}</li>
                ))}
                <li>Valid Till: <strong>{displayedGift.validTill}</strong></li>
              </ul>
            </div>
          </div>
        ) : activeTab === 'gift' && !displayedGift ? (
          <div className="santa-empty-wallet">
            <FaGift size={48} className="santa-empty-icon" />
            <h3>Your Santa Gift Awaits!</h3>
            <p>Tap below to unwrap your exclusive Christmas &amp; New Year surprise.</p>
            <button type="button" className="bk-primary-btn" onClick={handleUnwrapFromWallet}>
              <FaGift /> Unwrap My Gift
            </button>
          </div>
        ) : (
          /* Coupons & Gifts Wallet Tab */
          <div className="santa-wallet-body">
            <h3>My Won Coupons &amp; Gifts</h3>
            <p className="wallet-sub">
              Copy any coupon below and paste it into your table bill before payment.
            </p>

            {walletCoupons.length === 0 ? (
              <div className="santa-empty-wallet">
                <FaTicketAlt size={42} className="santa-empty-icon" />
                <p>You haven&apos;t unwrapped your Santa gift yet!</p>
                <button type="button" className="bk-primary-btn" onClick={handleUnwrapFromWallet}>
                  <FaGift /> Unwrap Santa&apos;s Gift Now
                </button>
              </div>
            ) : (
              <div className="wallet-coupons-list">
                {walletCoupons.map((c) => (
                  <div key={c.code} className="wallet-coupon-card">
                    <div className="wallet-coupon-top">
                      <div>
                        <span className="wallet-coupon-badge">{c.emoji} {c.shortBadge}</span>
                        <h4>{c.title}</h4>
                        <small>
                          {c.minOrder === 0
                            ? 'Redeemable on ANY order • '
                            : `Min order ₹${c.minOrder} • `}
                          Valid till {c.validTill}
                        </small>
                      </div>
                      <button
                        type="button"
                        className="bk-primary-btn copy-coupon-btn compact"
                        onClick={() => handleCopyCode(c.code)}
                      >
                        {copiedCode === c.code ? <><FaCheck /> Copied</> : <><FaCopy /> {c.code}</>}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
