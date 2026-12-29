import type { Metadata } from "next";

import { InvitationPage } from "@/components/invitation/invitation-page";

export const metadata: Metadata = {
  title: "Приглашение в БЦ",
  description: "Регистрация в вашем бизнес-центре: в приложении Workflow или на сайте.",
  robots: { index: false, follow: false },
};

export default async function OfficeInvitationPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <InvitationPage code={code} />;
}
