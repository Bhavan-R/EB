import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Brain,
  Copy,
  FileAudio,
  Image as ImageIcon,
  MessageSquarePlus,
  ShieldAlert,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatusTimeline from '../components/complaints/StatusTimeline';
import { PriorityBadge, StatusBadge } from '../components/common/Badges';
import { useAuth, useToast } from '../hooks/useAppHooks';
import { resolveBackendAssetUrl } from '../services/api';
import { complaintService } from '../services/complaintService';
import { COMPLAINT_STATUSES } from '../utils/constants';
import { formatDateTime, formatSlaCountdown, getApiErrorMessage } from '../utils/formatters';

export default function ComplaintDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const isStaff = user?.role === 'official' || user?.role === 'admin';

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [humanVerified, setHumanVerified] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  const [remarkText, setRemarkText] = useState('');
  const [isInternalRemark, setIsInternalRemark] = useState(false);
  const [savingRemark, setSavingRemark] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await complaintService.getById(id);
      setComplaint(data);
      setNewStatus(data.status);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load complaint details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    setSavingStatus(true);
    try {
      const updated = await complaintService.updateStatus(id, {
        status: newStatus,
        note: statusNote.trim() || undefined,
        rejection_reason: newStatus === 'Rejected' ? rejectionReason.trim() : undefined,
        human_safety_verified: humanVerified,
      });
      setComplaint(updated);
      setStatusNote('');
      setRejectionReason('');
      showToast(`Status updated to ${updated.status}`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update status.'), 'error');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleRemarkSubmit = async (e) => {
    e.preventDefault();
    if (!remarkText.trim()) return;
    setSavingRemark(true);
    try {
      await complaintService.addRemark(id, {
        remark: remarkText.trim(),
        is_internal: isInternalRemark,
      });
      setRemarkText('');
      showToast('Remark recorded.', 'success');
      load();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not add remark.'), 'error');
    } finally {
      setSavingRemark(false);
    }
  };

  const handleDuplicateReview = async (nextState) => {
    try {
      const updated = await complaintService.reviewDuplicate(id, {
        duplicate_status: nextState,
        note: `Reviewed by ${user.full_name}`,
      });
      setComplaint(updated);
      showToast(`Duplicate status updated to ${nextState}.`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <AppLayout
      title={complaint ? complaint.reference_number : 'Complaint Details'}
      subtitle={complaint ? `${complaint.category} · ${complaint.district}` : 'Loading grievance record'}
      actions={
        <Link to="/complaints" className="btn-secondary py-2 text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to List
        </Link>
      }
    >
      {loading && <LoadingSpinner label="Fetching complaint record…" />}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && complaint && (
        <div className="grid gap-6 xl:grid-cols-3">
          {/* Left 2 columns */}
          <div className="space-y-6 xl:col-span-2">
            {/* Priority 0 warning */}
            {complaint.priority === 0 && (
              <div className="flex items-start gap-3 rounded-card border border-red-300 bg-red-50 p-4 text-sm text-red-900">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div>
                  <p className="font-bold">Priority 0 Safety Emergency</p>
                  <p className="mt-0.5 text-xs">
                    {complaint.requires_human_verification
                      ? 'Pending explicit human field safety verification. AI cannot auto-close or dismiss this incident.'
                      : 'Safety verification has been completed by authorized personnel.'}
                  </p>
                </div>
              </div>
            )}

            {/* Main details card */}
            <div className="surface-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={complaint.priority} />
                  <StatusBadge status={complaint.status} />
                  {complaint.is_sample_data && (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                      Sample Record
                    </span>
                  )}
                </div>
                <span className="text-xs font-semibold text-slate-600">
                  SLA: {formatSlaCountdown(complaint.sla_due_at, complaint.status, complaint.sla_breached)}
                </span>
              </div>

              <h2 className="mt-4 text-lg font-bold text-navy-900">{complaint.category}</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {complaint.description}
              </p>

              {complaint.translated_description && (
                <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50/60 p-3 text-xs text-navy-800">
                  <span className="font-bold">English Summary (AI-assisted): </span>
                  {complaint.translated_description}
                </div>
              )}

              {complaint.rejection_reason && (
                <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                  <span className="font-bold">Rejection Reason: </span>
                  {complaint.rejection_reason}
                </div>
              )}

              <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Consumer</dt>
                  <dd className="mt-0.5 font-medium text-navy-900">
                    {complaint.consumer_name}
                    {complaint.consumer_number ? ` (${complaint.consumer_number})` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Phone</dt>
                  <dd className="mt-0.5 font-mono text-navy-900">{complaint.phone}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Location</dt>
                  <dd className="mt-0.5 text-navy-900">{complaint.location_text}, {complaint.district}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Division</dt>
                  <dd className="mt-0.5 text-navy-900">{complaint.division?.name || 'Pending assignment'}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Coordinates / DTR</dt>
                  <dd className="mt-0.5 font-mono text-xs text-slate-700">
                    {complaint.latitude != null ? `${complaint.latitude}, ${complaint.longitude}` : 'Not provided'}
                    {complaint.dtr_identifier ? ` · DTR: ${complaint.dtr_identifier}` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">Submitted At</dt>
                  <dd className="mt-0.5 text-navy-900">{formatDateTime(complaint.created_at)}</dd>
                </div>
              </dl>
            </div>

            {/* Master Incident / Duplicate linkage */}
            {complaint.master_incident && (
              <div className="surface-card border-amber-200 bg-amber-50/40 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-amber-900">
                    <Copy className="h-4 w-4" />
                    Linked Master Incident: {complaint.master_incident.incident_code}
                  </h3>
                  <span className="rounded bg-white px-2 py-0.5 text-xs font-semibold capitalize text-amber-800 border border-amber-200">
                    {complaint.duplicate_status.replace('_', ' ')}
                    {complaint.duplicate_score != null ? ` (${Math.round(complaint.duplicate_score * 100)}%)` : ''}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-amber-900">
                  {complaint.master_incident.title} — {complaint.master_incident.complaint_count} individual consumer
                  reports preserved under this cluster.
                </p>
                {isStaff && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleDuplicateReview('confirmed_duplicate')}
                      className="rounded-md bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                    >
                      Confirm Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateReview('unique')}
                      className="rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      Mark Unique
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Attachments */}
            {complaint.attachments?.length > 0 && (
              <div className="surface-card p-6">
                <h3 className="text-base font-bold text-navy-900">Uploaded Evidence</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {complaint.attachments.map((att) => {
                    const url = resolveBackendAssetUrl(att.file_path);
                    return (
                      <div key={att.id} className="rounded-lg border border-slate-200 p-3">
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-navy-800">
                          {att.file_type === 'image' ? (
                            <ImageIcon className="h-4 w-4 text-electric-600" />
                          ) : (
                            <FileAudio className="h-4 w-4 text-electric-600" />
                          )}
                          <span className="truncate">{att.original_filename}</span>
                        </div>
                        {att.file_type === 'image' ? (
                          <img src={url} alt={att.original_filename} className="h-44 w-full rounded object-cover" />
                        ) : (
                          <audio controls src={url} className="w-full" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Official Remarks */}
            <div className="surface-card p-6">
              <h3 className="text-base font-bold text-navy-900">Remarks &amp; Updates</h3>
              <div className="mt-4 space-y-3">
                {complaint.remarks?.length === 0 && (
                  <p className="text-sm text-slate-500">No remarks added yet.</p>
                )}
                {complaint.remarks?.map((r) => (
                  <div key={r.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-navy-900">
                        {r.author_name} ({r.author_role})
                        {r.is_internal && (
                          <span className="ml-2 rounded bg-navy-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-navy-700">
                            Internal
                          </span>
                        )}
                      </span>
                      <span>{formatDateTime(r.created_at)}</span>
                    </div>
                    <p className="mt-1.5 text-slate-700">{r.remark}</p>
                  </div>
                ))}
              </div>

              {isStaff && (
                <form onSubmit={handleRemarkSubmit} className="mt-5 space-y-3 border-t border-slate-200 pt-4">
                  <textarea
                    rows={3}
                    required
                    value={remarkText}
                    onChange={(e) => setRemarkText(e.target.value)}
                    placeholder="Add inspection update or response note…"
                    className="input-field"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={isInternalRemark}
                        onChange={(e) => setIsInternalRemark(e.target.checked)}
                      />
                      Internal staff note (hidden from citizen)
                    </label>
                    <button type="submit" disabled={savingRemark} className="btn-navy py-2 text-xs">
                      <MessageSquarePlus className="h-4 w-4" />
                      {savingRemark ? 'Saving…' : 'Post Remark'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Right column: Workflow, AI, ML, Timeline */}
          <div className="space-y-6">
            {isStaff && (
              <form onSubmit={handleStatusSubmit} className="surface-card space-y-4 p-5">
                <h3 className="text-base font-bold text-navy-900">Update Workflow Status</h3>
                <div>
                  <label className="form-label">New Status</label>
                  <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="input-field">
                    {COMPLAINT_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                {newStatus === 'Rejected' && (
                  <div>
                    <label className="form-label">Documented Rejection Reason *</label>
                    <textarea
                      rows={2}
                      required
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      className="input-field"
                    />
                  </div>
                )}
                <div>
                  <label className="form-label">Transition Note</label>
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Optional update note"
                    className="input-field"
                  />
                </div>
                {complaint.priority === 0 && (
                  <label className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                    <input
                      type="checkbox"
                      checked={humanVerified}
                      onChange={(e) => setHumanVerified(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span>I confirm qualified personnel performed human safety verification on site.</span>
                  </label>
                )}
                <button type="submit" disabled={savingStatus} className="btn-primary w-full py-2.5 text-sm">
                  {savingStatus ? 'Updating…' : 'Save Status'}
                </button>
              </form>
            )}

            {/* AI / ML Insights */}
            <div className="surface-card space-y-3 p-5 text-xs">
              <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <Brain className="h-4 w-4 text-electric-600" />
                AI &amp; ML Intelligence
              </h3>
              <p className="text-slate-600">
                <span className="font-semibold text-navy-800">Priority rationale: </span>
                {complaint.priority_reason || 'Default category priority.'}
              </p>

              {complaint.ai_image_analysis && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
                  <p className="font-bold text-navy-900">Image Analysis: {complaint.ai_image_analysis.detected_issue}</p>
                  <p className="text-slate-600">{complaint.ai_image_analysis.description}</p>
                </div>
              )}

              {complaint.ml_prediction_meta && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
                  <p className="font-bold text-navy-900">SLA Prediction Module</p>
                  {complaint.ml_prediction_meta.available ? (
                    <>
                      <p>Est. restoration: <strong>{complaint.ml_prediction_meta.estimated_restoration_hours}h</strong></p>
                      <p>SLA breach risk: <strong>{Math.round((complaint.ml_prediction_meta.sla_breach_risk || 0) * 100)}%</strong></p>
                      {complaint.ml_prediction_meta.is_synthetic_model && (
                        <p className="flex items-start gap-1 text-amber-800">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{complaint.ml_prediction_meta.notice}</span>
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-slate-600">{complaint.ml_prediction_meta.notice}</p>
                  )}
                </div>
              )}
            </div>

            {/* Timeline */}
            <div className="surface-card p-5">
              <h3 className="mb-4 text-base font-bold text-navy-900">Status History</h3>
              <StatusTimeline history={complaint.status_history} />
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
