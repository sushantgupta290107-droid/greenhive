import Icon from '../components/Icon';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useApp } from '../context/AppContext';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl:       'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl:     'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

import { mapService } from '../services';

const ORG_CATEGORIES = {
  ngo:       { label: 'NGO',            color: '#2E7D32', bg: 'rgba(46,125,50,0.15)',   emoji: '🌱', chipClass: 'map-chip-ngo'       },
  govt:      { label: 'Govt. Agency',   color: '#0277BD', bg: 'rgba(2,119,189,0.15)',   emoji: '🏛️', chipClass: 'map-chip-govt'      },
  municipal: { label: 'Municipal Corp.',color: '#B8860B', bg: 'rgba(253,216,53,0.15)',  emoji: '🏢', chipClass: 'map-chip-municipal' },
  community: { label: 'Community',      color: '#E8652A', bg: 'rgba(232,101,42,0.15)',  emoji: '👥', chipClass: 'map-chip-community' },
};

const ENV_SEVERITY = {
  low:    { color: '#2E7D32', label: 'Good / Low (0–100 AQI)',   opacity: 0.32 },
  medium: { color: '#FBC02D', label: 'Moderate (101–200 AQI)',   opacity: 0.40 },
  high:   { color: '#E8652A', label: 'Poor / Unhealthy (200+)',  opacity: 0.48 },
};

// Haversine distance calculation in kilometers
function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistance(km) {
  if (km == null || isNaN(km)) return '';
  if (km < 1) {
    return `${Math.round(km * 1000)} m away`;
  }
  if (km < 10) {
    return `${km.toFixed(1)} km away`;
  }
  return `${Math.round(km)} km away`;
}

function getOrgUseCase(org) {
  if (org.useCase) return org.useCase;
  const name = (org.name || '').toLowerCase();
  const desc = org.description || '';
  if (name.includes('pollution control') || org.type === 'govt') {
    return 'Monitors air & water pollution, inspects industrial emissions, regulates e-waste & hazardous disposal licenses, and handles public environmental complaints.';
  }
  if (name.includes('municipal') || org.type === 'municipal') {
    return 'Coordinates city-wide dry/wet waste segregation, manages neighborhood recycling booths, operates decentralized composting facilities, and enforces zero-waste norms.';
  }
  if (name.includes('beach') || name.includes('cleanup') || name.includes('clean river')) {
    return 'Conducts volunteer cleanups of coastlines, riverbeds, and lakes, removes non-biodegradable plastics, and organizes citizen waste collection drives.';
  }
  if (name.includes('forest') || name.includes('flora') || name.includes('biodiversity') || name.includes('tree') || name.includes('aravalli')) {
    return 'Protects regional forests & native wildlife, conducts tree plantation and seed bombing drives, and provides guided environmental education walks.';
  }
  if (name.includes('lake') || name.includes('water') || name.includes('oasis') || name.includes('stupa')) {
    return 'Restores urban water bodies, constructs community rainwater harvesting systems, and prevents sewage & industrial effluents from entering lakes.';
  }
  if (name.includes('organic') || name.includes('farmer')) {
    return 'Promotes organic farming, eliminates toxic pesticides, and supports student farmers markets for sustainable local food.';
  }
  if (name.includes('warriors') || name.includes('eco club') || org.type === 'community') {
    return 'Grassroots student & citizen action: runs plastic-free campus drives, coordinates second-hand item exchanges, and hosts eco workshops.';
  }
  return desc || 'Active in regional environmental protection, waste segregation, and community sustainability.';
}

function createOrgIcon(type) {
  const cat = ORG_CATEGORIES[type] || ORG_CATEGORIES.ngo;
  return L.divIcon({
    className: '',
    html: `<div style="
      background:${cat.color};
      width:36px;height:36px;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      display:flex;align-items:center;justify-content:center;
      border:2.5px solid #fff;
      box-shadow:0 3px 10px rgba(0,0,0,0.3);
      cursor:pointer;
    "><span style="transform:rotate(45deg);font-size:16px;line-height:1">${cat.emoji}</span></div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -38],
  });
}

const recyclingIcon = L.divIcon({
  className: '',
  html: `<div style="
    background:#1B5E20;
    width:34px;height:34px;
    border-radius:50%;
    display:flex;align-items:center;justify-content:center;
    border:2.5px solid #fff;
    box-shadow:0 3px 10px rgba(0,0,0,0.3);
    font-size:18px;
    color:#fff;
    cursor:pointer;
  ">♻️</div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  popupAnchor: [0, -20],
});

const userLocIcon = L.divIcon({
  className: 'user-location-marker-container',
  html: `
    <div style="position:relative; width:48px; height:48px; display:flex; align-items:center; justify-content:center;">
      <div style="
        position:absolute;
        width:48px; height:48px;
        border-radius:50%;
        background:rgba(21, 101, 192, 0.28);
        animation: user-pulse 2s infinite ease-out;
      "></div>
      <div style="
        position:absolute;
        width:28px; height:28px;
        border-radius:50%;
        background:rgba(21, 101, 192, 0.38);
      "></div>
      <div style="
        position:relative;
        width:18px; height:18px;
        border-radius:50%;
        background:#1565C0;
        border:3px solid #ffffff;
        box-shadow:0 3px 10px rgba(0,0,0,0.5);
        display:flex;
        align-items:center;
        justify-content:center;
      ">
        <div style="width:5px; height:5px; border-radius:50%; background:#fff;"></div>
      </div>
      <div style="
        position:absolute;
        top:-24px;
        left:50%;
        transform:translateX(-50%);
        white-space:nowrap;
        background:#1565C0;
        color:#ffffff;
        font-size:11px;
        font-weight:800;
        padding:2px 8px;
        border-radius:12px;
        box-shadow:0 2px 8px rgba(0,0,0,0.35);
        pointer-events:none;
        display:flex;
        align-items:center;
        gap:3px;
        letter-spacing:0.02em;
        border:1.5px solid #ffffff;
      ">
        <span>📍 You</span>
      </div>
    </div>
  `,
  iconSize: [48, 48],
  iconAnchor: [24, 24],
  popupAnchor: [0, -28],
});

function MapControllerBridge({ mapRef }) {
  const map = useMap();
  useEffect(() => {
    mapRef.current = map;
    const timer = setTimeout(() => {
      try {
        map.invalidateSize();
      } catch (_) {}
    }, 200);
    return () => clearTimeout(timer);
  }, [map, mapRef]);
  return null;
}


const aqiRadius = (aqi) => Math.max(12000, Math.min(30000, aqi * 100));

async function fetchOverpassRecycling(lat, lon, radiusKm) {
  const r = radiusKm * 1000;
  const query = `
    [out:json][timeout:12];
    (
      node["amenity"="recycling"](around:${r},${lat},${lon});
      node["amenity"="waste_disposal"](around:${r},${lat},${lon});
    );
    out body 25;
  `;
  const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error('Overpass status error');
    const data = await res.json();
    return (data.elements || []).map(el => ({
      id: `osm_${el.id}`,
      lat: el.lat,
      lon: el.lon,
      name: el.tags?.name || 'Recycling Collection Center',
      note: el.tags?.['recycling:plastic'] === 'yes' ? 'Plastic & Packaging Sorting' : el.tags?.['recycling:paper'] === 'yes' ? 'Paper & Cardboard Hub' : 'Mixed Recyclables & Dry Waste',
      hours: el.tags?.opening_hours || 'Open during daylight hours',
      source: 'OpenStreetMap Live Data',
    }));
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

const MAP_STYLES = {
  streets: {
    id: 'streets',
    label: 'Streets',
    emoji: '🗺️',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
  },
  satellite: {
    id: 'satellite',
    label: 'Satellite',
    emoji: '🛰️',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    overlayUrl: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    maxZoom: 18
  }
};

export default function MapPage() {
  const { addToast, openThread, navigate } = useApp();
  const [organizationsData, setOrganizationsData] = useState([]);
  const [envData, setEnvData]                     = useState([]);
  const [defaultLocations, setDefaultLocations]   = useState([]);

  const [mapStyle, setMapStyle]               = useState('streets'); // 'streets' | 'satellite'
  const [searchQuery, setSearchQuery]         = useState('');
  const [activeLayer, setActiveLayer]         = useState('both');
  const [orgTypes, setOrgTypes]               = useState(['ngo', 'govt', 'municipal', 'community']);
  const [sortBy, setSortBy]                   = useState('distance'); // 'distance' or 'name'

  const [userLocation, setUserLocation]       = useState(() => {
    try {
      const saved = localStorage.getItem('gh-user-loc');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return null;
  });

  const [mapCenter, setMapCenter]             = useState(() => {
    try {
      const saved = localStorage.getItem('gh-user-loc');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [22.9, 78.9629];
  });

  const [mapZoom, setMapZoom]                 = useState(() => (localStorage.getItem('gh-user-loc') ? 12 : 5));
  const [filterOpen, setFilterOpen]           = useState(false);
  const [osmPins, setOsmPins]                 = useState([]);
  const [osmLoading, setOsmLoading]           = useState(false);
  const [osmStatus, setOsmStatus]             = useState('Detecting your real-time location…');
  const [showLegend, setShowLegend]           = useState(false);
  const [isLocating, setIsLocating]           = useState(false);
  const [showAddSpot, setShowAddSpot]         = useState(false);
  const [spotForm, setSpotForm]               = useState({ name: '', type: 'community', note: '', hours: '8:00 AM - 8:00 PM' });
  const [savingSpot, setSavingSpot]           = useState(false);

  const mapRef = useRef(null);
  const userMarkerRef = useRef(null);

  const loadLiveAreaData = useCallback(async (coords, basePins = null) => {
    if (!coords) return;
    setOsmLoading(true);
    setOsmStatus('Fetching live recycling spots & AQI near you…');
    try {
      const [liveEnv, osmResults] = await Promise.all([
        mapService.getEnvironmentalData(coords).catch(() => null),
        fetchOverpassRecycling(coords[0], coords[1], 15).catch(() => []),
      ]);
      if (Array.isArray(liveEnv) && liveEnv.length > 0) {
        setEnvData(liveEnv);
      }
      const existing = basePins || defaultLocations;
      const merged = [...existing];
      for (const pin of osmResults) {
        if (!merged.some(m => m.id === pin.id)) merged.push(pin);
      }
      setOsmPins(merged);
      setOsmStatus(
        osmResults.length > 0
          ? `Found ${osmResults.length} live OpenStreetMap recycling points near you`
          : `Showing ${merged.length} community recycling hubs`
      );
    } finally {
      setOsmLoading(false);
    }
  }, [defaultLocations]);

  // Fetch organizations, AQI data, and recycling hubs from Neon backend
  useEffect(() => {
    let mounted = true;
    mapService.getOrganizations()
      .then(data => {
        if (mounted && Array.isArray(data)) setOrganizationsData(data);
      })
      .catch(() => {});
    mapService.getEnvironmentalData(userLocation)
      .then(data => {
        if (mounted && Array.isArray(data)) setEnvData(data);
      })
      .catch(() => {});
    mapService.getMapLocations()
      .then(data => {
        if (mounted && Array.isArray(data)) {
          setDefaultLocations(data);
          setOsmPins(prev => {
            const next = [...data];
            for (const p of prev) {
              if (!next.some(d => d.id === p.id)) next.push(p);
            }
            return next;
          });
        }
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  // Auto-detect real location via GPS (with free IP geolocation fallback) and center map
  useEffect(() => {
    let cancelled = false;

    const applyDetectedPos = (pos, label) => {
      if (cancelled) return;
      setUserLocation(pos);
      setMapCenter(pos);
      setMapZoom(12);
      try { localStorage.setItem('gh-user-loc', JSON.stringify(pos)); } catch (_) {}
      if (mapRef.current) {
        try { mapRef.current.flyTo(pos, 12, { duration: 1.0 }); } catch (_) {}
      }
      setOsmStatus(label);
      loadLiveAreaData(pos);
    };

    const fallbackIpLocation = async () => {
      try {
        const res = await fetch('https://get.geojs.io/v1/ip/geo.json');
        if (!res.ok) return;
        const geo = await res.json();
        const lat = Number(geo.latitude);
        const lon = Number(geo.longitude);
        if (Number.isFinite(lat) && Number.isFinite(lon)) {
          applyDetectedPos([lat, lon], `Centered near ${geo.city || 'your area'} (IP location)`);
        }
      } catch (_) {}
    };

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => applyDetectedPos([coords.latitude, coords.longitude], 'Centered on your live GPS location'),
        () => fallbackIpLocation(),
        { timeout: 7000, maximumAge: 60000 }
      );
    } else {
      fallbackIpLocation();
    }

    return () => { cancelled = true; };
  }, []);

  const showOrgs      = activeLayer === 'orgs'      || activeLayer === 'both';
  const showEnv       = activeLayer === 'env'       || activeLayer === 'both';
  const showRecycling = activeLayer === 'recycling' || activeLayer === 'both';

  const toggleOrgType = (type) => {
    setOrgTypes(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };

  // Compute distance and use case for each organization, then filter & sort
  const filteredOrgs = (organizationsData || [])
    .map(org => {
      const dist = userLocation
        ? calculateDistanceKm(userLocation[0], userLocation[1], org.coordinates[0], org.coordinates[1])
        : null;
      return {
        ...org,
        distanceKm: dist,
        distanceStr: formatDistance(dist),
        useCase: getOrgUseCase(org),
        address: org.address || `${org.city}, ${org.state || 'India'}`,
        services: org.services || ['Environmental Protection', 'Waste Management', 'Citizen Action'],
        phone: org.phone || null,
        timings: org.timings || 'Mon - Sat: 9:00 AM - 6:00 PM',
      };
    })
    .filter(org => {
      const matchesType   = orgTypes.includes(org.type);
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q ||
        org.name.toLowerCase().includes(q) ||
        org.city.toLowerCase().includes(q) ||
        (org.state && org.state.toLowerCase().includes(q)) ||
        org.useCase.toLowerCase().includes(q) ||
        (org.services && org.services.some(s => s.toLowerCase().includes(q)));
      return matchesType && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'distance') {
        if (a.distanceKm == null) return 1;
        if (b.distanceKm == null) return -1;
        return a.distanceKm - b.distanceKm;
      }
      return a.name.localeCompare(b.name);
    });

  const handleFlyTo = useCallback((coords, zoom = 14) => {
    if (!coords || !Array.isArray(coords)) return;
    setMapCenter(coords);
    setMapZoom(zoom);
    if (mapRef.current) {
      try {
        mapRef.current.flyTo(coords, zoom, { duration: 1.2 });
      } catch (err) {
        console.warn('flyTo failed:', err);
      }
    }
  }, []);

  const handleFlyToUserLocation = useCallback((refreshGps = true) => {
    if (userLocation) {
      handleFlyTo(userLocation, 14);
      setTimeout(() => {
        try { userMarkerRef.current?.openPopup(); } catch (_) {}
      }, 550);
    }

    if (refreshGps && 'geolocation' in navigator) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          setIsLocating(false);
          const newPos = [coords.latitude, coords.longitude];
          setUserLocation(newPos);
          try {
            localStorage.setItem('gh-user-loc', JSON.stringify(newPos));
          } catch (_) {}
          handleFlyTo(newPos, 15);
          loadLiveAreaData(newPos);
          setTimeout(() => {
            try { userMarkerRef.current?.openPopup(); } catch (_) {}
          }, 600);
          addToast('navigation', 'Location Updated', `Centered on your real-time position (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`);
        },
        (error) => {
          setIsLocating(false);
          let msg = 'Using detected area location.';
          if (error.code === 1) {
            msg = 'Location permission denied by browser.';
          } else if (error.code === 3) {
            msg = 'GPS signal request timed out.';
          }
          addToast('info', 'My Location', msg);
        },
        { timeout: 8000, enableHighAccuracy: true, maximumAge: 0 }
      );
    } else if (userLocation) {
      addToast('navigation', 'My Location', 'Centered on your location');
    }
  }, [userLocation, handleFlyTo, loadLiveAreaData, addToast]);

  const handleSearchCity = useCallback(async (e) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setOsmLoading(true);
    setOsmStatus(`Searching OpenStreetMap for "${q}"…`);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`);
      const results = await res.json();
      if (Array.isArray(results) && results.length > 0) {
        const coords = [Number(results[0].lat), Number(results[0].lon)];
        handleFlyTo(coords, 12);
        await loadLiveAreaData(coords);
        addToast('map-pin', 'Location Found', results[0].display_name.split(',').slice(0, 2).join(','));
      } else {
        setOsmStatus(`No map place found for "${q}". Showing matching organizations below.`);
        setOsmLoading(false);
      }
    } catch (_) {
      setOsmLoading(false);
    }
  }, [searchQuery, handleFlyTo, loadLiveAreaData, addToast]);

  const handleSaveSpot = async (e) => {
    e.preventDefault();
    if (!spotForm.name.trim()) return;
    const targetCoords = userLocation || mapCenter;
    setSavingSpot(true);
    try {
      const res = await mapService.addMapLocation({
        name: spotForm.name.trim(),
        type: spotForm.type,
        note: spotForm.note.trim() || 'Mixed recyclables & dry waste',
        hours: spotForm.hours.trim() || '8:00 AM - 8:00 PM',
        lat: targetCoords[0],
        lon: targetCoords[1],
      });
      if (res?.location) {
        setDefaultLocations(prev => [...prev, res.location]);
        setOsmPins(prev => [...prev, res.location]);
        handleFlyTo([res.location.lat, res.location.lon], 15);
      }
      setSpotForm({ name: '', type: 'community', note: '', hours: '8:00 AM - 8:00 PM' });
      setShowAddSpot(false);
      addToast('check', 'Spot Added', 'Saved recycling drop-off point to Neon!');
    } catch (err) {
      addToast('alert-triangle', 'Failed to Add Spot', err.message || 'Please try again.');
    } finally {
      setSavingSpot(false);
    }
  };

  const handleLocateMe = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setOsmStatus('Geolocation not supported. Centering on current location.');
      handleFlyTo(userLocation, 14);
      return;
    }
    setOsmLoading(true);
    setOsmStatus('Locating your position...');
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const pos = [coords.latitude, coords.longitude];
        setUserLocation(pos);
        try { localStorage.setItem('gh-user-loc', JSON.stringify(pos)); } catch (_) {}
        handleFlyTo(pos, 14);
        setTimeout(() => {
          try { userMarkerRef.current?.openPopup(); } catch (_) {}
        }, 600);
        setOsmStatus('Searching for nearby recycling centers...');
        try {
          const pins = await fetchOverpassRecycling(coords.latitude, coords.longitude, 12);
          if (pins.length > 0) {
            setOsmPins(pins);
            setOsmStatus(`Found ${pins.length} live recycling points near you!`);
            addToast('map-pin', 'Location Updated', `${pins.length} recycling points detected nearby.`);
          } else {
            setOsmStatus('No live OSM nodes nearby. Displaying verified regional eco hubs.');
            setOsmPins(defaultLocations);
          }
        } catch (err) {
          setOsmStatus('Loaded verified community recycling hubs.');
          setOsmPins(defaultLocations);
        }
        setOsmLoading(false);
      },
      () => {
        setOsmLoading(false);
        setOsmStatus('Location permission denied or unavailable. Centered on current location.');
        handleFlyTo(userLocation, 14);
      },
      { timeout: 8000, enableHighAccuracy: true, maximumAge: 0 }
    );
  }, [addToast, userLocation, handleFlyTo, defaultLocations]);

  const focusPin = (coords) => {
    handleFlyTo(coords, 14);
    setFilterOpen(false);
  };

  const handleContactOrg = (org) => {
    openThread({
      id: `org_${org.id}`,
      title: `${org.name} (${org.city})`,
      postedBy: org.name,
      avatar: org.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(),
    });
    navigate('messages');
    addToast('message', 'Chat Started', `Connected with ${org.name}`);
  };

  const CITY_SHORTCUTS = [
    ...(userLocation ? [{ name: '📍 My Location', coords: userLocation, zoom: 14 }] : []),
    { name: 'All India', coords: [22.9, 78.9629], zoom: 5 },
    { name: 'Delhi NCR', coords: [28.6139, 77.2090], zoom: 11 },
    { name: 'Bhopal', coords: [23.2599, 77.4126], zoom: 12 },
    { name: 'Mumbai', coords: [19.0760, 72.8777], zoom: 11 },
    { name: 'Bengaluru', coords: [12.9716, 77.5946], zoom: 11 },
    { name: 'Pune', coords: [18.5204, 73.8567], zoom: 12 },
    { name: 'Kolkata', coords: [22.5726, 88.3639], zoom: 11 },
  ];

  return (
    <main id="main-content">
      <style>{`
        @keyframes user-pulse {
          0% { transform: scale(0.6); opacity: 0.95; }
          70% { transform: scale(1.6); opacity: 0; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        .user-location-marker-container {
          overflow: visible !important;
        }
      `}</style>
      <div className="page-banner" role="banner">
        <div className="container">
          <h1><Icon name="map" /> Eco Map — India</h1>
          <p>Explore verified NGOs, municipal waste divisions, recycling spots, distances from your location, and how to connect.</p>
        </div>
      </div>

      <div className="map-page-outer">
        {/* Sidebar Filters */}
        <aside className={`map-sidebar ${filterOpen ? 'open' : ''}`} aria-label="Map filter panel">
          <div
            className="map-bottom-sheet-handle"
            onClick={() => setFilterOpen(p => !p)}
            role="button"
            aria-label={filterOpen ? 'Collapse filter panel' : 'Expand filter panel'}
            tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && setFilterOpen(p => !p)}
          >
            <span className="map-handle-bar" />
            <span className="map-handle-label">Filters &amp; Locations</span>
          </div>

          {/* Quick city fly-to */}
          <div>
            <span className="map-layer-label" style={{ display: 'block', marginBottom: '0.4rem' }}>Quick Region:</span>
            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {CITY_SHORTCUTS.map(c => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => {
                    if (c.name.includes('My Location')) {
                      handleFlyToUserLocation(true);
                    } else {
                      handleFlyTo(c.coords, c.zoom);
                    }
                  }}
                  style={{
                    fontSize: '0.74rem',
                    padding: '0.25rem 0.6rem',
                    borderRadius: '16px',
                    border: '1px solid var(--border-card)',
                    background: c.name.includes('My Location') ? 'rgba(21,101,192,0.1)' : 'var(--bg)',
                    color: c.name.includes('My Location') ? '#1565C0' : 'var(--text-primary)',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Search */}
          <form onSubmit={handleSearchCity} style={{ display: 'flex', gap: '0.35rem' }}>
            <input
              type="search"
              className="map-search-input"
              placeholder="Search city, org, or purpose..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              aria-label="Search organizations and locations"
              style={{ flex: 1 }}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              style={{ whiteSpace: 'nowrap', padding: '0 0.75rem' }}
              title="Find place on OpenStreetMap"
            >
              Go
            </button>
          </form>

          {/* Locate me & Add spot buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <button
              className="map-locate-btn"
              onClick={handleLocateMe}
              disabled={osmLoading}
              style={{ cursor: 'pointer' }}
            >
              <Icon name={osmLoading ? "loader" : "map-pin"} className={osmLoading ? "spin" : ""} />
              {osmLoading ? 'Locating...' : 'Find Recycling Near Me'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setShowAddSpot(true)}
              style={{ width: '100%' }}
            >
              <Icon name="plus" /> Add Recycling Spot Here
            </button>
            {osmStatus && (
              <p style={{ fontSize: '0.74rem', color: 'var(--primary)', marginTop: '0.1rem', lineHeight: '1.3' }}>
                <Icon name="info" size="0.9em" /> {osmStatus}
              </p>
            )}
          </div>

          {/* Map Base View Toggle */}
          <div style={{ marginBottom: '0.8rem' }}>
            <span className="map-layer-label" style={{ display: 'block', marginBottom: '0.35rem' }}>Map Style:</span>
            <div style={{ display: 'flex', gap: '0.35rem' }}>
              <button
                type="button"
                className={`map-layer-btn ${mapStyle === 'streets' ? 'active' : ''}`}
                onClick={() => setMapStyle('streets')}
                style={{ flex: 1, justifyContent: 'center', fontSize: '0.78rem', fontWeight: 700 }}
              >
                🗺️ Streets
              </button>
              <button
                type="button"
                className={`map-layer-btn ${mapStyle === 'satellite' ? 'active' : ''}`}
                onClick={() => setMapStyle('satellite')}
                style={{ flex: 1, justifyContent: 'center', fontSize: '0.78rem', fontWeight: 700 }}
              >
                🛰️ Satellite
              </button>
            </div>
          </div>

          {/* Layer switcher */}
          <div className="map-layer-toggle">
            <span className="map-layer-label">Layer:</span>
            <button
              className={`map-layer-btn ${activeLayer === 'both' ? 'active' : ''}`}
              onClick={() => setActiveLayer('both')}
            >
              All Layers
            </button>
            <button
              className={`map-layer-btn ${activeLayer === 'orgs' ? 'active' : ''}`}
              onClick={() => setActiveLayer('orgs')}
            >
              Orgs ({filteredOrgs.length})
            </button>
            <button
              className={`map-layer-btn ${activeLayer === 'recycling' ? 'active' : ''}`}
              onClick={() => setActiveLayer('recycling')}
            >
              Recycle ({osmPins.length})
            </button>
            <button
              className={`map-layer-btn ${activeLayer === 'env' ? 'active' : ''}`}
              onClick={() => setActiveLayer('env')}
            >
              AQI &amp; Eco ({envData.length})
            </button>
          </div>

          {/* Organizations filter & list */}
          {showOrgs && (
            <div className="map-filter-section">
              <p className="map-filter-heading">Organization Types</p>
              <div className="map-chip-row">
                {Object.entries(ORG_CATEGORIES).map(([key, cat]) => (
                  <button
                    key={key}
                    className={`map-org-chip ${cat.chipClass} ${orgTypes.includes(key) ? 'active' : ''}`}
                    onClick={() => toggleOrgType(key)}
                    aria-pressed={orgTypes.includes(key)}
                  >
                    <span>{cat.emoji}</span> {cat.label}
                  </button>
                ))}
              </div>

              {/* Sorting toolbar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.4rem', marginBottom: '0.2rem' }}>
                <span className="map-filter-heading" style={{ margin: 0 }}>Organizations ({filteredOrgs.length})</span>
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  <button
                    type="button"
                    onClick={() => setSortBy('distance')}
                    style={{
                      fontSize: '0.68rem',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '12px',
                      border: '1px solid var(--border-card)',
                      background: sortBy === 'distance' ? 'var(--primary)' : 'var(--bg)',
                      color: sortBy === 'distance' ? '#fff' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontWeight: 700
                    }}
                    title="Sort by distance from your current location"
                  >
                    📍 Nearest
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortBy('name')}
                    style={{
                      fontSize: '0.68rem',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '12px',
                      border: '1px solid var(--border-card)',
                      background: sortBy === 'name' ? 'var(--primary)' : 'var(--bg)',
                      color: sortBy === 'name' ? '#fff' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      fontWeight: 700
                    }}
                    title="Sort alphabetically"
                  >
                    🔤 Name
                  </button>
                </div>
              </div>

              <div className="map-list" role="list">
                {filteredOrgs.length === 0 && (
                  <p className="map-empty">No organizations match your filters.</p>
                )}
                {filteredOrgs.map(org => {
                  const cat = ORG_CATEGORIES[org.type] || ORG_CATEGORIES.ngo;
                  return (
                    <button
                      key={org.id}
                      className="map-list-card"
                      onClick={() => focusPin(org.coordinates)}
                      role="listitem"
                      aria-label={`Focus on ${org.name}`}
                      style={{ padding: '0.85rem', alignItems: 'flex-start', gap: '0.65rem' }}
                    >
                      <span className="map-list-card-dot" style={{ background: cat.color, marginTop: '6px' }} aria-hidden="true" />
                      <div className="map-list-card-info" style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.4rem' }}>
                          <strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)', lineHeight: 1.25 }}>{org.name}</strong>
                          {org.distanceStr && (
                            <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#1565C0', background: 'rgba(21,101,192,0.1)', padding: '1px 6px', borderRadius: '8px', whiteSpace: 'nowrap' }}>
                              {org.distanceStr}
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', marginTop: '0.2rem', fontSize: '0.73rem', flexWrap: 'wrap' }}>
                          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>📍 {org.city}{org.state ? `, ${org.state}` : ''}</span>
                          <span>·</span>
                          <span className="map-type-badge" style={{ color: cat.color, fontWeight: 700 }}>{cat.emoji} {cat.label}</span>
                        </div>

                        {/* Concrete services badges */}
                        {org.services && org.services.length > 0 && (
                          <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                            {org.services.slice(0, 3).map((srv, idx) => (
                              <span
                                key={idx}
                                style={{
                                  fontSize: '0.65rem',
                                  fontWeight: 700,
                                  padding: '1px 5px',
                                  borderRadius: '5px',
                                  background: 'rgba(46,125,50,0.08)',
                                  color: 'var(--karo-green)',
                                  border: '1px solid rgba(46,125,50,0.18)'
                                }}
                              >
                                ✓ {srv}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Practical Use Case */}
                        <div style={{ marginTop: '0.4rem', background: 'var(--bg)', padding: '0.35rem 0.5rem', borderRadius: '6px', borderLeft: `3px solid ${cat.color}` }}>
                          <p style={{ margin: 0, fontSize: '0.73rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                            <strong style={{ color: 'var(--text-primary)' }}>Use:</strong> {org.useCase}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* AQI Legend Section */}
          {showEnv && (
            <div className="map-filter-section">
              <p className="map-filter-heading">Air Quality Index (AQI)</p>
              <div className="map-env-legend card" style={{ background: 'var(--bg)', border: '1px solid var(--border-card)', borderRadius: '8px' }}>
                <p className="map-env-legend-title">Severity Legend</p>
                {Object.entries(ENV_SEVERITY).map(([key, s]) => (
                  <div key={key} className="map-legend-row">
                    <span className="map-legend-dot" style={{ background: s.color }} />
                    <span>{s.label}</span>
                  </div>
                ))}
                <p className="map-env-disclaimer">
                  <Icon name="wind" /> <em>Live AQI powered by Open-Meteo Air Quality API (US AQI, PM2.5, PM10).
                  {' '}<a href="https://airquality.cpcb.gov.in" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600 }}>CPCB Portal ↗</a></em>
                </p>
              </div>
            </div>
          )}
        </aside>

        {/* Mobile floating filter toggle button */}
        <button
          className="map-filter-fab"
          onClick={() => setFilterOpen(p => !p)}
          aria-label="Toggle filter panel"
          aria-expanded={filterOpen}
        >
          <Icon name="search" />
        </button>

        {/* Map Canvas */}
        <div className="map-view-container" style={{ position: 'relative', height: '100%', minHeight: '600px', flex: 1, borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-card)' }}>
          {showEnv && (
            <div className="map-legend-overlay" role="complementary" aria-label="AQI legend">
              <button
                className="map-legend-toggle"
                onClick={() => setShowLegend(p => !p)}
                aria-expanded={showLegend}
              >
                <Icon name="wind" /> AQI Legend {showLegend ? '▲' : '▼'}
              </button>
              {showLegend && (
                <div className="map-legend-body">
                  {Object.entries(ENV_SEVERITY).map(([k, s]) => (
                    <div key={k} className="map-legend-row">
                      <span className="map-legend-dot" style={{ background: s.color }} />
                      <span style={{ fontSize: '0.78rem' }}>{s.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Floating Map Style Switcher (Streets vs Satellite) */}
          <div
            className="map-style-toggle-container"
            style={{
              position: 'absolute',
              top: '12px',
              left: '52px',
              zIndex: 1000,
              display: 'flex',
              background: '#ffffff',
              borderRadius: '8px',
              boxShadow: '0 3px 12px rgba(0,0,0,0.18)',
              border: '2px solid rgba(0,0,0,0.15)',
              overflow: 'hidden',
              padding: '2px',
              gap: '2px'
            }}
          >
            <button
              type="button"
              className={`map-style-btn ${mapStyle === 'streets' ? 'active' : ''}`}
              onClick={() => setMapStyle('streets')}
              style={{
                padding: '0.42rem 0.75rem',
                border: 'none',
                borderRadius: '6px',
                background: mapStyle === 'streets' ? 'var(--primary)' : 'transparent',
                color: mapStyle === 'streets' ? '#ffffff' : 'var(--text-primary)',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                transition: 'all 0.2s ease',
              }}
              title="Standard Street Map View"
            >
              <span>🗺️</span> <span>Streets</span>
            </button>
            <button
              type="button"
              className={`map-style-btn ${mapStyle === 'satellite' ? 'active' : ''}`}
              onClick={() => setMapStyle('satellite')}
              style={{
                padding: '0.42rem 0.75rem',
                border: 'none',
                borderRadius: '6px',
                background: mapStyle === 'satellite' ? 'var(--primary)' : 'transparent',
                color: mapStyle === 'satellite' ? '#ffffff' : 'var(--text-primary)',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                transition: 'all 0.2s ease',
              }}
              title="High-Resolution Satellite Imagery with Street Overlays"
            >
              <span>🛰️</span> <span>Satellite</span>
            </button>
          </div>

          {/* Floating My Location map button */}
          <button
            className="map-center-user-btn"
            id="map-center-user-btn"
            onClick={() => handleFlyToUserLocation(true)}
            disabled={isLocating}
            title="Center and detect your real-time location"
            style={{
              position: 'absolute',
              top: '12px',
              right: '12px',
              zIndex: 1000,
              background: '#ffffff',
              color: '#1565C0',
              border: '2px solid rgba(21, 101, 192, 0.28)',
              borderRadius: '8px',
              padding: '0.5rem 0.85rem',
              fontWeight: 700,
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              cursor: isLocating ? 'wait' : 'pointer',
              boxShadow: '0 3px 12px rgba(0,0,0,0.18)',
              transition: 'all 0.2s ease',
            }}
          >
            <Icon
              name={isLocating ? "loader" : "navigation"}
              size="1.15em"
              className={isLocating ? "spin" : ""}
            />
            <span>{isLocating ? 'Locating...' : 'My Location'}</span>
          </button>

          <MapContainer
            center={mapCenter}
            zoom={mapZoom}
            style={{ height: '100%', width: '100%', minHeight: '600px' }}
            zoomControl={true}
          >
            <MapControllerBridge mapRef={mapRef} />
            <TileLayer
              key={mapStyle}
              attribution={MAP_STYLES[mapStyle].attribution}
              url={MAP_STYLES[mapStyle].url}
              maxZoom={MAP_STYLES[mapStyle].maxZoom}
            />
            {mapStyle === 'satellite' && (
              <TileLayer
                key="satellite-hybrid-overlay"
                attribution="&copy; Esri &mdash; Boundaries &amp; Places"
                url={MAP_STYLES.satellite.overlayUrl}
                maxZoom={18}
              />
            )}

            {/* User current location marker & vicinity accuracy ring */}
            {userLocation && (
              <>
                <Circle
                  center={userLocation}
                  radius={750}
                  pathOptions={{
                    color: '#1565C0',
                    fillColor: '#1E88E5',
                    fillOpacity: 0.12,
                    weight: 1.5,
                    dashArray: '4 4'
                  }}
                />
                <Marker ref={userMarkerRef} position={userLocation} icon={userLocIcon} zIndexOffset={1000}>
                  <Popup autoPan={false}>
                    <div style={{ textAlign: 'center', padding: '0.4rem 0.2rem', minWidth: '190px' }}>
                      <div style={{ fontSize: '1.5rem', marginBottom: '0.2rem' }}>📍</div>
                      <h4 style={{ margin: '0 0 0.25rem', color: '#1565C0', fontSize: '0.95rem', fontWeight: 800 }}>
                        Your Current Location
                      </h4>
                      <p style={{ margin: '0 0 0.5rem', fontSize: '0.78rem', color: '#555', lineHeight: 1.4 }}>
                        {`Lat: ${userLocation[0].toFixed(4)}, Lon: ${userLocation[1].toFixed(4)}`}
                      </p>
                      <button
                        className="btn btn-primary"
                        style={{ fontSize: '0.75rem', padding: '0.35rem 0.75rem', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}
                        onClick={() => handleFlyToUserLocation(true)}
                        disabled={isLocating}
                      >
                        <Icon name={isLocating ? "loader" : "refresh-cw"} size="0.9em" className={isLocating ? "spin" : ""} />
                        <span>{isLocating ? 'Acquiring GPS...' : 'Refresh GPS Location'}</span>
                      </button>
                    </div>
                  </Popup>
                </Marker>
              </>
            )}

            {/* Recycling Centers */}
            {showRecycling && osmPins.map(pin => {
              const pinDist = userLocation ? calculateDistanceKm(userLocation[0], userLocation[1], pin.lat, pin.lon) : null;
              const pinDistStr = formatDistance(pinDist);
              return (
                <Marker key={pin.id} position={[pin.lat, pin.lon]} icon={recyclingIcon}>
                  <Popup maxWidth={280}>
                    <div className="map-popup-card" style={{ padding: '0.2rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.4rem', marginBottom: '0.35rem' }}>
                        <h4 className="map-popup-title" style={{ color: '#1B5E20', display: 'flex', alignItems: 'center', gap: '0.35rem', margin: 0, fontSize: '0.95rem' }}>
                          ♻️ {pin.name}
                        </h4>
                        {pinDistStr && (
                          <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#1565C0', background: 'rgba(21,101,192,0.1)', padding: '1px 6px', borderRadius: '8px', whiteSpace: 'nowrap' }}>
                            {pinDistStr}
                          </span>
                        )}
                      </div>
                      <p className="map-popup-desc" style={{ fontSize: '0.8rem', margin: '0.35rem 0' }}>
                        <strong>Materials:</strong> {pin.note}
                      </p>
                      {pin.hours && (
                        <p style={{ fontSize: '0.74rem', color: '#555', margin: '0.2rem 0' }}>
                          ⏰ <strong>Hours:</strong> {pin.hours}
                        </p>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', paddingTop: '0.4rem', borderTop: '1px solid #eee' }}>
                        <span style={{ fontSize: '0.68rem', color: '#888' }}>{pin.source}</span>
                        <a
                          href={userLocation
                            ? `https://www.google.com/maps/dir/?api=1&origin=${userLocation[0]},${userLocation[1]}&destination=${pin.lat},${pin.lon}`
                            : `https://www.google.com/maps/search/?api=1&query=${pin.lat},${pin.lon}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontSize: '0.74rem', color: '#1565C0', fontWeight: 700, textDecoration: 'none' }}
                        >
                          Directions ↗
                        </a>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {/* Organization Pins */}
            {showOrgs && filteredOrgs.map(org => {
              const cat = ORG_CATEGORIES[org.type] || ORG_CATEGORIES.ngo;
              return (
                <Marker key={org.id} position={org.coordinates} icon={createOrgIcon(org.type)}>
                  <Popup maxWidth={360}>
                    <div className="map-popup-card" style={{ padding: '0.2rem' }}>
                      {/* Header */}
                      <div className="map-popup-header" style={{ borderColor: cat.color, paddingBottom: '0.45rem', marginBottom: '0.45rem' }}>
                        <span className="map-popup-icon"><Icon name={org.icon} /></span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <h4 className="map-popup-title" style={{ margin: 0, fontSize: '1rem', lineHeight: '1.25', fontWeight: 800 }}>{org.name}</h4>
                          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', marginTop: '0.3rem', flexWrap: 'wrap' }}>
                            <span className="map-popup-type" style={{ color: cat.color, background: cat.bg, fontSize: '0.72rem', padding: '0.15rem 0.5rem', borderRadius: '10px', fontWeight: 700 }}>
                              {cat.emoji} {cat.label}
                            </span>
                            {org.distanceStr && (
                              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#1565C0', background: 'rgba(21,101,192,0.1)', padding: '0.15rem 0.55rem', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                <Icon name="navigation" size="0.85em" /> {org.distanceStr}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* What is the use of the organisation */}
                      <div style={{ background: 'rgba(46,125,50,0.06)', padding: '0.6rem', borderRadius: '8px', border: '1px solid rgba(46,125,50,0.18)', marginBottom: '0.55rem' }}>
                        <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--karo-green)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.25rem' }}>
                          <Icon name="leaf" size="0.95em" /> What they do &amp; Citizen/Student Use:
                        </div>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-primary)', lineHeight: 1.45 }}>
                          {org.useCase}
                        </p>
                      </div>

                      {/* Available Services Chips */}
                      {org.services && org.services.length > 0 && (
                        <div style={{ marginBottom: '0.55rem' }}>
                          <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Icon name="check" size="0.85em" /> Key Services &amp; Programs:
                          </div>
                          <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                            {org.services.map((srv, idx) => (
                              <span
                                key={idx}
                                style={{
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  padding: '0.18rem 0.55rem',
                                  borderRadius: '8px',
                                  background: 'rgba(2,119,189,0.08)',
                                  color: '#0277BD',
                                  border: '1px solid rgba(2,119,189,0.2)'
                                }}
                              >
                                ✓ {srv}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Where it is located */}
                      <div style={{ background: 'var(--bg-card)', padding: '0.55rem', borderRadius: '8px', border: '1px solid var(--border-card)', marginBottom: '0.55rem' }}>
                        <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Icon name="map-pin" size="0.9em" /> Location &amp; Physical Address:
                        </div>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: '0.2rem', lineHeight: 1.35 }}>
                          {org.address}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#666', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.3rem', paddingTop: '0.3rem', borderTop: '1px dashed #eee' }}>
                          <span>GPS: {org.coordinates[0].toFixed(4)}° N, {org.coordinates[1].toFixed(4)}° E</span>
                          <a
                            href={userLocation
                              ? `https://www.google.com/maps/dir/?api=1&origin=${userLocation[0]},${userLocation[1]}&destination=${org.coordinates[0]},${org.coordinates[1]}`
                              : `https://www.google.com/maps/search/?api=1&query=${org.coordinates[0]},${org.coordinates[1]}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: '#1565C0', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}
                          >
                            Directions ↗
                          </a>
                        </div>
                      </div>

                      {/* Timings & Helpline */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem', color: 'var(--text-secondary)', background: 'var(--bg)', padding: '0.4rem 0.55rem', borderRadius: '6px', marginBottom: '0.55rem' }}>
                        {org.timings && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Icon name="clock" size="0.9em" /> {org.timings}
                          </span>
                        )}
                        {org.phone && (
                          <a href={`tel:${org.phone}`} style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Icon name="phone" size="0.9em" /> {org.phone}
                          </a>
                        )}
                      </div>

                      {/* Upcoming Drive */}
                      {org.activity && (
                        <div className="map-popup-activity" style={{ marginBottom: '0.55rem', padding: '0.45rem 0.6rem', background: '#FFF8E1', borderRadius: '6px', fontSize: '0.76rem', color: '#7A5C00', border: '1px solid #FFE082' }}>
                          <Icon name="calendar" /> <strong>Upcoming Drive:</strong> {org.activity}
                        </div>
                      )}

                      {/* How to connect with them */}
                      <div style={{ borderTop: '1px solid var(--border-card)', paddingTop: '0.5rem' }}>
                        <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.35rem' }}>
                          How to connect:
                        </div>
                        {org.contact && (
                          <div style={{ marginBottom: '0.45rem', fontSize: '0.78rem' }}>
                            <a
                              href={`mailto:${org.contact}?subject=Green Hive Sustainability Inquiry&body=Hi ${org.name}, reaching out via Green Hive to connect about environmental initiatives.`}
                              style={{ color: 'var(--primary)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}
                            >
                              <Icon name="mail" size="0.9em" /> {org.contact}
                            </a>
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            className="btn btn-primary"
                            style={{
                              fontSize: '0.76rem',
                              padding: '0.38rem 0.75rem',
                              flex: 1,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '0.35rem',
                              fontWeight: 700
                            }}
                            onClick={() => handleContactOrg(org)}
                          >
                            <Icon name="message" size="0.9em" /> Message Coordinator
                          </button>
                          {org.website && org.website !== '#' && (
                            <a
                              href={org.website}
                              target="_blank"
                              rel="noreferrer"
                              className="btn"
                              style={{
                                fontSize: '0.76rem',
                                padding: '0.38rem 0.75rem',
                                background: 'var(--bg-card)',
                                color: 'var(--text-primary)',
                                border: '1px solid var(--border-card)',
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.25rem',
                                fontWeight: 700
                              }}
                            >
                              Website ↗
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {/* Environmental AQI Circles */}
            {showEnv && envData.map(city => {
              const sev = ENV_SEVERITY[city.aqiSeverity] || ENV_SEVERITY.medium;
              const cityDist = userLocation ? calculateDistanceKm(userLocation[0], userLocation[1], city.coordinates[0], city.coordinates[1]) : null;
              const cityDistStr = formatDistance(cityDist);
              return (
                <Circle
                  key={city.id}
                  center={city.coordinates}
                  radius={aqiRadius(city.aqi)}
                  pathOptions={{
                    color: sev.color,
                    fillColor: sev.color,
                    fillOpacity: sev.opacity,
                    weight: 2,
                  }}
                >
                  <Popup maxWidth={300}>
                    <div className="map-popup-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem', marginBottom: '0.3rem' }}>
                        <h4 className="map-popup-title" style={{ margin: 0 }}>{city.city}</h4>
                        {cityDistStr && (
                          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#1565C0' }}>{cityDistStr}</span>
                        )}
                      </div>
                      <div className="map-env-popup-grid">
                        <div className="map-env-stat">
                          <span className="map-env-stat-val" style={{ color: sev.color }}>{city.aqi}</span>
                          <span className="map-env-stat-lbl">AQI ({city.aqiLabel})</span>
                        </div>
                        <div className="map-env-stat">
                          <span className="map-env-stat-val" style={{ color: 'var(--earth)' }}>{city.wasteLabel}</span>
                          <span className="map-env-stat-lbl">Daily Waste</span>
                        </div>
                        <div className="map-env-stat">
                          <span className="map-env-stat-val" style={{ color: 'var(--primary)' }}>{city.greenCoverPct}%</span>
                          <span className="map-env-stat-lbl">Green Cover</span>
                        </div>
                      </div>
                      <p className="map-env-disclaimer" style={{ marginTop: '0.75rem' }}>
                        <Icon name="alert-triangle" /> <em>{city.note}</em>
                        <br />
                        <a href="https://airquality.cpcb.gov.in" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontSize: '0.78rem', fontWeight: 600 }}>
                          View live CPCB Portal ↗
                        </a>
                      </p>
                    </div>
                  </Popup>
                </Circle>
              );
            })}
          </MapContainer>
        </div>
      </div>

      {showAddSpot && (
        <div
          className="modal-overlay"
          onClick={e => e.target === e.currentTarget && setShowAddSpot(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
        >
          <div style={{ background: '#fff', borderRadius: '16px', maxWidth: '440px', width: '100%', padding: '1.5rem', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}><Icon name="map-pin" /> Add Recycling Spot</h3>
              <button onClick={() => setShowAddSpot(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>
            <p style={{ fontSize: '0.84rem', color: '#666', marginBottom: '1rem' }}>
              Save a verified recycling bin or drop-off point at your current coordinates ({(userLocation || mapCenter)[0].toFixed(4)}, {(userLocation || mapCenter)[1].toFixed(4)}).
            </p>
            <form onSubmit={handleSaveSpot} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Spot Name (e.g. Hostel Block B E-Waste Bin) *"
                value={spotForm.name}
                onChange={e => setSpotForm(f => ({ ...f, name: e.target.value }))}
                required
              />
              <select
                className="form-select"
                value={spotForm.type}
                onChange={e => setSpotForm(f => ({ ...f, type: e.target.value }))}
              >
                <option value="campus">Campus Bin</option>
                <option value="community">Community Drop-off</option>
                <option value="municipal">Municipal Center</option>
              </select>
              <input
                type="text"
                className="form-input"
                placeholder="Accepted materials (e.g. Plastic, Paper, E-Waste)"
                value={spotForm.note}
                onChange={e => setSpotForm(f => ({ ...f, note: e.target.value }))}
              />
              <input
                type="text"
                className="form-input"
                placeholder="Open hours (e.g. 8:00 AM - 8:00 PM)"
                value={spotForm.hours}
                onChange={e => setSpotForm(f => ({ ...f, hours: e.target.value }))}
              />
              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowAddSpot(false)} disabled={savingSpot}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={savingSpot}>
                  {savingSpot ? 'Saving…' : 'Save to Map'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
