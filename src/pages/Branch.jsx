import { getBranchName, getDivisionCount, getBranchDivisions, getDivisionLabel } from "../utils/helpers";

export default function Branch({ page, navigate, members }) {
  const countForDivision = (branch, division) =>
    members.filter(
      (m) =>
        Number(m.branch) === branch &&
        getDivisionLetter(m.division) === getDivisionLetter(division)
    ).length;

  // local helper (or import getDivisionLetter if preferred)
  function getDivisionLetter(division) {
    if (typeof division === "string" && isNaN(Number(division))) {
      return division.toUpperCase();
    }
    const index = Number(division) - 1;
    return ["A", "B", "C", "D", "E", "F", "G", "H"][index] || String(division);
  }

  return (
    <>
      <section className="page-heading">
        <button className="back" onClick={() => navigate({ type: "home" })}>
          ← Back to Home
        </button>
        <p className="eyebrow">THYSSERIL FAMILY</p>
        <h1>
          {getBranchName(page.branch)} Branch
        </h1>
      </section>

      <section className="section">
        <div className="section-title">
          <h2>Choose a sub-branch ({getDivisionCount(page.branch)} total)</h2>
          <button
            className="secondary"
            onClick={() => navigate({ type: "members", branch: page.branch })}
          >
            View all {getBranchName(page.branch)} members →
          </button>
        </div>
        <div className="division-grid">
          {getBranchDivisions(page.branch).map((letter) => (
            <button
              className="division-card"
              key={letter}
              onClick={() =>
                navigate({
                  type: "division",
                  branch: page.branch,
                  division: letter,
                })
              }
            >
              <span>{getDivisionLabel(page.branch, letter)}</span>
              <small>{countForDivision(page.branch, letter)} members</small>
              <b>→</b>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}