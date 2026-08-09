import { and, asc, eq, inArray } from "drizzle-orm";
import { generateLeagueFridays } from "@/app/actions/events";
import { SubSlotSelect } from "@/components/sub-slot-select";
import { db } from "@/db";
import { availability, events, players } from "@/db/schema";
import { MIN_ROSTER, formatDisplayDate } from "@/lib/league";

export const dynamic = "force-dynamic";

export default async function CaptainLeaguePage() {
  const leagueEvents = await db
    .select()
    .from(events)
    .where(eq(events.eventType, "league"))
    .orderBy(asc(events.eventDate));

  const cores = await db
    .select()
    .from(players)
    .where(
      and(
        eq(players.active, true),
        inArray(players.role, ["core", "captain"]),
      ),
    )
    .orderBy(asc(players.name));

  const subs = await db
    .select()
    .from(players)
    .where(and(eq(players.active, true), eq(players.role, "sub")))
    .orderBy(asc(players.name));

  const eventIds = leagueEvents.map((event) => event.id);
  const rows =
    eventIds.length === 0
      ? []
      : await db
          .select()
          .from(availability)
          .where(inArray(availability.eventId, eventIds));

  const coreIds = new Set(cores.map((p) => p.id));
  const subIds = new Set(subs.map((p) => p.id));

  const matrix = leagueEvents.map((event, index) => {
    const eventRows = rows.filter((row) => row.eventId === event.id);
    const coresOut = eventRows.filter(
      (row) => coreIds.has(row.playerId) && row.status === "out",
    ).length;
    const slottedSub = eventRows.find(
      (row) => subIds.has(row.playerId) && row.status === "in",
    );
    const headcount = cores.length - coresOut + (slottedSub ? 1 : 0);
    return {
      event,
      index,
      headcount,
      underRoster: headcount < MIN_ROSTER,
      selectedSubId: slottedSub?.playerId ?? null,
    };
  });

  return (
    <>
      <section className="page-header">
        <p className="eyebrow">Captain · League</p>
        <h1>
          Friday <span className="accent-italic">matrix</span>
        </h1>
        <p>
          Confirmed headcount below {MIN_ROSTER} lights up red. Slot a sub after
          you confirm off-platform.
        </p>
      </section>

      <form action={generateLeagueFridays} style={{ marginBottom: 20 }}>
        <button type="submit" className="btn btn-primary">
          Generate league Fridays →
        </button>
      </form>

      {matrix.length === 0 ? (
        <div className="empty-state">
          No league dates yet. Hit generate to create Sept 18 – Dec 11 Fridays →
        </div>
      ) : (
        <div className="card">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Week</th>
                  <th>Date</th>
                  <th>Headcount</th>
                  <th>Status</th>
                  <th>Sub slot</th>
                </tr>
              </thead>
              <tbody>
                {matrix.map((row) => (
                  <tr
                    key={row.event.id}
                    className={row.underRoster ? "is-warn" : undefined}
                  >
                    <td>Week {row.index + 1}</td>
                    <td>{formatDisplayDate(row.event.eventDate)}</td>
                    <td className="mono">
                      {row.headcount}/{cores.length}
                      {subs.length ? ` +subs` : ""}
                    </td>
                    <td>
                      <span className="status">
                        <span
                          className={`status-dot ${row.underRoster ? "closed" : "open"}`}
                        />
                        {row.underRoster ? "Under roster" : "Covered"}
                      </span>
                    </td>
                    <td>
                      <SubSlotSelect
                        eventId={row.event.id}
                        selectedSubId={row.selectedSubId}
                        subs={subs.map((sub) => ({
                          id: sub.id,
                          name: sub.name,
                        }))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
