export default function PostFormModal({
  type,
  form,
  setForm,
  file,
  setFile,
  error,
  busy,
  onSave,
  onClose,
}) {
  return (
    <div className="modal-backdrop">
      <form className="modal" onSubmit={onSave}>
        <div className="modal-heading">
          <h2>
            {type === "worship" && "Add Prayer / Worship Song"}
            {type === "magazines" && "Upload Family Magazine"}
            {type === "moments" && "Add Memorable Moment"}
            {type === "achievements" && "Add Achievement"}
          </h2>
          <button type="button" className="close" onClick={onClose}>
            ✕
          </button>
        </div>

        <label>
          Title *
          <input
            required
            placeholder={
              type === "magazines" ? "e.g., 2026 - Christmas Edition" : "Enter a clear title"
            }
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </label>

        <label>
          {type === "achievements"
            ? "Achiever's Name"
            : type === "worship"
            ? "Verse / Artist"
            : "Subtitle / Edition / Location"}
          <input
            value={form.subtitle}
            onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
          />
        </label>

        <label>
          Date
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </label>

        <label>
          {type === "magazines"
            ? "Upload PDF (max 15 MB) or Image (max 5 MB)"
            : "Upload Photo (max 5 MB, optional)"}
          <input
            type="file"
            accept={type === "magazines" ? ".pdf,image/*" : "image/*"}
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>

        <label>
          External Link (YouTube / Google Drive, optional)
          <input
            type="url"
            placeholder="https://..."
            value={form.link}
            onChange={(e) => setForm({ ...form, link: e.target.value })}
          />
        </label>

        <label>
          Description / Notes
          <textarea
            rows="4"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>

        {error && <p className="error">{error}</p>}

        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {busy ? "Uploading..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}