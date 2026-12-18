import React, { useEffect, useRef, useState } from 'react';
import { X, Phone, ShieldCheck, ArrowRight, AlertCircle, Loader2, MessageCircle } from 'lucide-react';
import { useVisitorContact } from '../../context/VisitorContactContext';
import { extractPhoneDigits, isValidMobileNumber } from '../../utils/phone';

export default function VisitorPhoneModal() {
  const {
    visitorPhoneDigits,
    isPhonePromptOpen,
    savingPhone,
    phoneError,
    setPhoneError,
    submitVisitorPhone,
    dismissPhonePrompt
  } = useVisitorContact();

  const [phoneInput, setPhoneInput] = useState(visitorPhoneDigits || '');
  const [hasInteracted, setHasInteracted] = useState(false);
  const [showValidationError, setShowValidationError] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const announceTimerRef = useRef(null);

  useEffect(() => {
    if (visitorPhoneDigits && !phoneInput) {
      setPhoneInput(visitorPhoneDigits);
    }
  }, [visitorPhoneDigits]);

  // Open/close native modal <dialog> via showModal() / close()
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    if (isPhonePromptOpen && !dlg.open) {
      setShowValidationError(false);
      setHasInteracted(false);
      setLiveAnnouncement('');
      dlg.showModal();
      // Ensure keyboard focus lands cleanly inside the primary input
      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    } else if (!isPhonePromptOpen && dlg.open) {
      dlg.close();
    }
  }, [isPhonePromptOpen]);

  useEffect(() => {
    return () => {
      if (announceTimerRef.current) clearTimeout(announceTimerRef.current);
    };
  }, []);

  const isPointerOutsideDialog = (e, dlg) => {
    if (!dlg) return false;
    const r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const scheduleErrorAnnouncement = (msg) => {
    if (announceTimerRef.current) clearTimeout(announceTimerRef.current);
    setLiveAnnouncement('');
    announceTimerRef.current = setTimeout(() => {
      setLiveAnnouncement(`Mobile number: ${msg}`);
    }, 500);
  };

  const clearValidationState = () => {
    if (announceTimerRef.current) clearTimeout(announceTimerRef.current);
    setLiveAnnouncement('');
    setShowValidationError(false);
    setPhoneError('');
    if (inputRef.current) {
      inputRef.current.classList.remove('user-invalid-fallback');
      inputRef.current.setCustomValidity('');
    }
  };

  const handlePhoneChange = (e) => {
    const normalized = extractPhoneDigits(e.target.value);
    setPhoneInput(normalized);
    setHasInteracted(true);
    e.target.setCustomValidity('');

    // Non-intrusive: clear error states as soon as valid, never complain mid-typing on first attempt
    if (isValidMobileNumber(normalized)) {
      clearValidationState();
    } else if (phoneError) {
      setPhoneError('');
    }
  };

  const handlePhoneBlur = () => {
    if (!hasInteracted || !phoneInput) return;
    if (!isValidMobileNumber(phoneInput)) {
      const msg = 'Please enter a valid 10-digit mobile number (e.g. 9876543210).';
      setShowValidationError(true);
      setPhoneError(msg);
      if (inputRef.current) {
        inputRef.current.classList.add('user-invalid-fallback');
        inputRef.current.setCustomValidity(msg);
      }
      scheduleErrorAnnouncement(msg);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (savingPhone) return;

    setHasInteracted(true);
    if (!isValidMobileNumber(phoneInput)) {
      const msg = 'Please enter a valid 10-digit mobile number (e.g. 9876543210).';
      setShowValidationError(true);
      setPhoneError(msg);
      if (inputRef.current) {
        inputRef.current.classList.add('user-invalid-fallback');
        inputRef.current.setCustomValidity(msg);
        inputRef.current.focus();
      }
      scheduleErrorAnnouncement(msg);
      return;
    }

    if (inputRef.current) {
      inputRef.current.setCustomValidity('');
      inputRef.current.classList.remove('user-invalid-fallback');
    }

    const res = await submitVisitorPhone(phoneInput, { source: 'STARTUP_PROMPT' });
    if (!res.ok) {
      setShowValidationError(true);
      if (inputRef.current) {
        inputRef.current.classList.add('user-invalid-fallback');
        inputRef.current.focus();
      }
      scheduleErrorAnnouncement(res.error || 'Please enter a valid 10-digit mobile number.');
    }
  };

  const displayedError = showValidationError || phoneError ? phoneError || 'Please enter a valid 10-digit mobile number.' : '';

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="visitor-phone-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        dismissPhonePrompt();
      }}
      onClose={() => {
        if (isPhonePromptOpen) {
          dismissPhonePrompt();
        }
      }}
      onPointerDown={(e) => {
        if (!('closedBy' in HTMLDialogElement.prototype)) {
          pressedOutsideRef.current = isPointerOutsideDialog(e, dialogRef.current);
        }
      }}
      onPointerUp={(e) => {
        if (!('closedBy' in HTMLDialogElement.prototype)) {
          if (pressedOutsideRef.current && isPointerOutsideDialog(e, dialogRef.current)) {
            dismissPhonePrompt();
          }
          pressedOutsideRef.current = false;
        }
      }}
      className="bg-transparent p-0 m-auto max-w-md w-[calc(100%-1.5rem)] sm:w-full border-0 overflow-visible"
    >
      <div className="bg-white w-full rounded-3xl border border-brand-gold/30 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#FAF7F2] px-6 py-4 border-b border-brand-gold/25 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-[#5B0868] flex-shrink-0">
              <Phone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1
                id="visitor-phone-dialog-title"
                className="font-serif text-lg sm:text-xl font-semibold text-[#1A1918] leading-tight"
              >
                Welcome to Good Bee
              </h1>
              <p className="text-xs text-gray-600 mt-0.5">
                Quick checkout &amp; WhatsApp order updates
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissPhonePrompt}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer flex-shrink-0"
            aria-label="Close mobile number prompt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-5">
          <div className="bg-[#FAF7F2] p-3.5 rounded-2xl border border-brand-gold/25 space-y-2 text-xs text-gray-700">
            <div className="flex items-center gap-2.5">
              <MessageCircle className="w-4 h-4 text-[#5B0868] flex-shrink-0" />
              <span>Pre-fills your number for fast checkout &amp; WhatsApp ordering</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0" />
              <span>Zero spam • Used only for order &amp; skincare support</span>
            </div>
          </div>

          <form method="POST" onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="visitor-phone-input"
                className="block text-xs font-semibold text-[#1A1918]"
              >
                Mobile / WhatsApp Number <span className="text-rose-600" aria-hidden="true">*</span>
              </label>

              {/* Format hint placed above the input so autocomplete popovers do not cover it */}
              <p id="visitor-phone-hint" className="text-[11px] text-gray-600">
                Enter your 10-digit Indian mobile number (e.g. 9876543210).
              </p>

              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-sm font-semibold text-gray-700 border-r border-brand-gold/25 pr-2.5 my-2.5"
                >
                  +91
                </div>
                <input
                  ref={inputRef}
                  id="visitor-phone-input"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  enterKeyHint="done"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  pattern="[0-9]{10}"
                  minLength={10}
                  maxLength={14}
                  autoFocus
                  value={phoneInput}
                  onChange={handlePhoneChange}
                  onBlur={handlePhoneBlur}
                  data-error="visitor-phone-error"
                  aria-invalid={displayedError ? 'true' : 'false'}
                  aria-describedby={
                    displayedError ? 'visitor-phone-hint visitor-phone-error' : 'visitor-phone-hint'
                  }
                  placeholder="9876543210"
                  className="gb-validated-field w-full min-h-[48px] pl-16 pr-4 py-3 bg-white border border-brand-gold/35 rounded-xl text-[16px] font-medium text-[#1A1918] placeholder:text-gray-400 focus:outline-none focus:border-[#5B0868] focus-visible:ring-2 focus-visible:ring-purple-500/30 font-mono tracking-wider transition-colors"
                />
              </div>

              {displayedError && (
                <div
                  id="visitor-phone-error"
                  className="gb-field-error flex items-start gap-1.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{displayedError}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={savingPhone}
              className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-semibold tracking-wide shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {savingPhone ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={dismissPhonePrompt}
            className="w-full min-h-[44px] text-center text-xs font-medium text-gray-600 hover:text-gray-900 py-2 rounded-xl hover:bg-white/60 transition-colors cursor-pointer"
          >
            Skip for now
          </button>

          {/* Polite screen-reader announcer for post-blur validation feedback */}
          <div aria-live="polite" className="visually-hidden">
            {liveAnnouncement}
          </div>
        </div>
      </div>
    </dialog>
  );
}
