import { createLucideIcon } from "lucide-react";

/** «Организации» в меню (Figma «tmk»): здание с пристройкой. Такого значка в наборе lucide нет. */
export const OrganizationsIcon = createLucideIcon("organizations", [
  ["path", { d: "M3 21h18", key: "ground" }],
  ["path", { d: "M5 21V3h10v18", key: "tower" }],
  ["path", { d: "M15 9h5v12", key: "annex" }],
  ["path", { d: "M8 7h4M8 11h4M8 15h4", key: "floors" }],
]);
