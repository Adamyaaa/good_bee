import React, { createContext, useContext, useState, useEffect } from 'react';
import { GoodBeeApi } from '../services/api';
import { useAuth } from './AuthContext';

const LocationContext = createContext();

const LOCATION_STORAGE_KEY = 'goodbee_user_location';
const DISMISSED_KEY = 'goodbee_location_prompt_dismissed';

function readStoredLocation() {
  try {
    const raw = localStorage.getItem(LOCATION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function reverseGeocodeCoords(lat, lon) {
  // Primary: OpenStreetMap Nominatim reverse geocoding
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lon)}&addressdetails=1`,
      { headers: { Accept: 'application/json' } }
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const postcode = String(addr.postcode || '').replace(/\D/g, '').slice(0, 6);
      const city = addr.city || addr.town || addr.village || addr.state_district || addr.county || '';
      const state = addr.state || '';
      if (postcode || city) {
        return { postcode, city, state };
      }
    }
  } catch {}

  // Fallback: BigDataCloud free client-side reverse geocode
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
        lat
      )}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`
    );
    if (res.ok) {
      const data = await res.json();
      const postcode = String(data?.postcode || '').replace(/\D/g, '').slice(0, 6);
      const city = data?.city || data?.locality || '';
      const state = data?.principalSubdivision || '';
      return { postcode, city, state };
    }
  } catch {}

  return { postcode: '', city: '', state: '' };
}

export function LocationProvider({ children, splashDone = true }) {
  const { user } = useAuth();
  const [locationInfo, setLocationInfo] = useState(readStoredLocation);
  const [isLocationPromptOpen, setIsLocationPromptOpen] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [locationError, setLocationError] = useState('');

  // Persist changes
  useEffect(() => {
    try {
      if (locationInfo) {
        localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(locationInfo));
      }
    } catch {}
  }, [locationInfo]);

  // If user logs in with saved pincode and no location is set yet, hydrate it quietly
  useEffect(() => {
    if (!locationInfo && user?.pincode && /^[1-9][0-9]{5}$/.test(user.pincode)) {
      GoodBeeApi.lookupPincodeDetails(user.pincode).then((details) => {
        if (details?.valid) {
          setLocationInfo({
            ...details,
            city: user.city || details.city,
            state: user.state || details.state,
            source: 'account'
          });
        }
      });
    }
  }, [user?.pincode, user?.city, user?.state, locationInfo]);

  // Show shopping-app location permission prompt right after the 0.75s splash finishes (first visit)
  useEffect(() => {
    if (!splashDone) return;
    if (locationInfo?.pincode) return;
    try {
      if (localStorage.getItem(DISMISSED_KEY) === '1') return;
    } catch {}
    const timer = setTimeout(() => {
      setIsLocationPromptOpen(true);
    }, 180);
    return () => clearTimeout(timer);
  }, [splashDone, locationInfo?.pincode]);

  const setPincodeManually = async (rawPincode, overrides = {}) => {
    setLocationError('');
    const clean = String(rawPincode || '').replace(/\D/g, '').slice(0, 6);
    if (!/^[1-9][0-9]{5}$/.test(clean)) {
      setLocationError('Please enter a valid 6-digit Indian pincode.');
      return null;
    }
    setDetecting(true);
    try {
      const details = await GoodBeeApi.lookupPincodeDetails(clean);
      if (!details?.valid) {
        setLocationError(details?.error || 'Could not verify this pincode.');
        return null;
      }
      const nextLocation = {
        ...details,
        city: overrides.city || details.city,
        state: overrides.state || details.state,
        source: overrides.source || 'manual',
        updatedAt: new Date().toISOString()
      };
      setLocationInfo(nextLocation);
      try {
        localStorage.removeItem(DISMISSED_KEY);
      } catch {}
      setIsLocationPromptOpen(false);
      return nextLocation;
    } finally {
      setDetecting(false);
    }
  };

  const requestGpsLocation = () => {
    setLocationError('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('Location services are unavailable in this browser. Please enter your 6-digit pincode below.');
      return;
    }

    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const geo = await reverseGeocodeCoords(latitude, longitude);
          if (geo.postcode && /^[1-9][0-9]{5}$/.test(geo.postcode)) {
            const details = await GoodBeeApi.lookupPincodeDetails(geo.postcode);
            const nextLocation = {
              ...details,
              city: geo.city || details.city,
              state: geo.state || details.state,
              latitude,
              longitude,
              source: 'gps',
              updatedAt: new Date().toISOString()
            };
            setLocationInfo(nextLocation);
            try {
              localStorage.removeItem(DISMISSED_KEY);
            } catch {}
            setIsLocationPromptOpen(false);
          } else {
            setLocationError(
              geo.city
                ? `Detected ${geo.city}, but your exact 6-digit pincode was not returned. Please type your pincode below.`
                : 'Location granted, but your 6-digit pincode could not be determined automatically. Please enter your pincode below.'
            );
          }
        } catch {
          setLocationError('Could not resolve your pincode from GPS coordinates. Please enter your 6-digit pincode below.');
        } finally {
          setDetecting(false);
        }
      },
      (err) => {
        setDetecting(false);
        if (err?.code === 1) {
          setLocationError('Location permission denied. You can still enter your 6-digit pincode below for delivery ETA.');
        } else {
          setLocationError('Unable to fetch GPS location right now. Please enter your 6-digit pincode below.');
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 }
    );
  };

  const dismissPrompt = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, '1');
    } catch {}
    setIsLocationPromptOpen(false);
  };

  return (
    <LocationContext.Provider
      value={{
        locationInfo,
        isLocationPromptOpen,
        setIsLocationPromptOpen,
        detecting,
        locationError,
        setLocationError,
        requestGpsLocation,
        setPincodeManually,
        dismissPrompt
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export const useLocationInfo = () => useContext(LocationContext);
