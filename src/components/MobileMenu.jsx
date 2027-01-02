export default function MobileMenu({ isAdmin, navigate, onClose, onSignOut }) {
  const adminBtnStyle = {
    background: "linear-gradient(135deg, #f59e0b, #d97706)",
    color: "#9b0606",
    border: "none",
    borderRadius: "12px",
    padding: "8px 14px",
    fontWeight: "700",
    fontSize: "0.85rem",
    cursor: "pointer",
    width: "100%",
    justifyContent: "flex-start",
  };

  return (
    <div className="mobile-menu" onClick={onClose}>
      <div className="mobile-menu-panel" onClick={(e) => e.stopPropagation()}>
        <button className="mobile-menu-close" onClick={onClose}>
          ✕
        </button>

        <button
          className="secondary"
          onClick={() => {
            navigate({ type: "home" });
            onClose();
          }}
        >
          🏠 Home
        </button>
        <button
          className="secondary"
          onClick={() => {
            navigate({ type: "view-family" });
            onClose();
          }}
        >
          👨‍👩‍👧‍👦 View Family
        </button>
        <button
          className="secondary"
          onClick={() => {
            navigate({ type: "members" });
            onClose();
          }}
        >
          👥 Members
        </button>
        <button
          className="secondary"
          onClick={() => {
            navigate({ type: "tree" });
            onClose();
          }}
        >
          🌳 Family Tree
        </button>
        <button
          className="secondary"
          onClick={() => {
            navigate({ type: "vocations" });
            onClose();
          }}
        >
          ✝ Fathers & Sisters
        </button>
        <button
          className="secondary"
          onClick={() => {
            navigate({ type: "worship" });
            onClose();
          }}
        >
          🙏 Worship
        </button>
        <button
          className="secondary"
          onClick={() => {
            navigate({ type: "magazines" });
            onClose();
          }}
        >
          📖 Magazines
        </button>
        <button
          className="secondary"
          onClick={() => {
            navigate({ type: "moments" });
            onClose();
          }}
        >
          📸 Moments
        </button>
        <button
          className="secondary"
          onClick={() => {
            navigate({ type: "achievements" });
            onClose();
          }}
        >
          🏆 Achievements
        </button>

        {isAdmin && (
          <button
            style={adminBtnStyle}
            onClick={() => {
              navigate({ type: "admin" });
              onClose();
            }}
          >
            🛡️ Admin Panel
          </button>
        )}

        <button
          className="danger"
          style={{ marginTop: "12px" }}
          onClick={() => {
            onSignOut();
            onClose();
          }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}