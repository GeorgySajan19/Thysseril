import MemberCard from "../components/MemberCard";

export default function Vocations({
  navigate,
  fathersList,
  sistersList,
  othersList,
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
      <h2 style={{ marginTop: "10px" }}>Fathers, Sisters & Others</h2>

      <div style={{ marginTop: "28px" }}>
        <div className="section-title">
          <h3>✝ Fathers ({fathersList.length})</h3>
          <button className="primary" onClick={() => openAdd(1, "A", "father")}>
            + Add Father
          </button>
        </div>
        {fathersList.length > 0 ? (
          <div className="member-grid">
            {fathersList.map((member) => (
              <MemberCard
                key={member.id}
                member={member}
                isAdmin={isAdmin}
                onEdit={onEdit}
                onRemove={onRemove}
              />
            ))}
          </div>
        ) : (
          <p style={{ color: "#64748b", marginTop: "8px" }}>No fathers listed yet.</p>
        )}
      </div>

      <div style={{ marginTop: "36px" }}>
        <div className="section-title">
          <h3>✝ Sisters ({sistersList.length})</h3>
          <button className="primary" onClick={() => openAdd(1, "A", "sister")}>
            + Add Sister
          </button>
        </div>
        {sistersList.length > 0 ? (
          <div className="member-grid">
            {sistersList.map((member) => (
              <MemberCard
                key={member.id}
                member={member}
                isAdmin={isAdmin}
                onEdit={onEdit}
                onRemove={onRemove}
              />
            ))}
          </div>
        ) : (
          <p style={{ color: "#64748b", marginTop: "8px" }}>No sisters listed yet.</p>
        )}
      </div>

      <div style={{ marginTop: "36px" }}>
        <div className="section-title">
          <h3>👥 Other Members ({othersList.length})</h3>
          <button className="primary" onClick={() => openAdd(1, "A", "other")}>
            + Add Member
          </button>
        </div>
        {othersList.length > 0 ? (
          <div className="member-grid">
            {othersList.map((member) => (
              <MemberCard
                key={member.id}
                member={member}
                isAdmin={isAdmin}
                onEdit={onEdit}
                onRemove={onRemove}
              />
            ))}
          </div>
        ) : (
          <p style={{ color: "#64748b", marginTop: "8px" }}>No other members listed yet.</p>
        )}
      </div>
    </section>
  );
}