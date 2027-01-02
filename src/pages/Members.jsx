import MemberCard from "../components/MemberCard";
import { getBranchName } from "../utils/helpers";

export default function Members({
  page,
  navigate,
  visibleMembers,
  categoryFilter,
  setCategoryFilter,
  search,
  setSearch,
  openAdd,
  isAdmin,
  onEdit,
  onRemove,
}) {
  return (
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
        <h1>
          {page.branch ? `${getBranchName(page.branch)} Members` : "All Family Members"}
        </h1>
      </section>

      <section className="section">
        <div className="section-title">
          <div>
            <h2>Directory</h2>
            <p className="subheading">Full details visible to all family members.</p>
          </div>
          <button
            className="primary add-button"
            onClick={() => openAdd(page.branch || 1, "A")}
          >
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
          {visibleMembers.map((member) => (
            <MemberCard
              key={member.id}
              member={member}
              isAdmin={isAdmin}
              onEdit={onEdit}
              onRemove={onRemove}
            />
          ))}
        </div>

        {visibleMembers.length === 0 && (
          <div className="empty">
            <h3>No matching members found</h3>
            <p>Try clearing your search or add a new member.</p>
          </div>
        )}
      </section>
    </>
  );
}