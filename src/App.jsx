import { useEffect, useState } from "react";
import "./App.css";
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

import {
  ADMIN_EMAIL,
  MAX_PDF_BYTES,
  emptyForm,
  emptyPostForm,
} from "./constants";
import {
  getDivisionLetter,
  getBranchDivisions,
  cleanText,
  getMemberChildren,
  collectDescendantIds,
  getBranchName,
} from "./utils/helpers";
import { compressImage, uploadToCloudinary } from "./utils/cloudinary";

import Navbar from "./components/Navbar";
import MobileMenu from "./components/MobileMenu";
import MemberFormModal from "./components/MemberFormModal";
import PostFormModal from "./components/PostFormModal";

import Login from "./pages/Login";
import Home from "./pages/Home";
import Branch from "./pages/Branch";
import Division from "./pages/Division";
import Members from "./pages/Members";
import ViewFamily from "./pages/ViewFamily";
import Vocations from "./pages/Vocations";
import Worship from "./pages/worship"
import Magazines from "./pages/Magazines";
import Moments from "./pages/Moments";
import Achievements from "./pages/Achievements";
import Tree from "./pages/Tree";
import Admin from "./pages/Admin";

const googleProvider = new GoogleAuthProvider();

export default function App() {
  // ========== STATE ==========
  const [user, setUser] = useState(null);
  const [members, setMembers] = useState([]);
  const [worshipItems, setWorshipItems] = useState([]);
  const [magazines, setMagazines] = useState([]);
  const [moments, setMoments] = useState([]);
  const [achievements, setAchievements] = useState([]);

  const [page, setPage] = useState({ type: "home" });
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [generationFilter, setGenerationFilter] = useState("all");

  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState(null);
  const [photoData, setPhotoData] = useState("");
  const [removePhoto, setRemovePhoto] = useState(false);
  const [modal, setModal] = useState(false);

  const [postModalType, setPostModalType] = useState(null);
  const [postForm, setPostForm] = useState(emptyPostForm);
  const [postFile, setPostFile] = useState(null);

  const [authMode, setAuthMode] = useState("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [expandedBranches, setExpandedBranches] = useState({ 1: true, 2: true, 3: true });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin =
    Boolean(user?.email) &&
    user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  // ========== EFFECTS ==========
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

    const subscribeCollection = (colName, setter, orderField, direction = "asc") =>
      onSnapshot(
        query(collection(db, colName), orderBy(orderField, direction)),
        (snap) => setter(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => setError(err.message)
      );

    const unsubMembers = subscribeCollection("members", setMembers, "name", "asc");
    const unsubWorship = subscribeCollection("worship", setWorshipItems, "createdAt", "desc");
    const unsubMagazines = subscribeCollection("magazines", setMagazines, "createdAt", "desc");
    const unsubMoments = subscribeCollection("moments", setMoments, "createdAt", "desc");
    const unsubAchievements = subscribeCollection("achievements", setAchievements, "createdAt", "desc");

    return () => {
      unsubMembers();
      unsubWorship();
      unsubMagazines();
      unsubMoments();
      unsubAchievements();
    };
  }, [user]);

  // ========== AUTH HANDLERS ==========
  async function handleEmailAuth(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    try {
      if (authMode === "signin") {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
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

  // ========== NAVIGATE ==========
  function navigate(nextPage) {
    if (nextPage.type === "admin" && !isAdmin) return;
    setPage(nextPage);
    setSearch("");
    setCategoryFilter("all");
    setGenerationFilter("all");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ========== MEMBER CRUD ==========
  function openAdd(
    branch = page.branch || 1,
    division = page.division || "A",
    defaultCategory = "other"
  ) {
    setEditing(null);
    setForm({
      ...emptyForm,
      branch: String(branch),
      division: getDivisionLetter(division),
      generation: "1",
      parentId: "",
      category: defaultCategory,
      status: "active",
    });
    setPhoto(null);
    setPhotoData("");
    setRemovePhoto(false);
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
      division: getDivisionLetter(member.division),
      generation: String(member.generation || 1),
      parentId: member.parentId || "",
      category: member.category || "other",
      status: member.status || "active",
    });
    setPhoto(null);
    setPhotoData(member.photoURL || "");
    setRemovePhoto(false);
    setError("");
    setModal(true);
  }

  const getEligibleParents = () => {
    const excluded = editing ? collectDescendantIds(members, editing.id) : new Set();
    return members.filter(
      (candidate) =>
        candidate.id !== editing?.id &&
        !excluded.has(candidate.id) &&
        Number(candidate.branch) === Number(form.branch) &&
        getDivisionLetter(candidate.division) === getDivisionLetter(form.division)
    );
  };

  async function saveMember(e) {
    e.preventDefault();
    if (editing && !isAdmin) return;

    setBusy(true);
    setError("");

    try {
      let photoURL = editing?.photoURL || "";

      if (removePhoto) photoURL = "";
      if (photo) {
        const compressed = await compressImage(photo);
        photoURL = await uploadToCloudinary(compressed, "image");
      }

      const branch = Number(form.branch);
      const division = getDivisionLetter(form.division);

      const parentId = form.parentId || null;
      let generation = 1;
      const parent = parentId ? members.find((member) => member.id === parentId) : null;

      if (parentId && !parent) {
        throw new Error("Selected parent no longer exists. Please select another parent.");
      }
      if (
        parent &&
        (Number(parent.branch) !== branch ||
          getDivisionLetter(parent.division) !== division)
      ) {
        throw new Error("The parent must belong to the same branch and division.");
      }
      if (parent) {
        generation = Number(parent.generation || 1) + 1;
      }

      const hierarchyChanged =
        Boolean(editing) &&
        ((editing.parentId || null) !== parentId ||
          Number(editing.branch) !== branch ||
          getDivisionLetter(editing.division) !== division);

      const oldSiblingGroup = getMemberChildren(members, editing?.parentId || null).filter(
        (m) =>
          Number(m.branch) === Number(editing?.branch) &&
          getDivisionLetter(m.division) === getDivisionLetter(editing?.division)
      );
      const newSiblingGroup = getMemberChildren(members, parentId).filter(
        (m) =>
          m.id !== editing?.id &&
          Number(m.branch) === branch &&
          getDivisionLetter(m.division) === division
      );

      const siblingOrder =
        editing && !hierarchyChanged
          ? Number.isFinite(Number(editing.siblingOrder))
            ? Number(editing.siblingOrder)
            : Math.max(0, oldSiblingGroup.findIndex((m) => m.id === editing.id))
          : newSiblingGroup.length;

      const memberData = {
        name: cleanText(form.name),
        branch,
        division,
        generation,
        parentId,
        siblingOrder,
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

        if (hierarchyChanged) {
          const updateDescendants = async (parentMemberId, parentGeneration) => {
            const children = members.filter((m) => m.parentId === parentMemberId);
            await Promise.all(
              children.map(async (child) => {
                const childGeneration = parentGeneration + 1;
                await updateDoc(doc(db, "members", child.id), {
                  branch,
                  division,
                  generation: childGeneration,
                  updatedAt: new Date().toISOString(),
                });
                await updateDescendants(child.id, childGeneration);
              })
            );
          };
          await updateDescendants(editing.id, generation);
        }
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
      setRemovePhoto(false);
      setEditing(null);
    } catch (err) {
      console.error(err);
      setError(err.message || "Could not save the member.");
    } finally {
      setBusy(false);
    }
  }

  async function moveSibling(member, direction) {
    if (!isAdmin) return;
    const siblings = getMemberChildren(members, member.parentId || null).filter(
      (item) =>
        Number(item.branch) === Number(member.branch) &&
        getDivisionLetter(item.division) === getDivisionLetter(member.division)
    );
    const currentIndex = siblings.findIndex((item) => item.id === member.id);
    const targetIndex = currentIndex + direction;
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= siblings.length) return;

    const reordered = [...siblings];
    [reordered[currentIndex], reordered[targetIndex]] = [
      reordered[targetIndex],
      reordered[currentIndex],
    ];

    try {
      await Promise.all(
        reordered.map((item, index) =>
          updateDoc(doc(db, "members", item.id), {
            siblingOrder: index,
            updatedAt: new Date().toISOString(),
          })
        )
      );
    } catch (err) {
      setError(err.message || "Could not reorder siblings.");
    }
  }

  async function removeMember(member) {
    if (!isAdmin) return;
    const children = members.filter((m) => m.parentId === member.id);
    if (children.length) {
      setError(
        "This member has children. Reassign or remove their children before deleting this member."
      );
      return;
    }
    if (!window.confirm(`Remove ${member.name} from the family directory?`)) return;

    setError("");
    try {
      await deleteDoc(doc(db, "members", member.id));
    } catch (err) {
      setError(err.message || "Could not remove the member.");
    }
  }

  // ========== POSTS ==========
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

  // ========== CSV BACKUP ==========
  function exportMembersCSV() {
    if (!isAdmin) return;
    const headers = [
      "Name",
      "Category",
      "Status",
      "Branch",
      "Division",
      "Generation",
      "DOB",
      "Phone",
      "Email",
      "Spouse",
      "Parents",
      "Children",
      "Bio",
    ];
    const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = members.map((m) =>
      [
        m.name,
        m.category || "other",
        m.status || "active",
        getBranchName(m.branch),
        getDivisionLetter(m.division),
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

  // ========== DERIVED DATA ==========
  const getCategory = (member) => member.category || "other";

  const fathersList = members.filter((m) => getCategory(m) === "father");
  const sistersList = members.filter((m) => getCategory(m) === "sister");
  const othersList = members.filter((m) => getCategory(m) === "other");

  const matchesFilters = (member) => {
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
    if (categoryFilter !== "all" && getCategory(member) !== categoryFilter) return false;
    if (
      generationFilter !== "all" &&
      Number(member.generation || 1) !== Number(generationFilter)
    ) {
      return false;
    }
    return true;
  };

  const visibleMembers = members.filter((member) => {
    if (!matchesFilters(member)) return false;

    if (page.type === "division") {
      return (
        Number(member.branch) === page.branch &&
        getDivisionLetter(member.division) === getDivisionLetter(page.division)
      );
    }

    if (page.type === "members" && page.branch) {
      return Number(member.branch) === page.branch;
    }

    return true;
  });

  const sortedMembers = [...members].filter(matchesFilters).sort((a, b) => {
    const branchDiff = Number(a.branch) - Number(b.branch);
    if (branchDiff !== 0) return branchDiff;

    const divA = getDivisionLetter(a.division);
    const divB = getDivisionLetter(b.division);
    if (divA !== divB) return divA.localeCompare(divB);

    const genDiff = Number(a.generation || 1) - Number(b.generation || 1);
    if (genDiff !== 0) return genDiff;

    return (a.name || "").localeCompare(b.name || "");
  });

  // ========== RENDER ==========
  if (!user) {
    return (
      <Login
        authMode={authMode}
        setAuthMode={setAuthMode}
        fullName={fullName}
        setFullName={setFullName}
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        error={error}
        busy={busy}
        onEmailAuth={handleEmailAuth}
        onGoogleSignIn={handleGoogleSignIn}
      />
    );
  }

  return (
    <div className="app">
      <Navbar
        isAdmin={isAdmin}
        navigate={navigate}
        onSignOut={() => signOut(auth)}
        onOpenMobile={() => setMobileMenuOpen(true)}
      />

      {mobileMenuOpen && (
        <MobileMenu
          isAdmin={isAdmin}
          navigate={navigate}
          onClose={() => setMobileMenuOpen(false)}
          onSignOut={() => signOut(auth)}
        />
      )}

      <main className="container">
        {error && (
          <div className="error-banner">
            {error}
            <button onClick={() => setError("")}>Dismiss</button>
          </div>
        )}

        {page.type === "home" && (
          <Home
            user={user}
            members={members}
            fathersList={fathersList}
            sistersList={sistersList}
            moments={moments}
            achievements={achievements}
            navigate={navigate}
            openAdd={openAdd}
          />
        )}

        {page.type === "branch" && (
          <Branch page={page} navigate={navigate} members={members} />
        )}

        {page.type === "division" && (
          <Division
            page={page}
            navigate={navigate}
            visibleMembers={visibleMembers}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            search={search}
            setSearch={setSearch}
            openAdd={openAdd}
            isAdmin={isAdmin}
            onEdit={openEdit}
            onRemove={removeMember}
          />
        )}

        {page.type === "members" && (
          <Members
            page={page}
            navigate={navigate}
            visibleMembers={visibleMembers}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            search={search}
            setSearch={setSearch}
            openAdd={openAdd}
            isAdmin={isAdmin}
            onEdit={openEdit}
            onRemove={removeMember}
          />
        )}

        {page.type === "view-family" && (
          <ViewFamily
            navigate={navigate}
            sortedMembers={sortedMembers}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            generationFilter={generationFilter}
            setGenerationFilter={setGenerationFilter}
            search={search}
            setSearch={setSearch}
            openAdd={openAdd}
            isAdmin={isAdmin}
            onEdit={openEdit}
            onRemove={removeMember}
          />
        )}

        {page.type === "vocations" && (
          <Vocations
            navigate={navigate}
            fathersList={fathersList}
            sistersList={sistersList}
            othersList={othersList}
            openAdd={openAdd}
            isAdmin={isAdmin}
            onEdit={openEdit}
            onRemove={removeMember}
          />
        )}

        {page.type === "worship" && (
          <Worship
            navigate={navigate}
            items={worshipItems}
            openPostModal={openPostModal}
            isAdmin={isAdmin}
            onDelete={deletePost}
          />
        )}

        {page.type === "magazines" && (
          <Magazines
            navigate={navigate}
            items={magazines}
            openPostModal={openPostModal}
            isAdmin={isAdmin}
            onDelete={deletePost}
          />
        )}

        {page.type === "moments" && (
          <Moments
            navigate={navigate}
            items={moments}
            openPostModal={openPostModal}
            isAdmin={isAdmin}
            onDelete={deletePost}
          />
        )}

        {page.type === "achievements" && (
          <Achievements
            navigate={navigate}
            items={achievements}
            openPostModal={openPostModal}
            isAdmin={isAdmin}
            onDelete={deletePost}
          />
        )}

        {page.type === "tree" && (
          <Tree
            navigate={navigate}
            members={members}
            expandedBranches={expandedBranches}
            setExpandedBranches={setExpandedBranches}
            openAdd={openAdd}
            isAdmin={isAdmin}
            onEdit={openEdit}
            moveSibling={moveSibling}
          />
        )}

        {page.type === "admin" && isAdmin && (
          <Admin
            members={members}
            fathersList={fathersList}
            sistersList={sistersList}
            worshipItems={worshipItems}
            magazines={magazines}
            moments={moments}
            achievements={achievements}
            navigate={navigate}
            openAdd={openAdd}
            openPostModal={openPostModal}
            exportMembersCSV={exportMembersCSV}
            onEdit={openEdit}
            onRemove={removeMember}
          />
        )}
      </main>

      <footer>
        <strong>THYSSERIL FAMILY</strong>
        <p>Our roots. Our people. Our story.</p>
      </footer>

      {postModalType && (
        <PostFormModal
          type={postModalType}
          form={postForm}
          setForm={setPostForm}
          file={postFile}
          setFile={setPostFile}
          error={error}
          busy={busy}
          onSave={savePost}
          onClose={() => setPostModalType(null)}
        />
      )}

      {modal && (!editing || isAdmin) && (
        <MemberFormModal
          editing={editing}
          form={form}
          setForm={setForm}
          photo={photo}
          setPhoto={setPhoto}
          photoData={photoData}
          setPhotoData={setPhotoData}
          removePhoto={removePhoto}
          setRemovePhoto={setRemovePhoto}
          members={members}
          error={error}
          busy={busy}
          onSave={saveMember}
          onClose={() => setModal(false)}
          getEligibleParents={getEligibleParents}
        />
      )}
    </div>
  );
}
