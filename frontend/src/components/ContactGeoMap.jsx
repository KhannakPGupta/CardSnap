import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Search, Navigation, Info, Users, Globe } from 'lucide-react';

const LOCAL_COORDINATES = {
  chennai: [13.0827, 80.2707],
  bangalore: [12.9716, 77.5946],
  bengaluru: [12.9716, 77.5946],
  mumbai: [19.076, 72.8777],
  delhi: [28.7041, 77.1025],
  'new delhi': [28.6139, 77.209],
  hyderabad: [17.385, 78.4867],
  pune: [18.5204, 73.8567],
  kolkata: [22.5726, 88.3639],
  ahmedabad: [23.0225, 72.5714],
  jaipur: [26.9124, 75.7873],
  gurgaon: [28.4595, 77.0266],
  noida: [28.5355, 77.391],
  'san francisco': [37.7749, -122.4194],
  'new york': [40.7128, -74.006],
  london: [51.5074, -0.1278],
  tokyo: [35.6762, 139.6503],
  singapore: [1.3521, 103.8198],
};

export default function ContactGeoMap({ contacts }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersRef = useRef({});
  const [searchTerm, setSearchTerm] = useState('');
  const [geocodedContacts, setGeocodedContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, cities: {}, topCity: 'N/A' });

  const getCachedCoordinates = (address) => {
    const key = `cardsnap_geo_${address.toLowerCase().trim()}`;
    const cached = localStorage.getItem(key);
    return cached ? JSON.parse(cached) : null;
  };

  const setCachedCoordinates = (address, coords) => {
    const key = `cardsnap_geo_${address.toLowerCase().trim()}`;
    localStorage.setItem(key, JSON.stringify(coords));
  };

  useEffect(() => {
    const geocodeAll = async () => {
      setLoading(true);
      const list = [];
      const cityCounts = {};

      for (let i = 0; i < contacts.length; i++) {
        const contact = contacts[i];
        const address = contact.address;

        if (!address || address.trim() === '') continue;

        let coords = null;
        const normalizedAddress = address.toLowerCase();

        for (const city in LOCAL_COORDINATES) {
          if (normalizedAddress.includes(city)) {
            coords = LOCAL_COORDINATES[city];
            cityCounts[city] = (cityCounts[city] || 0) + 1;
            break;
          }
        }

        if (!coords) {
          coords = getCachedCoordinates(address);
        }

        if (!coords) {
          const addressParts = address
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean);
          const queriesToTry = [address];

          if (addressParts.length >= 3) queriesToTry.push(addressParts.slice(-3).join(', '));
          if (addressParts.length >= 2) queriesToTry.push(addressParts.slice(-2).join(', '));
          if (addressParts.length >= 1) queriesToTry.push(addressParts.slice(-1).join(', '));

          for (const query of queriesToTry) {
            try {
              await new Promise((resolve) => setTimeout(resolve, 800));
              const res = await fetch(
                `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`
              );
              if (res.ok) {
                const data = await res.json();
                if (data && data.length > 0) {
                  coords = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
                  setCachedCoordinates(address, coords);

                  const displayName = data[0].display_name.toLowerCase();
                  let foundCity = 'other';
                  for (const city in LOCAL_COORDINATES) {
                    if (displayName.includes(city) || normalizedAddress.includes(city)) {
                      foundCity = city;
                      break;
                    }
                  }
                  cityCounts[foundCity] = (cityCounts[foundCity] || 0) + 1;
                  break;
                }
              }
            } catch (err) {
              console.error(`Error fetching geocoding for "${query}":`, err);
            }
          }
        } else {
          let foundCity = 'other';
          for (const city in LOCAL_COORDINATES) {
            if (normalizedAddress.includes(city)) {
              foundCity = city;
              break;
            }
          }
          cityCounts[foundCity] = (cityCounts[foundCity] || 0) + 1;
        }

        if (coords) {
          const jitterLat = (Math.random() - 0.5) * 0.02;
          const jitterLng = (Math.random() - 0.5) * 0.02;

          list.push({
            ...contact,
            lat: coords[0] + jitterLat,
            lng: coords[1] + jitterLng,
          });
        }
      }

      let topCity = 'N/A';
      let maxCount = 0;
      Object.keys(cityCounts).forEach((city) => {
        if (cityCounts[city] > maxCount) {
          maxCount = cityCounts[city];
          topCity = city.charAt(0).toUpperCase() + city.slice(1);
        }
      });

      setStats({ total: list.length, cities: cityCounts, topCity });
      setGeocodedContacts(list);
      setLoading(false);
    };

    geocodeAll();
  }, [contacts]);

  useEffect(() => {
    if (!window.L || !mapRef.current) return;

    if (!mapInstance.current) {
      mapInstance.current = window.L.map(mapRef.current, {
        zoomControl: false,
        attributionControl: false,
      }).setView([20.5937, 78.9629], 5);

      // Clean executive light Positron map tiles
      window.L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
      }).addTo(mapInstance.current);

      window.L.control.zoom({ position: 'bottomright' }).addTo(mapInstance.current);
    }

    const map = mapInstance.current;

    Object.values(markersRef.current).forEach((marker) => marker.remove());
    markersRef.current = {};

    geocodedContacts.forEach((contact) => {
      const customIcon = window.L.divIcon({
        className: 'custom-map-marker',
        html: `
          <div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;">
            <span style="display:inline-flex;width:14px;height:14px;border-radius:9999px;background:#7F1D3A;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(127,29,58,0.45);"></span>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const popupContent = `
        <div style="background:#ffffff;border-radius:12px;padding:12px 14px;font-family:'Inter',system-ui,sans-serif;color:#111827;min-width:190px;">
          <p style="font-weight:700;font-size:14px;margin:0 0 2px 0;color:#111827;">${contact.name || 'Unknown'}</p>
          <p style="font-size:11px;margin:0 0 8px 0;color:#881337;font-weight:600;">${contact.job_title || 'Contact'} — ${contact.company || 'N/A'}</p>
          <div style="font-size:11px;display:flex;flex-direction:column;gap:4px;border-top:1px solid #e5e7eb;padding-top:6px;color:#374151;">
            ${contact.phone ? `<p style="margin:0;">${contact.phone}</p>` : ''}
            ${contact.email ? `<p style="margin:0;color:#881337;">${contact.email}</p>` : ''}
            ${contact.address ? `<p style="margin:0;font-size:10px;color:#6b7280;">${contact.address}</p>` : ''}
          </div>
        </div>
      `;

      const marker = window.L.marker([contact.lat, contact.lng], { icon: customIcon })
        .addTo(map)
        .bindPopup(popupContent, {
          closeButton: false,
          className: 'custom-leaflet-popup',
        });

      markersRef.current[contact.id || contact.row_id || contact.name] = marker;
    });

    if (geocodedContacts.length > 0) {
      const group = new window.L.featureGroup(Object.values(markersRef.current));
      map.fitBounds(group.getBounds().pad(0.15));
    }
  }, [geocodedContacts]);

  // Clean up Leaflet instance on unmount
  useEffect(() => {
    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  const handleFocusContact = (contact) => {
    if (!mapInstance.current || !contact.lat || !contact.lng) return;

    const map = mapInstance.current;
    map.flyTo([contact.lat, contact.lng], 12, { animate: true, duration: 1.2 });

    const marker = markersRef.current[contact.id || contact.row_id || contact.name];
    if (marker) {
      setTimeout(() => {
        marker.openPopup();
      }, 1250);
    }
  };

  const filteredContacts = geocodedContacts.filter(
    (c) =>
      c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.company?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.address?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="exec-surface rounded-2xl p-6 flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-[#FDF2F4] border border-[#F2CCD5] text-[#7F1D3A] flex items-center justify-center shrink-0">
          <Globe className="w-5 h-5" />
        </div>
        <div>
          <h1 className="font-serif-brand text-2xl font-bold text-[#18181B] tracking-tight">
            Contact Location Map
          </h1>
          <p className="text-xs text-[#57534E] mt-0.5">
            Geographic distribution of your contacts based on office addresses.
          </p>
        </div>
      </div>

      {/* Split Pane: List + Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="exec-surface rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              <span>Location Summary</span>
              <Navigation className="w-4 h-4 text-[#881337]" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                  Mapped Contacts
                </span>
                <span className="text-2xl font-bold text-[#111827] font-mono mt-0.5 block">
                  {stats.total}
                </span>
              </div>
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                  Primary Hub
                </span>
                <span className="text-base font-bold text-[#881337] truncate block mt-1.5">
                  {stats.topCity}
                </span>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-normal flex items-start gap-2">
              <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                Addresses are geocoded via OpenStreetMap. Contacts in the same city are slightly
                offset so each pin remains individually clickable.
              </span>
            </div>
          </div>

          <div className="exec-surface rounded-2xl p-5 flex-1 flex flex-col min-h-[340px] max-h-[480px]">
            <div className="space-y-3 pb-3 border-b border-slate-200">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
                <span>Mapped Directory</span>
                <Users className="w-4 h-4 text-slate-400" />
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter by name, company, or city..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg py-2 pl-9 pr-3 text-xs text-[#111827] placeholder-slate-400 focus:outline-none focus:border-[#881337] focus:bg-white transition"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pt-3 space-y-2 pr-1">
              {loading ? (
                <div className="py-16 text-center space-y-2">
                  <div className="w-7 h-7 border-2 border-[#881337] border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-slate-500">Resolving office locations...</p>
                </div>
              ) : filteredContacts.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-xs">
                  No mapped addresses match your filter.
                </div>
              ) : (
                filteredContacts.map((contact) => (
                  <div
                    key={contact.id || contact.row_id || contact.name}
                    className="p-3 bg-slate-50 hover:bg-white border border-slate-200 hover:border-slate-300 rounded-xl transition flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 leading-tight">
                      <p className="text-xs font-bold text-[#111827] truncate">
                        {contact.name || 'Unknown'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {contact.company || 'N/A'}
                      </p>
                      <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-500">
                        <MapPin className="w-3 h-3 text-[#881337] shrink-0" />
                        <span className="truncate max-w-[160px]">{contact.address}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleFocusContact(contact)}
                      className="px-2.5 py-1.5 bg-white hover:bg-rose-50 text-[#881337] text-[11px] font-semibold rounded-lg border border-slate-200 hover:border-rose-200 transition cursor-pointer shrink-0"
                    >
                      Locate
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Clean Light Map */}
        <div className="lg:col-span-8 relative rounded-2xl overflow-hidden border border-slate-200 shadow-sm h-[480px] lg:h-auto min-h-[450px] bg-slate-100">
          <div ref={mapRef} className="w-full h-full z-10" />
          <div className="absolute top-3.5 left-3.5 z-20 bg-white/95 border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm pointer-events-none">
            <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#881337]" />
              <span>{stats.total} Locations Mapped</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
