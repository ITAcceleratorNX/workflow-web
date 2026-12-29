import type { ReactNode } from "react";

import { RegistrationSteps } from "@/components/registration/registration-steps";

export default function Layout({ children }: { children: ReactNode }) {
  return <RegistrationSteps>{children}</RegistrationSteps>;
}
