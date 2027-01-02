import { ADMIN_EMAIL } from "../constants";
import { getBranchName, getDivisionLabel } from "../utils/helpers";

export default function Admin({
  members,
  fathersList,
  sistersList,
  worshipItems,
  magazines,
  moments,
  achievements,
  navigate,
  openAdd,
  openPostModal,
  exportMembersCSV,
  onEdit,
  onRemove,
}) {
  return (
    <section className="section">
      <button className="back" onClick={() => navigate({ type: "home" })}>
        ← Back to Home
      </button>

      <div
        style={{
          background: "linear-gradient(135deg, #0f172a, #1e293b)",
          color: "#f8fafc",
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
        <h1 style={{ margin: "0 0 8px", fontSize: "1.7rem" }}>🛡️ Admin Control Panel</h1>
        <p style={{ margin: 0, opacity: 0.9, fontSize: "0.95rem" }}>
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
        <button className="primary" onClick={() => openAdd(1, "A", "other")}>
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
        <div
          style={{
            overflowX: "auto",
            marginTop: "10px",
            background: "#fff",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
              minWidth: "600px",
            }}
          >
            <thead>
              <tr style={{ background: "#0f172a", color: "#f8fafc" }}>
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
                    {m.category || "other"} {m.status === "deceased" ? "(Deceased)" : ""}
                  </td>
                  <td style={{ padding: "12px" }}>
                    {getBranchName(m.branch)} · {getDivisionLabel(m.branch, m.division)}
                  </td>
                  <td style={{ padding: "12px" }}>{m.phone || "—"}</td>
                  <td style={{ padding: "12px", display: "flex", gap: "8px" }}>
                    <button
                      className="secondary"
                      onClick={() => onEdit(m)}
                      style={{ padding: "4px 10px" }}
                    >
                      Edit
                    </button>
                    <button
                      className="danger"
                      onClick={() => onRemove(m)}
                      style={{ padding: "4px 10px" }}
                    >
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
  );
}