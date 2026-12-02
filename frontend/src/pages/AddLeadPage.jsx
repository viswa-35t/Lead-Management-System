import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Flame, Save } from 'lucide-react';
import { leadsApi, usersApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  BUDGET_RANGES,
  COMPANY_SIZES,
  ENGAGEMENT_LEVELS,
  INTEREST_LEVELS,
  LEAD_SOURCES,
  previewLeadScore,
} from '../utils/scoringPreview';
import { ScoreCategoryBadge } from '../components/StatusBadge';

export default function AddLeadPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [scoringConfig, setScoringConfig] = useState(null);
  const [team, setTeam] = useState([]);
  const [form, setForm] = useState({
    customerName: '',
    email: '',
    phone: '',
    companyName: '',
    companySize: 'unknown',
    industry: '',
    jobTitle: '',
    source: 'Website',
    requirements: '',
    budget: '',
    budgetRange: 'unspecified',
    interestLevel: 'medium',
    engagementLevel: 'low',
    assignedTo: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    leadsApi
      .getScoringConfig()
      .then((res) => setScoringConfig(res.config))
      .catch(() => {});
    if (isAdmin) {
      usersApi
        .getTeam()
        .then((res) => setTeam(res.users || []))
        .catch(() => {});
    }
  }, [isAdmin]);

  const liveScore = previewLeadScore(form, scoringConfig);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (submitError) setSubmitError('');
  };

  const validate = () => {
    const errors = {};
    if (!form.customerName.trim() || form.customerName.trim().length < 2) {
      errors.customerName = 'Customer name must be at least 2 characters.';
    }
    if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    const digits = form.phone.replace(/\D/g, '');
    if (!form.phone.trim() || digits.length < 7) {
      errors.phone = 'Phone number must contain at least 7 digits.';
    }
    if (!form.requirements.trim() || form.requirements.trim().length < 3) {
      errors.requirements = 'Please describe customer requirements (min 3 characters).';
    }
    if (form.budget !== '' && Number(form.budget) < 0) {
      errors.budget = 'Budget cannot be negative.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = {
        ...form,
        budget: form.budget === '' ? 0 : Number(form.budget),
        assignedTo: form.assignedTo || undefined,
      };
      const res = await leadsApi.create(payload);
      toast.success(
        `Lead "${res.lead.customerName}" created (Score: ${res.lead.score}/100 - ${res.lead.scoreCategory}).`
      );
      navigate(`/leads/${res.lead._id}`);
    } catch (err) {
      setSubmitError(err.message || 'Could not create lead.');
      toast.error(err.message || 'Could not create lead.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Capture New Lead</h2>
          <p className="page-subtitle">
            Duplicate emails and phone numbers are automatically blocked; scores update automatically.
          </p>
        </div>
      </div>

      <div className="detail-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Lead Information &amp; Qualification</h3>
          </div>
          <div className="card-body">
            {submitError && (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="customerName">
                    Customer Name <span className="required-star">*</span>
                  </label>
                  <input
                    id="customerName"
                    name="customerName"
                    type="text"
                    className={`form-control ${fieldErrors.customerName ? 'is-invalid' : ''}`}
                    placeholder="e.g. Marcus Vance"
                    value={form.customerName}
                    onChange={handleChange}
                  />
                  {fieldErrors.customerName && (
                    <span className="field-error">{fieldErrors.customerName}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="email">
                    Email Address <span className="required-star">*</span>
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                    placeholder="e.g. marcus@company.com"
                    value={form.email}
                    onChange={handleChange}
                  />
                  {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="phone">
                    Phone Number <span className="required-star">*</span>
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    className={`form-control ${fieldErrors.phone ? 'is-invalid' : ''}`}
                    placeholder="e.g. +1 415-555-0199"
                    value={form.phone}
                    onChange={handleChange}
                  />
                  {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="source">
                    Lead Source <span className="required-star">*</span>
                  </label>
                  <select
                    id="source"
                    name="source"
                    className="form-control"
                    value={form.source}
                    onChange={handleChange}
                  >
                    {LEAD_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="companyName">
                    Company Name
                  </label>
                  <input
                    id="companyName"
                    name="companyName"
                    type="text"
                    className="form-control"
                    placeholder="e.g. Apex Cloud Technologies"
                    value={form.companyName}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="companySize">
                    Company Size
                  </label>
                  <select
                    id="companySize"
                    name="companySize"
                    className="form-control"
                    value={form.companySize}
                    onChange={handleChange}
                  >
                    {COMPANY_SIZES.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="industry">
                    Industry
                  </label>
                  <input
                    id="industry"
                    name="industry"
                    type="text"
                    className="form-control"
                    placeholder="e.g. SaaS, Healthcare, FinTech"
                    value={form.industry}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="jobTitle">
                    Job Title / Role
                  </label>
                  <input
                    id="jobTitle"
                    name="jobTitle"
                    type="text"
                    className="form-control"
                    placeholder="e.g. VP of Sales"
                    value={form.jobTitle}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="budget">
                    Estimated Budget (USD)
                  </label>
                  <input
                    id="budget"
                    name="budget"
                    type="number"
                    min="0"
                    className={`form-control ${fieldErrors.budget ? 'is-invalid' : ''}`}
                    placeholder="e.g. 25000"
                    value={form.budget}
                    onChange={handleChange}
                  />
                  {fieldErrors.budget && <span className="field-error">{fieldErrors.budget}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="budgetRange">
                    Budget Tier (if exact unknown)
                  </label>
                  <select
                    id="budgetRange"
                    name="budgetRange"
                    className="form-control"
                    value={form.budgetRange}
                    onChange={handleChange}
                  >
                    {BUDGET_RANGES.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="interestLevel">
                    Customer Interest Level
                  </label>
                  <select
                    id="interestLevel"
                    name="interestLevel"
                    className="form-control"
                    value={form.interestLevel}
                    onChange={handleChange}
                  >
                    {INTEREST_LEVELS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="engagementLevel">
                    Engagement Level
                  </label>
                  <select
                    id="engagementLevel"
                    name="engagementLevel"
                    className="form-control"
                    value={form.engagementLevel}
                    onChange={handleChange}
                  >
                    {ENGAGEMENT_LEVELS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {isAdmin && (
                  <div className="form-group full-width">
                    <label className="form-label" htmlFor="assignedTo">
                      Assign to Team Member (Optional)
                    </label>
                    <select
                      id="assignedTo"
                      name="assignedTo"
                      className="form-control"
                      value={form.assignedTo}
                      onChange={handleChange}
                    >
                      <option value="">Leave Unassigned</option>
                      {team.map((member) => (
                        <option key={member._id} value={member._id}>
                          {member.name} ({member.role}) — {member.department}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="form-group full-width">
                  <label className="form-label" htmlFor="requirements">
                    Customer Requirements <span className="required-star">*</span>
                  </label>
                  <textarea
                    id="requirements"
                    name="requirements"
                    rows={4}
                    className={`form-control ${fieldErrors.requirements ? 'is-invalid' : ''}`}
                    placeholder="Describe the customer's project scope, timeline, and requirements..."
                    value={form.requirements}
                    onChange={handleChange}
                  />
                  {fieldErrors.requirements && (
                    <span className="field-error">{fieldErrors.requirements}</span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate('/leads')}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <Save size={16} />
                  <span>{submitting ? 'Saving Lead...' : 'Save Lead'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        <div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Flame size={17} color="#dc2626" />
                Live Lead Score Preview
              </h3>
              <ScoreCategoryBadge category={liveScore.scoreCategory} />
            </div>
            <div className="card-body">
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <div style={{ fontSize: 38, fontWeight: 700, lineHeight: 1.1 }}>
                  {liveScore.score}
                  <span style={{ fontSize: 16, color: 'var(--text-muted)', fontWeight: 500 }}>
                    /100
                  </span>
                </div>
                <p className="field-hint" style={{ marginTop: 6 }}>
                  Hot: 70–100 · Warm: 40–69 · Cold: 0–39
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { label: 'Budget Fit', pts: liveScore.breakdown.budgetPoints, max: 30 },
                  { label: 'Interest Level', pts: liveScore.breakdown.interestPoints, max: 30 },
                  { label: 'Company Details', pts: liveScore.breakdown.companyPoints, max: 20 },
                  { label: 'Engagement', pts: liveScore.breakdown.engagementPoints, max: 20 },
                ].map((item) => (
                  <div key={item.label}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        marginBottom: 4,
                      }}
                    >
                      <span>{item.label}</span>
                      <strong>
                        {item.pts} / {item.max}
                      </strong>
                    </div>
                    <div
                      style={{
                        height: 6,
                        background: '#f1f5f9',
                        borderRadius: 999,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.round((item.pts / item.max) * 100)}%`,
                          height: '100%',
                          backgroundColor: 'var(--primary)',
                          borderRadius: 999,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="alert alert-info" style={{ marginTop: 18, marginBottom: 0 }}>
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Scores are automatically calculated and stored on the server when the lead is saved.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
