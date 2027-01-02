import { useState } from "react";

export default function DirectoryTreeNode({ node, renderMember }) {
  const { member, displayCode, children } = node;
  const [open, setOpen] = useState(true);

  return (
    <div className="dir-node">
      <div className="dir-row">
        {children.length > 0 ? (
          <button
            type="button"
            className="dir-toggle"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Collapse family" : "Expand family"}
          >
            {open ? "▾" : "▸"}
          </button>
        ) : (
          <span className="dir-spacer" />
        )}

        <div className="dir-content">
          <span className="dir-code">{displayCode}</span>
          {renderMember ? renderMember(member) : <span>{member.name}</span>}
        </div>
      </div>

      {open && children.length > 0 && (
        <div className="dir-children">
          {children.map((child, idx) => (
            <DirectoryTreeNode
              key={child.member.id ?? `${displayCode}-${idx}`}
              node={child}
              renderMember={renderMember}
            />
          ))}
        </div>
      )}
    </div>
  );
}