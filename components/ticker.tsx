export interface TickerItem {
  quote: string;
  score: number;
  slug: string;
}

function Row({ items, reverse }: { items: TickerItem[]; reverse?: boolean }) {
  const doubled = [...items, ...items];
  return (
    <div className={`ticker-row${reverse ? " rev" : ""}`}>
      {doubled.map((item, i) => (
        <span className="ticker-item" key={`${item.slug}-${i}`}>
          <q>{item.quote}</q>
          <b>{item.score}/100</b>
        </span>
      ))}
    </div>
  );
}

export function Ticker({ items }: { items: TickerItem[] }) {
  if (!items.length) return null;
  const first = items.slice(0, Math.ceil(items.length / 2));
  const second = items.slice(Math.ceil(items.length / 2));
  return (
    <div className="ticker" aria-hidden="true">
      <Row items={first} />
      {second.length > 0 && <Row items={second} reverse />}
    </div>
  );
}
