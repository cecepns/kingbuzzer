import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Search, Check, X } from 'lucide-react';

export default function SearchableSelect({
  options = [],
  value = '',
  onChange,
  placeholder = '-- Pilih opsi --',
  searchPlaceholder = 'Cari...',
  emptyMessage = 'Data tidak ditemukan.',
  disabled = false,
  getOptionValue = (opt) => (typeof opt === 'object' ? opt.value : opt),
  getOptionLabel = (opt) => (typeof opt === 'object' ? opt.label : String(opt)),
  filterOption,
  renderOption,
  renderValue,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const selectedOption = useMemo(
    () => options.find((opt) => String(getOptionValue(opt)) === String(value)) || null,
    [options, value, getOptionValue]
  );

  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      if (filterOption) return filterOption(opt, q);
      return getOptionLabel(opt).toLowerCase().includes(q);
    });
  }, [options, searchQuery, filterOption, getOptionLabel]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setHighlightedIndex(0);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  const handleSelect = (opt) => {
    onChange(getOptionValue(opt), opt);
    setIsOpen(false);
  };

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (['Enter', ' ', 'ArrowDown'].includes(e.key) && !disabled) {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1 < filteredOptions.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : Math.max(0, filteredOptions.length - 1)));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions[highlightedIndex]) {
        handleSelect(filteredOptions[highlightedIndex]);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative w-full" onKeyDown={handleKeyDown}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full min-h-[48px] bg-white border-2 border-slate-900 rounded-xl px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-all ${
          disabled
            ? 'opacity-50 cursor-not-allowed bg-slate-100'
            : 'cursor-pointer hover:bg-amber-50/60 focus:ring-2 focus:ring-violet-500 focus:outline-none'
        } ${isOpen ? 'ring-2 ring-violet-500 shadow-[3px_3px_0px_0px_#0f172a]' : ''}`}
      >
        <div className="flex-1 min-w-0">
          {selectedOption ? (
            renderValue ? (
              renderValue(selectedOption)
            ) : (
              <span className="block truncate text-sm font-bold text-slate-900">
                {getOptionLabel(selectedOption)}
              </span>
            )
          ) : (
            <span className="block truncate text-sm font-medium text-slate-400">
              {placeholder}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange('', null);
              }}
              className="p-1 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-200 transition-colors"
              title="Hapus pilihan"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-900 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 z-40 bg-white border-2 border-slate-900 rounded-2xl shadow-[6px_6px_0px_0px_#0f172a] overflow-hidden">
          {/* Search Input Header */}
          <div className="p-2.5 bg-amber-100 border-b-2 border-slate-900">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
                placeholder={searchPlaceholder}
                className="w-full bg-white border-2 border-slate-900 text-slate-900 rounded-xl pl-9 pr-8 py-2 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-violet-500 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {filteredOptions.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs font-semibold text-slate-500">
                {emptyMessage}
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const optVal = getOptionValue(opt);
                const isSelected = String(optVal) === String(value);
                const isHighlighted = idx === highlightedIndex;

                return (
                  <button
                    key={optVal}
                    type="button"
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelect(opt)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-violet-50'
                        : isHighlighted
                          ? 'bg-amber-50'
                          : 'bg-white hover:bg-amber-50/70'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      {renderOption ? (
                        renderOption(opt, isSelected)
                      ) : (
                        <span className={`block text-xs sm:text-sm truncate ${isSelected ? 'font-black text-violet-700' : 'font-semibold text-slate-800'}`}>
                          {getOptionLabel(opt)}
                        </span>
                      )}
                    </div>
                    {isSelected && (
                      <span className="w-5 h-5 rounded-full bg-violet-600 text-white border border-slate-900 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
