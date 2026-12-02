import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Edit3,
  Mail,
  MessageSquarePlus,
  Phone,
  RefreshCw,
  Save,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { leadsApi, usersApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  BUDGET_RANGES,
  COMPANY_SIZES,
  ENGAGEMENT_LEVELS,
  INTEREST_LEVELS,
  LEAD_SOURCES,
  LEAD_STATUSES,
} from '../utils/scoringPreview';
import { ScoreCategoryBadge, StatusBadge } from '../components/StatusBadge';

export default function LeadDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [lead, setLead] = useState(null);
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  const [nextStatus, setNextStatus] = useState('New');
  const [lostReason, setLostReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [selectedAssignee, setSelectedAssignee] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  const loadLead = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await leadsApi.getById(id);
      const item = res.lead;
      setLead(item);
      setNextStatus(item.status);
      setLostReason(item.lostReason || '');
      setSelectedAssignee(item.assignedTo?._id || '');
      setEditForm({
        customerName: item.customerName || '',
        email: item.email || '',
        phone: item.phone || '',
        companyName: item.companyName || '',
        companySize: item.companySize || 'unknown',
        industry: item.industry || '',
        jobTitle: item.jobTitle || '',
        source: item.source || 'Website',
        requirements: item.requirements || '',
        budget: item.budget ?? 0,
        budgetRange: item.budgetRange || 'unspecified',
        interestLevel: item.interestLevel || 'medium',
        engagementLevel: item.engagementLevel || 'low',
      });
    } catch (err) {
      setError(err.message || 'Could not load lead details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadLead();
    if (isAdmin) {
      usersApi
        .getTeam()
        .then((res) => setTeam(res.users || []))
        .catch(() => {});
    }
  }, [loadLead, isAdmin]);

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const res = await leadsApi.update(id, editForm);
      setLead(res.lead);
      setIsEditing(false);
      toast.success('Lead updated and score recalculated.');
    } catch (err) {
      toast.error(err.message || 'Failed to update lead.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setUpdatingStatus(true);
    try {
      const res = await leadsApi.updateStatus(id, {
        status: nextStatus,
        lostReason: nextStatus === 'Lost' ? lostReason : undefined,
      });
      setLead(res.lead);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message || 'Failed to update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    setAssigning(true);
    try {
      const res = await leadsApi.assign(id, selectedAssignee || null);
      setLead(res.lead);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message || 'Failed to update assignment.');
    } finally {
      setAssigning(false);
    }
  };

  const handleRecalculate = async () => {
    try {
      const res = await leadsApi.recalculateScore(id);
      setLead(res.lead);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message || 'Could not recalculate score.');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setAddingNote(true);
    try {
      const res = await leadsApi.addNote(id, noteText.trim());
      setLead(res.lead);
      setNoteText('');
      toast.success('Follow-up note added.');
    } catch (err) {
      toast.error(err.message || 'Failed to add note.');
    } finally {
      setAddingNote(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Permanently delete lead "${lead.customerName}"?`)) return;
    try {
      await leadsApi.remove(id);
      toast.success('Lead deleted.');
      navigate('/leads');
    } catch (err) {
      toast.error(err.message || 'Failed to delete lead.');
    }
  };

  if (loading) {
    return (
      <div className="loading-state card">
        <div className="spinner" />
        <p>Loading lead details...</p>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="card card-body">
        <div className="alert alert-error">{error || 'Lead not found.'}</div>
        <Link to="/leads" className="btn btn-secondary">
          <ArrowLeft size={16} />
          Back to All Leads
        </Link>
      </div>
    );
  }

  const breakdown = lead.scoreBreakdown || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <Link
            to="/leads"
            className="btn btn-ghost btn-sm"
            style={{ paddingLeft: 0, marginBottom: 6 }}
          >
            <ArrowLeft size={15} />
            <span>Back to All Leads</span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>{lead.customerName}</h2>
            <StatusBadge status={lead.status} />
            <ScoreCategoryBadge category={lead.scoreCategory} />
          </div>
          <p className="page-subtitle" style={{ marginTop: 4 }}>
            Captured via {lead.source} on {new Date(lead.createdAt).toLocaleString()}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setIsEditing((prev) => !prev)}
          >
            <Edit3 size={15} />
            <span>{isEditing ? 'Cancel Edit' : 'Edit Lead'}</span>
          </button>
          {isAdmin && (
            <button type="button" className="btn btn-danger" onClick={handleDelete}>
              <Trash2 size={15} />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      <div className="detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                {isEditing ? 'Edit Lead Details' : 'Customer Profile & Requirements'}
              </h3>
            </div>
            <div className="card-body">
              {isEditing ? (
                <form onSubmit={handleSaveEdit}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label className="form-label">Customer Name</label>
                      <input
                        className="form-control"
                        value={editForm.customerName}
                        onChange={(e) =>
                          setEditForm((p) => ({ ...p, customerName: e.target.value }))
                        }
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input
                        type="email"
                        className="form-control"
                        value={editForm.email}
                        onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input
                        className="form-control"
                        value={editForm.phone}
                        onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Source</label>
                      <select
                        className="form-control"
                        value={editForm.source}
                        onChange={(e) => setEditForm((p) => ({ ...p, source: e.target.value }))}
                      >
                        {LEAD_SOURCES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Company Name</label>
                      <input
                        className="form-control"
                        value={editForm.companyName}
                        onChange={(e) =>
                          setEditForm((p) => ({ ...p, companyName: e.target.value }))
                        }
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Company Size</label>
                      <select
                        className="form-control"
                        value={editForm.companySize}
                        onChange={(e) =>
                          setEditForm((p) => ({ ...p, companySize: e.target.value }))
                        }
                      >
                        {COMPANY_SIZES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Industry</label>
                      <input
                        className="form-control"
                        value={editForm.industry}
                        onChange={(e) => setEditForm((p) => ({ ...p, industry: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Job Title</label>
                      <input
                        className="form-control"
                        value={editForm.jobTitle}
                        onChange={(e) => setEditForm((p) => ({ ...p, jobTitle: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Budget (USD)</label>
                      <input
                        type="number"
                        min="0"
                        className="form-control"
                        value={editForm.budget}
                        onChange={(e) => setEditForm((p) => ({ ...p, budget: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Budget Tier</label>
                      <select
                        className="form-control"
                        value={editForm.budgetRange}
                        onChange={(e) =>
                          setEditForm((p) => ({ ...p, budgetRange: e.target.value }))
                        }
                      >
                        {BUDGET_RANGES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Interest Level</label>
                      <select
                        className="form-control"
                        value={editForm.interestLevel}
                        onChange={(e) =>
                          setEditForm((p) => ({ ...p, interestLevel: e.target.value }))
                        }
                      >
                        {INTEREST_LEVELS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Engagement Level</label>
                      <select
                        className="form-control"
                        value={editForm.engagementLevel}
                        onChange={(e) =>
                          setEditForm((p) => ({ ...p, engagementLevel: e.target.value }))
                        }
                      >
                        {ENGAGEMENT_LEVELS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group full-width">
                      <label className="form-label">Requirements</label>
                      <textarea
                        rows={4}
                        className="form-control"
                        value={editForm.requirements}
                        onChange={(e) =>
                          setEditForm((p) => ({ ...p, requirements: e.target.value }))
                        }
                        required
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setIsEditing(false)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={savingEdit}>
                      <Save size={15} />
                      <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="form-grid">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Mail size={16} color="var(--text-muted)" />
                      <div>
                        <div className="table-sub">Email</div>
                        <div style={{ fontWeight: 500 }}>{lead.email}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Phone size={16} color="var(--text-muted)" />
                      <div>
                        <div className="table-sub">Phone</div>
                        <div style={{ fontWeight: 500 }}>{lead.phone}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Building2 size={16} color="var(--text-muted)" />
                      <div>
                        <div className="table-sub">Company</div>
                        <div style={{ fontWeight: 500 }}>
                          {lead.companyName || 'Not specified'}
                          {lead.industry ? ` · ${lead.industry}` : ''}
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="table-sub">Job Title &amp; Budget</div>
                      <div style={{ fontWeight: 500 }}>
                        {lead.jobTitle || 'Unspecified role'} ·{' '}
                        {lead.budget > 0 ? `$${Number(lead.budget).toLocaleString()}` : lead.budgetRange}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: 14,
                      background: 'var(--bg-subtle)',
                      borderRadius: 8,
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <div className="table-sub" style={{ marginBottom: 4 }}>
                      Requirements
                    </div>
                    <div style={{ whiteSpace: 'pre-wrap' }}>{lead.requirements}</div>
                  </div>

                  {lead.status === 'Lost' && lead.lostReason && (
                    <div className="alert alert-error" style={{ marginBottom: 0 }}>
                      <strong>Lost Reason:</strong> {lead.lostReason}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Follow-Up Notes &amp; Activity Log</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleAddNote} style={{ marginBottom: 20 }}>
                <div className="form-group" style={{ marginBottom: 10 }}>
                  <label className="form-label" htmlFor="lead-note">
                    Add Follow-Up Note
                  </label>
                  <textarea
                    id="lead-note"
                    rows={2}
                    className="form-control"
                    placeholder="Log call summary, next steps, or proposal feedback..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={addingNote || !noteText.trim()}
                >
                  <MessageSquarePlus size={14} />
                  <span>{addingNote ? 'Adding...' : 'Add Note'}</span>
                </button>
              </form>

              <div className="grid-2" style={{ marginBottom: 0 }}>
                <div>
                  <h4 style={{ margin: '0 0 10px', fontSize: 13 }}>Notes ({lead.notes?.length || 0})</h4>
                  {!lead.notes?.length ? (
                    <p className="field-hint">No notes logged yet.</p>
                  ) : (
                    <div className="timeline">
                      {lead.notes.map((n) => (
                        <div key={n._id} className="timeline-item">
                          <div className="timeline-meta">
                            <strong>{n.authorName || 'Team Member'}</strong>
                            <span>{new Date(n.createdAt).toLocaleString()}</span>
                          </div>
                          <div>{n.text}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 style={{ margin: '0 0 10px', fontSize: 13 }}>
                    Activity History ({lead.activities?.length || 0})
                  </h4>
                  {!lead.activities?.length ? (
                    <p className="field-hint">No recorded activities.</p>
                  ) : (
                    <div className="timeline">
                      {[...lead.activities].reverse().map((act) => (
                        <div key={act._id} className="timeline-item">
                          <div className="timeline-meta">
                            <strong>{act.action}</strong>
                            <span>{new Date(act.createdAt).toLocaleString()}</span>
                          </div>
                          <div>
                            {act.description} —{' '}
                            <span className="table-sub">{act.performedByName}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Lead Score</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleRecalculate}
              >
                <RefreshCw size={13} />
                <span>Recalculate</span>
              </button>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div style={{ fontSize: 32, fontWeight: 700 }}>
                  {lead.score}
                  <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>/100</span>
                </div>
                <ScoreCategoryBadge category={lead.scoreCategory} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { label: 'Budget', value: breakdown.budgetPoints ?? 0, max: 30 },
                  { label: 'Customer Interest', value: breakdown.interestPoints ?? 0, max: 30 },
                  { label: 'Company Details', value: breakdown.companyPoints ?? 0, max: 20 },
                  { label: 'Engagement Level', value: breakdown.engagementPoints ?? 0, max: 20 },
                ].map((item) => (
                  <div key={item.label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span>{item.label}</span>
                      <strong>
                        {item.value} / {item.max}
                      </strong>
                    </div>
                    <div style={{ height: 6, background: '#f1f5f9', borderRadius: 999, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.round((item.value / item.max) * 100)}%`,
                          height: '100%',
                          backgroundColor: 'var(--primary)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Conversion Status</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleStatusUpdate}>
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <label className="form-label" htmlFor="status-select">
                    Pipeline Stage
                  </label>
                  <select
                    id="status-select"
                    className="form-control"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                  >
                    {LEAD_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {nextStatus === 'Lost' && (
                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label className="form-label" htmlFor="lost-reason">
                      Lost Reason
                    </label>
                    <input
                      id="lost-reason"
                      type="text"
                      className="form-control"
                      placeholder="e.g. Budget constraints, chose competitor"
                      value={lostReason}
                      onChange={(e) => setLostReason(e.target.value)}
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  disabled={updatingStatus}
                >
                  {updatingStatus ? 'Updating...' : 'Update Status'}
                </button>
              </form>

              {lead.convertedAt && (
                <p className="field-hint" style={{ marginTop: 10, marginBottom: 0 }}>
                  Converted on {new Date(lead.convertedAt).toLocaleString()}
                </p>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserCheck size={16} />
                Assigned Owner
              </h3>
            </div>
            <div className="card-body">
              <div style={{ marginBottom: isAdmin ? 14 : 0 }}>
                {lead.assignedTo ? (
                  <div>
                    <div style={{ fontWeight: 600 }}>{lead.assignedTo.name}</div>
                    <div className="table-sub">
                      {lead.assignedTo.email} · {lead.assignedTo.department}
                    </div>
                  </div>
                ) : (
                  <span className="table-sub">Currently unassigned</span>
                )}
              </div>

              {isAdmin && (
                <form onSubmit={handleAssign}>
                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label className="form-label" htmlFor="assign-owner">
                      {lead.assignedTo ? 'Reassign Employee' : 'Assign Employee'}
                    </label>
                    <select
                      id="assign-owner"
                      className="form-control"
                      value={selectedAssignee}
                      onChange={(e) => setSelectedAssignee(e.target.value)}
                    >
                      <option value="">Unassigned</option>
                      {team.map((member) => (
                        <option key={member._id} value={member._id}>
                          {member.name} ({member.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="btn btn-secondary btn-block"
                    disabled={assigning}
                  >
                    {assigning
                      ? 'Saving...'
                      : lead.assignedTo
                        ? 'Reassign Lead'
                        : 'Assign Lead'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
