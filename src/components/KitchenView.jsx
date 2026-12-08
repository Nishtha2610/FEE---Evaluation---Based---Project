import React, { useState, useEffect, useRef } from 'react';
import {
  FaConciergeBell,
  FaCheckCircle,
  FaClock,
  FaFilePdf,
  FaHourglassHalf,
  FaHistory
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { downloadOrderInvoicePdf } from '../utils/invoicePdf';

const CATEGORY_PREP_MINUTES = {
  Beverages: 4,
  Desserts: 6,
  Starters: 10,
  'Main Course': 15
};

function getDishPrepSeconds(item) {
  const mins = Number(item?.prepMinutes) || CATEGORY_PREP_MINUTES[item?.category] || 10;
  return mins * 60;
}

function formatCountdown(secondsLeft) {
  if (secondsLeft <= 0) return 'Ready Now';
  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} left`;
}

function formatTimestamp(ts) {
  if (!ts) return '--:--:--';
  try {
    return new Date(ts).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  } catch {
    return '--:--:--';
  }
}

/**
 * KitchenView Component (Kitchen Display System - KDS)
 * Features:
 * - Real-time digital clock for kitchen transparency
 * - Live per-dish preparation countdown & progress bar
 * - Exact Placed At & Delivered At timestamps
 * - Direct PDF Invoice download ("Get Invoice")
 */
export default function KitchenView({
  kitchenTickets = [],
  deliveredTickets = [],
  onMarkTicketDone,
  activeGuest
}) {
  const safeTickets = Array.isArray(kitchenTickets) ? kitchenTickets : [];
  const safeDelivered = Array.isArray(deliveredTickets) ? deliveredTickets : [];
  const [now, setNow] = useState(() => Date.now());
  const autoServedIdsRef = useRef(new Set());

  // Real-time 1-second clock for live prep countdown & transparency clock
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Automatically mark tickets as Served when all dishes finish prep time
  useEffect(() => {
    if (!onMarkTicketDone || safeTickets.length === 0) return;
    safeTickets.forEach((ticket) => {
      if (autoServedIdsRef.current.has(ticket.id)) return;
      const placedTs = ticket.placedAt || now;
      const elapsedSec = Math.max(0, Math.floor((now - placedTs) / 1000));
      const allReady = (ticket.items || []).length > 0 &&
        ticket.items.every((item) => elapsedSec >= getDishPrepSeconds(item));

      if (allReady) {
        autoServedIdsRef.current.add(ticket.id);
        onMarkTicketDone(ticket.id);
      }
    });
  }, [now, safeTickets, onMarkTicketDone]);

  const handleDownloadTicketPdf = (ticket) => {
    const items = Array.isArray(ticket.items) ? ticket.items : [];
    const subtotal = items.reduce((sum, i) => sum + Number(i.price || 0) * Number(i.quantity || 1), 0);
    const gstTax = Math.round(subtotal * 0.05);
    const serviceCharge = subtotal > 0 ? 10 : 0;
    const grandTotal = subtotal + gstTax + serviceCharge;

    const fileName = downloadOrderInvoicePdf({
      invoiceId: `KDS-${ticket.id}`,
      tableNumber: ticket.tableNumber,
      guestName: ticket.guestName || activeGuest?.name || 'Guest',
      guestPhone: ticket.guestPhone || activeGuest?.fullPhone || activeGuest?.phone || 'N/A',
      items,
      subtotal,
      gstTax,
      serviceCharge,
      grandTotal,
      paymentMethod: ticket.paymentMethod || (ticket.deliveredAt ? 'Served / Ready to Pay' : 'In Kitchen'),
      placedAt: ticket.placedAt,
      deliveredAt: ticket.deliveredAt
    });

    toast.success(`Invoice PDF downloaded: ${fileName}`, {
      icon: '📄',
      autoClose: 2500
    });
  };

  return (
    <div className="kitchen-view-container">
      {/* KDS Header + Real-Time Transparency Clock */}
      <div className="kds-top-bar">
        <div className="section-title">
          <FaConciergeBell size={28} />
          <div>
            <h2>Kitchen Display System (KDS)</h2>
            <p>Live active orders with per-dish prep countdowns & honest delivery timestamps.</p>
          </div>
        </div>

        <div className="kds-live-clock-card" aria-label="Real-time Kitchen Clock">
          <FaClock className="kds-clock-icon" />
          <div>
            <div className="kds-clock-time">
              {new Date(now).toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
              })}
            </div>
            <div className="kds-clock-date">
              {new Date(now).toLocaleDateString('en-IN', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric'
              })} • LIVE KDS CLOCK
            </div>
          </div>
        </div>
      </div>

      {/* Active Pending Kitchen Tickets */}
      {safeTickets.length === 0 ? (
        <div className="empty-kitchen">
          <FaConciergeBell size={64} className="empty-icon" />
          <h3>No Pending Kitchen Orders</h3>
          <p>Orders placed from table views will appear here in real-time with live prep timers.</p>
        </div>
      ) : (
        <div className="tickets-grid">
          {safeTickets.map((ticket) => {
            const placedTs = ticket.placedAt || now;
            const elapsedSeconds = Math.max(0, Math.floor((now - placedTs) / 1000));

            return (
              <div key={ticket.id} className="ticket-card">
                <div className="ticket-header">
                  <div>
                    <div className="ticket-table">Table #{ticket.tableNumber}</div>
                    <span className="ticket-guest-sub">{ticket.guestName || 'Guest'}</span>
                  </div>
                  <div className="ticket-id-tag">Ticket #{String(ticket.id).slice(-6)}</div>
                </div>

                {/* Transparency Timestamp Strip */}
                <div className="kds-timestamp-strip">
                  <span>
                    <FaClock size={12} /> Placed: <strong>{formatTimestamp(placedTs)}</strong>
                  </span>
                  <span className="kds-elapsed-pill">
                    <FaHourglassHalf size={11} /> Elapsed: {Math.floor(elapsedSeconds / 60)}m {elapsedSeconds % 60}s
                  </span>
                </div>

                {ticket.note && (
                  <div className="ticket-note">
                    💡 Note: {ticket.note}
                  </div>
                )}

                <div className="ticket-courses">
                  {ticket.items.map((item, idx) => {
                    const totalPrepSec = getDishPrepSeconds(item);
                    const remainingSec = Math.max(0, totalPrepSec - elapsedSeconds);
                    const pct = Math.min(100, Math.round((elapsedSeconds / totalPrepSec) * 100));

                    return (
                      <div key={idx} className="ticket-item-block">
                        <div className="ticket-item-row">
                          <span className="item-qty">{item.quantity}x</span>
                          <span className="item-name">{item.name}</span>
                          <span className={`dish-timer-badge ${remainingSec === 0 ? 'ready' : ''}`}>
                            {formatCountdown(remainingSec)}
                          </span>
                        </div>
                        <div className="dish-prep-progress-track">
                          <div
                            className={`dish-prep-progress-fill ${remainingSec === 0 ? 'ready' : ''}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="ticket-actions-row">
                  <button
                    type="button"
                    className="complete-ticket-btn"
                    onClick={() => onMarkTicketDone(ticket.id)}
                  >
                    <FaCheckCircle size={15} /> Mark as Served
                  </button>
                  <button
                    type="button"
                    className="kds-invoice-btn"
                    onClick={() => handleDownloadTicketPdf(ticket)}
                    title="Download Tax Invoice PDF"
                  >
                    <FaFilePdf size={15} /> Get Invoice
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delivered Transparency Log (Placed At vs Delivered At) */}
      {safeDelivered.length > 0 && (
        <div className="kds-delivered-section">
          <div className="kds-delivered-header">
            <FaHistory size={18} />
            <h3>Delivered Orders Transparency Log</h3>
          </div>
          <div className="tickets-grid">
            {safeDelivered.slice(0, 8).map((ticket) => {
              const prepMins = ticket.placedAt && ticket.deliveredAt
                ? Math.max(1, Math.round((ticket.deliveredAt - ticket.placedAt) / 60000))
                : 1;
              return (
                <div key={`del-${ticket.id}`} className="ticket-card delivered-ticket-card">
                  <div className="ticket-header">
                    <div>
                      <div className="ticket-table">Table #{ticket.tableNumber}</div>
                      <span className="ticket-guest-sub">{ticket.guestName || 'Guest'}</span>
                    </div>
                    <span className="delivered-status-pill">✓ Delivered</span>
                  </div>

                  <div className="kds-timestamp-strip delivered">
                    <span>Placed: <strong>{formatTimestamp(ticket.placedAt)}</strong></span>
                    <span>Delivered: <strong>{formatTimestamp(ticket.deliveredAt)}</strong></span>
                  </div>
                  <div className="kds-prep-summary">
                    Total Prep Time: <strong>~{prepMins} min</strong> • {ticket.items.reduce((a, b) => a + (b.quantity || 1), 0)} dishes
                  </div>

                  <button
                    type="button"
                    className="kds-invoice-btn full-width"
                    onClick={() => handleDownloadTicketPdf(ticket)}
                  >
                    <FaFilePdf size={15} /> Get Invoice (PDF)
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
