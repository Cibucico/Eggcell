import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { ChatWidget } from "@/components/chat/chat-widget";
import { Suspense } from "react";
import { brand } from "@/config/brand";
import { getProfile, isApprovedMember } from "@/lib/auth";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      {brand.features.liveChat &&
        (brand.features.membersArea ? (
          <Suspense fallback={null}>
            <MembersChat />
          </Suspense>
        ) : (
          <ChatWidget />
        ))}
    </>
  );
}

/** With a members area, chat is for approved members only. */
async function MembersChat() {
  const profile = await getProfile();
  return isApprovedMember(profile) ? <ChatWidget /> : null;
}
