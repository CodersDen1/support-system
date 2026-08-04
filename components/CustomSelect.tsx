'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Lock } from 'lucide-react';

interface Option {
  value: string;
  label: string;
}

interface CustomSelectProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  id?: string;
  /** Locks the select — value is fixed and the menu cannot be opened */
  disabled?: boolean;
}

export default function CustomSelect({ options, value, onChange, placeholder = 'Select...', id, disabled = false }: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selected = options.find(o => o.value === value);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // A locked select must never keep a stale menu on screen
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  return (
    <div className="custom-select" ref={ref} id={id}>
      <button
        type="button"
        className={`custom-select-trigger ${open ? 'open' : ''} ${!selected ? 'placeholder' : ''} ${disabled ? 'locked' : ''}`}
        onClick={() => { if (!disabled) setOpen(prev => !prev); }}
        aria-expanded={disabled ? undefined : open}
        aria-disabled={disabled || undefined}
        disabled={disabled}
      >
        <span>{selected ? selected.label : placeholder}</span>
        {disabled
          ? <Lock size={14} className="custom-select-arrow" />
          : <ChevronDown size={16} className={`custom-select-arrow ${open ? 'rotated' : ''}`} />}
      </button>
      {open && !disabled && (
        <ul className="custom-select-menu" role="listbox">
          {options.map(opt => (
            <li
              key={opt.value}
              role="option"
              aria-selected={opt.value === value}
              className={`custom-select-option ${opt.value === value ? 'selected' : ''}`}
              onClick={() => { onChange(opt.value); setOpen(false); }}
            >
              {opt.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
