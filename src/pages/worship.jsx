// src/pages/Worship.jsx
import PostGrid from "../components/PostGrid";

export default function Worship({ navigate, items, openPostModal, isAdmin, onDelete }) {
  return (
    <section className="section">
      <button className="back" onClick={() => navigate({ type: "home" })}>
        ← Back to Home
      </button>
      <div className="section-title" style={{ marginTop: "10px" }}>
        <div>
          <h2>🙏 Praise & Worship</h2>
          <p className="subheading">Anyone can share prayers, verses, or worship songs.</p>
        </div>
        <button className="primary" onClick={() => openPostModal("worship")}>
          + Add Prayer / Song
        </button>
      </div>
      <PostGrid
        items={items}
        collectionName="worship"
        emptyMsg="Be the first to share a prayer, Bible verse, or worship song."
        isAdmin={isAdmin}
        onDelete={onDelete}
      />
    </section>
  );
}