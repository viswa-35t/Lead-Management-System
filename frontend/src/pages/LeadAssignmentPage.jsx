import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCheck, Users } from 'lucide-react';
import { analyticsApi, leadsApi, usersApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ScoreIndicator, StatusBadge } from '../components/StatusBadge';

export default function LeadAssignmentPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [leads, setLeads] = useState([]);
  const [team, setTeam] = useState([]);
  const [employeeStats, setEmployeeStats] = useState([]);
  const [filterAssignee, setFilterAssignee] = useState('all');
  const [draftAssignments, setDraftAssignments] = useState({});
  const [savingId, setSavingId] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [leadsRes, teamRes, analyticsRes] = await Promise.all([
        leadsApi.getAll({
          assignedTo: filterAssignee,
          limit: 50,
          sortBy: 'score',
          sortOrder: 'desc',
        }),
        usersApi.getTeam(),
        analyticsApi.getDashboard(),
      ]);

      const fetchedLeads = leadsRes.leads || [];
      setLeads(fetchedLeads);
      setTeam(teamRes.users || []);
      setEmployeeStats(analyticsRes.employeePerformance || []);

      const initialDrafts = {};
      fetchedLeads.forEach((item) => {
        initialDrafts[item._id] = item.assignedTo?._id || '';
      });
      setDraftAssignments(initialDrafts);
    } catch (err) {
      toast.error(err.message || 'Failed to load assignment data.');
    } finally {
      setLoading(false);
    }
  }, [filterAssignee, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAssignSave = async (leadId) => {
    setSavingId(leadId);
    try {
      const targetUserId = draftAssignments[leadId] || null;
      const res = await leadsApi.assign(leadId, targetUserId);
      toast.success(res.message);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Assignment failed.');
    } finally {
      setSavingId('');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Lead Assignment &amp; Team Workload</h2>
          <p className="page-subtitle">
            {isAdmin
              ? 'Assign incoming leads or reassign existing opportunities across your sales team.'
              : 'View lead ownership across the sales team and filter leads by assigned representative.'}
          </p>
        </div>
      </div>

      <div className="kpi-grid">
        {employeeStats.map((rep) => (
          <div key={rep._id} className="kpi-card">
            <div>
              <div className="kpi-label">{rep.name}</div>
              <div className="kpi-value">{rep.assignedCount}</div>
              <div className="kpi-hint">
                {rep.activeCount} active · {rep.convertedCount} converted ({rep.conversionRate}%)
              </div>
            </div>
            <div className="kpi-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
              <Users size={18} />
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Assignment Queue</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label htmlFor="assignment-filter" className="field-hint">
              Filter by Owner:
            </label>
            <select
              id="assignment-filter"
              className="form-control filter-select"
              value={filterAssignee}
              onChange={(e) => setFilterAssignee(e.target.value)}
            >
              <option value="all">All Leads</option>
              <option value="unassigned">Unassigned Only</option>
              {team.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Loading assignment queue...</p>
          </div>
        ) : leads.length === 0 ? (
          <div className="empty-state">No leads found for the selected assignment filter.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Company &amp; Source</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Current Assignee</th>
                  {isAdmin && <th>Assign / Reassign To</th>}
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => {
                  const currentId = lead.assignedTo?._id || '';
                  const draftId = draftAssignments[lead._id] ?? currentId;
                  const changed = draftId !== currentId;
                  return (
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
                      <td>
                        <div>{lead.companyName || '—'}</div>
                        <div className="table-sub">{lead.source}</div>
                      </td>
                      <td>
                        <ScoreIndicator score={lead.score} category={lead.scoreCategory} />
                      </td>
                      <td>
                        <StatusBadge status={lead.status} />
                      </td>
                      <td>
                        {lead.assignedTo?.name ? (
                          <span style={{ fontWeight: 500 }}>{lead.assignedTo.name}</span>
                        ) : (
                          <span className="badge badge-lost">Unassigned</span>
                        )}
                      </td>
                      {isAdmin && (
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <select
                              className="form-control"
                              style={{ minWidth: 170, padding: '6px 10px' }}
                              aria-label={`Assign ${lead.customerName}`}
                              value={draftId}
                              onChange={(e) =>
                                setDraftAssignments((prev) => ({
                                  ...prev,
                                  [lead._id]: e.target.value,
                                }))
                              }
                            >
                              <option value="">Unassigned</option>
                              {team.map((member) => (
                                <option key={member._id} value={member._id}>
                                  {member.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={!changed || savingId === lead._id}
                              onClick={() => handleAssignSave(lead._id)}
                            >
                              <UserCheck size={14} />
                              <span>
                                {savingId === lead._id
                                  ? 'Saving...'
                                  : currentId
                                    ? 'Reassign'
                                    : 'Assign'}
                              </span>
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
