import { asc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { PlayerPicker } from "@/components/player-picker";
import { PlayerShell } from "@/components/player-shell";
import { db } from "@/db";
import { players } from "@/db/schema";
import { canAccessCaptain, getCurrentPlayer, hasTeamAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function WhoPage() {
  if (!(await hasTeamAuth())) {
    redirect("/unauthorized");
  }

  const current = await getCurrentPlayer();
  if (current) {
    redirect("/me");
  }

  const roster = await db
    .select()
    .from(players)
    .where(eq(players.active, true))
    .orderBy(asc(players.name));

  const showCaptain = await canAccessCaptain();

  return (
    <main className="shell page-enter">
      <PlayerShell showCaptain={showCaptain} showBottomNav={false}>
        <section className="page-header page-header--compact">
          <p className="eyebrow">Identity</p>
          <h1>
            Who&apos;s <span className="accent-italic">playing</span>?
          </h1>
          <p>Tap your name to open your calendar.</p>
        </section>
        <PlayerPicker players={roster} />
      </PlayerShell>
    </main>
  );
}
