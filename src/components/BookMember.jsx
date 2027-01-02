export default function BookMember({ member, displayCode, isAdmin, onEdit, onRemove }) {
  const category = member.category || "other";
  const code = displayCode || member.orderCode || member.lineageCode || member.code || "";

  return (
    <article
      className="book-entry"
      style={{
        padding: "18px 0",
        borderBottom: "1px solid #e2e8f0",
      }}
    >
      <div
        style={{
          textAlign: "center",
          marginBottom: "10px",
        }}
      >
        <h5
          style={{
            margin: 0,
            fontSize: "1.05rem",
            fontWeight: 700,
            color: "#0f172a",
            letterSpacing: "0.02em",
          }}
        >
          {code ? `${code}. ` : ""}
          {member.name}
        </h5>
        {member.religiousName && (
          <div style={{ fontSize: "0.85rem", color: "#475569", fontStyle: "italic" }}>
            {member.religiousName}
          </div>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: "6px",
            marginTop: "6px",
          }}
        >
          <span
            style={{
              fontSize: "0.75rem",
              color: "#64748b",
            }}
          >
            Gen {member.generation || 1}
            {member.spouse ? ` · m. ${member.spouse}` : ""}
          </span>
          {member.status === "deceased" && (
            <span
              style={{
                fontSize: "0.7rem",
                background: "#f1f5f9",
                color: "#475569",
                padding: "1px 7px",
                borderRadius: "99px",
              }}
            >
              † In Loving Memory
            </span>
          )}
          {category === "father" && (
            <span
              style={{
                fontSize: "0.7rem",
                background: "#dbeafe",
                color: "#1e40af",
                padding: "1px 7px",
                borderRadius: "99px",
              }}
            >
              Father
            </span>
          )}
          {category === "sister" && (
            <span
              style={{
                fontSize: "0.7rem",
                background: "#fce7f3",
                color: "#9d174d",
                padding: "1px 7px",
                borderRadius: "99px",
              }}
            >
              Sister
            </span>
          )}
        </div>
      </div>

      <div
        className="book-entry-columns"
        style={{
          display: "grid",
          gridTemplateColumns: member.photoURL ? "minmax(0, 1.4fr) minmax(200px, 1fr)" : "1fr",
          gap: "18px",
          alignItems: "start",
        }}
      >
        <div>
          {member.bio && (
            <p
              style={{
                fontSize: "0.92rem",
                color: "#1e293b",
                margin: "0 0 8px",
                lineHeight: 1.6,
                textAlign: "justify",
              }}
            >
              {member.bio}
            </p>
          )}

          {(member.parents || member.children) && (
            <div style={{ fontSize: "0.84rem", color: "#475569", marginBottom: "8px" }}>
              {member.parents && <div>Parents: {member.parents}</div>}
              {member.children && <div>Children: {member.children}</div>}
            </div>
          )}

          <div
            style={{
              fontSize: "0.82rem",
              color: "#334155",
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
              marginBottom: "8px",
            }}
          >
            {member.dob && <span>📅 {member.dob}</span>}
            {member.phone && <span>📞 {member.phone}</span>}
            {member.email && <span>✉️ {member.email}</span>}
          </div>

          {member.address && (
            <div
              style={{
                fontSize: "0.84rem",
                color: "#334155",
                fontStyle: "italic",
                marginBottom: "8px",
              }}
            >
              {member.address}
            </div>
          )}

          {member.testimony && (
            <blockquote
              style={{
                margin: "10px 0 0",
                padding: "10px 14px",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                background: "#f8fafc",
                fontSize: "0.86rem",
                color: "#1e293b",
                lineHeight: 1.55,
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: "4px", fontSize: "0.82rem" }}>
                എന്റെ ജീവിതാനുഭവം / Testimony:
              </div>
              {member.testimony}
            </blockquote>
          )}
        </div>

        {member.photoURL && (
          <figure style={{ margin: 0, textAlign: "center" }}>
            <img
              src={member.photoURL}
              alt={member.photoCaption || member.name}
              style={{
                width: "100%",
                maxHeight: 240,
                objectFit: "cover",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
              }}
            />
            <figcaption
              style={{
                marginTop: "6px",
                fontSize: "0.78rem",
                color: "#475569",
                lineHeight: 1.35,
              }}
            >
              {member.photoCaption || member.name}
            </figcaption>
          </figure>
        )}
      </div>

      {isAdmin && (
        <div className="no-print" style={{ marginTop: 12, display: "flex", gap: 8 }}>
          <button
            className="secondary"
            style={{ padding: "3px 10px", fontSize: "0.8rem" }}
            onClick={() => onEdit(member)}
          >
            Edit
          </button>
          <button
            className="danger"
            style={{ padding: "3px 10px", fontSize: "0.8rem" }}
            onClick={() => onRemove(member)}
          >
            Remove
          </button>
        </div>
      )}
    </article>
  );
}
