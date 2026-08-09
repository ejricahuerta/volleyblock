import { selectPlayer } from "@/app/actions/auth";
import type { Player } from "@/db/schema";
import { initials } from "@/lib/auth";

type PlayerPickerProps = {
  players: Player[];
};

export function PlayerPicker({ players }: PlayerPickerProps) {
  if (players.length === 0) {
    return (
      <div className="empty-state">
        No active roster yet. Ask the captain to add players →
      </div>
    );
  }

  return (
    <div className="list list--identity">
      {players.map((player) => (
        <form key={player.id} action={selectPlayer.bind(null, player.id)}>
          <button type="submit" className="list-row">
            <div className="player-pick">
              <span className="avatar">{initials(player.name)}</span>
              <div className="list-row__meta">
                <span className="list-row__title">{player.name}</span>
                <span className="list-row__sub">{player.role}</span>
              </div>
            </div>
            <span className={`chip chip--${player.role}`}>{player.role}</span>
          </button>
        </form>
      ))}
    </div>
  );
}
