import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  Mic,
  Send,
  Sparkles,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import { useAuth, useToast } from '../hooks/useAppHooks';
import { aiService } from '../services/aiService';
import { complaintService } from '../services/complaintService';
import { COMPLAINT_CATEGORIES, ODISHA_DISTRICTS } from '../utils/constants';
import { getApiErrorMessage } from '../utils/formatters';

export default function SubmitComplaint() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [divisions, setDivisions] = useState([]);
  const [form, setForm] = useState({
    consumer_name: user?.full_name || '',
    consumer_number: user?.consumer_number || '',
    phone: user?.phone || '',
    category: searchParams.get('emergency') === 'true' ? 'Exposed live wire' : 'Power outage',
    description: '',
    original_language: 'en',
    district: user?.district || 'Khordha',
    division_id: user?.division_id ? String(user.division_id) : '',
    location_text: '',
    dtr_identifier: '',
    latitude: '',
    longitude: '',
    is_emergency: searchParams.get('emergency') === 'true',
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [imageAnalysis, setImageAnalysis] = useState(null);
  const [analyzingImage, setAnalyzingImage] = useState(false);

  const [audioFile, setAudioFile] = useState(null);
  const [audioAnalysis, setAudioAnalysis] = useState(null);
  const [analyzingAudio, setAnalyzingAudio] = useState(false);

  const [textAnalysis, setTextAnalysis] = useState(null);
  const [analyzingText, setAnalyzingText] = useState(false);

  const [geoLoading, setGeoLoading] = useState(false);
  const [geoNote, setGeoNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    complaintService
      .getOptions()
      .then((res) => setDivisions(res.divisions || []))
      .catch(() => {});
  }, []);

  const update = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: val }));
  };

  const handleRequestGeolocation = () => {
    if (!navigator.geolocation) {
      setGeoNote('Geolocation is not supported by your browser. Please enter location manually.');
      return;
    }
    setGeoLoading(true);
    setGeoNote('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setGeoNote('Coordinates captured from device GPS.');
        setGeoLoading(false);
      },
      () => {
        setGeoNote('Location permission denied. You can type your address and optional coordinates manually.');
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleAnalyzeText = async () => {
    if (form.description.trim().length < 5) {
      showToast('Enter a brief description first to run AI analysis.', 'warning');
      return;
    }
    setAnalyzingText(true);
    try {
      const res = await aiService.analyzeComplaint({
        text: form.description,
        language_hint: form.original_language,
        district: form.district,
      });
      setTextAnalysis(res);
      if (res.category && res.category !== 'Other') {
        setForm((prev) => ({
          ...prev,
          category: res.category,
          is_emergency: prev.is_emergency || res.suggested_priority === 0,
        }));
      }
      showToast(
        res.available
          ? 'Gemini analyzed your grievance. Please review suggested fields.'
          : 'Rule-based screening complete (Gemini API key not configured).',
        res.available ? 'success' : 'info'
      );
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not analyze complaint text.'), 'error');
    } finally {
      setAnalyzingText(false);
    }
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Allowed image formats: JPEG, PNG, WebP.', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('Image must be 10 MB or smaller.', 'error');
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setImageAnalysis(null);
    setAnalyzingImage(true);
    try {
      const res = await aiService.analyzeImage(file, form.description);
      setImageAnalysis(res);
      if (res.available && res.suggested_category && res.suggested_category !== 'Other') {
        setForm((prev) => ({
          ...prev,
          category: res.suggested_category,
          is_emergency: prev.is_emergency || res.suggested_priority === 0,
        }));
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Image analysis unavailable.'), 'warning');
    } finally {
      setAnalyzingImage(false);
    }
  };

  const handleAudioSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      showToast('Audio file must be 20 MB or smaller.', 'error');
      return;
    }
    setAudioFile(file);
    setAudioAnalysis(null);
    setAnalyzingAudio(true);
    try {
      const res = await aiService.analyzeAudio(file, form.original_language);
      setAudioAnalysis(res);
      if (res.available && res.transcript) {
        setForm((prev) => ({
          ...prev,
          description: prev.description ? `${prev.description}\n\n${res.transcript}` : res.transcript,
          category: res.suggested_category && res.suggested_category !== 'Other' ? res.suggested_category : prev.category,
          is_emergency: prev.is_emergency || res.suggested_priority === 0,
        }));
        showToast('Audio transcribed. Please review the text before submitting.', 'success');
      } else {
        showToast(res.raw_warning || 'Audio uploaded; manual description needed.', 'info');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Audio analysis unavailable.'), 'warning');
    } finally {
      setAnalyzingAudio(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.description.trim().length < 10) {
      setError('Please describe the issue in at least 10 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        consumer_name: form.consumer_name.trim(),
        consumer_number: form.consumer_number.trim() || null,
        phone: form.phone.trim(),
        category: form.category,
        description: form.description.trim(),
        original_language: form.original_language,
        district: form.district,
        division_id: form.division_id ? Number(form.division_id) : null,
        location_text: form.location_text.trim(),
        dtr_identifier: form.dtr_identifier.trim() || null,
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
        is_emergency: Boolean(form.is_emergency),
        ai_analysis: textAnalysis || null,
        ai_image_analysis: imageAnalysis || null,
        ai_audio_transcript: audioAnalysis?.transcript || null,
      };
      const created = await complaintService.create(payload);

      // Attach uploaded files to the persisted complaint record
      if (imageFile) {
        await complaintService.uploadAttachment(created.id, 'image', imageFile, false);
      }
      if (audioFile) {
        await complaintService.uploadAttachment(created.id, 'audio', audioFile, false);
      }

      showToast(`Complaint submitted! Ref: ${created.reference_number}`, 'success');
      navigate(`/complaints/${created.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to submit complaint.'));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDivisions = divisions.filter(
    (d) => !form.district || d.district.toLowerCase() === form.district.toLowerCase()
  );

  return (
    <AppLayout
      title="Submit Electricity Grievance"
      subtitle="Report outages, equipment damage, or safety hazards using text, photo, or voice"
    >
      <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-3">
        {/* Main Form */}
        <div className="space-y-6 xl:col-span-2">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {/* Emergency Toggle */}
          <label
            className={`flex cursor-pointer items-start gap-3 rounded-card border p-4 transition-colors ${
              form.is_emergency
                ? 'border-red-300 bg-red-50'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <input
              type="checkbox"
              checked={form.is_emergency}
              onChange={update('is_emergency')}
              className="mt-1 h-4 w-4 rounded border-red-300 text-red-600 focus:ring-red-500"
            />
            <div>
              <span className="flex items-center gap-1.5 text-sm font-bold text-red-800">
                <AlertTriangle className="h-4 w-4" />
                Immediate Safety Emergency (Priority 0)
              </span>
              <span className="mt-0.5 block text-xs text-slate-700">
                Check this for exposed/fallen wires, sparking transformers, electric shocks, or fire
                risks. Priority 0 reports trigger human safety verification immediately. Keep a safe
                distance and dial 1912.
              </span>
            </div>
          </label>

          {/* Consumer & Complaint Info */}
          <div className="surface-card space-y-5 p-6">
            <h2 className="text-base font-bold text-navy-900">1. Consumer &amp; Grievance Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="form-label">Consumer Name *</label>
                <input
                  type="text"
                  required
                  value={form.consumer_name}
                  onChange={update('consumer_name')}
                  className="input-field"
                />
              </div>
              <div>
                <label className="form-label">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={update('phone')}
                  placeholder="10-digit mobile number"
                  className="input-field"
                />
              </div>
              <div>
                <label className="form-label">Consumer Account Number (optional)</label>
                <input
                  type="text"
                  value={form.consumer_number}
                  onChange={update('consumer_number')}
                  placeholder="From your electricity bill"
                  className="input-field"
                />
              </div>
              <div>
                <label className="form-label">Complaint Language</label>
                <select value={form.original_language} onChange={update('original_language')} className="input-field">
                  <option value="en">English</option>
                  <option value="or">Odia (ଓଡ଼ିଆ)</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                  <option value="auto">Auto Detect</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="form-label">Complaint Category *</label>
                <select value={form.category} onChange={update('category')} className="input-field">
                  {COMPLAINT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-medium text-navy-800">Description (Odia or English) *</label>
                  <button
                    type="button"
                    onClick={handleAnalyzeText}
                    disabled={analyzingText}
                    className="inline-flex items-center gap-1.5 rounded-md bg-electric-50 px-2.5 py-1 text-xs font-semibold text-electric-700 hover:bg-electric-100 disabled:opacity-60"
                  >
                    {analyzingText ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    Analyze with Gemini AI
                  </button>
                </div>
                <textarea
                  rows={4}
                  required
                  value={form.description}
                  onChange={update('description')}
                  placeholder="Describe the electricity problem clearly (landmarks, timing, visible damage)…"
                  className="input-field"
                />
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="surface-card space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-navy-900">2. Location &amp; Division</h2>
              <button
                type="button"
                onClick={handleRequestGeolocation}
                disabled={geoLoading}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {geoLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5" />}
                Use My GPS Location
              </button>
            </div>
            {geoNote && <p className="text-xs font-medium text-electric-700">{geoNote}</p>}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="form-label">District *</label>
                <select value={form.district} onChange={update('district')} className="input-field">
                  {ODISHA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Electricity Division</label>
                <select value={form.division_id} onChange={update('division_id')} className="input-field">
                  <option value="">Auto-route by district</option>
                  {(filteredDivisions.length ? filteredDivisions : divisions).map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="form-label">Street / Area / Landmark *</label>
                <input
                  type="text"
                  required
                  value={form.location_text}
                  onChange={update('location_text')}
                  placeholder="e.g., Near Saheed Nagar Lane 4 community park"
                  className="input-field"
                />
              </div>
              <div>
                <label className="form-label">Transformer / DTR ID (optional)</label>
                <input
                  type="text"
                  value={form.dtr_identifier}
                  onChange={update('dtr_identifier')}
                  placeholder="Helps link nearby outage reports"
                  className="input-field font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={form.latitude}
                    onChange={update('latitude')}
                    placeholder="20.2961"
                    className="input-field font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="form-label">Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={form.longitude}
                    onChange={update('longitude')}
                    placeholder="85.8245"
                    className="input-field font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary px-6 py-3">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>{submitting ? 'Submitting…' : 'Submit Grievance'}</span>
            </button>
          </div>
        </div>

        {/* Right Sidebar: Media Upload & Live AI Previews */}
        <div className="space-y-6">
          {/* Photograph Upload */}
          <div className="surface-card p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
              <Camera className="h-4 w-4 text-electric-600" />
              Upload Photograph (Optional)
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              JPEG, PNG, or WebP up to 10 MB. Gemini inspects visible damage when configured.
            </p>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageSelect}
              className="mt-3 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-electric-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-electric-700 hover:file:bg-electric-100"
            />
            {imagePreview && (
              <img
                src={imagePreview}
                alt="Uploaded preview"
                className="mt-3 h-40 w-full rounded-lg border border-slate-200 object-cover"
              />
            )}
            {analyzingImage && (
              <div className="mt-3 flex items-center gap-2 text-xs text-electric-700">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Inspecting image with Gemini…
              </div>
            )}
            {imageAnalysis && (
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
                <p className="font-bold text-navy-900">{imageAnalysis.detected_issue}</p>
                <p className="text-slate-600">{imageAnalysis.description}</p>
                <p className="font-medium text-amber-800">{imageAnalysis.safety_disclaimer}</p>
              </div>
            )}
          </div>

          {/* Voice Recording Upload */}
          <div className="surface-card p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-navy-900">
              <Mic className="h-4 w-4 text-electric-600" />
              Upload Voice Complaint (Optional)
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              MP3, WAV, OGG, WebM, M4A up to 20 MB (Odia, English, Hindi). Review transcription before submitting.
            </p>
            <input
              type="file"
              accept="audio/*"
              onChange={handleAudioSelect}
              className="mt-3 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-electric-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-electric-700 hover:file:bg-electric-100"
            />
            {analyzingAudio && (
              <div className="mt-3 flex items-center gap-2 text-xs text-electric-700">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Transcribing voice with Gemini…
              </div>
            )}
            {audioAnalysis && (
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
                <p className="font-semibold text-navy-900">
                  {audioAnalysis.available ? 'Transcription ready for review' : 'Audio queued'}
                </p>
                {audioAnalysis.transcript && (
                  <p className="italic text-slate-700">"{audioAnalysis.transcript}"</p>
                )}
                <p className="text-slate-500">{audioAnalysis.confidence_note}</p>
              </div>
            )}
          </div>

          {/* AI Text Analysis Preview */}
          {textAnalysis && (
            <div className="surface-card border-electric-200 bg-electric-50/40 p-5 text-xs space-y-2">
              <p className="flex items-center gap-1.5 font-bold text-navy-900">
                <CheckCircle2 className="h-4 w-4 text-electric-600" />
                AI Triage Summary ({textAnalysis.provider})
              </p>
              <p><span className="font-semibold">Category:</span> {textAnalysis.category}</p>
              <p><span className="font-semibold">Suggested Priority:</span> P{textAnalysis.suggested_priority} ({textAnalysis.severity})</p>
              <p><span className="font-semibold">Suggested Team:</span> {textAnalysis.suggested_department}</p>
              {textAnalysis.translated_summary && (
                <p><span className="font-semibold">Summary:</span> {textAnalysis.translated_summary}</p>
              )}
              <p className="text-slate-600">{textAnalysis.confidence_note}</p>
            </div>
          )}
        </div>
      </form>
    </AppLayout>
  );
}
