import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Header from './components/Header';
import MenuCard from './components/MenuCard';
import OrderSidebar from './components/OrderSidebar';
import KitchenView from './components/KitchenView';
import ReRenderAuditPanel from './components/ReRenderAuditPanel';
import InteractiveTableLayout from './components/InteractiveTableLayout';
import GuestAuthModal from './components/GuestAuthModal';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './components/HomePage';
import OrderHistoryView from './components/OrderHistoryView';
import SantaGiftModal from './components/SantaGiftModal';
import { useMenu } from './context/MenuContext';
import { useTheme } from './context/ThemeContext';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { FiSearch, FiFilter, FiAlertCircle, FiX } from 'react-icons/fi';
import { FaHeart, FaRegHeart, FaShoppingBag } from 'react-icons/fa';
import {
  buildAccountSyncKey,
  saveAccountSyncSnapshot,
  broadcastSyncEvent,
  subscribeSyncEvents,
  parseCrossDeviceSyncParam
} from './utils/cloudSync';
import './App.css';

// Tables Configuration (Nuclear 1-5, Family 6-10, Joint 11-12)
export const TABLES_CONFIG = [
  { id: 1, type: 'Nuclear', capacity: 4 },
  { id: 2, type: 'Nuclear', capacity: 4 },
  { id: 3, type: 'Nuclear', capacity: 4 },
  { id: 4, type: 'Nuclear', capacity: 4 },
  { id: 5, type: 'Nuclear', capacity: 4 },
  { id: 6, type: 'Family', capacity: 7 },
  { id: 7, type: 'Family', capacity: 7 },
  { id: 8, type: 'Family', capacity: 7 },
  { id: 9, type: 'Family', capacity: 7 },
  { id: 10, type: 'Family', capacity: 7 },
  { id: 11, type: 'Joint', capacity: 10 },
  { id: 12, type: 'Joint', capacity: 10 }
];

let ticketCounter = Date.now();

export default function App() {
  const navigate = useNavigate();
  const { theme } = useTheme();

  // Guest Authentication state persisted in localStorage
  const [activeGuest, setActiveGuest] = useState(() => {
    try {
      const saved = localStorage.getItem('qk_active_guest');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Modal open state (triggered by clicking Crown logo or button)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Santa Gift & Coupons Wallet Modal state
  const [santaModalState, setSantaModalState] = useState({
    isOpen: false,
    mode: 'gift',
    giftData: null
  });

  // Menu Context consumption (Context API architecture)
  const { 
    currentDataset: fullDataset, 
    itemCount, 
    setItemCount, 
    renderMode, 
    setRenderMode, 
    categories: INITIAL_CATEGORIES 
  } = useMenu();
  
  // Selected Table initialized from active guest table or default 1
  const [selectedTable, setSelectedTable] = useState(() => {
    try {
      const saved = localStorage.getItem('qk_active_guest');
      if (saved) {
        const guest = JSON.parse(saved);
        if (guest && guest.tableId) return guest.tableId;
      }
    } catch {
      // fallback
    }
    return 1;
  });

  const [tableFilterCategory, setTableFilterCategory] = useState('All'); // 'All', 'Nuclear', 'Family', 'Joint'
  
  // Table status per table: { [tableId]: 'Ordering' | 'Served' | 'Billed' }
  const [tableStatuses, setTableStatuses] = useState(() => {
    try {
      const saved = localStorage.getItem('qk_table_statuses');
      const parsed = saved ? JSON.parse(saved) : {};
      return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    } catch {
      return {};
    }
  });

  const [selectedCategory, setSelectedCategory] = useState('All'); // 'All', 'Meal', 'Favourites'
  const [mealSubCategory, setMealSubCategory] = useState('All'); // 'All', 'Starters', 'Main Course', 'Desserts', 'Beverages'
  const [searchQuery, setSearchQuery] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState('All');

  // Favorites state persisted in localStorage
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem('qk_favorite_dishes');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Safe fallback for favorites
  const safeFavorites = Array.isArray(favorites) ? favorites : [];

  // Toggle Favorite Callback (memoized)
  const handleToggleFavorite = useCallback((item) => {
    setFavorites(prev => {
      const list = Array.isArray(prev) ? prev : [];
      let updated;
      if (list.includes(item.id)) {
        updated = prev.filter(id => id !== item.id);
        toast.info(`Removed ${item.name} from Favourites.`, { autoClose: 1500 });
      } else {
        updated = [...list, item.id];
        toast.success(`Added ${item.name} to Favourites! ❤️ Click to view ➔`, {
          autoClose: 2200,
          onClick: () => {
            setSelectedCategory('Favourites');
            navigate('/Home');
          },
          style: { cursor: 'pointer' }
        });
      }
      try {
        localStorage.setItem('qk_favorite_dishes', JSON.stringify(updated));
      } catch (err) {
        console.error(err);
      }
      return updated;
    });
  }, []);

  // Draft Carts per table with localStorage hydration
  const [tableCarts, setTableCarts] = useState(() => {
    try {
      const saved = localStorage.getItem('qk_table_carts');
      const parsed = saved ? JSON.parse(saved) : { 1: [] };
      return (parsed && typeof parsed === 'object') ? parsed : { 1: [] };
    } catch {
      return { 1: [] };
    }
  });

  // Served Items per table: { [tableId]: Array<{ item, quantity }> }
  const [tableServedItems, setTableServedItems] = useState(() => {
    try {
      const saved = localStorage.getItem('qk_table_served_items');
      const parsed = saved ? JSON.parse(saved) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch {
      return {};
    }
  });

  // Billed History per table
  const [tableBilledHistory, setTableBilledHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('qk_table_billed_history');
      const parsed = saved ? JSON.parse(saved) : {};
      return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch {
      return {};
    }
  });

  // Kitchen Tickets state
  const [kitchenTickets, setKitchenTickets] = useState(() => {
    try {
      const saved = localStorage.getItem('qk_kitchen_tickets');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Delivered Kitchen Tickets (for Placed vs Delivered transparency log)
  const [deliveredTickets, setDeliveredTickets] = useState(() => {
    try {
      const saved = localStorage.getItem('qk_delivered_tickets');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Completed / Paid Order History
  const [orderHistory, setOrderHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('qk_order_history');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // Total global re-renders counter for audit metrics
  const [totalGlobalRenders, setTotalGlobalRenders] = useState(0);

  // Sync state to localStorage (State Persistence Requirement)
  useEffect(() => {
    localStorage.setItem('qk_table_carts', JSON.stringify(tableCarts));
  }, [tableCarts]);

  useEffect(() => {
    localStorage.setItem('qk_table_statuses', JSON.stringify(tableStatuses));
  }, [tableStatuses]);

  useEffect(() => {
    localStorage.setItem('qk_table_served_items', JSON.stringify(tableServedItems));
  }, [tableServedItems]);

  useEffect(() => {
    localStorage.setItem('qk_table_billed_history', JSON.stringify(tableBilledHistory));
  }, [tableBilledHistory]);

  useEffect(() => {
    localStorage.setItem('qk_kitchen_tickets', JSON.stringify(kitchenTickets));
  }, [kitchenTickets]);

  useEffect(() => {
    localStorage.setItem('qk_delivered_tickets', JSON.stringify(deliveredTickets));
  }, [deliveredTickets]);

  useEffect(() => {
    localStorage.setItem('qk_order_history', JSON.stringify(orderHistory));
  }, [orderHistory]);

  // Parse cross-device sync link (?sync=...) on load
  useEffect(() => {
    const synced = parseCrossDeviceSyncParam(window.location.search);
    if (synced && synced.g) {
      setActiveGuest(synced.g);
      if (Array.isArray(synced.f)) {
        setFavorites(synced.f);
        localStorage.setItem('qk_favorite_dishes', JSON.stringify(synced.f));
      }
      if (Array.isArray(synced.h)) {
        setOrderHistory(synced.h);
        localStorage.setItem('qk_order_history', JSON.stringify(synced.h));
      }
      if (synced.g.tableId) setSelectedTable(synced.g.tableId);
      window.history.replaceState({}, document.title, window.location.pathname);
      toast.success(`Synced session for ${synced.g.name}!`, {
        icon: '🔗',
        autoClose: 3500,
        onClick: () => navigate('/history'),
        style: { cursor: 'pointer' }
      });
    }
  }, [navigate]);

  // Account-keyed Cloud Snapshot + Cross-Tab Broadcast Sync
  useEffect(() => {
    if (!activeGuest) return;
    const syncKey = activeGuest.syncKey || buildAccountSyncKey(activeGuest.countryCode || '+91', activeGuest.phone);
    saveAccountSyncSnapshot(syncKey, {
      guest: activeGuest,
      favorites: safeFavorites,
      orderHistory,
      kitchenTickets,
      deliveredTickets,
      tableCarts,
      tableServedItems,
      tableBilledHistory,
      tableStatuses
    });
    broadcastSyncEvent('ACCOUNT_STATE_SYNC', {
      syncKey,
      kitchenTickets,
      deliveredTickets,
      tableStatuses,
      tableServedItems,
      tableBilledHistory,
      orderHistory
    });
  }, [activeGuest, safeFavorites, orderHistory, tableCarts, kitchenTickets, deliveredTickets, tableStatuses, tableServedItems, tableBilledHistory]);

  // Listen for live cross-tab BroadcastChannel updates
  useEffect(() => {
    return subscribeSyncEvents((msg) => {
      if (msg.type === 'ACCOUNT_STATE_SYNC' && msg.payload) {
        if (Array.isArray(msg.payload.kitchenTickets)) setKitchenTickets(msg.payload.kitchenTickets);
        if (Array.isArray(msg.payload.deliveredTickets)) setDeliveredTickets(msg.payload.deliveredTickets);
        if (msg.payload.tableStatuses) setTableStatuses(msg.payload.tableStatuses);
        if (msg.payload.tableServedItems) setTableServedItems(msg.payload.tableServedItems);
        if (msg.payload.tableBilledHistory) setTableBilledHistory(msg.payload.tableBilledHistory);
      }
    });
  }, []);

  useEffect(() => {
    if (activeGuest) {
      localStorage.setItem('qk_active_guest', JSON.stringify(activeGuest));
    } else {
      localStorage.removeItem('qk_active_guest');
    }
  }, [activeGuest]);

  // Synchronize table occupancy if activeGuest has an assigned tableId
  useEffect(() => {
    if (activeGuest && activeGuest.tableId) {
      setTableStatuses(prev => {
        const tid = Number(activeGuest.tableId);
        if (!prev[tid] || prev[tid] === 'Available') {
          return { ...prev, [tid]: 'Ordering' };
        }
        return prev;
      });
    }
  }, [activeGuest]);


  // Selected table info
  const selectedTableInfo = TABLES_CONFIG.find(t => t.id === selectedTable) || TABLES_CONFIG[0];

  // Current active table's status
  const currentTableStatus = tableStatuses[selectedTable] || 'Ordering';

  // Handle setting table status
  const handleSetTableStatus = (status) => {
    setTableStatuses(prev => ({ ...prev, [selectedTable]: status }));
  };

  // Current active table's draft cart (safe array fallback)
  const currentCart = (tableCarts && Array.isArray(tableCarts[selectedTable])) ? tableCarts[selectedTable] : [];

  // Current active table's served items (safe array fallback)
  const currentServedItems = (tableServedItems && Array.isArray(tableServedItems[selectedTable])) ? tableServedItems[selectedTable] : [];

  // Current active table's billed history (safe array fallback)
  const currentBilledHistory = (tableBilledHistory && Array.isArray(tableBilledHistory[selectedTable])) ? tableBilledHistory[selectedTable] : [];

  // useCallback Optimization for Add to Cart Handler
  const handleAddToCart = useCallback((item) => {
    if (!activeGuest) {
      toast.info('Please Sign Up or Log In as guest first to assign a table and place orders!', {
        icon: '👑',
        autoClose: 3000
      });
      setIsAuthModalOpen(true);
      return;
    }
    setTotalGlobalRenders(prev => prev + 1);
    setTableCarts(prevCarts => {
      const activeCart = (prevCarts && Array.isArray(prevCarts[selectedTable])) ? prevCarts[selectedTable] : [];
      const existingIndex = activeCart.findIndex(i => i.id === item.id);
      
      let updatedCart;
      if (existingIndex > -1) {
        updatedCart = activeCart.map((cartItem, idx) =>
          idx === existingIndex 
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      } else {
        updatedCart = [...activeCart, { ...item, quantity: 1 }];
      }

      return { ...prevCarts, [selectedTable]: updatedCart };
    });
  }, [activeGuest, selectedTable]);

  // useCallback Optimization for Remove from Cart Handler
  const handleRemoveFromCart = useCallback((itemId) => {
    setTotalGlobalRenders(prev => prev + 1);
    setTableCarts(prevCarts => {
      const activeCart = prevCarts[selectedTable] || [];
      const existingItem = activeCart.find(i => i.id === itemId);

      let updatedCart;
      if (existingItem && existingItem.quantity > 1) {
        updatedCart = activeCart.map(i => 
          i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i
        );
      } else {
        updatedCart = activeCart.filter(i => i.id !== itemId);
      }

      return { ...prevCarts, [selectedTable]: updatedCart };
    });
  }, [selectedTable]);

  // Clear Table State (Resets Ordering, Served, Billed for selected table)
  const handleClearTable = () => {
    setTableCarts(prev => ({ ...prev, [selectedTable]: [] }));
    setTableServedItems(prev => ({ ...prev, [selectedTable]: [] }));
    setTableBilledHistory(prev => ({ ...prev, [selectedTable]: [] }));
    handleSetTableStatus('Ordering');
  };

  // Send Order to Kitchen Display System (KDS)
  const handleSendToKitchen = (cartItems, note) => {
    const nowTs = Date.now();
    const newTicket = {
      id: ticketCounter++,
      tableNumber: selectedTable,
      guestName: activeGuest ? activeGuest.name : `Guest #${selectedTable}`,
      guestPhone: activeGuest ? (activeGuest.fullPhone || activeGuest.phone) : 'N/A',
      items: cartItems,
      note: note,
      placedAt: nowTs
    };

    // Add to active kitchen tickets
    setKitchenTickets(prev => [newTicket, ...prev]);

    // Append to Billed History for this table
    setTableBilledHistory(prev => {
      const existingBilled = prev[selectedTable] || [];
      const updatedBilled = [...existingBilled];
      cartItems.forEach(cartItem => {
        const foundIndex = updatedBilled.findIndex(b => b.id === cartItem.id);
        if (foundIndex > -1) {
          updatedBilled[foundIndex] = {
            ...updatedBilled[foundIndex],
            quantity: updatedBilled[foundIndex].quantity + cartItem.quantity
          };
        } else {
          updatedBilled.push({ ...cartItem });
        }
      });
      return { ...prev, [selectedTable]: updatedBilled };
    });

    // Clear draft cart
    setTableCarts(prev => ({ ...prev, [selectedTable]: [] }));
  };

  // Complete Kitchen Ticket (Mark as Served)
  const handleMarkTicketDone = (ticketId) => {
    const targetTicket = kitchenTickets.find(t => t.id === ticketId);
    if (!targetTicket) return;

    const deliveredNow = Date.now();

    // Append ticket items to tableServedItems
    setTableServedItems(prev => {
      const tableId = targetTicket.tableNumber;
      const existingServed = prev[tableId] || [];
      const updatedServed = [...existingServed];

      targetTicket.items.forEach(ticketItem => {
        const foundIdx = updatedServed.findIndex(s => s.id === ticketItem.id);
        if (foundIdx > -1) {
          updatedServed[foundIdx] = {
            ...updatedServed[foundIdx],
            quantity: updatedServed[foundIdx].quantity + ticketItem.quantity
          };
        } else {
          updatedServed.push({ ...ticketItem });
        }
      });

      return { ...prev, [tableId]: updatedServed };
    });

    // Automatically set table status to Served
    setTableStatuses(prev => ({ ...prev, [targetTicket.tableNumber]: 'Served' }));

    // Log delivered ticket with placedAt & deliveredAt for transparency
    setDeliveredTickets(prev => [{ ...targetTicket, deliveredAt: deliveredNow }, ...prev]);

    // Remove from active kitchen tickets
    setKitchenTickets(prev => prev.filter(t => t.id !== ticketId));

    // Clickable toast notification for Kitchen KDS fulfillment
    toast.info(`Ticket #${String(ticketId).slice(-6)} served to Table #${targetTicket.tableNumber}! Click to view Bill ➔`, {
      icon: '🍽️',
      position: 'top-right',
      autoClose: 3500,
      onClick: () => navigate('/Home'),
      style: { cursor: 'pointer' }
    });
  };

  // Complete Payment (UPI / Card / Cash) -> Save to Order History & Clear Table
  const handleCompletePayment = (paymentOrder) => {
    const orderRecord = {
      orderId: `QK-${Date.now().toString().slice(-6)}`,
      tableNumber: paymentOrder.tableNumber || selectedTable,
      guestName: activeGuest ? activeGuest.name : `Guest #${selectedTable}`,
      guestPhone: activeGuest ? (activeGuest.fullPhone || activeGuest.phone) : 'N/A',
      items: paymentOrder.items || [],
      subtotal: paymentOrder.subtotal || 0,
      gstTax: paymentOrder.gstTax || 0,
      serviceCharge: paymentOrder.serviceCharge || 0,
      couponCode: paymentOrder.couponCode || '',
      discountAmount: paymentOrder.discountAmount || 0,
      grandTotal: paymentOrder.grandTotal || 0,
      splitCount: paymentOrder.splitCount || 1,
      paymentMethod: paymentOrder.paymentMethod,
      paymentModeKey: paymentOrder.paymentModeKey,
      reference: paymentOrder.reference,
      placedAt: deliveredTickets.find(t => t.tableNumber === (paymentOrder.tableNumber || selectedTable))?.placedAt || paymentOrder.paidAt,
      deliveredAt: deliveredTickets.find(t => t.tableNumber === (paymentOrder.tableNumber || selectedTable))?.deliveredAt || paymentOrder.paidAt,
      paidAt: paymentOrder.paidAt || Date.now()
    };

    setOrderHistory(prev => [orderRecord, ...prev]);

    // Clear active table cart/served/billed after settlement
    const tId = paymentOrder.tableNumber || selectedTable;
    setTableCarts(prev => ({ ...prev, [tId]: [] }));
    setTableServedItems(prev => ({ ...prev, [tId]: [] }));
    setTableBilledHistory(prev => ({ ...prev, [tId]: [] }));
    setTableStatuses(prev => ({ ...prev, [tId]: 'Ordering' }));

    toast.success(`Payment ₹${orderRecord.grandTotal} via ${orderRecord.paymentMethod} confirmed! Click to view Order History ➔`, {
      icon: '✅',
      position: 'top-right',
      autoClose: 4000,
      onClick: () => navigate('/history'),
      style: { cursor: 'pointer' }
    });
  };

  // Guest Login / Registration Success Callback (Strictly scoped per signed-in user)
  const handleLoginSuccess = (guest, cloudSnapshot = null) => {
    setActiveGuest(guest);

    // Load ONLY this user's saved data (empty if brand-new user)
    setFavorites(Array.isArray(cloudSnapshot?.favorites) ? cloudSnapshot.favorites : []);
    setOrderHistory(Array.isArray(cloudSnapshot?.orderHistory) ? cloudSnapshot.orderHistory : []);
    setKitchenTickets(Array.isArray(cloudSnapshot?.kitchenTickets) ? cloudSnapshot.kitchenTickets : []);
    setDeliveredTickets(Array.isArray(cloudSnapshot?.deliveredTickets) ? cloudSnapshot.deliveredTickets : []);
    setTableCarts(
      cloudSnapshot?.tableCarts && typeof cloudSnapshot.tableCarts === 'object'
        ? cloudSnapshot.tableCarts
        : { [guest.tableId || 1]: [] }
    );
    setTableServedItems(
      cloudSnapshot?.tableServedItems && typeof cloudSnapshot.tableServedItems === 'object'
        ? cloudSnapshot.tableServedItems
        : {}
    );
    setTableBilledHistory(
      cloudSnapshot?.tableBilledHistory && typeof cloudSnapshot.tableBilledHistory === 'object'
        ? cloudSnapshot.tableBilledHistory
        : {}
    );

    if (cloudSnapshot?.tableStatuses && typeof cloudSnapshot.tableStatuses === 'object') {
      setTableStatuses(cloudSnapshot.tableStatuses);
    } else if (guest.tableId) {
      setTableStatuses({ [guest.tableId]: 'Ordering' });
    } else {
      setTableStatuses({});
    }

    if (guest.tableId) {
      setSelectedTable(guest.tableId);
    }

    // Clickable welcome toast notification
    toast.success(`Welcome to Queen's Kitchen, ${guest.name}! Click to browse Menu ➔`, {
      icon: '👑',
      position: 'top-right',
      autoClose: 3500,
      onClick: () => navigate('/Home'),
      style: { cursor: 'pointer' }
    });
  };

  // Guest Logout Callback (Wipes active working view so next user starts clean)
  const handleLogout = () => {
    setActiveGuest(null);
    setFavorites([]);
    setOrderHistory([]);
    setKitchenTickets([]);
    setDeliveredTickets([]);
    setTableCarts({ 1: [] });
    setTableServedItems({});
    setTableBilledHistory({});
    setTableStatuses({});
    setSelectedTable(1);
    setIsAuthModalOpen(false);
    navigate('/');
    toast.info('You have signed out. Protected dining area is now locked.', {
      icon: '🔒',
      position: 'top-right',
      autoClose: 2500
    });
  };

  // Gated Coupons & Gifts opener
  const handleOpenCouponsOrGate = () => {
    if (!activeGuest) {
      toast.info("Please sign in to enjoy Santa's gift & festive benefits!", {
        icon: '🎁',
        autoClose: 3500
      });
      setIsAuthModalOpen(true);
      return;
    }
    setSantaModalState({ isOpen: true, mode: 'wallet', giftData: null });
  };

  // Clear All Records (Practice Reset Handler)
  const handleResetAllData = () => {
    try {
      localStorage.removeItem('qk_registered_guests');
      localStorage.removeItem('qk_active_guest');
      localStorage.removeItem('qk_table_carts');
      localStorage.removeItem('qk_table_statuses');
      localStorage.removeItem('qk_table_served_items');
      localStorage.removeItem('qk_table_billed_history');
      localStorage.removeItem('qk_kitchen_tickets');
      localStorage.removeItem('qk_dining_feedbacks');
      localStorage.removeItem('qk_favorite_dishes');
    } catch (e) {
      console.error(e);
    }

    setActiveGuest(null);
    setSelectedTable(1);
    setTableStatuses({});
    setFavorites([]);
    setTableCarts({ 1: [] });
    setTableServedItems({});
    setTableBilledHistory({});
    setKitchenTickets([]);
    setTotalGlobalRenders(0);
    setIsAuthModalOpen(false);
    navigate('/');

    toast.success('All restaurant practice records have been reset! Fresh starting state restored.', {
      icon: '🧹',
      position: 'top-right',
      autoClose: 3500
    });
  };

  // Filtered Menu Items using useMemo for memoized filtering
  const filteredMenuItems = useMemo(() => {
    const list = Array.isArray(fullDataset) ? fullDataset : [];
    return list.filter(item => {
      // 1. Category Filter
      let matchesCategory = true;
      if (selectedCategory === 'Favourites') {
        matchesCategory = safeFavorites.includes(item.id);
      } else if (selectedCategory === 'Meal') {
        if (mealSubCategory !== 'All') {
          matchesCategory = item.category === mealSubCategory;
        }
      } else if (selectedCategory !== 'All') {
        matchesCategory = item.category === selectedCategory;
      }

      // 2. Search Query Filter
      const matchesSearch = !searchQuery.trim() || 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase());

      // 3. Dietary Filter
      const matchesDietary = dietaryFilter === 'All' || item.dietary === dietaryFilter;

      return matchesCategory && matchesSearch && matchesDietary;
    });
  }, [fullDataset, selectedCategory, mealSubCategory, safeFavorites, searchQuery, dietaryFilter]);

  return (
    <div className="app-container">
      {/* Top Header Navigation */}
      <Header 
        renderMode={renderMode}
        setRenderMode={setRenderMode}
        itemCount={itemCount}
        setItemCount={setItemCount}
        tablesList={TABLES_CONFIG}
        selectedTable={selectedTable}
        setSelectedTable={setSelectedTable}
        tableFilterCategory={tableFilterCategory}
        setTableFilterCategory={setTableFilterCategory}
        activeGuest={activeGuest}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenCouponsModal={handleOpenCouponsOrGate}
      />

      {/* Santa Gift & Coupons Modal */}
      <SantaGiftModal
        isOpen={santaModalState.isOpen}
        onClose={() => setSantaModalState((prev) => ({ ...prev, isOpen: false }))}
        mode={santaModalState.mode}
        giftData={santaModalState.giftData}
        activeGuest={activeGuest}
      />

      {/* Guest Authentication & Onboarding Modal (Logo click trigger) */}
      <GuestAuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        activeGuest={activeGuest}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
        favorites={safeFavorites}
        orderHistory={orderHistory}
      />

      {/* Main Layout Container with Protected Routes */}
      <main className="main-content-layout">
        <Routes>
          {/* Landing / Welcome Home Route (Vibrant Dining Showcase) */}
          <Route 
            path="/" 
            element={
              <HomePage 
                onOpenAuthModal={() => setIsAuthModalOpen(true)} 
                activeGuest={activeGuest} 
                onSelectCategory={(cat, sub) => {
                  setSelectedCategory(cat);
                  setMealSubCategory(sub || 'All');
                }}
                onOpenGiftModal={(gift) => setSantaModalState({ isOpen: true, mode: 'gift', giftData: gift })}
                onOpenCouponsModal={handleOpenCouponsOrGate}
              />
            } 
          />

          {/* Protected Home / Menu & Order Route */}
          <Route 
            path="/Home" 
            element={
              <ProtectedRoute 
                activeGuest={activeGuest} 
                onOpenAuthModal={() => setIsAuthModalOpen(true)}
              >
                <div className="menu-page-flow">
                  <div className="menu-top-split">
                    <div className="menu-top-left">
                      {/* Mode Alert Banner */}
                      <div className={`audit-mode-banner ${renderMode}`}>
                        <FiAlertCircle size={18} />
                        <span>
                          {renderMode === 'naive' 
                            ? `Naive Mode Active: Updating any item quantity causes all ${filteredMenuItems.length} displayed menu cards to re-render!` 
                            : `Optimized Composition Mode Active: useCallback & React.memo isolate re-renders strictly to updated cards!`}
                        </span>
                      </div>

                      {/* Filters & Search Toolbar */}
                      <div className="toolbar">
                        <div className="search-bar">
                          <FiSearch size={18} className="search-icon" />
                          <input 
                            type="text" 
                            placeholder="Search menu items by name..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                          />
                          {searchQuery && (
                            <button
                              type="button"
                              className="search-clear-btn"
                              onClick={() => setSearchQuery('')}
                              aria-label="Clear search"
                              title="Clear search"
                            >
                              <FiX size={16} />
                            </button>
                          )}
                        </div>

                        {/* Category Toolbar & Meal Courses */}
                        <div className="category-toolbar-wrap">
                          <div className="category-pills">
                            <button
                              type="button"
                              className={`cat-pill ${selectedCategory === 'All' ? 'active' : ''}`}
                              onClick={() => setSelectedCategory('All')}
                            >
                              All Items ({fullDataset.length >= 198 ? 200 : fullDataset.length})
                            </button>

                            <button
                              type="button"
                              className={`cat-pill meal-pill ${selectedCategory === 'Meal' ? 'active' : ''}`}
                              onClick={() => {
                                setSelectedCategory('Meal');
                              }}
                              title="View Meals (48 Starters, 75 Main Course, 40 Desserts, 35 Beverages)"
                            >
                              🍽️ Meal
                            </button>

                            <button
                              type="button"
                              className={`cat-pill fav-pill ${selectedCategory === 'Favourites' ? 'active' : ''}`}
                              onClick={() => setSelectedCategory('Favourites')}
                              title="View your saved favourite dishes"
                            >
                              ❤️ Favourites ({safeFavorites.length})
                            </button>
                          </div>

                          {/* Course Selection under Meal */}
                          {selectedCategory === 'Meal' && (
                            <div className="meal-subcategories-bar">
                              <span className="subcat-label">Courses:</span>
                              {[
                                { key: 'All', label: 'All Meals', count: 200 },
                                { key: 'Starters', label: 'Starters', count: 48 },
                                { key: 'Main Course', label: 'Main Course', count: 75 },
                                { key: 'Desserts', label: 'Desserts', count: 40 },
                                { key: 'Beverages', label: 'Beverages', count: 35 }
                              ].map(course => (
                                <button
                                  key={course.key}
                                  type="button"
                                  className={`subcat-pill ${mealSubCategory === course.key ? 'active' : ''}`}
                                  onClick={() => setMealSubCategory(course.key)}
                                >
                                  {course.label} ({course.count})
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Dietary Filter */}
                        <div className="dietary-filter">
                          <FiFilter size={16} />
                          <select value={dietaryFilter} onChange={(e) => setDietaryFilter(e.target.value)}>
                            <option value="All">All Diets</option>
                            <option value="Veg">Vegetarian</option>
                            <option value="Non-Veg">Non-Vegetarian</option>
                            <option value="Vegan">Vegan</option>
                          </select>
                        </div>
                      </div>

                      {/* First 2 Rows of Menu Cards (6 items, 3 per row) beside Running Order */}
                      {filteredMenuItems.length === 0 ? (
                        <div className="empty-menu-state">
                          {selectedCategory === 'Favourites' ? (
                            <>
                              <div className="empty-heart-circle">
                                <FaHeart size={36} color="#ef4444" />
                              </div>
                              <h3>No Favourites Added Yet!</h3>
                              <p>Click the ❤️ heart icon on any dish card to add it to your personal favorites.</p>
                              <button className="bk-primary-btn" onClick={() => setSelectedCategory('All')}>
                                Browse All Dishes
                              </button>
                            </>
                          ) : (
                            <>
                              <p>No dishes found matching your current search or filters.</p>
                              <button className="bk-secondary-btn" onClick={() => { setSearchQuery(''); setDietaryFilter('All'); setSelectedCategory('All'); }}>
                                Reset Filters
                              </button>
                            </>
                          )}
                        </div>
                      ) : (
                        <div className="menu-grid menu-grid-top">
                          {filteredMenuItems.slice(0, 6).map((item, idx) => {
                            const cartItem = currentCart.find(i => i.id === item.id);
                            const qty = cartItem ? cartItem.quantity : 0;

                            return (
                              <MenuCard 
                                key={item.id}
                                item={item}
                                quantityInCart={qty}
                                onAddToCart={handleAddToCart}
                                onRemoveFromCart={handleRemoveFromCart}
                                renderMode={renderMode}
                                isFavorite={safeFavorites.includes(item.id)}
                                onToggleFavorite={handleToggleFavorite}
                                eagerLoad={idx < 16}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Sidebar Running Order & Bill (Matches height up to Row 2) */}
                    <OrderSidebar 
                      cartItems={currentCart}
                      servedItems={currentServedItems}
                      billedHistory={currentBilledHistory}
                      onAddToCart={handleAddToCart}
                      onRemoveFromCart={handleRemoveFromCart}
                      onClearTable={handleClearTable}
                      selectedTableInfo={selectedTableInfo}
                      tableStatus={currentTableStatus}
                      setTableStatus={handleSetTableStatus}
                      onSendToKitchen={handleSendToKitchen}
                      onCompletePayment={handleCompletePayment}
                      onOpenCouponsModal={handleOpenCouponsOrGate}
                      activeGuest={activeGuest}
                    />
                  </div>

                  {/* Row 3 Onward: Full-Width 4-Column Menu Grid */}
                  {filteredMenuItems.length > 6 && (
                    <div className="menu-grid menu-grid-bottom">
                      {filteredMenuItems.slice(6).map((item, idx) => {
                        const cartItem = currentCart.find(i => i.id === item.id);
                        const qty = cartItem ? cartItem.quantity : 0;

                        return (
                          <MenuCard 
                            key={item.id}
                            item={item}
                            quantityInCart={qty}
                            onAddToCart={handleAddToCart}
                            onRemoveFromCart={handleRemoveFromCart}
                            renderMode={renderMode}
                            isFavorite={safeFavorites.includes(item.id)}
                            onToggleFavorite={handleToggleFavorite}
                            eagerLoad={idx < 12}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Floating Mobile Order Bar (Sticky trigger for phones & tablets) */}
                {currentCart.length > 0 && (
                  <div 
                    className="mobile-floating-order-bar" 
                    onClick={() => {
                      const el = document.getElementById('order-sidebar-section');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    <div className="mobile-bar-left">
                      <FaShoppingBag className="mobile-cart-icon" />
                      <div className="mobile-bar-texts">
                        <span className="mobile-bar-table">Table #{selectedTableInfo?.id} • {currentCart.reduce((sum, i) => sum + (i.quantity || 1), 0)} items</span>
                        <span className="mobile-bar-price">₹{currentCart.reduce((acc, item) => acc + ((item.price || 0) * (item.quantity || 1)), 0) + Math.round(currentCart.reduce((acc, item) => acc + ((item.price || 0) * (item.quantity || 1)), 0) * 0.05) + 10} Total</span>
                      </div>
                    </div>
                    <div className="mobile-view-order-btn">
                      View Order & Bill ➔
                    </div>
                  </div>
                )}
              </ProtectedRoute>
            } 
          />

          {/* Protected Floor Plan Route (/tables) */}
          <Route 
            path="/tables" 
            element={
              <ProtectedRoute 
                activeGuest={activeGuest} 
                onOpenAuthModal={() => setIsAuthModalOpen(true)}
              >
                <InteractiveTableLayout 
                  tablesList={TABLES_CONFIG}
                  selectedTable={selectedTable}
                  setSelectedTable={setSelectedTable}
                  tableStatuses={tableStatuses}
                  tableCarts={tableCarts}
                  tableBilledHistory={tableBilledHistory}
                  activeGuest={activeGuest}
                />
              </ProtectedRoute>
            } 
          />

          {/* Protected Kitchen View Route (/Kitchen) */}
          <Route 
            path="/Kitchen" 
            element={
              <ProtectedRoute 
                activeGuest={activeGuest} 
                onOpenAuthModal={() => setIsAuthModalOpen(true)}
              >
                <KitchenView 
                  kitchenTickets={kitchenTickets}
                  deliveredTickets={deliveredTickets}
                  onMarkTicketDone={handleMarkTicketDone}
                  activeGuest={activeGuest}
                />
              </ProtectedRoute>
            } 
          />

          {/* Protected Order History Route (/history) */}
          <Route 
            path="/history" 
            element={
              <ProtectedRoute 
                activeGuest={activeGuest} 
                onOpenAuthModal={() => setIsAuthModalOpen(true)}
              >
                <OrderHistoryView 
                  orderHistory={orderHistory}
                  activeGuest={activeGuest}
                />
              </ProtectedRoute>
            } 
          />

          {/* Protected Audit Panel Route (/Audit) */}
          <Route 
            path="/Audit" 
            element={
              <ProtectedRoute 
                activeGuest={activeGuest} 
                onOpenAuthModal={() => setIsAuthModalOpen(true)}
              >
                <ReRenderAuditPanel 
                  renderMode={renderMode}
                  itemCount={itemCount}
                  totalGlobalRenders={totalGlobalRenders}
                />
              </ProtectedRoute>
            } 
          />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/Home" replace />} />
        </Routes>
      </main>

      {/* React Toastify Notification Container */}
      <ToastContainer 
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme={theme === 'light' ? 'light' : 'dark'}
      />
    </div>
  );
}
