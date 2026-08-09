import { asc } from "drizzle-orm";
import {
  addPlayer,
  deactivatePlayer,
  reactivatePlayer,
} from "@/app/actions/roster";
import { db } from "@/db";
import { players } from "@/db/schema";
import { initials } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CaptainRosterPage() {
  const roster = await db
    .select()
    .from(players)
    .orderBy(asc(players.active), asc(players.name));

  return (
    <>
      <section className="page-header">
        <p className="eyebrow">Captain · Roster</p>
        <h1>
          Team <span className="accent-italic">names</span>
        </h1>
        <p>Add cores, subs, or a captain. Deactivate instead of deleting.</p>
      </section>

      <form action={addPlayer} className="form-row card card-body">
        <div className="field">
          <label htmlFor="name">Name</label>
          <input
            id="name"
            name="name"
            type="text"
            maxLength={100}
            required
            placeholder="Player name"
          />
        </div>
        <div className="field">
          <label htmlFor="role">Role</label>
          <select id="role" name="role" defaultValue="core" required>
            <option value="core">Core</option>
            <option value="sub">Sub</option>
            <option value="captain">Captain</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary">
          Add player →
        </button>
      </form>

      {roster.length === 0 ? (
        <div className="empty-state">Roster is empty. Add your first player →</div>
      ) : (
        <div className="list">
          {roster.map((player) => (
            <div key={player.id} className="list-row list-row--static">
              <div className="player-pick">
                <span className="avatar">{initials(player.name)}</span>
                <div className="list-row__meta">
                  <span className="list-row__title">{player.name}</span>
                  <span className="list-row__sub">
                    {player.active ? "active" : "inactive"}
                  </span>
                </div>
              </div>
              <div className="toggle-group">
                <span className={`chip chip--${player.role}`}>{player.role}</span>
                {player.active ? (
                  <form action={deactivatePlayer.bind(null, player.id)}>
                    <button type="submit" className="btn btn-sm btn-ghost">
                      Deactivate
                    </button>
                  </form>
                ) : (
                  <form action={reactivatePlayer.bind(null, player.id)}>
                    <button type="submit" className="btn btn-sm btn-secondary">
                      Reactivate
                    </button>
                  </form>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
