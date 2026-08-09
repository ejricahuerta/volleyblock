import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { CaptainNav } from "@/components/captain-nav";
import {
  canAccessCaptain,
  getCurrentPlayer,
  hasTeamAuth,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CaptainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!(await hasTeamAuth())) {
    redirect("/unauthorized");
  }

  if (!(await canAccessCaptain())) {
    redirect("/me");
  }

  const player = await getCurrentPlayer();

  return (
    <main className="shell shell--wide page-enter">
      <AppHeader player={player} showCaptain />
      <CaptainNav />
      {children}
    </main>
  );
}
