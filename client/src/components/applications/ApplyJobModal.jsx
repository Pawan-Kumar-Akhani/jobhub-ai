import { useEffect, useState } from "react";

const MAX_COVER_LETTER_LENGTH = 3000;

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function ApplyJobModal({
  isOpen,
  job,
  onClose,
  onSubmit,
  submitting = false,
}) {
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setCoverLetter("");
    setResumeUrl("");
    setError("");
  }, [isOpen, job?.id]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e) {
      if (e.key === "Escape" && !submitting) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, submitting]);

  if (!isOpen || !job) return null;

  async function handleFormSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedCover = coverLetter.trim();
    const trimmedResume = resumeUrl.trim();

    if (trimmedCover.length > MAX_COVER_LETTER_LENGTH) {
      setError(`Cover letter cannot exceed ${MAX_COVER_LETTER_LENGTH} characters.`);
      return;
    }

    if (trimmedResume && !isValidHttpUrl(trimmedResume)) {
      setError("Resume link must be a valid URL starting with http:// or https://.");
      return;
    }

    try {
      await onSubmit({
        job_id: job.id,
        cover_letter: trimmedCover || null,
        resume_url: trimmedResume || null,
      });
    } catch (err) {
      setError(err.message || "Could not submit your application. Please try again.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-job-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Submit Application
            </p>
            <h2
              id="apply-job-modal-title"
              className="mt-1 text-xl font-bold tracking-tight text-slate-900"
            >
              {job.title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              {job.company} · {job.location}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="apply-cover-letter"
                className="text-sm font-medium text-slate-700"
              >
                Cover Letter <span className="text-slate-400">(optional)</span>
              </label>
              <span className="text-xs text-slate-400">
                {coverLetter.length}/{MAX_COVER_LETTER_LENGTH}
              </span>
            </div>
            <textarea
              id="apply-cover-letter"
              rows={5}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Briefly explain why you're a great fit for this role..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="apply-resume-url"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Resume Link <span className="text-slate-400">(optional URL)</span>
            </label>
            <input
              id="apply-resume-url"
              type="url"
              value={resumeUrl}
              onChange={(e) => setResumeUrl(e.target.value)}
              placeholder="https://drive.google.com/... or portfolio URL"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <p className="mt-1 text-xs text-slate-500">
              File uploads aren&apos;t configured in this MVP yet — share a public link to your CV or portfolio.
            </p>
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ApplyJobModal;
