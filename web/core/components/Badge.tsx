import React, { ReactNode } from 'react';

export interface BadgeProps {
  children: ReactNode;
  variant?: 'red' | 'amber' | 'emerald' | 'zinc';
  className?: string;
}

export function Badge({ children, variant = 'red', className = '' }: BadgeProps) {
  const variants = {
    red: 'bg-primary-subtle text-primary border-primary-container/30',
    amber: 'bg-accent-gold-subtle text-accent-gold border-accent-gold/25',
    emerald: 'bg-success-subtle text-success border-success/25',
    zinc: 'bg-surface-muted text-text-soft border-border-hairline',
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}
