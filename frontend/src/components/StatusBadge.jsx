export function StatusBadge({ status }) {
  const cls = `badge badge-${(status || 'new').toLowerCase()}`;
  return <span className={cls}>{status}</span>;
}

export function ScoreCategoryBadge({ category }) {
  const cls = `badge badge-${(category || 'cold').toLowerCase()}`;
  return <span className={cls}>{category}</span>;
}

export function ScoreIndicator({ score = 0, category = 'Cold' }) {
  const color =
    category === 'Hot' ? '#dc2626' : category === 'Warm' ? '#d97706' : '#0284c7';

  return (
    <div className="score-cell">
      <ScoreCategoryBadge category={category} />
      <div className="score-bar-track" title={`Score: ${score}/100`}>
        <div
          className="score-bar-fill"
          style={{ width: `${Math.min(100, Math.max(0, score))}%`, backgroundColor: color }}
        />
      </div>
      <span style={{ fontWeight: 600, fontSize: 12, minWidth: 26 }}>{score}</span>
    </div>
  );
}
