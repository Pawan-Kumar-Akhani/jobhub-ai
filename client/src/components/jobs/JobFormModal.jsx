import { useEffect, useState } from "react";
import { JOB_TYPES } from "../../api/jobs.js";

function JobFormModal({
  isOpen,
  mode = "create",
  initialJob = null,
  defaultCompany = "",
  onClose,
  onSubmit,
  submitting = false,
}) {
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState("Full-time");
  const [category, setCategory] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [status, setStatus] = useState("open");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (mode === "edit" && initialJob) {
      setTitle(initialJob.title || "");
      setCompany(initialJob.company || "");
      setLocation(initialJob.location || "");
      setJobType(initialJob.job_type || "Full-time");
      setCategory(initialJob.category || "");
      setSalaryMin(
        initialJob.salary_min !== null && initialJob.salary_min !== undefined
          ? String(Number(initialJob.salary_min))
          : ""
      );
      setSalaryMax(
        initialJob.salary_max !== null && initialJob.salary_max !== undefined
          ? String(Number(initialJob.salary_max))
          : ""
      );
      setDescription(initialJob.description || "");
      setRequirements(initialJob.requirements || "");
      setStatus(initialJob.status || "open");
    } else {
      setTitle("");
      setCompany(defaultCompany || "");
      setLocation("");
      setJobType("Full-time");
      setCategory("");
      setSalaryMin("");
      setSalaryMax("");
      setDescription("");
      setRequirements("");
      setStatus("open");
    }
  }, [isOpen, mode, initialJob, defaultCompany]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e) {
      if (e.key === "Escape" && !submitting) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, submitting]);

  if (!isOpen) return null;

  async function handleFormSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedTitle = title.trim();
    const trimmedCompany = company.trim();
    const trimmedLocation = location.trim();
    const trimmedDescription = description.trim();

    if (trimmedTitle.length < 3 || trimmedTitle.length > 200) {
      setError("Title must be between 3 and 200 characters.");
      return;
    }
    if (trimmedCompany.length < 2 || trimmedCompany.length > 150) {
      setError("Company must be between 2 and 150 characters.");
      return;
    }
    if (trimmedLocation.length < 2 || trimmedLocation.length > 150) {
      setError("Location must be between 2 and 150 characters.");
      return;
    }
    if (trimmedDescription.length < 10) {
      setError("Description must be at least 10 characters long.");
      return;
    }

    const parsedMin = salaryMin === "" ? null : Number(salaryMin);
    const parsedMax = salaryMax === "" ? null : Number(salaryMax);

    if (parsedMin !== null && (!Number.isFinite(parsedMin) || parsedMin < 0)) {
      setError("Minimum salary must be a valid non-negative number.");
      return;
    }
    if (parsedMax !== null && (!Number.isFinite(parsedMax) || parsedMax < 0)) {
      setError("Maximum salary must be a valid non-negative number.");
      return;
    }
    if (parsedMin !== null && parsedMax !== null && parsedMax < parsedMin) {
      setError("Maximum salary must be greater than or equal to minimum salary.");
      return;
    }

    const payload = {
      title: trimmedTitle,
      company: trimmedCompany,
      location: trimmedLocation,
      job_type: jobType,
      category: category.trim() || null,
      salary_min: parsedMin,
      salary_max: parsedMax,
      description: trimmedDescription,
      requirements: requirements.trim() || null,
      status,
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || "Could not save job listing. Please try again.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-form-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              {mode === "edit" ? "Update Listing" : "New Listing"}
            </p>
            <h2
              id="job-form-modal-title"
              className="mt-1 text-xl font-bold tracking-tight text-slate-900"
            >
              {mode === "edit" ? "Edit Job" : "Post a New Job"}
            </h2>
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="job-title"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Job Title *
              </label>
              <input
                id="job-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Junior React Developer"
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="job-company"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Company *
              </label>
              <input
                id="job-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Tech Solutions"
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="job-location"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Location *
              </label>
              <input
                id="job-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Karachi or Remote"
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="job-type"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Job Type *
              </label>
              <select
                id="job-type"
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {JOB_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="job-category"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Category <span className="text-slate-400">(optional)</span>
              </label>
              <input
                id="job-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Software Development"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="job-salary-min"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Salary Min (PKR) <span className="text-slate-400">(optional)</span>
              </label>
              <input
                id="job-salary-min"
                type="number"
                min="0"
                step="1000"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value)}
                placeholder="e.g. 50000"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="job-salary-max"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Salary Max (PKR) <span className="text-slate-400">(optional)</span>
              </label>
              <input
                id="job-salary-max"
                type="number"
                min="0"
                step="1000"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value)}
                placeholder="e.g. 80000"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {mode === "edit" && (
              <div className="sm:col-span-2">
                <label
                  htmlFor="job-status"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Listing Status
                </label>
                <select
                  id="job-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-48"
                >
                  <option value="open">Open (visible publicly)</option>
                  <option value="closed">Closed (hidden publicly)</option>
                </select>
              </div>
            )}

            <div className="sm:col-span-2">
              <label
                htmlFor="job-description"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Job Description *
              </label>
              <textarea
                id="job-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the role, responsibilities, and team..."
                required
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="job-requirements"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Requirements <span className="text-slate-400">(optional)</span>
              </label>
              <textarea
                id="job-requirements"
                rows={3}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="List required skills, tools, or experience..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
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
              {submitting
                ? mode === "edit"
                  ? "Saving..."
                  : "Posting..."
                : mode === "edit"
                ? "Save Changes"
                : "Post Job"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default JobFormModal;
