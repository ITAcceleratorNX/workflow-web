"use client";

import { MobileThemeProvider } from "@/components/theme/mobile-theme-provider";
import { AuthHydrationBoundary } from "@/components/auth-hydration-boundary";
import { TemporaryPasswordGate } from "@/components/auth/temporary-password-gate";
import { WorkspaceBar } from "@/components/organizations/workspace-bar";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MobileThemeProvider>
      <AuthHydrationBoundary>
        <TemporaryPasswordGate>
          <WorkspaceBar />
          {children}
        </TemporaryPasswordGate>
      </AuthHydrationBoundary>
    </MobileThemeProvider>
  );
}
