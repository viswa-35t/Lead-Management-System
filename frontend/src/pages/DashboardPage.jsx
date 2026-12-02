import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  Percent,
  RefreshCw,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { analyticsApi } from '../services/api';
import { LeadSourceChart, LeadStatusChart } from '../components/Charts';
import { ScoreIndicator, StatusBadge } from '../components/StatusBadge';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsApi.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="loading-state card">
        <div className="spinner" />
        <p>Loading CRM dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error">
        <AlertCircle size={18} />
        <div style={{ flex: 1 }}>
          <strong>Could not load dashboard:</strong> {error}
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadDashboard}>
          Retry
        </button>
      </div>
    );
  }

  const s = data?.summary || {};
  const recentLeads = data?.recentLeads || [];

  const kpiCards = [
    {
      label: 'Total Leads',
      value: s.totalLeads ?? 0,
      hint: `${s.pendingLeads ?? 0} active in pipeline`,
      icon: <Users size={20} />,
      bg: '#eff6ff',
      color: '#2563eb',
    },
    {
      label: 'New Leads',
      value: s.newLeads ?? 0,
      hint: `${s.unassignedLeads ?? 0} unassigned`,
      icon: <Sparkles size={20} />,
      bg: '#f0f9ff',
      color: '#0284c7',
    },
    {
      label: 'Hot Leads',
      value: s.hotLeads ?? 0,
      hint: `Avg score ${s.avgScore ?? 0}/100`,
      icon: <Flame size={20} />,
      bg: '#fef2f2',
      color: '#dc2626',
    },
    {
      label: 'Converted Leads',
      value: s.convertedLeads ?? 0,
      hint: 'Won opportunities',
      icon: <CheckCircle2 size={20} />,
      bg: '#ecfdf5',
      color: '#059669',
    },
    {
      label: 'Lost Leads',
      value: s.lostLeads ?? 0,
      hint: 'Closed lost',
      icon: <XCircle size={20} />,
      bg: '#fef2f2',
      color: '#b91c1c',
    },
    {
      label: 'Conversion Rate',
      value: `${s.conversionRate ?? 0}%`,
      hint: `${s.convertedLeads ?? 0} of ${s.totalLeads ?? 0} leads`,
      icon: <Percent size={20} />,
      bg: '#f5f3ff',
      color: '#7c3aed',
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Sales Pipeline Overview</h2>
          <p className="page-subtitle">
            Real-time lead capture, scoring distribution, and conversion metrics
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={loadDashboard}>
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
          <Link to="/leads/new" className="btn btn-primary">
            Add New Lead
          </Link>
        </div>
      </div>

      <div className="kpi-grid">
        {kpiCards.map((card) => (
          <div key={card.label} className="kpi-card">
            <div>
              <div className="kpi-label">{card.label}</div>
              <div className="kpi-value">{card.value}</div>
              <div className="kpi-hint">{card.hint}</div>
            </div>
            <div className="kpi-icon" style={{ backgroundColor: card.bg, color: card.color }}>
              {card.icon}
            </div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Lead Status Breakdown</h3>
            <Link to="/reports" className="btn btn-ghost btn-sm">
              Full Report
            </Link>
          </div>
          <div className="card-body">
            <LeadStatusChart data={data?.statusChart || []} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Leads by Source</h3>
            <Link to="/leads" className="btn btn-ghost btn-sm">
              View Pipeline
            </Link>
          </div>
          <div className="card-body">
            <LeadSourceChart data={data?.sourceChart || []} />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Leads</h3>
          <Link to="/leads" className="btn btn-secondary btn-sm">
            View All Leads
          </Link>
        </div>

        {recentLeads.length === 0 ? (
          <div className="empty-state">
            No leads captured yet. <Link to="/leads/new" style={{ color: 'var(--primary)', fontWeight: 600 }}>Add your first lead</Link>.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Company</th>
                  <th>Source</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Captured</th>
                </tr>
              </thead>
              <tbody>
                {recentLeads.map((lead) => (
                  <tr key={lead._id}>
                    <td>
                      <Link
                        to={`/leads/${lead._id}`}
                        style={{ fontWeight: 600, color: 'var(--primary)' }}
                      >
                        {lead.customerName}
                      </Link>
                      <div className="table-sub">{lead.email}</div>
                    </td>
                    <td>{lead.companyName || '—'}</td>
                    <td>{lead.source}</td>
                    <td>
                      <ScoreIndicator score={lead.score} category={lead.scoreCategory} />
                    </td>
                    <td>
                      <StatusBadge status={lead.status} />
                    </td>
                    <td>{lead.assignedTo?.name || <span className="table-sub">Unassigned</span>}</td>
                    <td className="table-sub">
                      {new Date(lead.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
