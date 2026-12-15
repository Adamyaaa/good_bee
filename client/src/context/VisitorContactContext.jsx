import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import {
  extractPhoneDigits,
  formatIndianDisplayPhone,
  isValidMobileNumber
} from '../utils/phone';

const VisitorContactContext = createContext();

const VISITOR_PHONE_KEY = 'goodbee_visitor_phone';
const PHONE_PROMPT_DISMISSED_KEY = 'goodbee_phone_prompt_dismissed';

function readStoredPhone() {
  try {
    const raw = localStorage.getItem(VISITOR_PHONE_KEY);
    if (!raw) return '';
    return isValidMobileNumber(raw) ? formatIndianDisplayPhone(raw) : '';
  } catch {
    return '';
  }
}

export function VisitorContactProvider({ children, splashDone = true }) {
  const { user, token } = useAuth();
  const [visitorPhone, setVisitorPhone] = useState(readStoredPhone);
  const [isPhonePromptOpen, setIsPhonePromptOpen] = useState(false);
  const [savingPhone, setSavingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState('');

  // Persist locally so reload/checkout/abandoned-cart recovery remembers the visitor's number
  useEffect(() => {
    try {
      if (visitorPhone) {
        localStorage.setItem(VISITOR_PHONE_KEY, visitorPhone);
      }
    } catch {}
  }, [visitorPhone]);

  // If the signed-in user already has a valid phone number, mirror it quietly and avoid prompting
  useEffect(() => {
    if (!visitorPhone && user?.phone && isValidMobileNumber(user.phone)) {
      setVisitorPhone(formatIndianDisplayPhone(user.phone));
    }
  }, [user?.phone, visitorPhone]);

  // Open the phone number prompt automatically after the 0.75s splash screen on first visit
  useEffect(() => {
    if (!splashDone) return;
    if (visitorPhone || (user?.phone && isValidMobileNumber(user.phone))) return;
    try {
      if (localStorage.getItem(PHONE_PROMPT_DISMISSED_KEY) === '1') return;
    } catch {}

    const timer = setTimeout(() => {
      setIsPhonePromptOpen(true);
    }, 180);
    return () => clearTimeout(timer);
  }, [splashDone, visitorPhone, user?.phone]);

  const submitVisitorPhone = async (rawPhone, { source = 'STARTUP_PROMPT', voucherCode = '' } = {}) => {
    setPhoneError('');
    if (!isValidMobileNumber(rawPhone)) {
      const msg = 'Please enter a valid 10-digit mobile number (e.g. 9876543210).';
      setPhoneError(msg);
      return { ok: false, error: msg };
    }

    const digits = extractPhoneDigits(rawPhone);
    const displayPhone = formatIndianDisplayPhone(digits);
    setSavingPhone(true);

    try {
      let persistedLead = null;
      try {
        const res = await fetch('/api/v1/config/visitor-phone', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({
            phone: digits,
            source,
            voucherCode
          })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          // Only block on explicit client validation error (400); otherwise save locally so shopper isn't blocked
          if (res.status === 400 && data?.error) {
            setPhoneError(data.error);
            return { ok: false, error: data.error };
          }
        } else {
          persistedLead = data.lead || null;
        }
      } catch {
        // Network/cold-start fallback: retain number locally so checkout pre-fill still works seamlessly
      }

      setVisitorPhone(displayPhone);
      try {
        localStorage.setItem(VISITOR_PHONE_KEY, displayPhone);
        localStorage.removeItem(PHONE_PROMPT_DISMISSED_KEY);
      } catch {}
      setIsPhonePromptOpen(false);
      return { ok: true, phone: displayPhone, normalizedPhone: digits, lead: persistedLead };
    } finally {
      setSavingPhone(false);
    }
  };

  const syncVisitorPhoneLocally = (rawPhone) => {
    if (!isValidMobileNumber(rawPhone)) return '';
    const formatted = formatIndianDisplayPhone(rawPhone);
    setVisitorPhone(formatted);
    try {
      localStorage.setItem(VISITOR_PHONE_KEY, formatted);
      localStorage.removeItem(PHONE_PROMPT_DISMISSED_KEY);
    } catch {}
    return formatted;
  };

  const dismissPhonePrompt = () => {
    try {
      localStorage.setItem(PHONE_PROMPT_DISMISSED_KEY, '1');
    } catch {}
    setPhoneError('');
    setIsPhonePromptOpen(false);
  };

  const effectivePhone =
    (user?.phone && isValidMobileNumber(user.phone) ? formatIndianDisplayPhone(user.phone) : '') ||
    visitorPhone ||
    '';

  return (
    <VisitorContactContext.Provider
      value={{
        visitorPhone,
        visitorPhoneDigits: extractPhoneDigits(visitorPhone),
        effectivePhone,
        isPhonePromptOpen,
        setIsPhonePromptOpen,
        savingPhone,
        phoneError,
        setPhoneError,
        submitVisitorPhone,
        syncVisitorPhoneLocally,
        dismissPhonePrompt
      }}
    >
      {children}
    </VisitorContactContext.Provider>
  );
}

export const useVisitorContact = () => useContext(VisitorContactContext);
