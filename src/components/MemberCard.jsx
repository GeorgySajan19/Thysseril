import { getBranchName, getDivisionLabel } from "../utils/helpers";

export default function MemberCard({ member, isAdmin, onEdit, onRemove }) {
  const category = member.category || "other";

  return (
    <article className="member-card">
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
          {category === "father" && (
            <span
              style={{
                fontSize: "0.72rem",
                background: "#dbeafe",
                color: "#1e40af",
                padding: "2px 8px",
                borderRadius: "99px",
                fontWeight: "600",
              }}
            >
              Father
            </span>
          )}
          {category === "sister" && (
            <span
              style={{
                fontSize: "0.72rem",
                background: "#fce7f3",
                color: "#9d174d",
                padding: "2px 8px",
                borderRadius: "99px",
                fontWeight: "600",
              }}
            >
              Sister
            </span>
          )}
          {member.status === "deceased" && (
            <span
              style={{
                fontSize: "0.72rem",
                background: "#f1f5f9",
                color: "#475569",
                padding: "2px 8px",
                borderRadius: "99px",
                fontWeight: "600",
              }}
            >
              In Loving Memory
            </span>
          )}
        </div>

        <p>
          {getBranchName(member.branch)} · {getDivisionLabel(member.branch, member.division)} · Gen{" "}
          {member.generation || 1}
        </p>
        {member.spouse && <p>Spouse: {member.spouse}</p>}
        {member.parents && <p>Parents: {member.parents}</p>}
        {member.children && <p>Children: {member.children}</p>}
        {member.dob && <p>Born: {member.dob}</p>}
        {member.phone && <p>Phone: {member.phone}</p>}
        {member.email && <p>Email: {member.email}</p>}
        {member.bio && <p className="bio">{member.bio}</p>}

        {isAdmin && (
          <div className="member-actions">
            <button onClick={() => onEdit(member)}>Edit</button>
            <button className="danger" onClick={() => onRemove(member)}>
              Remove
            </button>
          </div>
        )}
      </div>
    </article>
  );
}