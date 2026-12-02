import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, PlusCircle, Search, Trash2 } from 'lucide-react';
import { leadsApi, usersApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LEAD_SOURCES, LEAD_STATUSES } from '../utils/scoringPreview';
import { ScoreIndicator } from '../components/StatusBadge';

export default function AllLeadsPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [leads, setLeads] = useState([]);
  const [team, setTeam] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    scoreCategory: 'all',
    minScore: '',
    maxScore: '',
    source: 'all',
    assignedTo: 'all',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
    limit: 10,
  });

  useEffect(() => {
    usersApi
      .getTeam()
      .then((res) => setTeam(res.users || []))
      .catch(() => {});
  }, []);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await leadsApi.getAll(filters);
      setLeads(res.leads || []);
      setPagination(res.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load leads.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(fetchLeads, 200);
    return () => clearTimeout(timer);
  }, [fetchLeads]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? value : 1,
    }));
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      status: 'all',
      scoreCategory: 'all',
      minScore: '',
      maxScore: '',
      source: 'all',
      assignedTo: 'all',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      limit: 10,
    });
  };

  const handleQuickStatus = async (leadId, status) => {
    try {
      await leadsApi.updateStatus(leadId, { status });
      toast.success(`Status updated to ${status}.`);
      fetchLeads();
    } catch (err) {
      toast.error(err.message || 'Failed to update status.');
    }
  };

  const handleDelete = async (lead) => {
    if (!window.confirm(`Delete lead "${lead.customerName}"? This cannot be undone.`)) {
      return;
    }
    try {
      await leadsApi.remove(lead._id);
      toast.success('Lead deleted successfully.');
      fetchLeads();
    } catch (err) {
      toast.error(err.message || 'Failed to delete lead.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>All Leads</h2>
          <p className="page-subtitle">
            Search, filter by score or assigned employee, sort, and manage lead conversion status
          </p>
        </div>
        <Link to="/leads/new" className="btn btn-primary">
          <PlusCircle size={16} />
          <span>Add Lead</span>
        </Link>
      </div>

      <div className="card">
        <div className="card-body" style={{ paddingBottom: 12 }}>
          <div className="toolbar">
            <div className="search-box">
              <Search size={15} />
              <input
                type="text"
                className="form-control"
                placeholder="Search name, email, phone, company..."
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
              />
            </div>

            <select
              className="form-control filter-select"
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) => updateFilter('status', e.target.value)}
            >
              <option value="all">All Statuses</option>
              {LEAD_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              className="form-control filter-select"
              aria-label="Filter by score category"
              value={filters.scoreCategory}
              onChange={(e) => updateFilter('scoreCategory', e.target.value)}
            >
              <option value="all">All Score Tiers</option>
              <option value="Hot">Hot (70-100)</option>
              <option value="Warm">Warm (40-69)</option>
              <option value="Cold">Cold (0-39)</option>
            </select>

            <select
              className="form-control filter-select"
              aria-label="Filter by assigned employee"
              value={filters.assignedTo}
              onChange={(e) => updateFilter('assignedTo', e.target.value)}
            >
              <option value="all">All Assignees</option>
              <option value="unassigned">Unassigned</option>
              {team.map((member) => (
                <option key={member._id} value={member._id}>
                  {member.name}
                </option>
              ))}
            </select>

            <select
              className="form-control filter-select"
              aria-label="Filter by source"
              value={filters.source}
              onChange={(e) => updateFilter('source', e.target.value)}
            >
              <option value="all">All Sources</option>
              {LEAD_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>

          <div className="toolbar" style={{ marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="field-hint">Score:</span>
              <input
                type="number"
                min="0"
                max="100"
                className="form-control"
                style={{ width: 82 }}
                placeholder="Min"
                value={filters.minScore}
                onChange={(e) => updateFilter('minScore', e.target.value)}
              />
              <span>–</span>
              <input
                type="number"
                min="0"
                max="100"
                className="form-control"
                style={{ width: 82 }}
                placeholder="Max"
                value={filters.maxScore}
                onChange={(e) => updateFilter('maxScore', e.target.value)}
              />
            </div>

            <select
              className="form-control filter-select"
              aria-label="Sort leads"
              value={`${filters.sortBy}:${filters.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split(':');
                setFilters((prev) => ({ ...prev, sortBy, sortOrder, page: 1 }));
              }}
            >
              <option value="createdAt:desc">Sort: Newest First</option>
              <option value="createdAt:asc">Sort: Oldest First</option>
              <option value="score:desc">Sort: Highest Score</option>
              <option value="score:asc">Sort: Lowest Score</option>
              <option value="customerName:asc">Sort: Name (A–Z)</option>
            </select>

            <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
              Reset Filters
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-error" style={{ margin: '0 20px 16px' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Loading leads...</p>
          </div>
        ) : leads.length === 0 ? (
          <div className="empty-state">
            No leads match your current filters.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Phone</th>
                  <th>Company</th>
                  <th>Source</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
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
                    <td>{lead.phone}</td>
                    <td>{lead.companyName || '—'}</td>
                    <td>{lead.source}</td>
                    <td>
                      <ScoreIndicator score={lead.score} category={lead.scoreCategory} />
                    </td>
                    <td>
                      <select
                        className="form-control"
                        style={{ padding: '4px 8px', fontSize: 12, minWidth: 118 }}
                        aria-label={`Change status for ${lead.customerName}`}
                        value={lead.status}
                        onChange={(e) => handleQuickStatus(lead._id, e.target.value)}
                      >
                        {LEAD_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      {lead.assignedTo?.name ? (
                        <span>{lead.assignedTo.name}</span>
                      ) : (
                        <span className="table-sub">Unassigned</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <Link
                        to={`/leads/${lead._id}`}
                        className="btn btn-secondary btn-sm"
                        style={{ marginRight: isAdmin ? 6 : 0 }}
                      >
                        <Eye size={14} />
                        <span>Details</span>
                      </Link>
                      {isAdmin && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(lead)}
                          aria-label={`Delete ${lead.customerName}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pagination">
          <div className="table-sub">
            Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total leads)
          </div>
          <div className="pagination-controls">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pagination.page <= 1}
              onClick={() => updateFilter('page', pagination.page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => updateFilter('page', pagination.page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
