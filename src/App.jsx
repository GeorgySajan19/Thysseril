import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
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
// CLOUDINARY & APP SETTINGS
// ======================
const CLOUD_NAME = "wumiqaqs";
const UPLOAD_PRESET = "family_photos";

// Put your Jesus image inside `public/jesus.jpg` OR paste its URL here
const JESUS_IMAGE_URL = "/jesus.png";

// ONLY this email has admin edit/delete access
const ADMIN_EMAIL = "georgysajanthysseril@gmail.com";

// Upload limits (in bytes)
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB

const googleProvider = new GoogleAuthProvider();

// ========== 3 MAIN BRANCHES ==========
// Thysseril (Varky) → 4 sub-branches
// Manakalam-Methikalam (Luka) → 5 sub-branches
// Pathiparambil → 3 sub-branches: A (Varky), B (Ouyseph), C (Matthayi)
const branches = [
  {
    id: 1,
    name: "Thysseril",
    symbol: "🌳",
    founder: "Varky",
    divisions: 4,
  },
  {
    id: 2,
    name: "Manakalam-Methikalam",
    symbol: "🌳",
    founder: "Luka",
    divisions: 5,
  },
  {
    id: 3,
    name: "Pathiparambil",
    symbol: "🌳",
    founder: null,
    divisions: 3,
    divisionNames: [
      "Pathiparambil A (Varky)",
      "Pathiparambil B (Ouyseph)",
      "Pathiparambil C (Matthayi)",
    ],
  },
];

function getBranch(id) {
  return branches.find((b) => b.id === Number(id));
}

function getDivisionCount(branchId) {
  return getBranch(branchId)?.divisions || 1;
}

function getDivisionLabel(branchId, divisionNum) {
  const branch = getBranch(branchId);
  if (!branch) return `Division ${divisionNum}`;
  if (branch.divisionNames && branch.divisionNames[divisionNum - 1]) {
    return branch.divisionNames[divisionNum - 1];
  }
  return `Division ${divisionNum}`;
}

const categories = [
  { id: "father", label: "Father (Priest)" },
  { id: "sister", label: "Sister (Nun)" },
  { id: "other", label: "Other Member" },
];

const emptyForm = {
  name: "",
  branch: "1",
  division: "1",
  generation: "1",
  category: "other",
  status: "active",
  dob: "",
  phone: "",
  email: "",
  spouse: "",
  parents: "",
  children: "",
  bio: "",
};

const emptyPostForm = {
  title: "",
  subtitle: "",
  description: "",
  link: "",
  date: "",
};

function cleanText(value = "") {
  return value.trim().replace(/\s+/g, " ");
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please select a valid image file (JPG, PNG, WebP)."));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error("Image is too large. Please keep images under 5 MB."));
      return;
    }

    const image = new Image();
    const url = URL.createObjectURL(file);

    image.onload = () => {
      const maxSize = 1000;
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Could not compress image."));
        },
        "image/jpeg",
        0.75
      );
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not process this image."));
    };
    image.src = url;
  });
}

async function uploadToCloudinary(file, resourceType = "image") {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`,
    { method: "POST", body: formData }
  );

  if (!response.ok) {
    throw new Error("Upload failed. Check your internet connection or Cloudinary preset.");
  }
  const data = await response.json();
  return data.secure_url;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [members, setMembers] = useState([]);
  const [worshipItems, setWorshipItems] = useState([]);
  const [magazines, setMagazines] = useState([]);
  const [moments, setMoments] = useState([]);
  const [achievements, setAchievements] = useState([]);

  // page.type: "home" | "branch" | "division" | "members" | "view-family" | "vocations" | "tree" | "worship" | "magazines" | "moments" | "achievements" | "admin"
  const [page, setPage] = useState({ type: "home" });
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Member modal
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(null);
  const [photoData, setPhotoData] = useState("");
  const [modal, setModal] = useState(false);

  // Community post modal
  const [postModalType, setPostModalType] = useState(null);
  const [postForm, setPostForm] = useState(emptyPostForm);
  const [postFile, setPostFile] = useState(null);

  // Auth states
  const [authMode, setAuthMode] = useState("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isAdmin =
    Boolean(user?.email) &&
    user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  useEffect(() => {
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    if (!user) {
      setMembers([]);
      setWorshipItems([]);
      setMagazines([]);
      setMoments([]);
      setAchievements([]);
      return;
    }

    const unsubMembers = onSnapshot(
      query(collection(db, "members"), orderBy("name")),
      (snap) => setMembers(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err.message)
    );

    const unsubWorship = onSnapshot(
      query(collection(db, "worship"), orderBy("createdAt", "desc")),
      (snap) => setWorshipItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err.message)
    );

    const unsubMagazines = onSnapshot(
      query(collection(db, "magazines"), orderBy("createdAt", "desc")),
      (snap) => setMagazines(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err.message)
    );

    const unsubMoments = onSnapshot(
      query(collection(db, "moments"), orderBy("createdAt", "desc")),
      (snap) => setMoments(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err.message)
    );

    const unsubAchievements = onSnapshot(
      query(collection(db, "achievements"), orderBy("createdAt", "desc")),
      (snap) => setAchievements(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => setError(err.message)
    );

    return () => {
      unsubMembers();
      unsubWorship();
      unsubMagazines();
      unsubMoments();
      unsubAchievements();
    };
  }, [user]);

  async function handleEmailAuth(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      if (authMode === "signin") {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        if (fullName.trim()) {
          await updateProfile(cred.user, { displayName: cleanText(fullName) });
        }
      }
    } catch (err) {
      if (err.code === "auth/email-already-in-use") {
        setError("This email is already registered. Please sign in instead.");
      } else if (err.code === "auth/weak-password") {
        setError("Password must be at least 6 characters.");
      } else {
        setError(
          authMode === "signin"
            ? "Login failed. Check your email and password."
            : err.message || "Sign up failed. Please try again."
        );
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn() {
    setError("");
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error(err);
      setError(
        err.message ||
          "Google sign-in failed. Make sure Google Sign-In is enabled in Firebase."
      );
    } finally {
      setBusy(false);
    }
  }

  function navigate(nextPage) {
    if (nextPage.type === "admin" && !isAdmin) return;
    setPage(nextPage);
    setSearch("");
    setCategoryFilter("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ===== MEMBER CRUD =====
  // Anyone logged in can ADD; ONLY Admin can EDIT or DELETE.
  function openAdd(
    branch = page.branch || 1,
    division = page.division || 1,
    defaultCategory = "other"
  ) {
    setEditing(null);
    setForm({
      ...emptyForm,
      branch: String(branch),
      division: String(division),
      generation: "1",
      category: defaultCategory,
      status: "active",
    });
    setPhoto(null);
    setPhotoData("");
    setError("");
    setModal(true);
  }

  function openEdit(member) {
    if (!isAdmin) return;
    setEditing(member);
    setForm({
      ...emptyForm,
      ...member,
      branch: String(member.branch),
      division: String(member.division),
      generation: String(member.generation || 1),
      category: member.category || "other",
      status: member.status || "active",
    });
    setPhoto(null);
    setPhotoData(member.photoURL || "");
    setError("");
    setModal(true);
  }

  async function saveMember(e) {
    e.preventDefault();
    if (editing && !isAdmin) return;

    setBusy(true);
    setError("");

    try {
      let photoURL = editing?.photoURL || "";

      if (photo) {
        const compressed = await compressImage(photo);
        photoURL = await uploadToCloudinary(compressed, "image");
      }

      const memberData = {
        name: cleanText(form.name),
        branch: Number(form.branch),
        division: Number(form.division),
        generation: Number(form.generation),
        category: form.category || "other",
        status: form.status || "active",
        dob: form.dob || "",
        phone: cleanText(form.phone),
        email: form.email.trim().toLowerCase(),
        spouse: cleanText(form.spouse),
        parents: cleanText(form.parents),
        children: cleanText(form.children),
        bio: form.bio.trim(),
        photoURL,
        updatedAt: new Date().toISOString(),
      };

      if (editing) {
        await updateDoc(doc(db, "members", editing.id), memberData);
      } else {
        await addDoc(collection(db, "members"), {
          ...memberData,
          addedBy: user?.displayName || user?.email || "Family Member",
          addedByEmail: user?.email || "",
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
    if (!window.confirm(`Remove ${member.name} from the family directory?`)) return;

    setError("");
    try {
      await deleteDoc(doc(db, "members", member.id));
    } catch (err) {
      setError(err.message || "Could not remove the member.");
    }
  }

  // ===== COMMUNITY POSTS CRUD =====
  function openPostModal(type) {
    setPostModalType(type);
    setPostForm(emptyPostForm);
    setPostFile(null);
    setError("");
  }

  async function savePost(e) {
    e.preventDefault();
    if (!postModalType) return;

    setBusy(true);
    setError("");

    try {
      let fileURL = "";
      let fileType = "";

      if (postFile) {
        if (postFile.type.startsWith("image/")) {
          const compressed = await compressImage(postFile);
          fileURL = await uploadToCloudinary(compressed, "image");
          fileType = "image";
        } else {
          if (postFile.size > MAX_PDF_BYTES) {
            throw new Error("PDF/document is too large. Please keep files under 15 MB.");
          }
          fileURL = await uploadToCloudinary(postFile, "auto");
          fileType = "file";
        }
      }

      await addDoc(collection(db, postModalType), {
        title: cleanText(postForm.title),
        subtitle: cleanText(postForm.subtitle),
        description: postForm.description.trim(),
        link: postForm.link.trim(),
        date: postForm.date || "",
        fileURL,
        fileType,
        uploadedBy: user?.displayName || user?.email || "Family Member",
        uploadedByEmail: user?.email || "",
        createdAt: new Date().toISOString(),
      });

      setPostModalType(null);
      setPostForm(emptyPostForm);
      setPostFile(null);
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not upload. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(collectionName, item) {
    if (!isAdmin) return;
    if (!window.confirm(`Delete "${item.title}"?`)) return;

    try {
      await deleteDoc(doc(db, collectionName, item.id));
    } catch (err) {
      setError(err.message || "Could not delete item.");
    }
  }

  // ===== ADMIN CSV BACKUP =====
  function exportMembersCSV() {
    if (!isAdmin) return;
    const headers = [
      "Name", "Category", "Status", "Branch", "Division", "Generation",
      "DOB", "Phone", "Email", "Spouse", "Parents", "Children", "Bio",
    ];
    const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = members.map((m) =>
      [
        m.name,
        m.category || "other",
        m.status || "active",
        getBranchName(m.branch),
        m.division,
        m.generation || 1,
        m.dob || "",
        m.phone || "",
        m.email || "",
        m.spouse || "",
        m.parents || "",
        m.children || "",
        m.bio || "",
      ]
        .map(escape)
        .join(",")
    );

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `thysseril-family-backup-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const getCategory = (member) => member.category || "other";
  const getBranchName = (id) => getBranch(id)?.name || `Branch ${id}`;

  const fathersList = members.filter((m) => getCategory(m) === "father");
  const sistersList = members.filter((m) => getCategory(m) === "sister");
  const othersList = members.filter((m) => getCategory(m) === "other");

  const visibleMembers = members.filter((member) => {
    const matchesSearch = [
      member.name,
      member.spouse,
      member.parents,
      member.children,
      member.phone,
      member.email,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (categoryFilter !== "all" && getCategory(member) !== categoryFilter) {
      return false;
    }

    if (page.type === "division") {
      return (
        Number(member.branch) === page.branch &&
        Number(member.division) === page.division
      );
    }

    if (page.type === "members" && page.branch) {
      return Number(member.branch) === page.branch;
    }

    return true;
  });

  const countForBranch = (branch) =>
    members.filter((m) => Number(m.branch) === branch).length;

  const countForDivision = (branch, division) =>
    members.filter(
      (m) => Number(m.branch) === branch && Number(m.division) === division
    ).length;

  // ========== MEMBER CARD (everyone can now see phone / email / DOB) ==========
  const renderMemberCard = (member) => (
    <article className="member-card" key={member.id}>
      {member.photoURL ? (
        <img className="member-photo" src={member.photoURL} alt={member.name} />
      ) : (
        <div className="member-placeholder">
          {member.name?.charAt(0)?.toUpperCase()}
        </div>
      )}

      <div className="member-info">
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          <h3>{member.name}</h3>
          {getCategory(member) === "father" && (
            <span style={{ fontSize: "0.72rem", background: "#dbeafe", color: "#1e40af", padding: "2px 8px", borderRadius: "99px", fontWeight: "600" }}>
              Father
            </span>
          )}
          {getCategory(member) === "sister" && (
            <span style={{ fontSize: "0.72rem", background: "#fce7f3", color: "#9d174d", padding: "2px 8px", borderRadius: "99px", fontWeight: "600" }}>
              Sister
            </span>
          )}
          {member.status === "deceased" && (
            <span style={{ fontSize: "0.72rem", background: "#f1f5f9", color: "#475569", padding: "2px 8px", borderRadius: "99px", fontWeight: "600" }}>
              In Loving Memory
            </span>
          )}
        </div>

        <p>
          {getBranchName(member.branch)} · {getDivisionLabel(member.branch, member.division)} · Gen {member.generation || 1}
        </p>
        {member.spouse && <p>Spouse: {member.spouse}</p>}
        {member.parents && <p>Parents: {member.parents}</p>}
        {member.children && <p>Children: {member.children}</p>}

        {/* Now visible to EVERYONE */}
        {member.dob && <p>Born: {member.dob}</p>}
        {member.phone && <p>Phone: {member.phone}</p>}
        {member.email && <p>Email: {member.email}</p>}

        {member.bio && <p className="bio">{member.bio}</p>}

        {isAdmin && (
          <div className="member-actions">
            <button onClick={() => openEdit(member)}>Edit</button>
            <button className="danger" onClick={() => removeMember(member)}>
              Remove
            </button>
          </div>
        )}
      </div>
    </article>
  );

  const renderPostGrid = (items, collectionName, emptyMsg) => {
    if (items.length === 0) {
      return (
        <div className="empty">
          <h3>Nothing added yet</h3>
          <p>{emptyMsg}</p>
        </div>
      );
    }

    return (
      <div className="member-grid">
        {items.map((item) => (
          <article className="member-card" key={item.id}>
            {item.fileURL && item.fileType === "image" && (
              <img
                className="member-photo"
                src={item.fileURL}
                alt={item.title}
                style={{ width: "100%", height: "200px", objectFit: "cover" }}
              />
            )}

            <div className="member-info">
              <h3>{item.title}</h3>
              {item.subtitle && (
                <p style={{ fontWeight: "600", color: "#334155" }}>{item.subtitle}</p>
              )}
              {item.date && <p>Date: {item.date}</p>}
              {item.description && <p className="bio">{item.description}</p>}

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
                {item.fileURL && item.fileType === "file" && (
                  <a
                    href={item.fileURL}
                    target="_blank"
                    rel="noreferrer"
                    className="primary"
                    style={{ padding: "6px 12px", textDecoration: "none", fontSize: "0.85rem", borderRadius: "6px" }}
                  >
                    📄 Open / Download
                  </a>
                )}
                {item.link && (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noreferrer"
                    className="secondary"
                    style={{ padding: "6px 12px", textDecoration: "none", fontSize: "0.85rem", borderRadius: "6px" }}
                  >
                    🔗 Open Link
                  </a>
                )}
                {isAdmin && (
                  <button
                    className="danger"
                    onClick={() => deletePost(collectionName, item)}
                    style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                  >
                    Delete
                  </button>
                )}
              </div>

              <p style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "10px" }}>
                Shared by {item.uploadedBy}
              </p>
            </div>
          </article>
        ))}
      </div>
    );
  };

  const adminBtnStyle = {
    background: "linear-gradient(135deg, #f59e0b, #d97706)",
    color: "#ffffff",
    border: "none",
    borderRadius: "999px",
    padding: "8px 14px",
    fontWeight: "700",
    fontSize: "0.85rem",
    cursor: "pointer",
    boxShadow: "0 4px 12px rgba(217, 119, 6, 0.35)",
    whiteSpace: "nowrap",
  };

  // ========== LOGIN / SIGN UP SCREEN ==========
  if (!user) {
    return (
      <main className="login-page">
        <form className="login-card" onSubmit={handleEmailAuth}>
          <img
            src={JESUS_IMAGE_URL}
            alt="Jesus"
            style={{
              width: "120px",
              height: "120px",
              objectFit: "cover",
              borderRadius: "50%",
              margin: "0 auto 12px",
              display: "block",
              border: "3px solid #e2e8f0",
              boxShadow: "0 6px 18px rgba(0, 0, 0, 0.12)",
            }}
          />
          <p className="eyebrow">OUR FAMILY · OUR ROOTS</p>
          <h1>Thysseril Family</h1>
          <p>
            {authMode === "signin"
              ? "Sign in to access the family portal."
              : "Create your account to join the family portal."}
          </p>

          <div style={{ display: "flex", gap: "8px", marginBottom: "14px" }}>
            <button
              type="button"
              className={authMode === "signin" ? "primary" : "secondary"}
              style={{ flex: 1 }}
              onClick={() => { setAuthMode("signin"); setError(""); }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={authMode === "signup" ? "primary" : "secondary"}
              style={{ flex: 1 }}
              onClick={() => { setAuthMode("signup"); setError(""); }}
            >
              Sign Up
            </button>
          </div>

          {authMode === "signup" && (
            <label>
              Full name
              <input
                type="text"
                required
                placeholder="Enter your name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </label>
          )}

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
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {error && <p className="error">{error}</p>}

          <button className="primary" disabled={busy}>
            {busy
              ? "Please wait..."
              : authMode === "signin"
              ? "Sign in"
              : "Create account"}
          </button>

          <div style={{ textAlign: "center", margin: "12px 0", fontSize: "0.85rem", color: "#64748b" }}>
            — or —
          </div>

          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={handleGoogleSignIn}
            style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
          >
            Continue with Google
          </button>
        </form>
      </main>
    );
  }

  // ========== MAIN APP ==========
  return (
    <div className="app">
      {/* Navbar */}
      <header className="navbar" style={{ flexWrap: "wrap", gap: "10px" }}>
        <button className="brand" onClick={() => navigate({ type: "home" })}>
          🌳 THYSSERIL FAMILY
        </button>

        <nav
          className="nav-actions"
          style={{
            display: "flex",
            gap: "6px",
            alignItems: "center",
            overflowX: "auto",
            maxWidth: "100%",
            paddingBottom: "4px",
          }}
        >
          <button className="secondary" style={{ whiteSpace: "nowrap" }} onClick={() => navigate({ type: "view-family" })}>
            👨‍👩‍👧‍👦 View Family
          </button>
          <button className="secondary" style={{ whiteSpace: "nowrap" }} onClick={() => navigate({ type: "members" })}>
            👥 Members
          </button>
          <button className="secondary" style={{ whiteSpace: "nowrap" }} onClick={() => navigate({ type: "vocations" })}>
            ✝ Fathers & Sisters
          </button>
          <button className="secondary" style={{ whiteSpace: "nowrap" }} onClick={() => navigate({ type: "worship" })}>
            🙏 Worship
          </button>
          <button className="secondary" style={{ whiteSpace: "nowrap" }} onClick={() => navigate({ type: "magazines" })}>
            📖 Magazines
          </button>
          <button className="secondary" style={{ whiteSpace: "nowrap" }} onClick={() => navigate({ type: "moments" })}>
            📸 Moments
          </button>
          <button className="secondary" style={{ whiteSpace: "nowrap" }} onClick={() => navigate({ type: "achievements" })}>
            🏆 Achievements
          </button>
          <button className="secondary" style={{ whiteSpace: "nowrap" }} onClick={() => navigate({ type: "tree" })}>
            🌳 Tree
          </button>

          {isAdmin && (
            <button type="button" style={adminBtnStyle} onClick={() => navigate({ type: "admin" })}>
              🛡️ Admin Panel
            </button>
          )}

          <button className="secondary" style={{ whiteSpace: "nowrap" }} onClick={() => signOut(auth)}>
            Sign out
          </button>
        </nav>
      </header>

      <main className="container">
        {error && (
          <div className="error-banner">
            {error}
            <button onClick={() => setError("")}>Dismiss</button>
          </div>
        )}

        {/* ========== ADMIN DASHBOARD ========== */}
        {page.type === "admin" && isAdmin && (
          <section className="section">
            <button className="back" onClick={() => navigate({ type: "home" })}>
              ← Back to Home
            </button>

            <div
              style={{
                background: "linear-gradient(135deg, #0f172a, #1e293b)",
                color: "#fff",
                padding: "24px",
                borderRadius: "16px",
                marginTop: "12px",
              }}
            >
              <span
                style={{
                  display: "inline-block",
                  background: "#f59e0b",
                  color: "#0f172a",
                  fontSize: "0.75rem",
                  fontWeight: "800",
                  padding: "4px 10px",
                  borderRadius: "99px",
                  marginBottom: "10px",
                }}
              >
                ADMIN ONLY · {ADMIN_EMAIL}
              </span>
              <h1 style={{ margin: "0 0 8px", fontSize: "1.7rem" }}>
                🛡️ Admin Control Panel
              </h1>
              <p style={{ margin: 0, color: "#cbd5e1", fontSize: "0.95rem" }}>
                Edit/delete family records, moderate uploads, and export CSV backups.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                gap: "12px",
                marginTop: "20px",
              }}
            >
              {[
                { label: "Total Members", value: members.length, color: "#2563eb" },
                { label: "Fathers", value: fathersList.length, color: "#1d4ed8" },
                { label: "Sisters", value: sistersList.length, color: "#be185d" },
                { label: "Worship", value: worshipItems.length, color: "#7c3aed" },
                { label: "Magazines", value: magazines.length, color: "#059669" },
                { label: "Moments", value: moments.length, color: "#d97706" },
                { label: "Achievements", value: achievements.length, color: "#dc2626" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  style={{
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderTop: `4px solid ${stat.color}`,
                    borderRadius: "12px",
                    padding: "14px",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: "1.6rem", fontWeight: "800", color: stat.color }}>
                    {stat.value}
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "#475569", marginTop: "4px" }}>
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: "24px", display: "flex", flexWrap: "wrap", gap: "10px" }}>
              <button className="primary" onClick={() => openAdd(1, 1, "other")}>
                + Add Member
              </button>
              <button className="secondary" onClick={() => openPostModal("worship")}>
                + Add Worship
              </button>
              <button className="secondary" onClick={() => openPostModal("magazines")}>
                + Upload Magazine
              </button>
              <button className="primary" onClick={exportMembersCSV}>
                ⬇ Export Members CSV Backup
              </button>
            </div>

            <div style={{ marginTop: "28px" }}>
              <h3>Manage All Members ({members.length})</h3>
              <div style={{ overflowX: "auto", marginTop: "10px", background: "#fff", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", minWidth: "600px" }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                      <th style={{ padding: "12px" }}>Name</th>
                      <th style={{ padding: "12px" }}>Role / Status</th>
                      <th style={{ padding: "12px" }}>Branch</th>
                      <th style={{ padding: "12px" }}>Phone</th>
                      <th style={{ padding: "12px" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m) => (
                      <tr key={m.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "12px", fontWeight: "600" }}>{m.name}</td>
                        <td style={{ padding: "12px", textTransform: "capitalize" }}>
                          {getCategory(m)} {m.status === "deceased" ? "(Deceased)" : ""}
                        </td>
                        <td style={{ padding: "12px" }}>
                          {getBranchName(m.branch)} · {getDivisionLabel(m.branch, m.division)}
                        </td>
                        <td style={{ padding: "12px" }}>{m.phone || "—"}</td>
                        <td style={{ padding: "12px", display: "flex", gap: "8px" }}>
                          <button className="secondary" onClick={() => openEdit(m)} style={{ padding: "4px 10px" }}>
                            Edit
                          </button>
                          <button className="danger" onClick={() => removeMember(m)} style={{ padding: "4px 10px" }}>
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ========== HOME ========== */}
        {page.type === "home" && (
          <>
            <section className="hero">
              <p className="eyebrow">OUR FAMILY · OUR HERITAGE</p>
              <h1>
                One family.
                <br />
                Many stories.
              </h1>
              <p>
                Signed in as <strong>{user.displayName || user.email}</strong>. Anyone can add new members or share magazines, prayers, and memories; only Admin can edit or remove records.
              </p>
              <div className="stats">
                <span><strong>{members.length}</strong> Members</span>
                <span><strong>{fathersList.length}</strong> Fathers</span>
                <span><strong>{sistersList.length}</strong> Sisters</span>
                <span><strong>{moments.length}</strong> Moments</span>
                <span><strong>{achievements.length}</strong> Achievements</span>
              </div>
            </section>

            <section className="section">
              <div className="section-title">
                <div>
                  <h2>Explore our branches</h2>
                  <p className="subheading">
                    Thysseril (4) · Manakalam-Methikalam (5) · Pathiparambil (3). Generations 1–10.
                  </p>
                </div>
                <button className="primary add-button" onClick={() => openAdd()}>
                  + Add member
                </button>
              </div>

              <div className="branch-grid">
                {branches.map((branch) => (
                  <button
                    className={`branch-card branch-${branch.id}`}
                    key={branch.id}
                    onClick={() => navigate({ type: "branch", branch: branch.id })}
                  >
                    <span className="branch-art">{branch.symbol}</span>
                    <h3>{branch.name}</h3>
                    {branch.founder && (
                      <p style={{ fontSize: "0.85rem", color: "#64748b", margin: "2px 0" }}>
                        {branch.founder}
                      </p>
                    )}
                    <p>
                      {countForBranch(branch.id)} members · {branch.divisions} sub-branches
                    </p>
                    <span>Open branch →</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="section">
              <h2>Family Hub</h2>
              <p className="subheading">Jump directly to any section.</p>
              <div className="branch-grid">
                <button className="branch-card" onClick={() => navigate({ type: "view-family" })}>
                  <span className="branch-art">👨‍👩‍👧‍👦</span>
                  <h3>View Family</h3>
                  <p>Full directory of everyone</p>
                  <span>Open →</span>
                </button>
                <button className="branch-card" onClick={() => navigate({ type: "worship" })}>
                  <span className="branch-art">🙏</span>
                  <h3>Praise & Worship</h3>
                  <p>{worshipItems.length} prayers & songs</p>
                  <span>Open →</span>
                </button>
                <button className="branch-card" onClick={() => navigate({ type: "magazines" })}>
                  <span className="branch-art">📖</span>
                  <h3>Family Magazines</h3>
                  <p>{magazines.length} issues uploaded</p>
                  <span>Open →</span>
                </button>
                <button className="branch-card" onClick={() => navigate({ type: "moments" })}>
                  <span className="branch-art">📸</span>
                  <h3>Memorable Moments</h3>
                  <p>{moments.length} memories</p>
                  <span>Open →</span>
                </button>
                <button className="branch-card" onClick={() => navigate({ type: "achievements" })}>
                  <span className="branch-art">🏆</span>
                  <h3>Achievements</h3>
                  <p>{achievements.length} milestones</p>
                  <span>Open →</span>
                </button>
              </div>
            </section>
          </>
        )}

        {/* ========== BRANCH (dynamic divisions) ========== */}
        {page.type === "branch" && (
          <>
            <section className="page-heading">
              <button className="back" onClick={() => navigate({ type: "home" })}>
                ← Back to Home
              </button>
              <p className="eyebrow">THYSSERIL FAMILY</p>
              <h1>
                {getBranchName(page.branch)} Branch
                {getBranch(page.branch)?.founder ? ` · ${getBranch(page.branch).founder}` : ""}
              </h1>
            </section>

            <section className="section">
              <div className="section-title">
                <h2>
                  Choose a sub-branch ({getDivisionCount(page.branch)} total)
                </h2>
                <button
                  className="secondary"
                  onClick={() => navigate({ type: "members", branch: page.branch })}
                >
                  View all {getBranchName(page.branch)} members →
                </button>
              </div>
              <div className="division-grid">
                {Array.from({ length: getDivisionCount(page.branch) }, (_, i) => i + 1).map(
                  (division) => (
                    <button
                      className="division-card"
                      key={division}
                      onClick={() =>
                        navigate({
                          type: "division",
                          branch: page.branch,
                          division,
                        })
                      }
                    >
                      <span>{getDivisionLabel(page.branch, division)}</span>
                      <small>{countForDivision(page.branch, division)} members</small>
                      <b>→</b>
                    </button>
                  )
                )}
              </div>
            </section>
          </>
        )}

        {/* ========== DIVISION MEMBERS ========== */}
        {page.type === "division" && (
          <>
            <section className="page-heading">
              <button
                className="back"
                onClick={() => navigate({ type: "branch", branch: page.branch })}
              >
                ← Back to {getBranchName(page.branch)}
              </button>
              <p className="eyebrow">THYSSERIL FAMILY</p>
              <h1>
                {getBranchName(page.branch)} · {getDivisionLabel(page.branch, page.division)}
              </h1>
            </section>

            <section className="section">
              <div className="section-title">
                <div>
                  <h2>Members in this sub-branch</h2>
                  <p className="subheading">Search members or add someone new to this division.</p>
                </div>
                <button className="primary add-button" onClick={() => openAdd(page.branch, page.division)}>
                  + Add member
                </button>
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
                {[
                  { id: "all", label: "All" },
                  { id: "father", label: "Fathers" },
                  { id: "sister", label: "Sisters" },
                  { id: "other", label: "Others" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={categoryFilter === tab.id ? "primary" : "secondary"}
                    style={{ padding: "6px 14px", borderRadius: "99px" }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <input
                className="search"
                placeholder="Search division members..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <div className="member-grid">
                {visibleMembers.map(renderMemberCard)}
              </div>

              {visibleMembers.length === 0 && (
                <div className="empty">
                  <h3>No members in this division yet</h3>
                  <p>Click "+ Add member" above to add the first profile.</p>
                </div>
              )}
            </section>
          </>
        )}

        {/* ========== ALL MEMBERS (by branch filter) ========== */}
        {page.type === "members" && (
          <>
            <section className="page-heading">
              <button
                className="back"
                onClick={() =>
                  navigate(page.branch ? { type: "branch", branch: page.branch } : { type: "home" })
                }
              >
                ← Back
              </button>
              <p className="eyebrow">THYSSERIL FAMILY</p>
              <h1>{page.branch ? `${getBranchName(page.branch)} Members` : "All Family Members"}</h1>
            </section>

            <section className="section">
              <div className="section-title">
                <div>
                  <h2>Directory</h2>
                  <p className="subheading">
                    Full details (phone, email, DOB) are visible to all family members.
                  </p>
                </div>
                <button className="primary add-button" onClick={() => openAdd(page.branch || 1, 1)}>
                  + Add member
                </button>
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
                {[
                  { id: "all", label: "All" },
                  { id: "father", label: "Fathers" },
                  { id: "sister", label: "Sisters" },
                  { id: "other", label: "Others" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={categoryFilter === tab.id ? "primary" : "secondary"}
                    style={{ padding: "6px 14px", borderRadius: "99px" }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <input
                className="search"
                placeholder="Search family members..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <div className="member-grid">
                {visibleMembers.map(renderMemberCard)}
              </div>

              {visibleMembers.length === 0 && (
                <div className="empty">
                  <h3>No matching members found</h3>
                  <p>Try clearing your search or add a new member.</p>
                </div>
              )}
            </section>
          </>
        )}

        {/* ========== VIEW FAMILY (dedicated full directory) ========== */}
        {page.type === "view-family" && (
          <section className="section">
            <button className="back" onClick={() => navigate({ type: "home" })}>
              ← Back to Home
            </button>

            <div className="section-title" style={{ marginTop: "10px" }}>
              <div>
                <h2>👨‍👩‍👧‍👦 View Family</h2>
                <p className="subheading">
                  Complete family directory. Everyone can see all details (phone, email, DOB, etc.).
                </p>
              </div>
              <button className="primary add-button" onClick={() => openAdd()}>
                + Add member
              </button>
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
              {[
                { id: "all", label: "All" },
                { id: "father", label: "Fathers" },
                { id: "sister", label: "Sisters" },
                { id: "other", label: "Others" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={categoryFilter === tab.id ? "primary" : "secondary"}
                  style={{ padding: "6px 14px", borderRadius: "99px" }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <input
              className="search"
              placeholder="Search by name, phone, email, spouse, parents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <div className="member-grid">
              {visibleMembers.map(renderMemberCard)}
            </div>

            {visibleMembers.length === 0 && (
              <div className="empty">
                <h3>No matching members found</h3>
                <p>Try clearing your search or add a new member.</p>
              </div>
            )}
          </section>
        )}

        {/* ========== VOCATIONS ========== */}
        {page.type === "vocations" && (
          <section className="section">
            <button className="back" onClick={() => navigate({ type: "home" })}>
              ← Back to Home
            </button>
            <h2 style={{ marginTop: "10px" }}>Fathers, Sisters & Others</h2>

            <div style={{ marginTop: "28px" }}>
              <div className="section-title">
                <h3>✝ Fathers ({fathersList.length})</h3>
                <button className="primary" onClick={() => openAdd(1, 1, "father")}>
                  + Add Father
                </button>
              </div>
              {fathersList.length > 0 ? (
                <div className="member-grid">{fathersList.map(renderMemberCard)}</div>
              ) : (
                <p style={{ color: "#64748b", marginTop: "8px" }}>No fathers listed yet.</p>
              )}
            </div>

            <div style={{ marginTop: "36px" }}>
              <div className="section-title">
                <h3>✝ Sisters ({sistersList.length})</h3>
                <button className="primary" onClick={() => openAdd(1, 1, "sister")}>
                  + Add Sister
                </button>
              </div>
              {sistersList.length > 0 ? (
                <div className="member-grid">{sistersList.map(renderMemberCard)}</div>
              ) : (
                <p style={{ color: "#64748b", marginTop: "8px" }}>No sisters listed yet.</p>
              )}
            </div>

            <div style={{ marginTop: "36px" }}>
              <div className="section-title">
                <h3>👥 Other Members ({othersList.length})</h3>
                <button className="primary" onClick={() => openAdd(1, 1, "other")}>
                  + Add Member
                </button>
              </div>
              {othersList.length > 0 ? (
                <div className="member-grid">{othersList.map(renderMemberCard)}</div>
              ) : (
                <p style={{ color: "#64748b", marginTop: "8px" }}>No other members listed yet.</p>
              )}
            </div>
          </section>
        )}

        {/* ========== WORSHIP ========== */}
        {page.type === "worship" && (
          <section className="section">
            <button className="back" onClick={() => navigate({ type: "home" })}>
              ← Back to Home
            </button>
            <div className="section-title" style={{ marginTop: "10px" }}>
              <div>
                <h2>🙏 Praise & Worship</h2>
                <p className="subheading">
                  Anyone in the family can share prayers, verses, or worship songs.
                </p>
              </div>
              <button className="primary" onClick={() => openPostModal("worship")}>
                + Add Prayer / Song
              </button>
            </div>
            {renderPostGrid(
              worshipItems,
              "worship",
              "Be the first to share a prayer, Bible verse, or worship song."
            )}
          </section>
        )}

        {/* ========== MAGAZINES ========== */}
        {page.type === "magazines" && (
          <section className="section">
            <button className="back" onClick={() => navigate({ type: "home" })}>
              ← Back to Home
            </button>
            <div className="section-title" style={{ marginTop: "10px" }}>
              <div>
                <h2>📖 Family Magazines</h2>
                <p className="subheading">
                  Upload PDFs (max 15 MB) or images (max 5 MB). Name editions like "2026 - Christmas Edition".
                </p>
              </div>
              <button className="primary" onClick={() => openPostModal("magazines")}>
                + Upload Magazine
              </button>
            </div>
            {renderPostGrid(
              magazines,
              "magazines",
              "No family magazines uploaded for this year yet."
            )}
          </section>
        )}

        {/* ========== MOMENTS ========== */}
        {page.type === "moments" && (
          <section className="section">
            <button className="back" onClick={() => navigate({ type: "home" })}>
              ← Back to Home
            </button>
            <div className="section-title" style={{ marginTop: "10px" }}>
              <div>
                <h2>📸 Memorable Moments</h2>
                <p className="subheading">
                  Photos (max 5 MB) and stories from family gatherings.
                </p>
              </div>
              <button className="primary" onClick={() => openPostModal("moments")}>
                + Add Moment
              </button>
            </div>
            {renderPostGrid(
              moments,
              "moments",
              "Share the first memorable family photo or story."
            )}
          </section>
        )}

        {/* ========== ACHIEVEMENTS ========== */}
        {page.type === "achievements" && (
          <section className="section">
            <button className="back" onClick={() => navigate({ type: "home" })}>
              ← Back to Home
            </button>
            <div className="section-title" style={{ marginTop: "10px" }}>
              <div>
                <h2>🏆 Achievements</h2>
                <p className="subheading">
                  Celebrating academic, career, sports, and community milestones.
                </p>
              </div>
              <button className="primary" onClick={() => openPostModal("achievements")}>
                + Add Achievement
              </button>
            </div>
            {renderPostGrid(
              achievements,
              "achievements",
              "No achievements posted yet. Celebrate someone today!"
            )}
          </section>
        )}

        {/* ========== FAMILY TREE (up to Gen 10) ========== */}
        {page.type === "tree" && (
          <section className="section">
            <div className="section-title">
              <div>
                <button className="back" onClick={() => navigate({ type: "home" })}>
                  ← Back to Home
                </button>
                <h2>Thysseril Family Tree</h2>
                <p className="subheading">
                  Hierarchical view: Branch → Sub-branch → Generation (1–10).
                  Thysseril has 4, Manakalam-Methikalam has 5, Pathiparambil has 3.
                </p>
              </div>
            </div>

            <div className="tree-container" style={{ display: "flex", flexDirection: "column", gap: "30px", marginTop: "20px" }}>
              {branches.map((branchObj) => {
                const branchMembers = members.filter((m) => Number(m.branch) === branchObj.id);
                return (
                  <div
                    key={branchObj.id}
                    className="tree-branch-card"
                    style={{ background: "#f9f9f9", padding: "20px", borderRadius: "12px", border: "1px solid #e0e0e0" }}
                  >
                    <h3 style={{ fontSize: "1.4rem", marginBottom: "10px" }}>
                      {branchObj.symbol} {branchObj.name} Branch
                      {branchObj.founder ? ` · ${branchObj.founder}` : ""}
                    </h3>
                    <p style={{ color: "#666", marginBottom: "15px" }}>
                      {branchMembers.length} Total Members · {branchObj.divisions} sub-branches
                    </p>

                    {Array.from({ length: branchObj.divisions }, (_, i) => i + 1).map((divNum) => {
                      const divMembers = branchMembers.filter((m) => Number(m.division) === divNum);
                      if (divMembers.length === 0) return null;

                      return (
                        <div
                          key={divNum}
                          className="tree-division"
                          style={{ marginLeft: "15px", marginTop: "15px", paddingLeft: "15px", borderLeft: "3px solid #ccc" }}
                        >
                          <h4 style={{ color: "#333", marginBottom: "8px" }}>
                            {getDivisionLabel(branchObj.id, divNum)}
                          </h4>

                          {Array.from({ length: 10 }, (_, i) => i + 1).map((genNum) => {
                            const genMembers = divMembers.filter(
                              (m) => Number(m.generation || 1) === genNum
                            );
                            if (genMembers.length === 0) return null;

                            return (
                              <div
                                key={genNum}
                                className="tree-generation"
                                style={{ marginLeft: "20px", marginTop: "10px" }}
                              >
                                <span
                                  style={{
                                    fontSize: "0.85rem",
                                    fontWeight: "bold",
                                    background: "#e2e8f0",
                                    padding: "2px 8px",
                                    borderRadius: "4px",
                                  }}
                                >
                                  Generation {genNum}
                                </span>

                                <div
                                  className="tree-members-row"
                                  style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "8px" }}
                                >
                                  {genMembers.map((member) => (
                                    <div
                                      key={member.id}
                                      onClick={() => isAdmin && openEdit(member)}
                                      style={{
                                        background: "#fff",
                                        border: "1px solid #cbd5e1",
                                        padding: "8px 12px",
                                        borderRadius: "8px",
                                        cursor: isAdmin ? "pointer" : "default",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "8px",
                                      }}
                                    >
                                      {member.photoURL ? (
                                        <img
                                          src={member.photoURL}
                                          alt={member.name}
                                          style={{ width: 30, height: 30, borderRadius: "50%", objectFit: "cover" }}
                                        />
                                      ) : (
                                        <div
                                          style={{
                                            width: 30,
                                            height: 30,
                                            borderRadius: "50%",
                                            background: "#cbd5e1",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            fontSize: "0.8rem",
                                            fontWeight: "bold",
                                          }}
                                        >
                                          {member.name?.charAt(0)}
                                        </div>
                                      )}
                                      <div>
                                        <div style={{ fontSize: "0.9rem", fontWeight: "600" }}>
                                          {member.name} {member.status === "deceased" ? "†" : ""}
                                        </div>
                                        {member.spouse && (
                                          <div style={{ fontSize: "0.75rem", color: "#666" }}>
                                            m. {member.spouse}
                                          </div>
                                        )}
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
      </main>

      <footer>
        <strong>THYSSERIL FAMILY</strong>
        <p>Our roots. Our people. Our story.</p>
      </footer>

      {/* ========== COMMUNITY POST MODAL ========== */}
      {postModalType && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={savePost}>
            <div className="modal-heading">
              <h2>
                {postModalType === "worship" && "Add Prayer / Worship Song"}
                {postModalType === "magazines" && "Upload Family Magazine"}
                {postModalType === "moments" && "Add Memorable Moment"}
                {postModalType === "achievements" && "Add Achievement"}
              </h2>
              <button
                type="button"
                className="close"
                onClick={() => setPostModalType(null)}
              >
                ✕
              </button>
            </div>

            <label>
              Title *
              <input
                required
                placeholder={
                  postModalType === "magazines"
                    ? "e.g., 2026 - Christmas Edition"
                    : "Enter a clear title"
                }
                value={postForm.title}
                onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
              />
            </label>

            <label>
              {postModalType === "achievements"
                ? "Achiever's Name"
                : postModalType === "worship"
                ? "Verse / Artist"
                : "Subtitle / Edition / Location"}
              <input
                value={postForm.subtitle}
                onChange={(e) => setPostForm({ ...postForm, subtitle: e.target.value })}
              />
            </label>

            <label>
              Date
              <input
                type="date"
                value={postForm.date}
                onChange={(e) => setPostForm({ ...postForm, date: e.target.value })}
              />
            </label>

            <label>
              {postModalType === "magazines"
                ? "Upload PDF (max 15 MB) or Image (max 5 MB)"
                : "Upload Photo (max 5 MB, optional)"}
              <input
                type="file"
                accept={postModalType === "magazines" ? ".pdf,image/*" : "image/*"}
                onChange={(e) => setPostFile(e.target.files?.[0] || null)}
              />
            </label>

            <label>
              External Link (YouTube / Google Drive, optional)
              <input
                type="url"
                placeholder="https://..."
                value={postForm.link}
                onChange={(e) => setPostForm({ ...postForm, link: e.target.value })}
              />
            </label>

            <label>
              Description / Notes
              <textarea
                rows="4"
                value={postForm.description}
                onChange={(e) =>
                  setPostForm({ ...postForm, description: e.target.value })
                }
              />
            </label>

            {error && <p className="error">{error}</p>}

            <div className="modal-actions">
              <button
                type="button"
                className="secondary"
                onClick={() => setPostModalType(null)}
              >
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                {busy ? "Uploading..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========== ADD / EDIT MEMBER MODAL ========== */}
      {modal && (!editing || isAdmin) && (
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
                placeholder="First Middle Last"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>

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
                    const maxDiv = getDivisionCount(newBranch);
                    const currentDiv = Number(form.division);
                    setForm({
                      ...form,
                      branch: newBranch,
                      division: currentDiv > maxDiv ? "1" : form.division,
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
                  value={form.division}
                  onChange={(e) => setForm({ ...form, division: e.target.value })}
                >
                  {Array.from({ length: getDivisionCount(form.branch) }, (_, i) => i + 1).map(
                    (d) => (
                      <option key={d} value={d}>
                        {getDivisionLabel(form.branch, d)}
                      </option>
                    )
                  )}
                </select>
              </label>

              <label>
                Generation
                <select
                  value={form.generation}
                  onChange={(e) => setForm({ ...form, generation: e.target.value })}
                >
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((g) => (
                    <option key={g} value={g}>
                      Gen {g}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Profile photo (max 5 MB)
              <input
                type="file"
                accept="image/*"
                onChange={(event) => {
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
                    width: 90,
                    height: 90,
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
