import React, { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: 'default' | 'bordered' | 'glass';
}

export function Card({ children, variant = 'default', className = '', ...props }: CardProps) {
  const base = 'rounded-lg p-6';
  const variants = {
    default: 'bg-surface-base text-text-primary border border-border-hairline shadow-soft',
    bordered: 'bg-background-deep text-text-primary border border-border-strong',
    glass: 'bg-surface-base/60 backdrop-blur-md text-text-primary border border-border-hairline',
  };

  return (
    <div className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </div>
  );
}
