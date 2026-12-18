import React, { InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className = '', ...props }: InputProps) {
  return (
    <div className="w-full flex flex-col space-y-1.5">
      {label && <label className="text-xs font-medium text-text-secondary">{label}</label>}
      <input
        className={`w-full px-4 py-2.5 bg-surface-base border ${
          error ? 'border-primary' : 'border-border-hairline hover:border-border-strong focus:border-primary-container'
        } rounded-md text-text-primary placeholder-text-muted text-sm focus:outline-none transition-colors ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-primary">{error}</span>}
    </div>
  );
}
