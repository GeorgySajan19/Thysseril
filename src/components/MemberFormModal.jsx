import { categories, branches } from "../constants";
import { getDivisionLetter, getBranchDivisions, getDivisionLabel } from "../utils/helpers";

export default function MemberFormModal({
  editing,
  form,
  setForm,
  photo,
  setPhoto,
  photoData,
  setPhotoData,
  removePhoto,
  setRemovePhoto,
  members,
  error,
  busy,
  onSave,
  onClose,
  getEligibleParents,
}) {
  return (
    <div className="modal-backdrop">
      <form className="modal" onSubmit={onSave}>
        <div className="modal-heading">
          <h2>{editing ? "Update member" : "Add family member"}</h2>
          <button type="button" className="close" onClick={onClose}>
            ✕
          </button>
        </div>

        <label>
          Full name *
          <input
            required
            placeholder="First Middle Last"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>

        <div className="form-row">
          <label>
            Religious / Full Title (optional)
            <input
              placeholder="e.g., Fr. George Thysseril / Sr. Mary Agnes"
              value={form.religiousName || ""}
              onChange={(e) => setForm({ ...form, religiousName: e.target.value })}
            />
          </label>

          <label>
            Book Lineage Code (optional)
            <input
              placeholder="e.g., 1.1.1.1.3.2 or 1.1.1.1.(10)"
              value={form.orderCode || ""}
              onChange={(e) => setForm({ ...form, orderCode: e.target.value })}
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Category
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            Status
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="active">Active</option>
              <option value="deceased">In Loving Memory</option>
            </select>
          </label>
        </div>

        <div className="form-row">
          <label>
            Branch
            <select
              value={form.branch}
              onChange={(e) => {
                const newBranch = e.target.value;
                const letters = getBranchDivisions(newBranch);
                const currentLetter = getDivisionLetter(form.division);
                setForm({
                  ...form,
                  branch: newBranch,
                  division: letters.includes(currentLetter) ? currentLetter : letters[0],
                  parentId: "",
                });
              }}
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.founder ? ` (${b.founder})` : ""}
                </option>
              ))}
            </select>
          </label>

          <label>
            Sub-branch / Division
            <select
              value={getDivisionLetter(form.division)}
              onChange={(e) => setForm({ ...form, division: e.target.value, parentId: "" })}
            >
              {getBranchDivisions(form.branch).map((letter) => (
                <option key={letter} value={letter}>
                  {getDivisionLabel(form.branch, letter)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Parent
            <select
              value={form.parentId}
              onChange={(e) => setForm({ ...form, parentId: e.target.value })}
            >
              <option value="">No parent — Root / Gen 1</option>
              {getEligibleParents().map((parent) => (
                <option key={parent.id} value={parent.id}>
                  {parent.name} · Gen {parent.generation || 1}
                </option>
              ))}
            </select>
          </label>

          <label>
            Generation (automatic)
            <input
              value={`Gen ${
                form.parentId
                  ? Number(members.find((m) => m.id === form.parentId)?.generation || 1) + 1
                  : 1
              }`}
              disabled
              readOnly
            />
          </label>
        </div>

        <label>
          Profile / family photo (max 5 MB)
          <input
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setPhoto(file);
              setRemovePhoto(false);
              const reader = new FileReader();
              reader.onload = (e) => setPhotoData(e.target.result);
              reader.readAsDataURL(file);
            }}
          />
        </label>

        <label>
          Photo caption (optional)
          <input
            placeholder="e.g., Standing: Kuttappan, Fr. George... Sitting: Leelamma..."
            value={form.photoCaption || ""}
            onChange={(e) => setForm({ ...form, photoCaption: e.target.value })}
          />
        </label>

        {(photoData || (editing?.photoURL && !removePhoto)) && (
          <div style={{ margin: "12px 0", display: "flex", alignItems: "center", gap: "14px" }}>
            <img
              src={photoData || editing?.photoURL}
              alt="Profile preview"
              style={{
                width: 90,
                height: 90,
                objectFit: "cover",
                borderRadius: "50%",
                border: "2px solid #e2e8f0",
              }}
            />
            <div>
              <p style={{ margin: "0 0 6px", fontSize: "0.85rem", color: "#64748b" }}>
                {photo ? "New photo selected" : "Current photo"}
              </p>
              <button
                type="button"
                className="danger"
                style={{ padding: "5px 12px", fontSize: "0.82rem" }}
                onClick={() => {
                  setPhoto(null);
                  setPhotoData("");
                  setRemovePhoto(true);
                }}
              >
                Remove Photo
              </button>
            </div>
          </div>
        )}

        {removePhoto && !photo && (
          <p style={{ fontSize: "0.85rem", color: "#b91c1c", margin: "8px 0" }}>
            Photo will be removed when you save.
          </p>
        )}

        <div className="form-row">
          <label>
            Date of birth
            <input
              type="date"
              value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
            />
          </label>
          <label>
            Phone
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </label>
        </div>

        <label>
          Email
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>

        <label>
          Address / House Name
          <input
            placeholder="House name, village, district, PIN"
            value={form.address || ""}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </label>

        <label>
          Spouse
          <input
            value={form.spouse}
            onChange={(e) => setForm({ ...form, spouse: e.target.value })}
          />
        </label>

        <label>
          Parents
          <input
            value={form.parents}
            onChange={(e) => setForm({ ...form, parents: e.target.value })}
          />
        </label>

        <label>
          Children
          <input
            value={form.children}
            onChange={(e) => setForm({ ...form, children: e.target.value })}
          />
        </label>

        <label>
          Biography / notes
          <textarea
            rows="3"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </label>

        <label>
          Life Experience / Testimony (എന്റെ ജീവിതാനുഭവം)
          <textarea
            rows="3"
            placeholder="Optional quote or family testimony shown in a book box"
            value={form.testimony || ""}
            onChange={(e) => setForm({ ...form, testimony: e.target.value })}
          />
        </label>

        {error && <p className="error">{error}</p>}

        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            {busy ? "Saving..." : editing ? "Save changes" : "Add member"}
          </button>
        </div>
      </form>
    </div>
  );
}
