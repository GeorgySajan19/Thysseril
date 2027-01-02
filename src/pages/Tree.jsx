import { useMemo, useState } from "react";
import { branches } from "../constants";
import {
  getBranchDivisions,
  getDivisionLabel,
  getDivisionLetter,
  getMemberChildren,
  computeLineageCodeMap,
} from "../utils/helpers";

export default function Tree({
  navigate,
  members,
  expandedBranches,
  setExpandedBranches,
  openAdd,
  isAdmin,
  onEdit,
  moveSibling,
}) {
  const [viewMode, setViewMode] = useState("vertical"); // "vertical" | "horizontal"
  const codeMap = useMemo(() => computeLineageCodeMap(members), [members]);

  const getCode = (member) =>
    codeMap.get(String(member.id ?? member.orderCode ?? member.name)) ||
    member.orderCode ||
    "";

  return (
    <section className="section">
      <div className="section-title">
        <div>
          <button className="back" onClick={() => navigate({ type: "home" })}>
            ← Back to Home
          </button>
          <h2>🌳 Thysseril Family Tree</h2>
          <p className="subheading">
            Each person&apos;s children appear directly beneath them. Sibling order is saved in Firestore.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className={viewMode === "vertical" ? "primary" : "secondary"}
            onClick={() => setViewMode("vertical")}
          >
            Vertical List
          </button>
          <button
            type="button"
            className={viewMode === "horizontal" ? "primary" : "secondary"}
            onClick={() => setViewMode("horizontal")}
          >
            Book Chart (Horizontal)
          </button>
          <button className="primary" onClick={() => openAdd()}>
            + Add member
          </button>
        </div>
      </div>

      {branches.map((branchObj) => {
        const branchMembers = members.filter((m) => Number(m.branch) === branchObj.id);
        const isExpanded = expandedBranches[branchObj.id];

        const renderVerticalNode = (member, depth = 0) => {
          const children = getMemberChildren(branchMembers, member.id);
          const code = getCode(member);
          return (
            <div key={member.id} style={{ marginLeft: depth ? 24 : 0, marginTop: 12 }}>
              <div
                onClick={() => isAdmin && onEdit(member)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderLeft: "4px solid #0f766e",
                  borderRadius: 12,
                  padding: "10px 14px",
                  maxWidth: 560,
                  cursor: isAdmin ? "pointer" : "default",
                }}
              >
                {member.photoURL ? (
                  <img
                    src={member.photoURL}
                    alt={member.name}
                    style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover" }}
                  />
                ) : (
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      background: "#cbd5e1",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 700,
                    }}
                  >
                    {member.name?.charAt(0)?.toUpperCase()}
                  </div>
                )}
                <div style={{ flex: 1, minWidth: 150 }}>
                  <strong>
                    {code ? `${code} ` : ""}
                    {member.name}
                    {member.status === "deceased" ? " †" : ""}
                  </strong>
                  <div style={{ fontSize: "0.78rem", color: "#64748b" }}>
                    Gen {member.generation || 1}
                    {member.spouse ? ` · m. ${member.spouse}` : ""}
                  </div>
                </div>
                {isAdmin && (
                  <div style={{ display: "flex", gap: 5 }}>
                    <button
                      type="button"
                      className="secondary"
                      disabled={
                        getMemberChildren(branchMembers, member.parentId || null).findIndex(
                          (m) => m.id === member.id
                        ) === 0
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSibling(member, -1);
                      }}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="secondary"
                      disabled={
                        getMemberChildren(branchMembers, member.parentId || null).findIndex(
                          (m) => m.id === member.id
                        ) ===
                        getMemberChildren(branchMembers, member.parentId || null).length - 1
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSibling(member, 1);
                      }}
                    >
                      ↓
                    </button>
                  </div>
                )}
              </div>
              {children.length > 0 && (
                <div style={{ borderLeft: "2px solid #cbd5e1", marginLeft: 20, paddingLeft: 12 }}>
                  {children.map((child) => renderVerticalNode(child, depth + 1))}
                </div>
              )}
            </div>
          );
        };

        const renderHorizontalNode = (member) => {
          const children = getMemberChildren(branchMembers, member.id);
          const code = getCode(member);
          return (
            <div key={member.id} style={{ display: "flex", alignItems: "center", margin: "8px 0" }}>
              <div
                onClick={() => isAdmin && onEdit(member)}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #94a3b8",
                  borderRadius: 8,
                  padding: "6px 10px",
                  fontSize: "0.82rem",
                  whiteSpace: "nowrap",
                  cursor: isAdmin ? "pointer" : "default",
                }}
              >
                <strong>{code ? `${code} ` : ""}</strong>
                {member.name}
                {member.status === "deceased" ? " †" : ""}
              </div>
              {children.length > 0 && (
                <>
                  <div style={{ width: 18, height: 2, background: "#64748b" }} />
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      borderLeft: "2px solid #64748b",
                      paddingLeft: 12,
                    }}
                  >
                    {children.map((child) => renderHorizontalNode(child))}
                  </div>
                </>
              )}
            </div>
          );
        };

        return (
          <div
            key={branchObj.id}
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: 16,
              overflow: "hidden",
              marginTop: 18,
            }}
          >
            <button
              onClick={() =>
                setExpandedBranches((prev) => ({
                  ...prev,
                  [branchObj.id]: !prev[branchObj.id],
                }))
              }
              style={{
                width: "100%",
                textAlign: "left",
                background: "linear-gradient(135deg, #0f172a, #1e293b)",
                color: "#f8fafc",
                padding: "16px 20px",
                border: "none",
                cursor: "pointer",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0 }}>
                  {branchObj.symbol} {branchObj.name}
                  {branchObj.founder ? ` · ${branchObj.founder}` : ""}
                </h3>
                <p style={{ margin: "4px 0 0", opacity: 0.85, fontSize: "0.9rem" }}>
                  {branchMembers.length} members · {branchObj.divisions} divisions
                </p>
              </div>
              <span>{isExpanded ? "▼" : "▶"}</span>
            </button>

            {isExpanded && (
              <div style={{ padding: "16px 20px 24px" }}>
                {getBranchDivisions(branchObj.id).map((letter) => {
                  const divisionMembers = branchMembers.filter(
                    (m) => getDivisionLetter(m.division) === letter
                  );
                  const roots = getMemberChildren(divisionMembers, null);
                  return (
                    <section key={letter} style={{ marginTop: 18 }}>
                      <h4 style={{ borderBottom: "2px solid #e2e8f0", paddingBottom: 8 }}>
                        {getDivisionLabel(branchObj.id, letter)}
                      </h4>
                      {roots.length === 0 ? (
                        <p style={{ color: "#94a3b8" }}>No members yet in this division.</p>
                      ) : viewMode === "horizontal" ? (
                        <div style={{ overflowX: "auto", paddingBottom: 12 }}>
                          {roots.map((root) => renderHorizontalNode(root))}
                        </div>
                      ) : (
                        roots.map((root) => renderVerticalNode(root))
                      )}
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
