import React, { useState } from 'react';
import { X, MapPin, Navigation, Truck, ShieldCheck, Sparkles, Loader2, CheckCircle2 } from 'lucide-react';
import { useLocationInfo } from '../../context/LocationContext';

export default function LocationPromptModal() {
  const {
    locationInfo,
    isLocationPromptOpen,
    detecting,
    locationError,
    setLocationError,
    requestGpsLocation,
    setPincodeManually,
    dismissPrompt
  } = useLocationInfo();

  const [pinInput, setPinInput] = useState(locationInfo?.pincode || '');

  if (!isLocationPromptOpen) return null;

  const handleSubmitPin = async (e) => {
    e.preventDefault();
    await setPincodeManually(pinInput);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-[#FAF7F2] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-brand-gold/40 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* Header */}
        <div className="bg-white px-6 py-4 border-b border-brand-gold/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-[#5B0868]">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#1A1918] leading-tight">
                Select Delivery Location
              </h2>
              <p className="text-[11px] text-gray-500">
                Allow location to auto-detect your pincode &amp; delivery ETA
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissPrompt}
            className="p-1.5 rounded-full text-gray-500 hover:text-gray-800 hover:bg-gray-100 cursor-pointer"
            aria-label="Close location prompt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Why Location / Pincode Helps */}
          <div className="grid grid-cols-1 gap-2 bg-white p-3.5 rounded-2xl border border-brand-gold/25 text-xs">
            <div className="flex items-center gap-2.5 text-gray-700">
              <Truck className="w-4 h-4 text-[#5B0868] flex-shrink-0" />
              <span>Exact delivery timeline &amp; nearest dispatch hub</span>
            </div>
            <div className="flex items-center gap-2.5 text-gray-700">
              <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0" />
              <span>Check Cash on Delivery &amp; complimentary ₹999 shipping</span>
            </div>
            <div className="flex items-center gap-2.5 text-gray-700">
              <Sparkles className="w-4 h-4 text-brand-gold-dark flex-shrink-0" />
              <span>Auto-fill checkout address &amp; climate-matched care tips</span>
            </div>
          </div>

          {/* Primary Action: Request GPS Location Permission */}
          <button
            type="button"
            onClick={requestGpsLocation}
            disabled={detecting}
            className="w-full py-3.5 px-4 rounded-xl bg-[#5B0868] hover:bg-[#480653] text-white text-xs font-bold uppercase tracking-wider shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {detecting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Detecting Your Pincode...</span>
              </>
            ) : (
              <>
                <Navigation className="w-4 h-4" />
                <span>Allow Location &amp; Detect Pincode</span>
              </>
            )}
          </button>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-brand-gold/25 w-full" />
            <span className="bg-[#FAF7F2] px-3 text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Or Enter Pincode
            </span>
            <div className="border-t border-brand-gold/25 w-full" />
          </div>

          {/* Manual Pincode Fallback */}
          <form onSubmit={handleSubmitPin} className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => {
                setLocationError('');
                setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6));
              }}
              placeholder="Enter 6-digit pincode (e.g. 560001)"
              className="flex-1 px-3.5 py-2.5 bg-white border border-brand-gold/35 rounded-xl text-[16px] sm:text-xs text-[#1A1918] focus:outline-none focus:border-[#5B0868]"
            />
            <button
              type="submit"
              disabled={detecting || pinInput.length !== 6}
              className="px-4 py-2.5 rounded-xl bg-[#1A1918] hover:bg-[#5B0868] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-40"
            >
              Apply
            </button>
          </form>

          {locationError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {locationError}
            </p>
          )}

          {locationInfo?.pincode && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  Currently delivering to {locationInfo.city} ({locationInfo.pincode}) • {locationInfo.etaLabel}
                </span>
              </div>
              {locationInfo.climateTip && (
                <p className="text-[11px] text-emerald-800/90 leading-relaxed">
                  {locationInfo.climateTip}
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={dismissPrompt}
            className="w-full text-center text-xs font-medium text-gray-500 hover:text-gray-800 py-1 cursor-pointer"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
