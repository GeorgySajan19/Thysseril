import { branches } from "../constants";
import {
  getBranchDivisions,
  getDivisionLabel,
  getDivisionLetter,
  buildDirectoryTree,
  downloadFamilyBookPDF,
} from "../utils/helpers";
import DirectoryTreeNode from "../components/DirectoryTreeNode";
import BookMember from "../components/BookMember";

export default function ViewFamily({
  navigate,
  sortedMembers,
  categoryFilter,
  setCategoryFilter,
  generationFilter,
  setGenerationFilter,
  search,
  setSearch,
  openAdd,
  isAdmin,
  onEdit,
  onRemove,
}) {
  return (
    <section className="section">
      <button className="back" onClick={() => navigate({ type: "home" })}>
        ← Back to Home
      </button>

      <div className="section-title" style={{ marginTop: "10px" }}>
        <div>
          <h2>👨‍👩‍👧‍👦 View Family — Book</h2>
          <p className="subheading">
            Ordered by Branch → Sub-branch (A, B, C…) → Generation
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button className="primary add-button" onClick={() => openAdd()}>
            + Add member
          </button>
          <button className="secondary" onClick={downloadFamilyBookPDF}>
            📄 Download as PDF
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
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

      <div
        style={{
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          marginBottom: "14px",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: "0.85rem", color: "#64748b" }}>Generation:</span>
        <select
          value={generationFilter}
          onChange={(e) => setGenerationFilter(e.target.value)}
          style={{ padding: "6px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
        >
          <option value="all">All</option>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((g) => (
            <option key={g} value={g}>
              Gen {g}
            </option>
          ))}
        </select>
      </div>

      <input
        className="search"
        placeholder="Search by name, phone, email, spouse, parents..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{ marginBottom: "20px" }}
      />

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "24px" }}>
        {branches.map((b) => (
          <a
            key={b.id}
            href={`#branch-${b.id}`}
            style={{
              padding: "6px 12px",
              background: "#f1f5f9",
              borderRadius: "99px",
              fontSize: "0.85rem",
              textDecoration: "none",
              color: "#1e293b",
              fontWeight: 600,
            }}
          >
            {b.symbol} {b.name}
          </a>
        ))}
      </div>

      {sortedMembers.length === 0 ? (
        <div className="empty">
          <h3>No matching members found</h3>
          <p>Try clearing filters or add a new member.</p>
        </div>
      ) : (
        <div className="family-book-print">
          <div style={{ textAlign: "center", marginBottom: "30px" }} className="print-only">
            <h1 style={{ margin: 0 }}>Thysseril Family Directory</h1>
            <p style={{ margin: "6px 0 0", color: "#555" }}>
              Generated on{" "}
              {new Date().toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "32px" }}>
            {branches.map((branchObj) => {
              const branchMembers = sortedMembers.filter(
                (m) => Number(m.branch) === branchObj.id
              );
              if (branchMembers.length === 0) return null;

              return (
                <div
                  key={branchObj.id}
                  id={`branch-${branchObj.id}`}
                  className="family-book-branch"
                  style={{
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "16px",
                    overflow: "hidden",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.04)",
                  }}
                >
                  <div
                    style={{
                      background: "linear-gradient(135deg, #0f172a, #1e293b)",
                      color: "#f8fafc",
                      padding: "18px 22px",
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: "1.35rem" }}>
                      {branchObj.symbol} {branchObj.name}
                      {branchObj.founder ? ` · ${branchObj.founder}` : ""}
                    </h3>
                    <p style={{ margin: "4px 0 0", opacity: 0.85, fontSize: "0.9rem" }}>
                      {branchMembers.length} member
                      {branchMembers.length !== 1 ? "s" : ""}
                    </p>
                  </div>

                  <div style={{ padding: "8px 22px 22px" }}>
                    {getBranchDivisions(branchObj.id).map((letter) => {
                      const divMembers = branchMembers.filter(
                        (m) => getDivisionLetter(m.division) === letter
                      );
                      if (divMembers.length === 0) return null;

                      return (
                        <div
                          key={letter}
                          className="family-book-division"
                          style={{ marginTop: "22px" }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "10px",
                              marginBottom: "8px",
                              borderBottom: "2px solid #e2e8f0",
                              paddingBottom: "6px",
                            }}
                          >
                            <h4 style={{ margin: 0, fontSize: "1.1rem", color: "#0f172a" }}>
                              {getDivisionLabel(branchObj.id, letter)}
                            </h4>
                            <span
                              style={{
                                fontSize: "0.75rem",
                                background: "#e2e8f0",
                                color: "#475569",
                                padding: "2px 8px",
                                borderRadius: "99px",
                                fontWeight: 600,
                              }}
                            >
                              {divMembers.length}
                            </span>
                          </div>

                          <div className="dir-tree">
                            {buildDirectoryTree(divMembers).map((node, idx) => (
                            <DirectoryTreeNode
  key={node.member.id ?? idx}
  node={node}
  renderMember={(member) => (
    <BookMember
      member={member}
      displayCode={node.displayCode}
      isAdmin={isAdmin}
      onEdit={onEdit}
      onRemove={onRemove}
    />
  )}
/>

                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}