const STATUS_COLORS = {
  New: '#0284c7',
  Contacted: '#7c3aed',
  Qualified: '#d97706',
  Converted: '#059669',
  Lost: '#dc2626',
};

const SOURCE_COLORS = [
  '#2563eb',
  '#059669',
  '#7c3aed',
  '#d97706',
  '#0284c7',
  '#db2777',
  '#4f46e5',
  '#64748b',
];

export function LeadStatusChart({ data = [] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);

  if (total === 0) {
    return <div className="empty-state">No lead status data available yet.</div>;
  }

  // Build SVG donut segments
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: 156, height: 156, flexShrink: 0, margin: '0 auto' }}>
        <svg viewBox="0 0 160 160" width="156" height="156">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="transparent"
            stroke="#f1f5f9"
            strokeWidth="22"
          />
          {data.map((item) => {
            if (item.count === 0) return null;
            const percent = item.count / total;
            const strokeDasharray = `${percent * circumference} ${circumference}`;
            const strokeDashoffset = -cumulativePercent * circumference;
            cumulativePercent += percent;
            return (
              <circle
                key={item.status}
                cx="80"
                cy="80"
                r={radius}
                fill="transparent"
                stroke={STATUS_COLORS[item.status] || '#64748b'}
                strokeWidth="22"
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 80 80)"
              />
            );
          })}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 700 }}>{total}</span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Leads</span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {data.map((item) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          const color = STATUS_COLORS[item.status] || '#64748b';
          return (
            <div key={item.status}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  marginBottom: 4,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 3,
                      backgroundColor: color,
                      display: 'inline-block',
                    }}
                  />
                  {item.status}
                </span>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                  {item.count} ({pct}%)
                </span>
              </div>
              <div
                style={{
                  height: 7,
                  background: '#f1f5f9',
                  borderRadius: 999,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    backgroundColor: color,
                    borderRadius: 999,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LeadSourceChart({ data = [] }) {
  if (!data.length) {
    return <div className="empty-state">No lead source data available yet.</div>;
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {data.map((item, idx) => {
        const widthPct = Math.round((item.count / maxCount) * 100);
        const color = SOURCE_COLORS[idx % SOURCE_COLORS.length];
        return (
          <div key={item.source}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 13,
                marginBottom: 5,
                gap: 8,
              }}
            >
              <span style={{ fontWeight: 500 }}>{item.source}</span>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                <strong>{item.count}</strong> leads · {item.converted} converted ({item.conversionRate}
                %)
              </span>
            </div>
            <div
              style={{
                height: 10,
                background: '#f1f5f9',
                borderRadius: 999,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${widthPct}%`,
                  height: '100%',
                  backgroundColor: color,
                  borderRadius: 999,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function ScoreTierChart({ data = [] }) {
  if (!data.length) {
    return <div className="empty-state">No scoring data available.</div>;
  }

  const colors = { Hot: '#dc2626', Warm: '#d97706', Cold: '#0284c7' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {data.map((tier) => (
        <div
          key={tier.category}
          style={{
            padding: 12,
            borderRadius: 8,
            border: '1px solid var(--border-color)',
            background: 'var(--bg-subtle)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  backgroundColor: colors[tier.category] || '#64748b',
                }}
              />
              {tier.category} Leads
            </div>
            <div className="table-sub">
              Avg Score: {tier.avgScore}/100 · {tier.converted} converted
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{tier.count}</div>
            <div className="table-sub">{tier.conversionRate}% conv.</div>
          </div>
        </div>
      ))}
    </div>
  );
}
