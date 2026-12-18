import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Search, Check, Globe } from 'lucide-react';
import {
  COUNTRIES,
  COUNTRY_BY_CODE,
  CountryInfo,
  validatePhoneNumber,
  detectCountryFromPhone
} from '../../utils/phoneValidation';
import { useLanguageStore } from '../../store/languageStore';

interface PhoneInputWithCountryProps {
  value: string;
  onChange: (phone: string, isValid: boolean, countryCode: string) => void;
  onBlur?: () => void;
  error?: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
}

export const PhoneInputWithCountry: React.FC<PhoneInputWithCountryProps> = ({
  value,
  onChange,
  onBlur,
  error,
  label,
  required = true,
  disabled = false,
  placeholder,
  className = '',
  id = 'phone-input',
}) => {
  const { language } = useLanguageStore();
  const isAm = language === 'am';

  // Selected country state (defaults to Ethiopia 'ET')
  const [selectedCountry, setSelectedCountry] = useState<CountryInfo>(COUNTRY_BY_CODE['ET'] || COUNTRIES[0]);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [touched, setTouched] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);

  // Sync selected country if value changes from outside (e.g. autofill or edit)
  useEffect(() => {
    if (value) {
      const detected = detectCountryFromPhone(value);
      if (detected && detected.code !== selectedCountry.code) {
        setSelectedCountry(detected);
      }
    }
  }, [value]);

  // Close dropdown on outside click or Esc
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Filter countries by search query
  const filteredCountries = COUNTRIES.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      (c.nameAm && c.nameAm.toLowerCase().includes(q)) ||
      c.dialCode.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q)
    );
  });

  // Handle selecting a country from the dropdown
  const handleSelectCountry = (country: CountryInfo) => {
    setSelectedCountry(country);
    setIsOpen(false);
    setSearchQuery('');

    if (country.code === 'ET') {
      // Ethiopia: allow 09XXXXXXXX or keep existing if starting with 09 / +251
      if (!value || value.startsWith('+')) {
        const nextVal = '+251';
        const res = validatePhoneNumber(nextVal, 'ET', language);
        onChange(nextVal, res.isValid, 'ET');
      }
    } else {
      // International country: automatically populate country calling code
      const nextVal = `${country.dialCode}`;
      const res = validatePhoneNumber(nextVal, country.code, language);
      onChange(nextVal, res.isValid, country.code);
    }

    setTimeout(() => phoneInputRef.current?.focus(), 50);
  };

  // Handle typing in phone input
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value;

    // Disallow letters; allow digits, '+', spaces, and hyphens
    // If '+' is typed, it must only be at the first position
    if (raw.startsWith('+')) {
      const rest = raw.slice(1).replace(/[^\d\s\-]/g, '');
      raw = '+' + rest;
    } else {
      raw = raw.replace(/[^\d\s\-]/g, '');
    }

    // Auto-detect country if user typed/pasted a new international prefix
    if (raw.startsWith('+')) {
      const detected = detectCountryFromPhone(raw);
      if (detected && detected.code !== selectedCountry.code) {
        setSelectedCountry(detected);
      }
    } else if (raw.startsWith('09') || raw.startsWith('07')) {
      if (selectedCountry.code !== 'ET') {
        setSelectedCountry(COUNTRY_BY_CODE['ET']);
      }
    }

    const validation = validatePhoneNumber(raw, selectedCountry.code, language);
    onChange(raw, validation.isValid, selectedCountry.code);
  };

  const handleBlur = () => {
    setTouched(true);
    if (onBlur) onBlur();
  };

  // Determine current validation state
  const currentValidation = validatePhoneNumber(value, selectedCountry.code, language);
  const isCurrentlyValid = currentValidation.isValid && Boolean(value.trim());
  const displayError = error || (touched && value.trim() && !currentValidation.isValid ? currentValidation.error : undefined);

  // Dynamic placeholder
  const dynamicPlaceholder = placeholder || (selectedCountry.code === 'ET'
    ? (isAm ? '0912345678 ወይም +251912345678' : '0912345678 or +251912345678')
    : selectedCountry.example);

  // Some callers pass a label whose translation already ends in '*'. Strip it so
  // the required marker is rendered once, by this component.
  const labelText = (label || (isAm ? 'ስልክ ቁጥር' : 'Phone Number')).replace(/\s*\*\s*$/, '');
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className={`text-left ${className}`}>
      <div className="flex items-baseline justify-between gap-3 mb-1.5">
        <label htmlFor={id} className="block text-sm font-semibold text-forge">
          {labelText} {required && <span className="text-brand-red">*</span>}
        </label>

        {isCurrentlyValid ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
            <Check className="w-3.5 h-3.5" aria-hidden />
            <span>{isAm ? 'ትክክለኛ' : 'Valid'}</span>
          </span>
        ) : (
          <span className="text-xs tabular-nums text-forge-500">
            {selectedCountry.code === 'ET' ? (
              value.startsWith('+') ? `${value.replace(/\s/g, '').length}/13` : `${value.replace(/\D/g, '').length}/10`
            ) : (
              `${selectedCountry.dialCode} (${selectedCountry.minLength}-${selectedCountry.maxLength})`
            )}
          </span>
        )}
      </div>

      <div className="relative flex">
        {/* Country selector */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen(!isOpen)}
            className={`h-full flex items-center gap-1.5 px-3 bg-lime-50 hover:bg-lime border border-r-0 rounded-l-sm text-forge text-sm font-semibold transition-colors select-none ${
              displayError ? 'border-red-600' : 'border-lime-400'
            }`}
            aria-label="Select country"
            aria-expanded={isOpen}
          >
            <span className="text-base leading-none" aria-hidden>{selectedCountry.flag}</span>
            <span className="tabular-nums">{selectedCountry.dialCode}</span>
            <ChevronDown className="w-4 h-4 text-forge-500" aria-hidden />
          </button>

          {isOpen && (
            <div className="absolute left-0 top-full mt-1 w-72 sm:w-80 max-h-80 bg-white border border-lime-400 rounded-sm shadow-xl z-50 overflow-hidden flex flex-col animate-fadeIn">
              <div className="p-2 border-b border-lime-300 bg-lime-50 sticky top-0 z-10">
                <div className="relative">
                  <Search className="w-4 h-4 text-forge-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isAm ? 'አገር ወይም ኮድ ፈልግ...' : 'Search country or code...'}
                    aria-label={isAm ? 'አገር ወይም ኮድ ፈልግ' : 'Search country or code'}
                    className="w-full h-11 bg-white border border-lime-400 rounded-sm pl-9 pr-3 text-sm text-forge placeholder:text-forge-500 focus:outline-none focus:border-forge"
                  />
                </div>
              </div>

              <div className="overflow-y-auto divide-y divide-lime-300 scrollbar-thin">
                {filteredCountries.length === 0 ? (
                  <div className="p-6 text-center text-sm text-forge-500">
                    <Globe className="w-5 h-5 mx-auto mb-2 text-forge-400" aria-hidden />
                    <span>{isAm ? 'ምንም አገር አልተገኘም' : 'No country found'}</span>
                  </div>
                ) : (
                  filteredCountries.map((c) => {
                    const isSelected = c.code === selectedCountry.code;
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => handleSelectCountry(c)}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`w-full h-11 flex items-center justify-between px-3 text-left text-sm hover:bg-lime-50 transition-colors ${
                          isSelected ? 'font-semibold text-brand-red' : 'text-forge-700'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span className="text-base" aria-hidden>{c.flag}</span>
                          <span className="truncate">{isAm && c.nameAm ? c.nameAm : c.name}</span>
                        </span>
                        <span className="tabular-nums text-forge-500 text-xs shrink-0 ml-2">{c.dialCode}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <input
          ref={phoneInputRef}
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          disabled={disabled}
          value={value}
          onChange={handleInputChange}
          onBlur={handleBlur}
          placeholder={dynamicPlaceholder}
          aria-invalid={displayError ? true : undefined}
          aria-describedby={displayError ? errorId : hintId}
          className={`w-full min-w-0 h-12 bg-white border rounded-r-sm px-3.5 text-base text-forge placeholder:text-forge-500 focus:outline-none focus:border-forge transition-colors ${
            displayError ? 'border-red-600' : 'border-lime-400'
          }`}
        />
      </div>

      {displayError ? (
        <p id={errorId} className="mt-1.5 text-xs text-red-700">{displayError}</p>
      ) : (
        <p id={hintId} className="mt-1.5 text-xs text-forge-500 leading-relaxed">
          {selectedCountry.code === 'ET'
            ? (isAm
                ? 'የኢትዮጵያ ስልክ በ09... (10 አሃዞች) ወይም በ+2519... (13 ፊደላት) ማስገባት ይችላሉ።'
                : 'Ethiopian customers can enter 09... (10 digits) or +2519... (13 chars).')
            : (isAm
                ? `የ${selectedCountry.nameAm || selectedCountry.name} ዓለም አቀፍ ስልክ ከ"+" ጋር ያስገቡ።`
                : `Enter international number with '+' prefix (e.g. ${selectedCountry.example}).`)}
        </p>
      )}
    </div>
  );
};
