'use client';

import React from 'react';
import { AuthProvider } from '@/features/auth';
import { AuthGate } from '@/features/auth';
import { StatusBanner } from './StatusBanner';
import { ErrorBoundary } from '@/core/errors/ErrorBoundary';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthGate>
          <StatusBanner />
          {children}
        </AuthGate>
      </AuthProvider>
    </ErrorBoundary>
  );
}
