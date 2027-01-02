import { branches } from "../constants";
import { getBranchName } from "../utils/helpers";

export default function Home({
  user,
  members,
  fathersList,
  sistersList,
  moments,
  achievements,
  navigate,
  openAdd,
}) {
  const countForBranch = (branchId) =>
    members.filter((m) => Number(m.branch) === branchId).length;

  return (
    <>
      <section className="hero">
        <p className="eyebrow">OUR FAMILY · OUR HERITAGE</p>
        <h1>
          One family.
          <br />
          Many stories.
        </h1>
        <p>
          Signed in as <strong>{user.displayName || user.email}</strong>. Anyone
          can add new members or share magazines, prayers, and memories; only
          Admin can edit or remove records.
        </p>
        <div className="stats">
          <span>
            <strong>{members.length}</strong> Members
          </span>
          <span>
            <strong>{fathersList.length}</strong> Fathers
          </span>
          <span>
            <strong>{sistersList.length}</strong> Sisters
          </span>
          <span>
            <strong>{moments.length}</strong> Moments
          </span>
          <span>
            <strong>{achievements.length}</strong> Achievements
          </span>
        </div>
      </section>

      <section className="section">
        <div className="section-title">
          <div>
            <h2>Explore our branches</h2>
            <p className="subheading">
              Thysseril (A–D) · Manakalam-Methikalam (A–E) · Pathiparambil (A–C)
            </p>
          </div>
          <button className="primary add-button" onClick={() => openAdd()}>
            + Add member
          </button>
        </div>

        <div className="branch-grid">
          {branches.map((branch) => (
            <button
              className={`branch-card branch-${branch.id}`}
              key={branch.id}
              onClick={() => navigate({ type: "branch", branch: branch.id })}
            >
              <span className="branch-art">{branch.symbol}</span>
              <h3>{branch.name}</h3>
              {branch.founder && (
                <p style={{ fontSize: "0.85rem", color: "#64748b", margin: "2px 0" }}>
                  {branch.founder}
                </p>
              )}
              <p>
                {countForBranch(branch.id)} members · {branch.divisions}{" "}
                sub-branches
              </p>
              <span>Open branch →</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Family Hub</h2>
        <p className="subheading">Jump directly to any section.</p>
        <div className="branch-grid">
          <button
            className="branch-card"
            onClick={() => navigate({ type: "view-family" })}
          >
            <span className="branch-art">👨‍👩‍👧‍👦</span>
            <h3>View Family</h3>
            <p>Book-style directory + PDF download</p>
            <span>Open →</span>
          </button>
          <button className="branch-card" onClick={() => navigate({ type: "tree" })}>
            <span className="branch-art">🌳</span>
            <h3>Family Tree</h3>
            <p>Traditional hierarchical tree</p>
            <span>Open →</span>
          </button>
          <button
            className="branch-card"
            onClick={() => navigate({ type: "worship" })}
          >
            <span className="branch-art">🙏</span>
            <h3>Praise & Worship</h3>
            <p>Prayers & songs</p>
            <span>Open →</span>
          </button>
          <button
            className="branch-card"
            onClick={() => navigate({ type: "magazines" })}
          >
            <span className="branch-art">📖</span>
            <h3>Family Magazines</h3>
            <p>Issues</p>
            <span>Open →</span>
          </button>
          <button
            className="branch-card"
            onClick={() => navigate({ type: "moments" })}
          >
            <span className="branch-art">📸</span>
            <h3>Memorable Moments</h3>
            <p>Memories</p>
            <span>Open →</span>
          </button>
          <button
            className="branch-card"
            onClick={() => navigate({ type: "achievements" })}
          >
            <span className="branch-art">🏆</span>
            <h3>Achievements</h3>
            <p>Milestones</p>
            <span>Open →</span>
          </button>
        </div>
      </section>
    </>
  );
}