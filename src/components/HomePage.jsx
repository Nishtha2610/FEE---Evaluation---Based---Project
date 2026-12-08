import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaCrown, 
  FaUtensils, 
  FaConciergeBell, 
  FaChartLine, 
  FaFire, 
  FaStar, 
  FaChevronRight, 
  FaAward, 
  FaCheckCircle, 
  FaMapMarkerAlt,
  FaShoppingBag,
  FaTag,
  FaGift,
  FaTicketAlt
} from 'react-icons/fa';
import { triggerConfettiBurst } from '../utils/confetti';
import { claimSantaGiftForUser } from '../utils/giftsAndCoupons';
import SantaSleighSvg from './SantaSleighSvg';
import './HomePage.css';

const CHRISTMAS_TARGET_MS = new Date('2026-12-25T00:00:00+05:30').getTime();

function computeCountdown(targetMs) {
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

const SNOWFLAKES = Array.from({ length: 95 }, (_, idx) => {
  // Extra density in center and right half (35% - 98%) while keeping full banner covered
  const leftPos = idx < 45
    ? `${(idx * 2.25) % 100}%`
    : `${34 + ((idx * 3.7) % 64)}%`;
  return {
    id: idx,
    left: leftPos,
    delay: `${(idx * 0.19) % 6}s`,
    duration: `${4.2 + (idx % 6) * 0.85}s`,
    size: `${11 + (idx % 4) * 3}px`,
    glyph: idx % 3 === 0 ? '❄' : idx % 3 === 1 ? '❅' : '❆'
  };
});

const FAIRY_BULB_COLORS = ['bulb-gold', 'bulb-red', 'bulb-green', 'bulb-blue'];
const FAIRY_BULBS = Array.from({ length: 30 }, (_, idx) => ({
  id: idx,
  colorClass: FAIRY_BULB_COLORS[idx % FAIRY_BULB_COLORS.length],
  delay: `${(idx % 4) * 0.32}s`
}));

const FAIRY_SIDE_BULBS = Array.from({ length: 10 }, (_, idx) => ({
  id: idx,
  colorClass: FAIRY_BULB_COLORS[idx % FAIRY_BULB_COLORS.length],
  delay: `${(idx % 4) * 0.35}s`
}));

// Continuous stream of falling gifts every 0.3s along Santa's upward diagonal ride (bottom-left -> top-right)
const FALLING_GIFTS_UP = Array.from({ length: 24 }, (_, idx) => {
  const progress = idx / 23;
  const jitter = ((idx % 5) - 2) * 1.8;
  return {
    id: `up-${idx}`,
    left: `${Math.min(92, Math.max(4, 6 + progress * 84 + jitter))}%`,
    bottom: `${Math.min(82, Math.max(14, 15 + progress * 64))}%`,
    delay: `${(0.25 + idx * 0.3).toFixed(2)}s`
  };
});

// Continuous stream of falling gifts every 0.3s along Santa's downward diagonal ride (top-left -> bottom-right)
const FALLING_GIFTS_DOWN = Array.from({ length: 24 }, (_, idx) => {
  const progress = idx / 23;
  const jitter = ((idx % 5) - 2) * 1.8;
  return {
    id: `down-${idx}`,
    left: `${Math.min(92, Math.max(4, 6 + progress * 84 + jitter))}%`,
    bottom: `${Math.min(82, Math.max(16, 78 - progress * 60))}%`,
    delay: `${(0.25 + idx * 0.3).toFixed(2)}s`
  };
});

const NEW_YEAR_SPARKS = [
  { id: 1, tx: '-110px', ty: '-55px', delay: '0s' },
  { id: 2, tx: '115px', ty: '-58px', delay: '0.06s' },
  { id: 3, tx: '-140px', ty: '10px', delay: '0.12s' },
  { id: 4, tx: '145px', ty: '12px', delay: '0.08s' },
  { id: 5, tx: '-95px', ty: '58px', delay: '0.15s' },
  { id: 6, tx: '100px', ty: '60px', delay: '0.04s' },
  { id: 7, tx: '0px', ty: '-68px', delay: '0.1s' },
  { id: 8, tx: '0px', ty: '68px', delay: '0.14s' }
];

/**
 * HomePage Component
 * Modern candid, vibrant royal restaurant homepage featuring:
 * - Dine-in table service indicator
 * - "NEW DROP" Eye-catching promotional hero banner
 * - Royal Quote ("WHERE ROYAL FLAVORS MEET MODERN HOSPITALITY")
 * - Centerpiece Animated Royal Crown tour & info
 * - Interactive categories with quick navigation
 * - 10 Hot Sellers & People's Choice dishes (showcase-only with hover animations, no order redirect)
 * - Crown Rewards & Table Club balance banner
 * - Tour & Info on Digital Table Ordering, KDS & Re-Render Audit
 */
export default function HomePage({ onOpenAuthModal, activeGuest, onSelectCategory, onOpenGiftModal, onOpenCouponsModal }) {
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(() => computeCountdown(CHRISTMAS_TARGET_MS));
  // Santa upward (7.5s) -> Santa downward (7.5s) -> Glittery Happy New Year (5s) -> Loop
  const [festivePhase, setFestivePhase] = useState('santa-up'); // 'santa-up' | 'santa-down' | 'newyear'
  const [santaCycleKey, setSantaCycleKey] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setCountdown(computeCountdown(CHRISTMAS_TARGET_MS));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let phaseTimer;
    if (festivePhase === 'santa-up') {
      phaseTimer = setTimeout(() => {
        setSantaCycleKey((k) => k + 1);
        setFestivePhase('santa-down');
      }, 7500);
    } else if (festivePhase === 'santa-down') {
      phaseTimer = setTimeout(() => {
        setFestivePhase('newyear');
      }, 7500);
    } else {
      phaseTimer = setTimeout(() => {
        setSantaCycleKey((k) => k + 1);
        setFestivePhase('santa-up');
      }, 5000);
    }
    return () => clearTimeout(phaseTimer);
  }, [festivePhase]);

  const handleGiftIconClick = () => {
    triggerConfettiBurst();
    const { gift } = claimSantaGiftForUser(activeGuest);
    if (onOpenGiftModal) {
      onOpenGiftModal(gift);
    }
  };

  const handleStartOrder = (category = 'All') => {
    if (onSelectCategory) {
      if (category === 'All') {
        onSelectCategory('All', 'All');
      } else {
        onSelectCategory('Meal', category);
      }
    }
    navigate('/Home');
    if (!activeGuest) {
      onOpenAuthModal();
    }
  };

  const handleViewFloorPlan = () => {
    navigate('/tables');
    if (!activeGuest) {
      onOpenAuthModal();
    }
  };

  const hotSellers = [
    {
      id: 1,
      name: 'Cheesy Fries & Hot Sauce',
      category: 'Starters',
      price: '₹150',
      rating: 4.8,
      badge: "👑 #1 Bestseller",
      badgeType: 'bestseller',
      image: '/images/cheesy_fries.png',
      desc: 'Loaded golden fries drenched in gourmet melted cheese and spicy chili dip.'
    },
    {
      id: 2,
      name: 'Dal Makhani',
      category: 'Main Course',
      price: '₹180',
      rating: 4.9,
      badge: '🔥 Chef Special',
      badgeType: 'chef',
      image: '/images/dal_makhani.png',
      desc: 'Slow-cooked black lentils simmered overnight in pure butter and cream.'
    },
    {
      id: 3,
      name: 'Garlic Butter Naan',
      category: 'Main Course',
      price: '₹60',
      rating: 4.8,
      badge: '⭐ Most Popular',
      badgeType: 'popular',
      image: '/images/garlic_naan.png',
      desc: 'Clay tandoor blistered artisanal flatbread brushed with garlic butter.'
    },
    {
      id: 4,
      name: 'Gulab Jamun with Ice Cream',
      category: 'Desserts',
      price: '₹120',
      rating: 4.9,
      badge: "💖 People's Choice",
      badgeType: 'peoples',
      image: '/images/gulab_jamun_icecream.png',
      desc: 'Warm golden jamuns served alongside a chilled scoop of vanilla ice cream.'
    },
    {
      id: 5,
      name: 'Samosa with Mint Chutney',
      category: 'Starters',
      price: '₹60',
      rating: 4.7,
      badge: '⚡ Quick Bite',
      badgeType: 'quick',
      image: '/images/samosa_chutney.png',
      desc: 'Flaky crust stuffed with spiced potatoes and cashews, served with mint dip.'
    },
    {
      id: 6,
      name: 'Paneer Butter Masala',
      category: 'Main Course',
      price: '₹270',
      rating: 4.8,
      badge: '👑 Royal Classic',
      badgeType: 'royal',
      image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&auto=format&fit=crop&q=80',
      desc: 'Tender cottage cheese simmered in a luscious silk tomato and cashew gravy.'
    },
    {
      id: 7,
      name: 'Blue Curacao Virgin Mojito',
      category: 'Beverages',
      price: '₹130',
      rating: 4.9,
      badge: '❄️ Zero-Degree Chiller',
      badgeType: 'cooler',
      image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&auto=format&fit=crop&q=80',
      desc: 'Crushed garden mint, zesty lime juice and sparkling soda infused with blue curacao citrus.'
    },
    {
      id: 8,
      name: 'Royal Mango Mastani Shake',
      category: 'Beverages',
      price: '₹140',
      rating: 4.9,
      badge: '🥭 Summer Legend',
      badgeType: 'mango',
      image: 'https://images.unsplash.com/photo-1546173159-315724a31696?w=600&auto=format&fit=crop&q=80',
      desc: 'Velvety Alphonso mango purée blended with chilled milk, vanilla scoop & crunchy pistachios.'
    },
    {
      id: 9,
      name: 'Chilled Hazelnut Cold Coffee',
      category: 'Beverages',
      price: '₹150',
      rating: 4.8,
      badge: '☕ Cafe Bestseller',
      badgeType: 'coffee',
      image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=600&auto=format&fit=crop&q=80',
      desc: 'Slow-brewed dark espresso whipped with fresh chilled milk, roasted hazelnut & chocolate swirl.'
    },
    {
      id: 10,
      name: 'Oreo Nutella Freakshake',
      category: 'Beverages',
      price: '₹160',
      rating: 4.9,
      badge: '🍫 Viral Sensation',
      badgeType: 'viral',
      image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600&auto=format&fit=crop&q=80',
      desc: 'Loaded thick chocolate shake crowned with crunchy Oreo cookies, whipped cream & warm Nutella.'
    },
    {
      id: 11,
      name: 'Veg Spring Rolls',
      category: 'Starters',
      price: '₹160',
      rating: 4.7,
      badge: '🌱 Vegan Crispy',
      badgeType: 'quick',
      image: '/images/spring_rolls.png',
      desc: 'Golden crispy rolls stuffed with spiced Asian julienned veggies, served with sweet chilli dip.'
    },
    {
      id: 12,
      name: 'Crispy Onion Bhaji',
      category: 'Starters',
      price: '₹130',
      rating: 4.6,
      badge: '🔥 Street Classic',
      badgeType: 'chef',
      image: '/images/crispy_onion_bhaji.png',
      desc: 'Crunchy spiced gram-flour onion fritters paired with cooling mint-coriander dip & lemon.'
    }
  ];

  return (
    <div className="bk-homepage-container">
      {/* 1. TOP DINE-IN SERVICE STRIP */}
      <div className="top-service-strip">
        <div className="strip-left">
          <div className="dine-switch">
            <span className="dine-switch-pill active">DINE-IN ORDERING</span>
            <span className="dine-switch-pill">TABLE SERVICE</span>
          </div>
        </div>

        <div className="strip-center">
          <div className="location-chip">
            <FaMapMarkerAlt className="loc-icon" />
            <span><strong>Dine-In At:</strong> Queen's Kitchen Chitkara University Campus</span>
          </div>
        </div>

        <div className="strip-right">
          <button type="button" className="auth-chip-btn" onClick={onOpenAuthModal}>
            <FaCrown className="auth-chip-icon" />
            <span>{activeGuest ? `Welcome, ${activeGuest.name}` : 'Guest Sign Up / Log In'}</span>
          </button>
        </div>
      </div>

      {/* 2. CLEAN HERO BANNER (Dedicated queens_hero.jpg Showcase + Golden Pill CTAs) */}
      <section className="queens-clean-hero-section">
        <div className="queens-hero-image-frame" onClick={() => handleStartOrder('All')} title="Click to Explore Our Digital Menu">
          <img
            src="/images/queens_hero.jpg"
            alt="Queen's Kitchen - More than just food... a royal treat!"
            className="queens-hero-banner-img"
          />
        </div>
        <div className="queens-hero-cta-strip">
          <button type="button" className="bk-primary-btn" onClick={() => handleStartOrder('All')}>
            <FaUtensils /> Explore Digital Menu <FaChevronRight />
          </button>
          <button type="button" className="bk-secondary-btn" onClick={handleViewFloorPlan}>
            Reserve Table Floor Plan <FaChevronRight />
          </button>
          <button type="button" className="bk-secondary-btn" onClick={() => onOpenCouponsModal && onOpenCouponsModal()}>
            <FaTicketAlt /> Coupons &amp; Gifts
          </button>
        </div>
      </section>

      {/* 2B. CHRISTMAS & NEW YEAR OFFERS BANNER (Shifted below Hero Banner with Santa, Snow, Fairy Lights & Countdown) */}
      <section className="bk-hero-banner festive-offers-banner">
        {/* Christmas & New Year Border Fairy Lights (Top, Bottom, Left & Right) */}
        <div className="fairy-lights-border top" aria-hidden="true">
          {FAIRY_BULBS.map((b) => (
            <span
              key={`top-${b.id}`}
              className={`fairy-bulb ${b.colorClass}`}
              style={{ animationDelay: b.delay }}
            />
          ))}
        </div>
        <div className="fairy-lights-border bottom" aria-hidden="true">
          {FAIRY_BULBS.map((b) => (
            <span
              key={`bot-${b.id}`}
              className={`fairy-bulb ${b.colorClass}`}
              style={{ animationDelay: b.delay }}
            />
          ))}
        </div>
        <div className="fairy-lights-border left" aria-hidden="true">
          {FAIRY_SIDE_BULBS.map((b) => (
            <span
              key={`left-${b.id}`}
              className={`fairy-bulb ${b.colorClass}`}
              style={{ animationDelay: b.delay }}
            />
          ))}
        </div>
        <div className="fairy-lights-border right" aria-hidden="true">
          {FAIRY_SIDE_BULBS.map((b) => (
            <span
              key={`right-${b.id}`}
              className={`fairy-bulb ${b.colorClass}`}
              style={{ animationDelay: b.delay }}
            />
          ))}
        </div>

        {/* Gentle White Snowfall Layer */}
        <div className="snowfall-layer" aria-hidden="true">
          {SNOWFLAKES.map((flake) => (
            <span
              key={flake.id}
              className="snowflake"
              style={{
                left: flake.left,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
                fontSize: flake.size
              }}
            >
              {flake.glyph}
            </span>
          ))}
        </div>

        {/* Santa 2-Way Diagonal Rides + Continuous 0.3s Falling Gifts + 5s Glittery Happy New Year with Entry/Exit Sparks */}
        <div className="santa-stage-overlay" aria-hidden="true">
          {festivePhase === 'santa-up' ? (
            <div key={`up-${santaCycleKey}`} className="santa-chariot-track">
              <div className="santa-chariot-sprite santa-ride-up">
                <SantaSleighSvg />
              </div>
              {FALLING_GIFTS_UP.map((g) => (
                <span
                  key={g.id}
                  className="falling-gift continuous-gift-drop"
                  style={{
                    left: g.left,
                    bottom: g.bottom,
                    animationDelay: g.delay
                  }}
                >
                  🎁
                </span>
              ))}
            </div>
          ) : festivePhase === 'santa-down' ? (
            <div key={`down-${santaCycleKey}`} className="santa-chariot-track">
              <div className="santa-chariot-sprite santa-ride-down">
                <SantaSleighSvg />
              </div>
              {FALLING_GIFTS_DOWN.map((g) => (
                <span
                  key={g.id}
                  className="falling-gift continuous-gift-drop"
                  style={{
                    left: g.left,
                    bottom: g.bottom,
                    animationDelay: g.delay
                  }}
                >
                  🎁
                </span>
              ))}
            </div>
          ) : (
            <div className="glitter-newyear-overlay">
              <div className="newyear-sparks-ring">
                {NEW_YEAR_SPARKS.map((sp) => (
                  <span
                    key={sp.id}
                    className="ny-glitter-spark"
                    style={{
                      '--tx': sp.tx,
                      '--ty': sp.ty,
                      animationDelay: sp.delay
                    }}
                  >
                    ✦
                  </span>
                ))}
              </div>
              <span className="glitter-newyear-text">✨ Happy New Year! ✨</span>
            </div>
          )}
        </div>

        <div className="hero-banner-inner">
          <div className="banner-left-content">
            <div className="new-drop-tag festive-tag">
              <span className="drop-badge">🎄 MERRY CHRISTMAS &amp; NEW YEAR</span>
              <span className="drop-sub">FESTIVE OFFERS LIVE</span>
            </div>

            <h2 className="banner-headline">
              ROYAL <span className="highlight-crunch">FESTIVE</span><br />
              FEAST <span className="highlight-flavor">OFFERS</span>
            </h2>

            {/* Live Countdown Clock till 25th Dec 2026 in Jokerman Font */}
            <div className="christmas-countdown-box">
              <span className="countdown-label">Christmas Carnival Live Till 25th Dec 2026:</span>
              <div className="jokerman-countdown-clock">
                <div className="cd-unit">
                  <strong>{String(countdown.days).padStart(2, '0')}</strong>
                  <span>Days</span>
                </div>
                <span className="cd-sep">:</span>
                <div className="cd-unit">
                  <strong>{String(countdown.hours).padStart(2, '0')}</strong>
                  <span>Hrs</span>
                </div>
                <span className="cd-sep">:</span>
                <div className="cd-unit">
                  <strong>{String(countdown.minutes).padStart(2, '0')}</strong>
                  <span>Min</span>
                </div>
                <span className="cd-sep">:</span>
                <div className="cd-unit">
                  <strong>{String(countdown.seconds).padStart(2, '0')}</strong>
                  <span>Sec</span>
                </div>
              </div>
            </div>

            {/* Interactive Santa Gift Trigger + Coupons & Gifts Wallet Button */}
            <div className="santa-gift-cta-row">
              <button
                type="button"
                className="santa-gift-trigger-card"
                onClick={handleGiftIconClick}
                aria-label="Open Santa Gift Surprise"
              >
                <span className="santa-gift-bounce-icon">
                  <FaGift size={26} />
                </span>
                <span className="santa-gift-caption">See what our dear Santa has for you!</span>
              </button>

              <button
                type="button"
                className="bk-secondary-btn coupons-wallet-btn"
                onClick={() => onOpenCouponsModal && onOpenCouponsModal()}
              >
                <FaTicketAlt /> Coupons &amp; Gifts
              </button>
            </div>
          </div>

          <div className="banner-right-visual festive-open-stage">
            <div className="festive-stickers-column">
              <div
                className="festive-coupon-sticker sticker-tilt-right"
                onClick={handleGiftIconClick}
                role="button"
                tabIndex={0}
                title="Tap to unwrap Santa's Gift"
              >
                <div className="burst-title">SANTA&apos;S PICK</div>
                <div className="burst-subtitle">Up to 30% OFF &amp; Free Treats</div>
                <div className="burst-price">Tap 🎁 Gift!</div>
              </div>

              <div
                className="festive-coupon-sticker sticker-tilt-left"
                onClick={() => onOpenCouponsModal && onOpenCouponsModal()}
                role="button"
                tabIndex={0}
                title="View & copy coupon code SANTA5"
              >
                <div className="burst-title">ANY ORDER SPECIAL</div>
                <div className="burst-subtitle">5% OFF Instant (No Min.)</div>
                <div className="burst-price">Code: SANTA5</div>
              </div>

              <div
                className="festive-coupon-sticker sticker-tilt-right-soft"
                onClick={() => onOpenCouponsModal && onOpenCouponsModal()}
                role="button"
                tabIndex={0}
                title="View Free Dessert & Free Drinks offers"
              >
                <div className="burst-title">ROYAL FEAST BONUS</div>
                <div className="burst-subtitle">Free Dessert (₹1000+) &amp; Drinks (₹4500+)</div>
                <div className="burst-price">T&amp;C Applies</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ROYAL QUOTE BANNER */}
      <div className="royal-motto-ribbon">
        <span className="ribbon-sparkle">✦</span>
        <span className="ribbon-quote">WHERE ROYAL FLAVORS MEET MODERN HOSPITALITY</span>
        <span className="ribbon-sparkle">✦</span>
      </div>

      {/* 3. CENTERPIECE INTERACTIVE CROWN EXPERIENCE TOUR */}
      <section className="crown-tour-section">
        <div className="crown-interactive-box" onClick={onOpenAuthModal}>
          <div className="crown-glow-pulse">
            <div className="crown-pulse-wave"></div>
            <div className="crown-pulse-ring"></div>
            <FaCrown className="big-royal-crown-icon animated-crown-icon" />
          </div>
          <div className="crown-tour-content">
            <span className="tour-badge">👑 ROYAL GUEST ACCESS GATE</span>
            <h2>Click the Crown to Sign Up or Log In</h2>
            <p>
              Take a tour of Queen's Kitchen! Assign your dining table (Nuclear, Family, or Joint), 
              unlock live digital ordering across 200 authentic dishes, and dispatch tickets directly to the kitchen.
            </p>
            <div className="crown-tour-btn-row">
              <button type="button" className="crown-open-auth-btn" onClick={(e) => { e.stopPropagation(); onOpenAuthModal(); }}>
                👑 Open Guest Sign Up / Login Window
              </button>
              <span className="crown-hint-pill">✨ Instant Table Seating</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. "OUR MENU" QUICK CATEGORIES */}
      <section className="bk-categories-section">
        <div className="section-title-wrap">
          <div>
            <h2 className="bk-section-heading">Our Menu Categories</h2>
            <span className="bk-section-tag">Explore 200 Handcrafted Dishes</span>
          </div>
          <button type="button" className="view-all-link-btn" onClick={() => handleStartOrder('All')}>
            Open Menu & Order →
          </button>
        </div>

        <div className="categories-icon-grid">
          {[
            { name: 'Starters', icon: '🍟', count: '50 Dishes', desc: 'Crispy Fries, Tikka & Kebabs' },
            { name: 'Main Course', icon: '🍛', count: '75 Dishes', desc: 'Dal Makhani, Biryani & Pastas' },
            { name: 'Desserts', icon: '🍨', count: '40 Dishes', desc: 'Gulab Jamun, Sizzlers & Waffles' },
            { name: 'Beverages', icon: '🍹', count: '35 Dishes', desc: 'Mojitos, Cold Coffee & Shakes' }
          ].map(cat => (
            <div 
              key={cat.name} 
              className="category-icon-card"
              onClick={() => handleStartOrder(cat.name)}
              title={`View ${cat.name} in Digital Menu`}
            >
              <div className="cat-emoji-circle">{cat.icon}</div>
              <h3 className="cat-title">{cat.name}</h3>
              <span className="cat-count-badge">{cat.count}</span>
              <p className="cat-desc">{cat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. HOT SELLERS & PEOPLE'S CHOICE (10 COMPLETE DISHES - SHOWCASE ONLY) */}
      <section className="bk-hotsellers-section">
        <div className="section-title-wrap">
          <div>
            <h2 className="bk-section-heading">Hot Sellers & People's Choice</h2>
            <p className="bk-section-sub">Diners' all-time favorite culinary creations, coolers & beverages</p>
          </div>
          <button type="button" className="view-all-link-btn" onClick={() => handleStartOrder('All')}>
            View Full 200 Menu →
          </button>
        </div>

        <div className="bk-dishes-grid">
          {hotSellers.map(dish => (
            <div key={dish.id} className="bk-dish-card showcase-only">
              <div className={`dish-card-badge badge-${dish.badgeType}`}>
                {dish.badge}
              </div>

              <div className="dish-img-wrap">
                <img src={dish.image} alt={dish.name} className="bk-dish-img" loading="lazy" />
                <div className="dish-img-gradient-overlay"></div>
              </div>

              <div className="dish-card-content">
                <div className="dish-meta-row">
                  <span className="dish-cat-tag">{dish.category}</span>
                  <span className="dish-rating-tag"><FaStar /> {dish.rating}</span>
                </div>

                <h4 className="dish-name">{dish.name}</h4>
                <p className="dish-desc">{dish.desc}</p>

                <div className="dish-bottom-row">
                  <div className="dish-price-wrap">
                    <span className="price-curr">₹</span>
                    <span className="dish-price-val">{dish.price.replace('₹', '')}</span>
                  </div>
                  <span className="dish-serving-tag">Chef Crafted</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. CROWN REWARDS & TABLE CLUB BANNER */}
      <section className="crown-rewards-banner">
        <div className="rewards-banner-inner">
          <div className="rewards-left">
            <div className="crown-coin-avatar">
              <FaCrown size={28} />
            </div>
            <div>
              <h3>Crown Loyalty Club • 500 Welcome Crowns</h3>
              <p>Every table order earns Crown Points redeemable for complimentary desserts & coolers.</p>
            </div>
          </div>
          <div className="rewards-right">
            <button type="button" className="rewards-claim-btn" onClick={onOpenAuthModal}>
              👑 Show Crown Balance
            </button>
          </div>
        </div>
      </section>

      {/* 7. THREE SYSTEM HIGHLIGHTS TOUR */}
      <section className="system-tour-section">
        <div className="tour-grid">
          <div className="tour-card" onClick={handleViewFloorPlan}>
            <div className="tour-icon-wrap gold">
              <FaUtensils />
            </div>
            <h3>1. Interactive Floor Plan</h3>
            <p>Nuclear (1–5), Family (6–10), and Joint (11–12) table seating with live status tracking.</p>
          </div>

          <div className="tour-card" onClick={() => navigate('/Kitchen')}>
            <div className="tour-icon-wrap emerald">
              <FaConciergeBell />
            </div>
            <h3>2. Kitchen Display (KDS)</h3>
            <p>Paperless order slips dispatched directly to chef queue with instant 'Mark as Served' feedback.</p>
          </div>

          <div className="tour-card" onClick={() => navigate('/Audit')}>
            <div className="tour-icon-wrap purple">
              <FaChartLine />
            </div>
            <h3>3. Re-Render Audit Engine</h3>
            <p>Virtual DOM profiling proving re-render isolation across 200 dishes with React.memo & useCallback.</p>
          </div>
        </div>
      </section>

      {/* 8. FOOTER */}
      <footer className="bk-footer">
        <div className="bk-footer-inner">
          <div className="footer-brand-box">
            <div className="footer-logo">
              <FaCrown className="footer-crown" /> Queen's Kitchen
            </div>
            <p>Department of Computer Science & Engineering • Chitkara University Institute of Engineering & Technology</p>
            <span className="footer-group-tag">Group G14 • Project ID: G14-PID-11 (Project 21)</span>
          </div>

          <div className="footer-links-box">
            <h4>Quick Access</h4>
            <ul>
              <li onClick={() => handleStartOrder('All')}>• Digital Menu & Ordering</li>
              <li onClick={handleViewFloorPlan}>• Table Reservation Floor Plan</li>
              <li onClick={() => navigate('/Kitchen')}>• Kitchen Display (KDS)</li>
              <li onClick={() => navigate('/Audit')}>• Re-render Audit Profiler</li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
