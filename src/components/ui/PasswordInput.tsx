import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  disabled?: boolean;
  error?: string;
}

export function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder = 'Enter password',
  autoComplete = 'current-password',
  required = false,
  minLength,
  disabled = false,
  error,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-medium"
          style={{ color: 'var(--rs-text-secondary)' }}
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className="rs-input h-10 w-full rounded-xl border pr-10 pl-3.5 text-sm disabled:opacity-60"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          disabled={disabled}
          className="rs-focus-ring absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg transition-all cursor-pointer disabled:opacity-40"
          style={{ color: visible ? 'var(--rs-accent)' : 'var(--rs-text-muted)' }}
        >
          {visible ? (
            <EyeOff className="h-4 w-4 transition-transform duration-150 scale-100" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4 transition-transform duration-150 scale-100" aria-hidden="true" />
          )}
        </button>
      </div>
      {error && (
        <p className="mt-1 text-[11px]" style={{ color: 'var(--rs-error)' }}>
          {error}
        </p>
      )}
    </div>
  );
}
