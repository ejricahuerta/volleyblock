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

  if (!(await canAccessCaptain())) {
    const current = await getCurrentPlayer();
    redirect(current ? "/me" : "/unauthorized");
  }

  const current = await getCurrentPlayer();

  const roster = await db
    .select()
    .from(players)
    .where(eq(players.active, true))
    .orderBy(asc(players.name));

  return (
    <main className="shell page-enter">
      <PlayerShell
        player={current}
        showCaptain
        showBottomNav={Boolean(current)}
      >
        <section className="page-header page-header--compact">
          <p className="eyebrow">Captain</p>
          <h1>
            Switch <span className="accent-italic">player</span>
          </h1>
          <p>
            {current
              ? `Signed in as ${current.name}. Pick another roster name.`
              : "Pick a roster name to continue."}
          </p>
        </section>
        <PlayerPicker players={roster} />
      </PlayerShell>
    </main>
  );
}
