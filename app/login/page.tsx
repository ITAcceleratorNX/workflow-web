"use client";

import { AccessSuspended } from "@/components/auth/access-suspended";
import { LoginForm } from "@/components/auth/login-form";
import { useAuthStore } from "@/stores/useAuthStore";

export default function LoginPage() {
  const suspension = useAuthStore((state) => state.suspension);
  const dismissSuspension = useAuthStore((state) => state.dismissSuspension);

  return suspension ? <AccessSuspended suspension={suspension} onClose={dismissSuspension} /> : <LoginForm />;
}
