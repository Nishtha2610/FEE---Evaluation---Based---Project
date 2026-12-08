import React, { useState } from 'react';
import {
  FaHistory,
  FaFilePdf,
  FaReceipt,
  FaClock,
  FaCheckCircle,
  FaSearch
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { downloadOrderInvoicePdf } from '../utils/invoicePdf';

/**
 * OrderHistoryView Component
 * Displays completed & settled orders for the guest with timestamps,
 * payment mode badges, itemized breakdowns, and PDF invoice downloads.
 */
export default function OrderHistoryView({ orderHistory = [], activeGuest }) {
  const navigate = useNavigate();
  const [filterText, setFilterText] = useState('');
  const [modeFilter, setModeFilter] = useState('All');

  const safeHistory = Array.isArray(orderHistory) ? orderHistory : [];

  const filteredOrders = safeHistory.filter((ord) => {
    const matchesGuestOrTable =
      !filterText.trim() ||
      String(ord.tableNumber).includes(filterText.trim()) ||
      (ord.guestName || '').toLowerCase().includes(filterText.toLowerCase()) ||
      (ord.orderId || '').toLowerCase().includes(filterText.toLowerCase()) ||
      (ord.items || []).some(i => (i.name || '').toLowerCase().includes(filterText.toLowerCase()));

    const matchesMode =
      modeFilter === 'All' ||
      (ord.paymentModeKey && ord.paymentModeKey === modeFilter.toLowerCase()) ||
      (ord.paymentMethod || '').toLowerCase().includes(modeFilter.toLowerCase());

    return matchesGuestOrTable && matchesMode;
  });

  const handleDownload = (order) => {
    const fileName = downloadOrderInvoicePdf({
      invoiceId: order.orderId,
      tableNumber: order.tableNumber,
      guestName: order.guestName || activeGuest?.name || 'Guest',
      guestPhone: order.guestPhone || activeGuest?.fullPhone || activeGuest?.phone || 'N/A',
      items: order.items,
      subtotal: order.subtotal,
      gstTax: order.gstTax,
      serviceCharge: order.serviceCharge,
      couponCode: order.couponCode || '',
      discountAmount: order.discountAmount || 0,
      grandTotal: order.grandTotal,
      splitCount: order.splitCount || 1,
      paymentMethod: order.paymentMethod,
      placedAt: order.placedAt,
      deliveredAt: order.deliveredAt,
      paidAt: order.paidAt
    });
    toast.success(`Downloaded PDF Invoice: ${fileName}`, { icon: '📄', autoClose: 2500 });
  };

  return (
    <div className="order-history-container">
      <div className="kds-top-bar">
        <div className="section-title">
          <FaHistory size={26} />
          <div>
            <h2>Order History & Past Invoices</h2>
            <p>
              Synced dining history for{' '}
              <strong>{activeGuest ? `${activeGuest.name} (${activeGuest.fullPhone || activeGuest.phone})` : 'Guest'}</strong>
            </p>
          </div>
        </div>

        <div className="history-filters-bar">
          <div className="history-search-box">
            <FaSearch size={13} />
            <input
              type="text"
              placeholder="Search dish, order ID, table..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
            />
          </div>
          <select
            className="select-input"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
          >
            <option value="All">All Payments</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="cash">Cash</option>
          </select>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="empty-kitchen">
          <FaReceipt size={58} className="empty-icon" />
          <h3>No Completed Orders Yet</h3>
          <p>Once you complete payment for a table order, it will appear here with a downloadable PDF invoice.</p>
          <button
            type="button"
            className="bk-primary-btn"
            style={{ marginTop: '1rem' }}
            onClick={() => navigate('/Home')}
          >
            Explore Digital Menu
          </button>
        </div>
      ) : (
        <div className="history-grid">
          {filteredOrders.map((order) => (
            <div key={order.orderId} className="history-card">
              <div className="history-card-header">
                <div>
                  <span className="history-order-id">{order.orderId}</span>
                  <h4>Table #{order.tableNumber} • {order.guestName || 'Guest'}</h4>
                </div>
                <span className="history-payment-badge">
                  <FaCheckCircle size={12} /> {order.paymentMethod || 'Paid'}
                </span>
              </div>

              <div className="history-timestamps">
                <span>
                  <FaClock size={11} /> Placed:{' '}
                  {order.placedAt ? new Date(order.placedAt).toLocaleString('en-IN') : 'N/A'}
                </span>
                <span>
                  <FaCheckCircle size={11} /> Settled:{' '}
                  {order.paidAt ? new Date(order.paidAt).toLocaleString('en-IN') : 'N/A'}
                </span>
              </div>

              <div className="history-items-list">
                {(order.items || []).map((item, idx) => (
                  <div key={idx} className="history-item-row">
                    <span>{item.quantity}x {item.name}</span>
                    <span>₹{Number(item.price || 0) * Number(item.quantity || 1)}</span>
                  </div>
                ))}
              </div>

              <div className="history-card-footer">
                <div className="history-total-block">
                  <span>Total Paid (incl. 5% GST)</span>
                  <strong>₹{order.grandTotal}</strong>
                </div>
                <button
                  type="button"
                  className="kds-invoice-btn"
                  onClick={() => handleDownload(order)}
                >
                  <FaFilePdf size={14} /> Get Invoice (PDF)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
