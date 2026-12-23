"use client";

import { MobileThemeProvider } from "@/components/theme/mobile-theme-provider";
import { AuthHydrationBoundary } from "@/components/auth-hydration-boundary";
import { TemporaryPasswordGate } from "@/components/auth/temporary-password-gate";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MobileThemeProvider>
      <AuthHydrationBoundary>
        <TemporaryPasswordGate>{children}</TemporaryPasswordGate>
      </AuthHydrationBoundary>
    </MobileThemeProvider>
  );
}
