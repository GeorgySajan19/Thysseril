export default function PostGrid({ items, collectionName, emptyMsg, isAdmin, onDelete }) {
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
                  style={{
                    padding: "6px 12px",
                    textDecoration: "none",
                    fontSize: "0.85rem",
                    borderRadius: "6px",
                  }}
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
                  style={{
                    padding: "6px 12px",
                    textDecoration: "none",
                    fontSize: "0.85rem",
                    borderRadius: "6px",
                  }}
                >
                  🔗 Open Link
                </a>
              )}
              {isAdmin && (
                <button
                  className="danger"
                  onClick={() => onDelete(collectionName, item)}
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
}