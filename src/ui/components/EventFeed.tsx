import type { FeedEntry } from "../../state/useGameStore";

interface EventFeedProps {
  readonly entries: readonly FeedEntry[];
}

export function EventFeed({ entries }: EventFeedProps) {
  return (
    <section className="panel feed-panel" aria-labelledby="feed-title">
      <h2 id="feed-title">Feed en vivo</h2>
      {entries.length === 0 ? (
        <p className="muted">Todavía no sonó nada. Malo o bueno, ya se verá.</p>
      ) : (
        <ol className="feed-list">
          {entries.map((entry) => (
            <li key={entry.id}>{entry.text}</li>
          ))}
        </ol>
      )}
    </section>
  );
}
