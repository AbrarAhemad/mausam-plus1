import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { Search, MapPin, X, Loader2, AlertCircle, Building2, Home, Compass } from 'lucide-react';
import { locationService } from '../../services/locationService';

export default function LocationSearchInput({ 
  onSelectLocation, 
  placeholder = "Search city, village, district or PIN code...",
  className = "",
  inputClassName = "",
  autoFocus = false
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const inputRef = useRef(null);
  const dropdownRef = useRef(null);
  const searchDebounceRef = useRef(null);
  const currentRequestId = useRef(0);

  const [coords, setCoords] = useState({ top: 0, left: 0, width: 320 });

  // Compute position for dropdown portal relative to input box
  const updatePosition = () => {
    if (inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + window.scrollY + 4,
        left: rect.left + window.scrollX,
        width: Math.max(rect.width, 320),
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updatePosition();
      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);
    }
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  // Click outside detection
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        inputRef.current && !inputRef.current.contains(e.target) &&
        dropdownRef.current && !dropdownRef.current.contains(e.target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle Search Input Change & Debounce
  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    setErrorMsg('');
    setSelectedIndex(-1);

    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    const trimmed = val.trim();
    if (!trimmed) {
      setResults([]);
      setIsLoading(false);
      setIsOpen(false);
      return;
    }

    // Check if user is typing numbers (PIN code attempt)
    const isNumeric = /^\d+$/.test(trimmed);
    if (isNumeric && trimmed.length < 6) {
      setResults([]);
      setIsLoading(false);
      setIsOpen(true);
      setErrorMsg('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    setIsOpen(true);
    setIsLoading(true);

    searchDebounceRef.current = setTimeout(async () => {
      const requestId = ++currentRequestId.current;
      try {
        const res = await locationService.searchCities(trimmed);
        // Only update state if this is still the latest request
        if (requestId === currentRequestId.current) {
          setResults(res);
          setIsLoading(false);
          if (res.length === 0) {
            setErrorMsg(isNumeric && trimmed.length === 6 
              ? 'No location found for this 6-digit PIN code.'
              : 'No matching location found.');
          } else {
            setErrorMsg('');
          }
        }
      } catch (err) {
        if (requestId === currentRequestId.current) {
          console.error('Location search error:', err);
          setIsLoading(false);
          setErrorMsg('Unable to retrieve location data. Please try again.');
        }
      }
    }, 300);
  };

  const handleSelect = (item) => {
    onSelectLocation(item);
    setQuery('');
    setResults([]);
    setIsOpen(false);
    setErrorMsg('');
  };

  // Keyboard Navigation: ArrowUp, ArrowDown, Enter, Escape
  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : results.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < results.length) {
        handleSelect(results[selectedIndex]);
      } else if (results.length > 0) {
        handleSelect(results[0]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'PINCODE': return <Building2 className="w-4 h-4 text-[#2196D3]" />;
      case 'VILLAGE': return <Home className="w-4 h-4 text-[#2E9B68]" />;
      case 'DISTRICT': return <Compass className="w-4 h-4 text-[#E9A23B]" />;
      default: return <MapPin className="w-4 h-4 text-[#2196D3]" />;
    }
  };

  return (
    <div className={`relative ${className}`}>
      <div className="relative flex items-center">
        <Search className="w-3.5 h-3.5 absolute left-3 text-[#667085] pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInputChange}
          onFocus={() => {
            if (query.trim().length >= 2) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoFocus={autoFocus}
          className={`w-full bg-white border border-[#DCEAF3] rounded-2xl pl-9 pr-8 py-2 text-xs text-[#172033] placeholder-[#94A3B8] focus:outline-none focus:border-[#2196D3] focus:ring-2 focus:ring-[#2196D3]/20 shadow-sm transition-all ${inputClassName}`}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              setIsOpen(false);
              setErrorMsg('');
            }}
            className="absolute right-2.5 p-1 text-[#94A3B8] hover:text-[#172033] rounded-full"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* PORTAL DROPDOWN OVERLAY - Always renders at document body level to prevent z-index/clipping bugs */}
      {isOpen && ReactDOM.createPortal(
        <div
          ref={dropdownRef}
          style={{
            position: 'absolute',
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
            zIndex: 99999,
          }}
          className="bg-white border border-[#DCEAF3] rounded-2xl shadow-2xl p-2 animate-in fade-in zoom-in-95 duration-150 overflow-hidden"
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#E8F2F8] text-[10px] text-[#667085] font-bold uppercase tracking-wider">
            <span>Location Suggestions</span>
            {isLoading && (
              <span className="flex items-center gap-1 text-[#2196D3]">
                <Loader2 className="w-3 h-3 animate-spin" /> Finding location...
              </span>
            )}
          </div>

          {/* Error / Feedback Message */}
          {errorMsg && !isLoading && (
            <div className="p-3 text-center text-xs text-[#667085] flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#E9A23B] shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Results List */}
          {!isLoading && results.length > 0 && (
            <div className="max-h-64 overflow-y-auto custom-scrollbar space-y-1 mt-1">
              {results.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#E8F6FF] border-[#2196D3]/40 shadow-sm'
                        : 'bg-white border-transparent hover:bg-[#F4F9FD]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div className="p-1.5 bg-[#F4F9FD] rounded-lg border border-[#DCEAF3] shrink-0 mt-0.5">
                        {getTypeIcon(item.type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs text-[#172033] truncate">
                            {item.city || item.postOffice}
                          </span>
                          {item.type === 'PINCODE' && (
                            <span className="bg-[#2196D3]/15 text-[#2196D3] border border-[#2196D3]/30 text-[9px] font-bold px-1.5 py-0.2 rounded">
                              PIN: {item.pincode}
                            </span>
                          )}
                          {item.type && item.type !== 'PINCODE' && (
                            <span className="bg-[#F4F9FD] text-[#667085] border border-[#DCEAF3] text-[9px] font-semibold px-1.5 py-0.2 rounded uppercase">
                              {item.type}
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] text-[#667085] truncate mt-0.5">
                          {item.district ? `${item.district} District` : ''}
                          {item.district && item.state ? ' • ' : ''}
                          {item.state}
                          {item.country ? `, ${item.country}` : ''}
                        </div>
                      </div>
                    </div>

                    <MapPin className="w-3.5 h-3.5 text-[#2196D3] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
