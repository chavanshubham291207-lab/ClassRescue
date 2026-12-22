import React, { useState } from 'react';
import { MessageSquareWarning, Loader2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Grievance {
  id: string;
  title: string;
  description: string;
  attachmentUrl?: string;
  category: string;
  urgency: string;
  department: string;
  status: 'open' | 'in_review' | 'resolved';
  adminResponse?: string;
  studentName: string;
}

export function GrievancesPage() {
  const { profile } = useAuth();
  const [grievances, setGrievances] = useState<Grievance[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setSubmitting(true);

    let category = 'General';
    let urgency = 'Medium';
    let department = 'Academic Affairs';

    try {
      const resp = await fetch('/api/triage-grievance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), description: description.trim() }),
      });
      if (resp.ok) {
        const data = await resp.json();
        category = data.category || category;
        urgency = data.urgency || urgency;
        department = data.assigned_department || department;
      }
    } finally {
      setSubmitting(false);
    }

    setGrievances((prev) => [
      {
        id: `grv-${Date.now()}`,
        title: title.trim(),
        description: description.trim(),
        attachmentUrl: attachmentUrl.trim() || undefined,
        category,
        urgency,
        department,
        status: 'open',
        studentName: profile?.full_name || 'Student',
      },
      ...prev,
    ]);
    setTitle('');
    setDescription('');
    setAttachmentUrl('');
  }

  function resolveGrievance(id: string) {
    setGrievances((prev) =>
      prev.map((g) =>
        g.id === id
          ? { ...g, status: 'resolved', adminResponse: 'Reviewed and resolved by department coordinator.' }
          : g
      )
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">
          AI Grievance Management
        </h1>
        <p className="text-sm text-[#464554] mt-1">
          Submit private complaints. Groq AI automatically categorizes, estimates urgency, and routes to the right department.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-[#D5D9E4] p-6 shadow-sm space-y-4">
        <h2 className="font-display text-base font-semibold text-[#0B1C30]">Submit Complaint</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Subject / Title (e.g. Lab 2 PCs not booting)"
            className="w-full px-3 py-2.5 rounded-lg border border-[#D5D9E4] text-sm"
          />
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue..."
            className="w-full px-3 py-2.5 rounded-lg border border-[#D5D9E4] text-sm"
          />
          <input
            type="url"
            value={attachmentUrl}
            onChange={(e) => setAttachmentUrl(e.target.value)}
            placeholder="Optional attachment URL (screenshot/document)"
            className="w-full px-3 py-2.5 rounded-lg border border-[#D5D9E4] text-sm"
          />
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-lg bg-[#2A14B4] hover:bg-[#4338CA] text-white font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{submitting ? 'Triaging with AI...' : 'Submit Grievance'}</span>
          </button>
        </form>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-base font-semibold text-[#0B1C30]">Grievance Tracker</h2>
        {grievances.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#D5D9E4] p-8 text-center text-sm text-[#464554]">
            <MessageSquareWarning className="w-7 h-7 text-[#777586] mx-auto mb-2" />
            No grievances submitted yet.
          </div>
        ) : (
          grievances.map((g) => (
            <div key={g.id} className="bg-white rounded-xl border border-[#D5D9E4] p-5 shadow-sm space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h3 className="font-semibold text-sm text-[#0B1C30]">{g.title}</h3>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#2A14B4] font-semibold">
                    {g.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#78350F] font-semibold">
                    Urgency: {g.urgency}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F3F6FC] text-[#464554] font-semibold">
                    {g.department}
                  </span>
                </div>
              </div>
              <p className="text-sm text-[#464554]">{g.description}</p>
              <div className="flex items-center justify-between pt-2 border-t border-[#D5D9E4] text-xs">
                <span className="font-semibold capitalize text-[#0B1C30]">Status: {g.status}</span>
                {g.status !== 'resolved' ? (
                  <button
                    type="button"
                    onClick={() => resolveGrievance(g.id)}
                    className="inline-flex items-center gap-1 font-semibold text-[#15803D] hover:underline"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                  </button>
                ) : (
                  <span className="text-[#15803D] font-medium">{g.adminResponse}</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
