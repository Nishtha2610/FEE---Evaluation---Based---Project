import React, { useState, useEffect } from 'react';
import {
  FaCrown,
  FaUserPlus,
  FaSignInAlt,
  FaTimes,
  FaUserCheck,
  FaExclamationCircle,
  FaTrashAlt,
  FaInfoCircle,
  FaShieldAlt,
  FaSms,
  FaSyncAlt,
  FaCheckCircle,
  FaCopy
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { TABLES_CONFIG } from '../App';
import { COUNTRY_CODES, validatePhoneByCountry, generateOtpCode } from '../utils/phoneUtils';
import {
  buildAccountSyncKey,
  fetchAccountSyncSnapshot,
  buildCrossDeviceSyncUrl
} from '../utils/cloudSync';

/**
 * GuestAuthModal Component
 * Features:
 * - TRAI-compliant Indian mobile validation (+91, 10 digits starting 6-9) & Country Code selector
 * - Real-time OTP generation, verification & 30s resend timer
 * - Duplicate Account Detection & Quick Log In switch
 * - Account-keyed Cloud/Cross-Device Sync & Shareable Sync Link
 */
export default function GuestAuthModal({
  isOpen,
  onClose,
  activeGuest,
  onLoginSuccess,
  onLogout,
  favorites = [],
  orderHistory = []
}) {
  const [authMode, setAuthMode] = useState('signup'); // 'signup' | 'login'

  // Registration form fields
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [preferredTable, setPreferredTable] = useState(1);
  const [dietary, setDietary] = useState('All');

  // Login form fields
  const [loginCountryCode, setLoginCountryCode] = useState('+91');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginName, setLoginName] = useState('');
  const [selectedRegisteredId, setSelectedRegisteredId] = useState('');

  // OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  // Validation and notification states
  const [error, setError] = useState('');
  const [alreadyRegisteredMsg, setAlreadyRegisteredMsg] = useState('');
  const [registeredGuests, setRegisteredGuests] = useState([]);

  // Reset OTP state when switching mode or closing
  const resetOtpState = () => {
    setOtpSent(false);
    setGeneratedOtp('');
    setEnteredOtp('');
    setResendTimer(0);
  };

  // Load registered guests list from localStorage
  useEffect(() => {
    if (isOpen) {
      try {
        const stored = localStorage.getItem('qk_registered_guests');
        if (stored) {
          const parsed = JSON.parse(stored);
          const safeList = Array.isArray(parsed) ? parsed : [];
          setRegisteredGuests(safeList);
          if (safeList.length > 0 && !selectedRegisteredId) {
            setSelectedRegisteredId(safeList[0].fullPhone || safeList[0].phone);
          }
        } else {
          setRegisteredGuests([]);
        }
      } catch (err) {
        console.error('Failed to parse qk_registered_guests', err);
        setRegisteredGuests([]);
      }
      setError('');
      setAlreadyRegisteredMsg('');
      resetOtpState();
    }
  }, [isOpen]);

  // Resend OTP countdown timer
  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer(prev => prev - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  if (!isOpen) return null;

  const activeCountryMeta = COUNTRY_CODES.find(c => c.code === (authMode === 'signup' ? countryCode : loginCountryCode)) || COUNTRY_CODES[0];

  // Live TRAI check for Sign Up input
  const signupPhoneCheck = validatePhoneByCountry(countryCode, phone);

  // Send OTP handler
  const handleSendOtp = (e) => {
    e.preventDefault();
    setError('');
    setAlreadyRegisteredMsg('');

    if (authMode === 'signup') {
      const trimmedName = name.trim();
      if (!trimmedName || trimmedName.length < 2) {
        setError('Please enter a valid guest name (minimum 2 characters).');
        return;
      }

      const check = validatePhoneByCountry(countryCode, phone);
      if (!check.valid) {
        setError(check.error);
        return;
      }

      // Duplicate Detection
      const existing = registeredGuests.find(
        g => g.phone === check.cleanNumber && (g.countryCode || '+91') === countryCode
      );
      if (existing) {
        setAuthMode('login');
        setLoginCountryCode(existing.countryCode || '+91');
        setLoginPhone(existing.phone);
        setLoginName(existing.name);
        setSelectedRegisteredId(existing.phone);
        resetOtpState();
        setAlreadyRegisteredMsg(
          `Guest already registered as "${existing.name}" (Table #${existing.tableId}). Switched to Quick Log In.`
        );
        toast.info(`Already registered as "${existing.name}". Switched to Log In!`, {
          icon: '👑',
          autoClose: 3500
        });
        return;
      }
    } else {
      const targetRaw = loginPhone.trim() || selectedRegisteredId;
      const check = validatePhoneByCountry(loginCountryCode, targetRaw);
      if (!check.valid) {
        setError(check.error);
        return;
      }
    }

    const code = generateOtpCode();
    setGeneratedOtp(code);
    setOtpSent(true);
    setEnteredOtp('');
    setResendTimer(30);

    const targetDisplay = authMode === 'signup'
      ? `${countryCode} ${signupPhoneCheck.cleanNumber}`
      : `${loginCountryCode} ${(loginPhone.trim() || selectedRegisteredId).replace(/\D/g, '')}`;

    toast.info(`📩 SMS OTP sent to ${targetDisplay}: ${code}`, {
      autoClose: 8000,
      position: 'top-center'
    });
  };

  // Verify OTP & Sign Up
  const handleSignUpSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!otpSent) {
      handleSendOtp(e);
      return;
    }

    if (enteredOtp.trim() !== generatedOtp) {
      setError('Invalid OTP entered. Please check the 6-digit OTP shown above.');
      return;
    }

    const trimmedName = name.trim();
    const check = validatePhoneByCountry(countryCode, phone);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    const syncKey = buildAccountSyncKey(countryCode, check.cleanNumber);
    const existingCloud = await fetchAccountSyncSnapshot(syncKey);

    const guestData = {
      id: existingCloud?.guest?.id || 'GST-' + Date.now().toString().slice(-4),
      name: trimmedName,
      countryCode,
      phone: check.cleanNumber,
      fullPhone: check.fullPhone,
      syncKey,
      tableId: Number(preferredTable),
      dietary,
      otpVerified: true,
      registeredAt: existingCloud?.guest?.registeredAt || new Date().toLocaleDateString()
    };

    const updatedList = [...registeredGuests.filter(g => g.phone !== check.cleanNumber), guestData];
    localStorage.setItem('qk_registered_guests', JSON.stringify(updatedList));
    setRegisteredGuests(updatedList);

    onLoginSuccess(guestData, existingCloud);
    onClose();
  };

  // Verify OTP & Quick Log In (with Online/Cloud Sync fetch!)
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!otpSent) {
      handleSendOtp(e);
      return;
    }

    if (enteredOtp.trim() !== generatedOtp) {
      setError('Invalid OTP entered. Please enter the exact 6-digit OTP.');
      return;
    }

    const rawTarget = loginPhone.trim() || selectedRegisteredId;
    const check = validatePhoneByCountry(loginCountryCode, rawTarget);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    const syncKey = buildAccountSyncKey(loginCountryCode, check.cleanNumber);
    const cloudSnapshot = await fetchAccountSyncSnapshot(syncKey);

    let matchedGuest = registeredGuests.find(
      g => g.phone === check.cleanNumber && (g.countryCode || '+91') === loginCountryCode
    );

    if (!matchedGuest && cloudSnapshot?.guest) {
      matchedGuest = cloudSnapshot.guest;
    }

    // Allow cross-device login if user entered Name + valid TRAI Phone + OTP
    if (!matchedGuest) {
      if (loginName.trim().length >= 2) {
        matchedGuest = {
          id: 'GST-' + Date.now().toString().slice(-4),
          name: loginName.trim(),
          countryCode: loginCountryCode,
          phone: check.cleanNumber,
          fullPhone: check.fullPhone,
          syncKey,
          tableId: 1,
          dietary: 'All',
          otpVerified: true,
          registeredAt: new Date().toLocaleDateString()
        };
        const updatedList = [...registeredGuests, matchedGuest];
        localStorage.setItem('qk_registered_guests', JSON.stringify(updatedList));
        setRegisteredGuests(updatedList);
      } else {
        setError('No local profile found. Enter your Name above along with your OTP to sync/create on this device.');
        return;
      }
    } else if (loginName.trim().length >= 2 && matchedGuest.name !== loginName.trim()) {
      matchedGuest = { ...matchedGuest, name: loginName.trim(), syncKey };
    }

    onLoginSuccess(matchedGuest, cloudSnapshot);
    onClose();
  };

  const handleClearSavedProfiles = () => {
    localStorage.removeItem('qk_registered_guests');
    setRegisteredGuests([]);
    setSelectedRegisteredId('');
    setLoginPhone('');
    setAlreadyRegisteredMsg('');
    toast.info('Saved guest profiles cleared from browser storage.', {
      icon: '🧹',
      autoClose: 2500
    });
  };

  const handleCopySyncLink = async () => {
    if (!activeGuest) return;
    const url = buildCrossDeviceSyncUrl(activeGuest, favorites, orderHistory);
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Cross-Device Sync Link copied! Open it on your phone to sync your session & orders.', {
        icon: '🔗',
        autoClose: 3500
      });
    } catch {
      toast.info(`Sync URL ready: ${url.slice(0, 60)}...`, { autoClose: 4000 });
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          className="modal-close-btn"
          onClick={onClose}
          title="Close window"
          aria-label="Close"
        >
          <FaTimes size={18} />
        </button>

        {/* Modal Brand Header */}
        <div className="auth-modal-header">
          <div className="crown-avatar">
            <img src="/images/queens_logo.jpg" alt="Queen's Kitchen" className="auth-modal-logo-img" />
          </div>
          <h2>Queen's Kitchen Guest Access</h2>
          <p className="auth-subtitle">
            {activeGuest
              ? `Active: ${activeGuest.name} (${activeGuest.fullPhone || activeGuest.phone}) • Table #${activeGuest.tableId}`
              : 'TRAI-verified mobile + OTP onboarding with cross-device order sync'}
          </p>
        </div>

        {/* Mode Selector */}
        <div className="auth-mode-selector">
          <label className={`radio-label ${authMode === 'signup' ? 'active' : ''}`}>
            <input
              type="radio"
              name="authMode"
              value="signup"
              checked={authMode === 'signup'}
              onChange={() => {
                setAuthMode('signup');
                setError('');
                setAlreadyRegisteredMsg('');
                resetOtpState();
              }}
            />
            <FaUserPlus className="radio-icon" />
            <span>New Guest (Sign Up)</span>
          </label>

          <label className={`radio-label ${authMode === 'login' ? 'active' : ''}`}>
            <input
              type="radio"
              name="authMode"
              value="login"
              checked={authMode === 'login'}
              onChange={() => {
                setAuthMode('login');
                setError('');
                resetOtpState();
              }}
            />
            <FaSignInAlt className="radio-icon" />
            <span>Registered Guest (Log In)</span>
          </label>
        </div>

        {/* Already Registered Info Banner */}
        {alreadyRegisteredMsg && authMode === 'login' && (
          <div className="already-registered-alert">
            <FaInfoCircle size={18} className="alert-icon" />
            <div className="alert-text">
              <strong>Account Already Exists</strong>
              <p>{alreadyRegisteredMsg}</p>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="auth-error-box">
            <FaExclamationCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* Simulated SMS OTP Delivery Banner */}
        {otpSent && generatedOtp && (
          <div className="otp-live-banner">
            <FaSms size={18} />
            <div>
              <strong>Simulated SMS Gateway:</strong> Your 6-digit OTP is{' '}
              <span className="otp-code-pill">{generatedOtp}</span>
            </div>
          </div>
        )}

        {authMode === 'signup' ? (
          <form className="auth-form" onSubmit={handleSignUpSubmit}>
            <div className="form-group">
              <label>Guest Full Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <div className="label-with-action">
                <label>Mobile Number ({activeCountryMeta.standard}) *</label>
                {phone.length > 0 && (
                  <span className={`trai-badge ${signupPhoneCheck.valid ? 'valid' : 'invalid'}`}>
                    {signupPhoneCheck.valid ? '✓ TRAI Valid' : 'Invalid format'}
                  </span>
                )}
              </div>
              <div className="phone-input-group">
                <select
                  value={countryCode}
                  onChange={(e) => {
                    setCountryCode(e.target.value);
                    resetOtpState();
                  }}
                  className="country-code-select"
                  aria-label="Country Code"
                >
                  {COUNTRY_CODES.map(c => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.code}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, ''));
                    if (otpSent) resetOtpState();
                  }}
                  maxLength={activeCountryMeta.length}
                  placeholder={`Enter ${activeCountryMeta.length}-digit number`}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group half">
                <label>Dining Table</label>
                <select
                  value={preferredTable}
                  onChange={(e) => setPreferredTable(e.target.value)}
                >
                  {TABLES_CONFIG.map(t => (
                    <option key={t.id} value={t.id}>
                      Table #{t.id} ({t.type} • {t.capacity} Seats)
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group half">
                <label>Dietary Preference</label>
                <select
                  value={dietary}
                  onChange={(e) => setDietary(e.target.value)}
                >
                  <option value="All">All Cuisines</option>
                  <option value="Veg">Vegetarian</option>
                  <option value="Non-Veg">Non-Vegetarian</option>
                  <option value="Vegan">Vegan</option>
                </select>
              </div>
            </div>

            {otpSent && (
              <div className="form-group otp-entry-group">
                <div className="label-with-action">
                  <label><FaShieldAlt size={12} /> Enter 6-Digit OTP *</label>
                  <button
                    type="button"
                    className="resend-otp-btn"
                    disabled={resendTimer > 0}
                    onClick={handleSendOtp}
                  >
                    {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="otp-input-box"
                  required
                />
              </div>
            )}

            {!otpSent ? (
              <button type="button" className="auth-submit-btn primary" onClick={handleSendOtp}>
                <FaSms /> Send OTP to Verify Mobile
              </button>
            ) : (
              <button type="submit" className="auth-submit-btn primary">
                <FaUserCheck /> Verify OTP & Enter Dining Area
              </button>
            )}
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleLoginSubmit}>
            {registeredGuests.length > 0 && (
              <div className="form-group">
                <div className="label-with-action">
                  <label>Select Saved Profile</label>
                  <button
                    type="button"
                    className="clear-profiles-link-btn"
                    onClick={handleClearSavedProfiles}
                    title="Remove saved guest profiles"
                  >
                    <FaTrashAlt size={11} /> Clear Profiles
                  </button>
                </div>
                <select
                  value={selectedRegisteredId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedRegisteredId(val);
                    const found = registeredGuests.find(g => g.phone === val);
                    if (found) {
                      setLoginCountryCode(found.countryCode || '+91');
                      setLoginPhone(found.phone);
                      setLoginName(found.name);
                    }
                    resetOtpState();
                  }}
                >
                  {registeredGuests.map(g => (
                    <option key={g.phone} value={g.phone}>
                      {g.name} — Table #{g.tableId} ({g.countryCode || '+91'} {g.phone})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Guest Name (for Cross-Device Sync)</label>
              <input
                type="text"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                placeholder="Enter name used on your other device"
              />
            </div>

            <div className="form-group">
              <label>Registered Mobile Number *</label>
              <div className="phone-input-group">
                <select
                  value={loginCountryCode}
                  onChange={(e) => {
                    setLoginCountryCode(e.target.value);
                    resetOtpState();
                  }}
                  className="country-code-select"
                  aria-label="Login Country Code"
                >
                  {COUNTRY_CODES.map(c => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.code}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={loginPhone}
                  onChange={(e) => {
                    setLoginPhone(e.target.value.replace(/\D/g, ''));
                    if (otpSent) resetOtpState();
                  }}
                  maxLength={activeCountryMeta.length}
                  placeholder={`Enter ${activeCountryMeta.length}-digit mobile`}
                />
              </div>
            </div>

            {otpSent && (
              <div className="form-group otp-entry-group">
                <div className="label-with-action">
                  <label><FaShieldAlt size={12} /> Enter 6-Digit OTP *</label>
                  <button
                    type="button"
                    className="resend-otp-btn"
                    disabled={resendTimer > 0}
                    onClick={handleSendOtp}
                  >
                    {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={enteredOtp}
                  onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="otp-input-box"
                  required
                />
              </div>
            )}

            {!otpSent ? (
              <button type="button" className="auth-submit-btn gold" onClick={handleSendOtp}>
                <FaSms /> Send OTP to Log In & Sync
              </button>
            ) : (
              <button type="submit" className="auth-submit-btn gold">
                <FaCheckCircle /> Verify OTP & Sync Table
              </button>
            )}
          </form>
        )}

        {/* Modal Footer Controls */}
        <div className="auth-modal-bottom-actions">
          {activeGuest && (
            <>
              <div className="modal-footer-active">
                <span>
                  Signed in as <strong>{activeGuest.name}</strong> (Table #{activeGuest.tableId})
                </span>
                <button type="button" className="logout-link-btn" onClick={onLogout}>
                  Sign Out
                </button>
              </div>
              <button type="button" className="sync-device-btn" onClick={handleCopySyncLink}>
                <FaSyncAlt size={13} /> <FaCopy size={12} /> Copy Cross-Device Sync Link (Laptop ➔ Phone)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
