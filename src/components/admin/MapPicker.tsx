import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { 
  X, 
  MapPin, 
  Check, 
  Search, 
  Loader2, 
  Navigation, 
  History, 
  Maximize2, 
  ChevronRight,
  GripHorizontal,
  LocateFixed,
  Building,
  Home,
  Coffee,
  Music,
  ShoppingBag,
  Palmtree
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Fix for default marker icon in Leaflet
const DefaultIcon = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapPickerProps {
  initialLat?: number;
  initialLng?: number;
  onSelect: (location: { address: string; lat: number; lng: number }) => void;
  onClose: () => void;
}

interface Suggestion {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  type: string;
  class: string;
}

// Sub-component to handle map view updates
function MapController({ position }: { position: L.LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.flyTo(position, map.getZoom(), { duration: 1.5 });
    }
  }, [position]);
  return null;
}

function LocationMarker({ 
  position, 
  setPosition, 
  isDraggable 
}: { 
  position: L.LatLng | null, 
  setPosition: (pos: L.LatLng) => void,
  isDraggable: boolean
}) {
  const map = useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
  });

  const markerRef = useRef<L.Marker>(null);
  const eventHandlers = React.useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          setPosition(marker.getLatLng());
        }
      },
    }),
    [setPosition],
  );

  return position === null ? null : (
    <Marker 
      draggable={isDraggable}
      eventHandlers={eventHandlers}
      position={position} 
      ref={markerRef}
    >
    </Marker>
  );
}

const getPlaceIcon = (type: string, className: string) => {
  if (className === 'amenity') {
    if (type === 'cafe' || type === 'restaurant') return <Coffee className="w-4 h-4" />;
    return <Building className="w-4 h-4" />;
  }
  if (className === 'building') return <Home className="w-4 h-4" />;
  if (className === 'leisure') {
    if (type === 'concert_hall') return <Music className="w-4 h-4" />;
    if (type === 'park' || type === 'garden') return <Palmtree className="w-4 h-4" />;
    return <ShoppingBag className="w-4 h-4" />;
  }
  return <MapPin className="w-4 h-4" />;
};

export default function MapPicker({ initialLat, initialLng, onSelect, onClose }: MapPickerProps) {
  const [position, setPosition] = useState<L.LatLng | null>(
    initialLat && initialLng && !isNaN(initialLat) && !isNaN(initialLng) 
      ? L.latLng(initialLat, initialLng) 
      : L.latLng(-6.2088, 106.8456)
  );
  const [address, setAddress] = useState('');
  const [venueName, setVenueName] = useState('');
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recentLocations, setRecentLocations] = useState<{address: string, lat: number, lng: number}[]>([]);
  const [isLocating, setIsLocating] = useState(false);
  const [isDraggable, setIsDraggable] = useState(true);
  
  const suggestionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load recent locations
  useEffect(() => {
    const saved = localStorage.getItem('tiketmu_recent_locations');
    if (saved) {
      try {
        setRecentLocations(JSON.parse(saved).slice(0, 5));
      } catch (e) {
        console.error('Failed to load recent locations');
      }
    }
  }, []);

  useEffect(() => {
    if (position) {
      handleReverseGeocode(position.lat, position.lng);
    }
  }, [position]);

  const handleReverseGeocode = async (lat: number, lng: number) => {
    setIsGeocoding(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
      const data = await response.json();
      
      const displayName = data.display_name || `Point at ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      setAddress(displayName);
      
      // Try to extract venue name if available
      const name = data.name || data.address.building || data.address.amenity || data.address.leisure || '';
      setVenueName(name);

    } catch (error) {
      console.error('Geocoding error:', error);
      setAddress(`Point at ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    } finally {
      setIsGeocoding(false);
    }
  };

  const fetchSuggestions = async (query: string) => {
    if (!query.trim() || query.length < 3) {
      setSuggestions([]);
      return;
    }

    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5`);
      const data = await response.json();
      setSuggestions(data);
      setShowSuggestions(true);
    } catch (error) {
      console.error('Suggestions error:', error);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchQuery(val);
    
    // Simple debounce
    const timer = setTimeout(() => {
      if (val === e.target.value) {
        fetchSuggestions(val);
      }
    }, 500);
    return () => clearTimeout(timer);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const firstSuggestion = suggestionsRef.current?.querySelector('button');
      (firstSuggestion as HTMLElement)?.focus();
    }
  };

  const selectSuggestion = (s: Suggestion) => {
    const newPos = L.latLng(parseFloat(s.lat), parseFloat(s.lon));
    setPosition(newPos);
    setSearchQuery(s.display_name);
    setShowSuggestions(false);
  };

  const useCurrentLocation = () => {
    setIsLocating(true);
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setPosition(L.latLng(latitude, longitude));
        setIsLocating(false);
      },
      (error) => {
        console.error('Geolocation error:', error);
        alert('Could not retrieve your location. Please check your permissions.');
        setIsLocating(false);
      }
    );
  };

  const handleConfirm = () => {
    if (position) {
      // Save to recent
      const newRecent = [{ address, lat: position.lat, lng: position.lng }, ...recentLocations.filter(r => r.address !== address)].slice(0, 5);
      localStorage.setItem('tiketmu_recent_locations', JSON.stringify(newRecent));
      
      onSelect({
        address,
        lat: position.lat,
        lng: position.lng
      });
    }
  };

  const NEARBY_CATEGORIES = [
    { label: 'Arenas', icon: Music, type: 'stadium' },
    { label: 'Hotels', icon: Home, type: 'hotel' },
    { label: 'Cafes', icon: Coffee, type: 'cafe' },
    { label: 'Parks', icon: Palmtree, type: 'park' },
  ];

  const fetchNearby = async (type: string) => {
    if (!position) return;
    setIsGeocoding(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${type}&format=json&limit=5&lat=${position.lat}&lon=${position.lng}`);
      const data = await response.json();
      setSuggestions(data);
      setShowSuggestions(true);
    } catch (error) {
      console.error('Nearby error:', error);
    } finally {
      setIsGeocoding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center sm:p-10 bg-slate-900/60 backdrop-blur-md overflow-hidden">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0"
        onClick={onClose}
      />
      
      <motion.div 
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="relative w-full h-full sm:h-[90vh] sm:max-w-5xl bg-white dark:bg-slate-900 sm:rounded-[3rem] overflow-hidden shadow-2xl flex flex-col"
      >
        {/* Header - Sticky */}
        <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl z-30">
          <div className="flex items-center gap-3">
             <div className="hidden sm:flex w-12 h-12 bg-indigo-50 dark:bg-indigo-900/40 rounded-2xl items-center justify-center text-indigo-600 dark:text-indigo-400">
                <MapPin className="w-6 h-6" />
             </div>
             <div>
                <h3 className="text-lg sm:text-xl font-display font-black text-slate-900 dark:text-white uppercase italic tracking-tighter">Event Location</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] leading-none mt-1">Set precise venue coordinates</p>
             </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={useCurrentLocation}
              disabled={isLocating}
              className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center gap-2"
              title="Use current GPS location"
            >
              {isLocating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Navigation className="w-5 h-5" />}
              <span className="hidden sm:inline font-bold text-xs uppercase tracking-widest">My Location</span>
            </button>
            <button onClick={onClose} className="p-3 rounded-2xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Search Input with Autocomplete */}
        <div className="px-4 sm:px-8 py-4 bg-white dark:bg-slate-900 z-20 border-b border-slate-50 dark:border-slate-800">
          <div className="relative group max-w-2xl mx-auto" ref={suggestionsRef}>
             <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
             <input 
               type="text" 
               placeholder="Search venue, city, or landmark..."
               value={searchQuery}
               onChange={handleSearchChange}
               onKeyDown={handleSearchKeyDown}
               onFocus={() => searchQuery.length >= 3 && setShowSuggestions(true)}
               className="w-full pl-12 pr-12 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-600 transition-all font-bold text-sm shadow-inner"
             />
             {searchQuery && (
               <button 
                onClick={() => { setSearchQuery(''); setSuggestions([]); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
               >
                 <X className="w-4 h-4" />
               </button>
             )}

             {/* Suggestions List */}
             <AnimatePresence>
               {showSuggestions && suggestions.length > 0 && (
                 <motion.div 
                   initial={{ opacity: 0, y: 10 }}
                   animate={{ opacity: 1, y: 0 }}
                   exit={{ opacity: 0, y: 10 }}
                   className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-700 overflow-hidden z-50"
                 >
                    <div className="p-2 max-h-60 overflow-y-auto">
                      {suggestions.map((s) => (
                        <button
                          key={s.place_id}
                          onClick={() => selectSuggestion(s)}
                          className="w-full text-left p-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-xl transition-colors flex gap-3 group"
                        >
                          <div className="p-2 bg-slate-100 dark:bg-slate-700 rounded-lg group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/30">
                            {getPlaceIcon(s.type, s.class)}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{s.display_name}</span>
                            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-medium dark:group-hover:text-amber-500/80">{s.class}: {s.type.replace(/_/g, ' ')}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                 </motion.div>
               )}
             </AnimatePresence>
          </div>

          {/* Quick Recent Locations */}
          <div className="flex flex-col gap-3 max-w-2xl mx-auto mt-4">
            {recentLocations.length > 0 && searchQuery === '' && (
              <div className="flex items-center gap-4 overflow-x-auto pb-2 hide-scrollbar">
                <History className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="flex gap-2">
                  {recentLocations.map((loc, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setPosition(L.latLng(loc.lat, loc.lng));
                        setSearchQuery(loc.address);
                        setVenueName(loc.address.split(',')[0]);
                      }}
                      className="flex-none px-4 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-bold text-slate-500 hover:text-indigo-600 transition-all flex items-center gap-2 whitespace-nowrap shadow-sm"
                    >
                      {loc.address.split(',')[0]}
                    </button>
                  ))}
                </div>
              </div>
            )}
            
            {searchQuery === '' && (
              <div className="flex items-center gap-4 overflow-x-auto pb-2 hide-scrollbar">
                 <LocateFixed className="w-4 h-4 text-slate-400 shrink-0" />
                 <div className="flex gap-2">
                   {NEARBY_CATEGORIES.map((cat) => (
                     <button
                       key={cat.type}
                       onClick={() => fetchNearby(cat.type)}
                       className="flex-none px-4 py-2 bg-indigo-50/50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 border border-indigo-100 dark:border-indigo-800/30 rounded-xl text-[10px] font-bold text-indigo-600 dark:text-indigo-400 transition-all flex items-center gap-2 whitespace-nowrap"
                     >
                       <cat.icon className="w-3 h-3" />
                       {cat.label}
                     </button>
                   ))}
                 </div>
              </div>
            )}
          </div>
        </div>

        {/* Map Container */}
        <div className="flex-1 relative z-0">
          <MapContainer 
            center={position || L.latLng(-6.2088, 106.8456)} 
            zoom={15} 
            className="w-full h-full"
            zoomControl={false}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapController position={position} />
            <LocationMarker position={position} setPosition={setPosition} isDraggable={isDraggable} />
          </MapContainer>

          {/* Map Controls */}
          <div className="absolute right-6 top-6 flex flex-col gap-2 z-10">
             <button 
              onClick={() => setIsDraggable(!isDraggable)}
              className={`p-3 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 transition-all ${isDraggable ? 'text-indigo-600' : 'text-slate-400'}`}
              title={isDraggable ? "Lock Pin" : "Unlock Pin for dragging"}
             >
                <LocateFixed className="w-5 h-5" />
             </button>
          </div>

          {/* Info Badge - Mobile Floating Top */}
          <div className="absolute top-6 left-6 z-10 pointer-events-none sm:hidden">
             <div className="bg-indigo-600 text-white px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-lg flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></div>
                Live Adjusting
             </div>
          </div>
        </div>

        {/* Dynamic Location Preview Card - Bottom Panel */}
        <div className="bg-white dark:bg-slate-900 p-6 sm:p-10 border-t border-slate-100 dark:border-slate-800 z-30">
          <div className="max-w-4xl mx-auto">
             <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
                <div className="flex-1 min-w-0 space-y-4">
                   <div className="flex items-center gap-3">
                      <div className="p-3 bg-amber-50 dark:bg-amber-900/20 text-amber-600 rounded-2xl shadow-inner group">
                         <MapPin className="w-6 h-6 group-hover:scale-110 transition-transform" />
                      </div>
                      <div className="flex flex-col">
                         <span className="text-[10px] font-black text-amber-600 uppercase tracking-[0.3em] leading-none mb-1">Confirm Destination</span>
                         <h4 className="text-xl sm:text-2xl font-display font-black text-slate-900 dark:text-white truncate uppercase italic tracking-tighter">
                            {venueName || 'Unidentified Venue'}
                         </h4>
                      </div>
                   </div>

                   <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 relative group overflow-hidden">
                      <div className="relative z-10 flex flex-col gap-1">
                         <div className="flex items-center gap-2 opacity-50">
                            <Navigation className="w-3 h-3" />
                            <span className="text-[9px] font-black uppercase tracking-widest">Verified Address</span>
                         </div>
                         <p className="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
                           {isGeocoding ? (
                             <span className="flex items-center gap-2 text-indigo-500 animate-pulse">
                               <Loader2 className="h-4 w-4 animate-spin" />
                               Analyzing area data...
                             </span>
                           ) : (address || 'Point at map to search address')}
                         </p>
                      </div>
                      {/* Grid Background Effect */}
                      <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.07] z-0">
                         <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)', backgroundSize: '16px 16px' }}></div>
                      </div>
                   </div>

                   <div className="flex items-center gap-6">
                      <div className="flex flex-col">
                         <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Target Latitude</span>
                         <span className="text-xs font-black font-mono text-slate-700 dark:text-slate-300">{position?.lat.toFixed(6) || '0.000000'}</span>
                      </div>
                      <div className="w-px h-6 bg-slate-200 dark:bg-slate-800"></div>
                      <div className="flex flex-col">
                         <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Target Longitude</span>
                         <span className="text-xs font-black font-mono text-slate-700 dark:text-slate-300">{position?.lng.toFixed(6) || '0.000000'}</span>
                      </div>
                      {isDraggable && (
                        <>
                          <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 hidden sm:block"></div>
                          <div className="hidden sm:flex items-center gap-2 text-emerald-500">
                             <Check className="w-4 h-4" />
                             <span className="text-[9px] font-bold uppercase tracking-widest italic">Draggable Active</span>
                          </div>
                        </>
                      )}
                   </div>
                </div>

                <div className="w-full md:w-auto flex flex-col sm:flex-row md:flex-col gap-3">
                   <button 
                    onClick={handleConfirm}
                    disabled={isGeocoding || !position}
                    className="flex-1 md:w-64 px-10 py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-sm uppercase tracking-[0.2em] shadow-[0_20px_40px_-10px_rgba(79,70,229,0.4)] active:scale-95 transition-all disabled:opacity-50 disabled:grayscale flex items-center justify-center gap-3 group"
                   >
                     <span>Use Location</span>
                     <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                   </button>
                   <p className="text-[9px] text-slate-400 font-bold text-center uppercase tracking-widest opacity-60">
                     Tap map to move pin instantly
                   </p>
                </div>
             </div>
          </div>
        </div>
      </motion.div>
      
      {/* Visual Indicator for Draggable Mobile */}
      <div className="fixed top-2 left-1/2 -translate-x-1/2 z-[210] sm:hidden">
         <div className="w-12 h-1.5 bg-slate-300/30 rounded-full"></div>
      </div>
    </div>
  );
}
