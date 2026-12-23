"use client";

import { use } from "react";
import { OrganizationCardScreen } from "@/components/organizations/organization-card-screen";
import { routeId } from "@/lib/route-id";

export default function ManagerOrganizationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  // Другая организация — другой экран: данные и открытые окна прежней не остаются.
  return <OrganizationCardScreen key={id} id={routeId(id)} />;
}
