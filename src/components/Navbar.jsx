export default function Navbar({ isAdmin, navigate, onSignOut, onOpenMobile }) {
  const adminBtnStyle = {
    background: "linear-gradient(135deg, #f59e0b, #d97706)",
    color: "#9b0606",
    border: "none",
    borderRadius: "999px",
    padding: "8px 14px",
    fontWeight: "700",
    fontSize: "0.85rem",
    cursor: "pointer",
    boxShadow: "0 4px 12px rgba(217, 119, 6, 0.35)",
    whiteSpace: "nowrap",
  };

  return (
    <header className="navbar">
      <button
        className="brand"
        onClick={() => {
          navigate({ type: "home" });
        }}
      >
        🌳 THYSSERIL FAMILY
      </button>

      <nav className="nav-actions">
        <button className="secondary" onClick={() => navigate({ type: "view-family" })}>
          👨‍👩‍👧‍👦 View Family
        </button>
        <button className="secondary" onClick={() => navigate({ type: "members" })}>
          👥 Members
        </button>
        <button className="secondary" onClick={() => navigate({ type: "vocations" })}>
          ✝ Fathers & Sisters
        </button>
        <button className="secondary" onClick={() => navigate({ type: "worship" })}>
          🙏 Worship
        </button>
        <button className="secondary" onClick={() => navigate({ type: "magazines" })}>
          📖 Magazines
        </button>
        <button className="secondary" onClick={() => navigate({ type: "moments" })}>
          📸 Moments
        </button>
        <button className="secondary" onClick={() => navigate({ type: "achievements" })}>
          🏆 Achievements
        </button>
        <button className="secondary" onClick={() => navigate({ type: "tree" })}>
          🌳 Tree
        </button>
        {isAdmin && (
          <button type="button" style={adminBtnStyle} onClick={() => navigate({ type: "admin" })}>
            🛡️ Admin
          </button>
        )}
        <button className="secondary" onClick={onSignOut}>
          Sign out
        </button>
      </nav>

      <button className="hamburger" onClick={onOpenMobile} aria-label="Open menu">
        <span></span>
        <span></span>
        <span></span>
      </button>
    </header>
  );
}