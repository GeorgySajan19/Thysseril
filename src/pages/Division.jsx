import MemberCard from "../components/MemberCard";
import { getBranchName, getDivisionLabel } from "../utils/helpers";

export default function Division({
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
          onClick={() => navigate({ type: "branch", branch: page.branch })}
        >
          ← Back to {getBranchName(page.branch)}
        </button>
        <p className="eyebrow">THYSSERIL FAMILY</p>
        <h1>{getDivisionLabel(page.branch, page.division)}</h1>
      </section>

      <section className="section">
        <div className="section-title">
          <div>
            <h2>Members in this sub-branch</h2>
            <p className="subheading">Search or add someone new.</p>
          </div>
          <button
            className="primary add-button"
            onClick={() => openAdd(page.branch, page.division)}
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
          placeholder="Search division members..."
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
            <h3>No members in this division yet</h3>
            <p>Click "+ Add member" above to add the first profile.</p>
          </div>
        )}
      </section>
    </>
  );
}