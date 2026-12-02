import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Download, Percent, TrendingUp, Users } from 'lucide-react';
import { analyticsApi } from '../services/api';
import { LeadSourceChart, LeadStatusChart, ScoreTierChart } from '../components/Charts';

export default function ReportsAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    analyticsApi
      .getDashboard()
      .then((res) => setData(res))
      .catch((err) => setError(err.message || 'Failed to load analytics report.'))
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Leads', data.summary.totalLeads],
      ['Converted Leads', data.summary.convertedLeads],
      ['Pending Leads', data.summary.pendingLeads],
      ['Lost Leads', data.summary.lostLeads],
      ['Conversion Rate (%)', data.summary.conversionRate],
      ['Average Lead Score', data.summary.avgScore],
      [],
      ['Employee', 'Role', 'Assigned Leads', 'Active Leads', 'Hot Leads', 'Converted', 'Conversion Rate (%)'],
      ...(data.employeePerformance || []).map((emp) => [
        emp.name,
        emp.role,
        emp.assignedCount,
        emp.activeCount,
        emp.hotCount,
        emp.convertedCount,
        emp.conversionRate,
      ]),
    ];

    const csvContent = rows
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lead-analytics-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="loading-state card">
        <div className="spinner" />
        <p>Generating analytics reports...</p>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  const s = data?.summary || {};
  const employees = data?.employeePerformance || [];
  const monthly = data?.monthlyTrend || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Reports &amp; Conversion Analytics</h2>
          <p className="page-subtitle">
            Track conversion performance across pipeline stages, sources, score tiers, and sales reps
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={exportCsv}>
          <Download size={15} />
          <span>Export CSV Report</span>
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Leads</div>
            <div className="kpi-value">{s.totalLeads ?? 0}</div>
            <div className="kpi-hint">All captured inquiries</div>
          </div>
          <div className="kpi-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
            <Users size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Converted Leads</div>
            <div className="kpi-value">{s.convertedLeads ?? 0}</div>
            <div className="kpi-hint">Successfully closed</div>
          </div>
          <div className="kpi-icon" style={{ backgroundColor: '#ecfdf5', color: '#059669' }}>
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Pending Leads</div>
            <div className="kpi-value">{s.pendingLeads ?? 0}</div>
            <div className="kpi-hint">New, Contacted, Qualified</div>
          </div>
          <div className="kpi-icon" style={{ backgroundColor: '#fffbeb', color: '#d97706' }}>
            <Clock size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Conversion Rate</div>
            <div className="kpi-value">{s.conversionRate ?? 0}%</div>
            <div className="kpi-hint">Avg Score: {s.avgScore ?? 0}/100</div>
          </div>
          <div className="kpi-icon" style={{ backgroundColor: '#f5f3ff', color: '#7c3aed' }}>
            <Percent size={20} />
          </div>
        </div>
      </div>

      <div className="grid-3">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Pipeline Status Distribution</h3>
          </div>
          <div className="card-body">
            <LeadStatusChart data={data?.statusChart || []} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Source Effectiveness</h3>
          </div>
          <div className="card-body">
            <LeadSourceChart data={data?.sourceChart || []} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Score Tier Conversion</h3>
          </div>
          <div className="card-body">
            <ScoreTierChart data={data?.scoreCategoryChart || []} />
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Sales Team Performance</h3>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Team Member</th>
                  <th>Assigned</th>
                  <th>Active</th>
                  <th>Hot Leads</th>
                  <th>Converted</th>
                  <th>Conv. Rate</th>
                </tr>
              </thead>
              <tbody>
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="empty-state">
                      No active team members found.
                    </td>
                  </tr>
                ) : (
                  employees.map((emp) => (
                    <tr key={emp._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{emp.name}</div>
                        <div className="table-sub">
                          {emp.role} · {emp.department}
                        </div>
                      </td>
                      <td>{emp.assignedCount}</td>
                      <td>{emp.activeCount}</td>
                      <td>{emp.hotCount}</td>
                      <td>{emp.convertedCount}</td>
                      <td>
                        <strong>{emp.conversionRate}%</strong>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <TrendingUp size={16} />
              Monthly Capture &amp; Conversion
            </h3>
          </div>
          <div className="card-body">
            {monthly.length === 0 ? (
              <div className="empty-state">No monthly trend data yet.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Leads Captured</th>
                      <th>Converted</th>
                      <th>Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthly.map((m) => {
                      const rate = m.total > 0 ? ((m.converted / m.total) * 100).toFixed(1) : '0.0';
                      return (
                        <tr key={m.label}>
                          <td style={{ fontWeight: 600 }}>{m.label}</td>
                          <td>{m.total}</td>
                          <td>{m.converted}</td>
                          <td>{rate}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
