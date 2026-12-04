import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import "./App.css";

// ======================
// CLOUDINARY SETTINGS
// ======================
const CLOUD_NAME = "wumiqaqs";
const UPLOAD_PRESET = "family_photos";

const ADMIN_EMAIL = "georgysajanthysseril@gmail.com";

const branches = [
  { id: 1, name: "Thysseril", symbol: "🌳" },
  { id: 2, name: "Manakalam", symbol: "🌳" },
  { id: 3, name: "Methikalam", symbol: "🌳" },
  { id: 4, name: "PathiParambil", symbol: "🌳" },
];

const emptyForm = {
  name: "",
  branch: "1",
  division: "1",
  generation: "1",
  dob: "",
  phone: "",
  email: "",
  spouse: "",
  parents: "",
  children: "",
  bio: "",
};

// Compress image for preview + upload
function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please select an image."));
      return;
    }

    const image = new Image();
    const url = URL.createObjectURL(file);

    image.onload = () => {
      const maxSize = 800;
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);

      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      URL.revokeObjectURL(url);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Could not compress image."));
          }
        },
        "image/jpeg",
        0.7
      );
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not process this image."));
    };

    image.src = url;
  });
}

// Upload to Cloudinary
async function uploadToCloudinary(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error("Cloudinary upload failed");
  }

  const data = await response.json();
  return data.secure_url;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [members, setMembers] = useState([]);
  const [page, setPage] = useState({ type: "home" });
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(null);
  const [photoData, setPhotoData] = useState("");
  const [modal, setModal] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isAdmin =
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  useEffect(() => {
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    if (!user) {
      setMembers([]);
      return;
    }

    const q = query(collection(db, "members"), orderBy("name"));

    return onSnapshot(
      q,
      (snapshot) => {
        setMembers(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
      },
      (err) => setError(err.message)
    );
  }, [user]);

  async function login(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setError("Login failed. Check your email and password.");
    } finally {
      setBusy(false);
    }
  }

  function openAdd(branch = page.branch || 1, division = 1) {
    setEditing(null);
    setForm({
      ...emptyForm,
      branch: String(branch),
      division: String(division),
      generation: "1",
    });
    setPhoto(null);
    setPhotoData("");
    setError("");
    setModal(true);
  }

  function openEdit(member) {
    setEditing(member);
    setForm({
      ...emptyForm,
      ...member,
      branch: String(member.branch),
      division: String(member.division),
      generation: String(member.generation || 1),
    });
    setPhoto(null);
    setPhotoData(member.photoURL || "");
    setError("");
    setModal(true);
  }

  async function saveMember(e) {
    e.preventDefault();
    if (!isAdmin) return;

    setBusy(true);
    setError("");

    try {
      let photoURL = editing?.photoURL || "";

      if (photo) {
        const compressed = await compressImage(photo);
        photoURL = await uploadToCloudinary(compressed);
      }

      const memberData = {
        ...form,
        branch: Number(form.branch),
        division: Number(form.division),
        generation: Number(form.generation),
        photoURL,
        updatedAt: new Date().toISOString(),
      };

      if (editing) {
        await updateDoc(doc(db, "members", editing.id), memberData);
      } else {
        await addDoc(collection(db, "members"), {
          ...memberData,
          createdAt: new Date().toISOString(),
        });
      }

      setModal(false);
      setPhoto(null);
      setPhotoData("");
      setEditing(null);
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not save the member.");
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(member) {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      `Remove ${member.name} from the family directory?`
    );
    if (!confirmed) return;

    setError("");

    try {
      await deleteDoc(doc(db, "members", member.id));
    } catch (err) {
      setError(err.message || "Could not remove the member.");
    }
  }

  const visibleMembers = members.filter((member) => {
    const matchesSearch = [
      member.name,
      member.spouse,
      member.parents,
      member.children,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (page.type === "branch" && Number(member.branch) !== page.branch) {
      return false;
    }

    if (
      page.type === "division" &&
      (Number(member.branch) !== page.branch ||
        Number(member.division) !== page.division)
    ) {
      return false;
    }

    return true;
  });

  const countForBranch = (branch) =>
    members.filter((m) => Number(m.branch) === branch).length;

  const countForDivision = (branch, division) =>
    members.filter(
      (m) =>
        Number(m.branch) === branch && Number(m.division) === division
    ).length;

  // ========== LOGIN SCREEN ==========
  if (!user) {
    return (
      <main className="login-page">
        <form className="login-card" onSubmit={login}>
          <div className="logo">🌳</div>
          <p className="eyebrow">OUR FAMILY · OUR ROOTS</p>
          <h1>Thysseril Family</h1>
          <p>Sign in to access the family directory.</p>

          <label>
            Email address
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && <p className="error">{error}</p>}

          <button className="primary" disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </button>

          <small>Ask your family administrator for an account.</small>
        </form>
      </main>
    );
  }

  // ========== MAIN APP ==========
  return (
    <div className="app">
      <header className="navbar">
        <button className="brand" onClick={() => setPage({ type: "home" })}>
          🌳 THYSSERIL FAMILY
        </button>

        <div className="nav-actions">
          <button className="secondary" onClick={() => setPage({ type: "tree" })}>
            🌳 Family Tree
          </button>
          {isAdmin && <span className="admin-label">Admin</span>}
          <button className="secondary" onClick={() => signOut(auth)}>
            Sign out
          </button>
        </div>
      </header>

      <main className="container">
        {page.type === "home" && (
          <section className="hero">
            <p className="eyebrow">OUR FAMILY · OUR HERITAGE</p>
            <h1>
              One family.
              <br />
              Many stories.
            </h1>
            <p>
              Discover our branches, celebrate every generation, and keep our
              family connected.
            </p>
            <div className="stats">
              <span>
                <strong>{members.length}</strong> Members
              </span>
              <span>
                <strong>4</strong> Branches
              </span>
              <span>
                <strong>28</strong> Divisions
              </span>
            </div>
          </section>
        )}

        {page.type === "branch" && (
          <section className="page-heading">
            <button
              className="back"
              onClick={() => setPage({ type: "home" })}
            >
              ← Back
            </button>

            <p className="eyebrow">THYSSERIL FAMILY</p>
            <h1>Branch {page.branch}</h1>
          </section>
        )}

        {page.type === "division" && (
          <section className="page-heading">
            <button
              className="back"
              onClick={() => setPage({ type: "branch", branch: page.branch })}
            >
              ← Back
            </button>

            <p className="eyebrow">THYSSERIL FAMILY</p>
            <h1>Branch {page.branch} · Division {page.division}</h1>
          </section>
        )}

        {error && (
          <div className="error-banner">
            {error}
            <button onClick={() => setError("")}>Dismiss</button>
          </div>
        )}

        {page.type === "home" && (
          <section className="section">
            <h2>Explore our branches</h2>
            <p className="subheading">
              Select a branch to see its seven divisions.
            </p>

            <div className="branch-grid">
              {branches.map((branch) => (
                <button
                  className={`branch-card branch-${branch.id}`}
                  key={branch.id}
                  onClick={() => {
                    setPage({ type: "branch", branch: branch.id });
                    setSearch("");
                  }}
                >
                  <span className="branch-art">{branch.symbol}</span>
                  <h3>{branch.name}</h3>
                  <p>{countForBranch(branch.id)} members</p>
                  <span>Explore branch →</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {page.type === "branch" && (
          <section className="section">
            <h2>Choose a division</h2>
            <div className="division-grid">
              {Array.from({ length: 7 }, (_, i) => i + 1).map((division) => (
                <button
                  className="division-card"
                  key={division}
                  onClick={() => {
                    setPage({
                      type: "division",
                      branch: page.branch,
                      division,
                    });
                    setSearch("");
                  }}
                >
                  <span>Division {division}</span>
                  <small>
                    {countForDivision(page.branch, division)} members
                  </small>
                  <b>→</b>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ========== FAMILY TREE VIEW ========== */}
        {page.type === "tree" && (
          <section className="section">
            <div className="section-title">
              <div>
                <button className="back" onClick={() => setPage({ type: "home" })}>
                  ← Back to home
                </button>
                <h2>Thysseril Family Tree</h2>
                <p className="subheading">Hierarchical view organized by Branch, Division, and Generation (1–7).</p>
              </div>
            </div>

            <div className="tree-container" style={{ display: "flex", flexDirection: "column", gap: "30px", marginTop: "20px" }}>
              {branches.map((branchObj) => {
                const branchMembers = members.filter((m) => Number(m.branch) === branchObj.id);
                
                return (
                  <div key={branchObj.id} className="tree-branch-card" style={{ background: "#f9f9f9", padding: "20px", borderRadius: "12px", border: "1px solid #e0e0e0" }}>
                    <h3 style={{ fontSize: "1.4rem", marginBottom: "10px" }}>
                      {branchObj.symbol} {branchObj.name} Branch
                    </h3>
                    <p style={{ color: "#666", marginBottom: "15px" }}>{branchMembers.length} Total Members</p>

                    {Array.from({ length: 7 }, (_, i) => i + 1).map((divNum) => {
                      const divMembers = branchMembers.filter((m) => Number(m.division) === divNum);
                      if (divMembers.length === 0) return null;

                      return (
                        <div key={divNum} className="tree-division" style={{ marginLeft: "15px", marginTop: "15px", paddingLeft: "15px", borderLeft: "3px solid #ccc" }}>
                          <h4 style={{ color: "#333", marginBottom: "8px" }}>Division {divNum}</h4>
                          
                          {Array.from({ length: 7 }, (_, i) => i + 1).map((genNum) => {
                            const genMembers = divMembers.filter((m) => Number(m.generation || 1) === genNum);
                            if (genMembers.length === 0) return null;

                            return (
                              <div key={genNum} className="tree-generation" style={{ marginLeft: "20px", marginTop: "10px" }}>
                                <span style={{ fontSize: "0.85rem", fontWeight: "bold", background: "#e2e8f0", padding: "2px 8px", borderRadius: "4px" }}>
                                  Generation {genNum}
                                </span>
                                
                                <div className="tree-members-row" style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "8px" }}>
                                  {genMembers.map((member) => (
                                    <div 
                                      key={member.id} 
                                      onClick={() => openEdit(member)}
                                      style={{ 
                                        background: "#fff", 
                                        border: "1px solid #cbd5e1", 
                                        padding: "8px 12px", 
                                        borderRadius: "8px", 
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px",
                                        boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
                                      }}
                                    >
                                      {member.photoURL ? (
                                        <img src={member.photoURL} alt={member.name} style={{ width: 30, height: 30, borderRadius: "50%", objectFit: "cover" }} />
                                      ) : (
                                        <div style={{ width: 30, height: 30, borderRadius: "50%", background: "#cbd5e1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", fontWeight: "bold" }}>
                                          {member.name?.charAt(0)}
                                        </div>
                                      )}
                                      <div>
                                        <div style={{ fontSize: "0.9rem", fontWeight: "600" }}>{member.name}</div>
                                        {member.spouse && <div style={{ fontSize: "0.75rem", color: "#666" }}>m. {member.spouse}</div>}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ========== DIRECTORY MEMBER GRID (Hidden in Tree View) ========== */}
        {page.type !== "tree" && (
          <section className="section">
            <div className="section-title">
              <div>
                <h2>
                  {page.type === "division"
                    ? "Division members"
                    : page.type === "branch"
                    ? "Branch members"
                    : "Our family members"}
                </h2>
                <p className="subheading">Search and view family profiles.</p>
              </div>

              {isAdmin && (
                <button className="primary add-button" onClick={() => openAdd()}>
                  + Add member
                </button>
              )}
            </div>

            <input
              className="search"
              placeholder="Search family members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <div className="member-grid">
              {visibleMembers.map((member) => (
                <article className="member-card" key={member.id}>
                  {member.photoURL ? (
                    <img
                      className="member-photo"
                      src={member.photoURL}
                      alt={member.name}
                    />
                  ) : (
                    <div className="member-placeholder">
                      {member.name?.charAt(0)?.toUpperCase()}
                    </div>
                  )}

                  <div className="member-info">
                    <h3>{member.name}</h3>
                    <p>
                      Branch {member.branch} · Division {member.division} · Gen {member.generation || 1}
                    </p>
                    {member.dob && <p>Born: {member.dob}</p>}
                    {member.spouse && <p>Spouse: {member.spouse}</p>}
                    {member.parents && <p>Parents: {member.parents}</p>}
                    {member.children && <p>Children: {member.children}</p>}
                    {member.phone && <p>Phone: {member.phone}</p>}
                    {member.email && <p>Email: {member.email}</p>}
                    {member.bio && <p className="bio">{member.bio}</p>}

                    {isAdmin && (
                      <div className="member-actions">
                        <button onClick={() => openEdit(member)}>Edit</button>
                        <button
                          className="danger"
                          onClick={() => removeMember(member)}
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>

            {visibleMembers.length === 0 && (
              <div className="empty">
                <h3>No family members found</h3>
                <p>Try another search or add the first member.</p>
                {isAdmin && (
                  <button className="primary" onClick={() => openAdd()}>
                    + Add member
                  </button>
                )}
              </div>
            )}
          </section>
        )}
      </main>

      <footer>
        <strong>THYSSERIL FAMILY</strong>
        <p>Our roots. Our people. Our story.</p>
      </footer>

      {/* ========== ADD / EDIT MODAL ========== */}
      {modal && isAdmin && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={saveMember}>
            <div className="modal-heading">
              <h2>{editing ? "Update member" : "Add family member"}</h2>
              <button
                type="button"
                className="close"
                onClick={() => setModal(false)}
              >
                ✕
              </button>
            </div>

            <label>
              Full name *
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>

            <div className="form-row">
              <label>
                Branch
                <select
                  value={form.branch}
                  onChange={(e) =>
                    setForm({ ...form, branch: e.target.value })
                  }
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Division
                <select
                  value={form.division}
                  onChange={(e) =>
                    setForm({ ...form, division: e.target.value })
                  }
                >
                  {Array.from({ length: 7 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      Division {d}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Generation
                <select
                  value={form.generation}
                  onChange={(e) =>
                    setForm({ ...form, generation: e.target.value })
                  }
                >
                  {Array.from({ length: 7 }, (_, i) => i + 1).map((g) => (
                    <option key={g} value={g}>
                      Gen {g}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Profile photo
              <input
                type="file"
                accept="image/*"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;

                  setPhoto(file);

                  const reader = new FileReader();
                  reader.onload = (e) => setPhotoData(e.target.result);
                  reader.readAsDataURL(file);
                }}
              />
            </label>

            {photoData && (
              <div style={{ margin: "10px 0" }}>
                <img
                  src={photoData}
                  alt="Profile preview"
                  style={{
                    width: 100,
                    height: 100,
                    objectFit: "cover",
                    borderRadius: "50%",
                  }}
                />
              </div>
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
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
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
                onChange={(e) =>
                  setForm({ ...form, parents: e.target.value })
                }
              />
            </label>

            <label>
              Children
              <input
                value={form.children}
                onChange={(e) =>
                  setForm({ ...form, children: e.target.value })
                }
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

            {error && <p className="error">{error}</p>}

            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setModal(false)}
              >
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                {busy
                  ? "Saving..."
                  : editing
                  ? "Save changes"
                  : "Add member"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
