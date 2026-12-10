import type { Metadata } from "next";
import { AppDownloadRedirect } from "@/components/download/app-download-redirect";

export const metadata: Metadata = {
  title: "Скачать приложение Workflow",
  description: "Скачайте Workflow для iPhone, iPad или Android.",
  alternates: { canonical: "/download" },
  robots: { index: true, follow: true },
};

export default function DownloadPage() {
  return <AppDownloadRedirect />;
}
