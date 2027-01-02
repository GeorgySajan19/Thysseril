import { DIVISION_LETTERS, branches } from "../constants";

export function getBranch(id) {
  return branches.find((b) => b.id === Number(id));
}

export function getDivisionCount(branchId) {
  return getBranch(branchId)?.divisions || 1;
}

export function getDivisionLetter(division) {
  if (typeof division === "string" && isNaN(Number(division))) {
    return division.toUpperCase();
  }
  const index = Number(division) - 1;
  return DIVISION_LETTERS[index] || String(division);
}

export function getDivisionLabel(branchId, division) {
  const branch = getBranch(branchId);
  if (!branch) return `Division ${getDivisionLetter(division)}`;

  const letter = getDivisionLetter(division);
  const index = DIVISION_LETTERS.indexOf(letter);

  if (branch.divisionNames && index >= 0 && branch.divisionNames[index]) {
    return branch.divisionNames[index];
  }
  return `${branch.name} ${letter}`;
}

export function getBranchDivisions(branchId) {
  const count = getDivisionCount(branchId);
  return DIVISION_LETTERS.slice(0, count);
}

export function getBranchName(id) {
  return getBranch(id)?.name || `Branch ${id}`;
}

export function cleanText(value = "") {
  return value.trim().replace(/\s+/g, " ");
}

export function formatCodeSegment(num) {
  const n = Number(num);
  if (Number.isNaN(n)) return String(num);
  return n >= 10 ? `(${n})` : String(n);
}

export function formatLineageCode(segments = []) {
  return segments.map(formatCodeSegment).join(".");
}

export function getCodeParts(code) {
  if (!code) return [];
  return String(code)
    .replace(/[()]/g, "")
    .split(".")
    .map((p) => parseInt(p.trim(), 10))
    .filter((n) => !Number.isNaN(n));
}

export function getBirthTimestamp(m) {
  const raw = m.dob || m.dateOfBirth || m.birthDate || m.birthYear;
  if (!raw) return null;
  if (/^\d{4}$/.test(String(raw).trim())) {
    return new Date(`${raw}-01-01`).getTime();
  }
  const t = Date.parse(raw);
  return Number.isNaN(t) ? null : t;
}

export function compareEldestFirst(a, b) {
  const orderA = Number(a.siblingOrder);
  const orderB = Number(b.siblingOrder);
  const hasOrderA = Number.isFinite(orderA);
  const hasOrderB = Number.isFinite(orderB);

  const pa = getCodeParts(a.orderCode || a.lineageCode || a.code);
  const pb = getCodeParts(b.orderCode || b.lineageCode || b.code);

  if (pa.length && pb.length) {
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const va = pa[i] ?? -1;
      const vb = pb[i] ?? -1;
      if (va !== vb) return va - vb;
    }
  }

  if (hasOrderA && hasOrderB && orderA !== orderB) {
    return orderA - orderB;
  }

  const ta = getBirthTimestamp(a);
  const tb = getBirthTimestamp(b);
  if (ta !== null && tb !== null && ta !== tb) return ta - tb;

  const ageA = Number(a.age);
  const ageB = Number(b.age);
  if (!Number.isNaN(ageA) && !Number.isNaN(ageB) && ageA !== ageB) {
    return ageB - ageA;
  }

  return String(a.name || "").localeCompare(String(b.name || ""));
}

export function computeLineageCodeMap(members = []) {
  const map = new Map();
  const byId = new Map();
  const childrenByParent = new Map();

  const getKey = (m) => String(m.id ?? m.orderCode ?? m.name);

  members.forEach((m) => {
    if (m.id != null) byId.set(String(m.id), m);
    const parentKey = m.parentId != null && m.parentId !== "" ? String(m.parentId) : "__ROOT__";
    if (!childrenByParent.has(parentKey)) childrenByParent.set(parentKey, []);
    childrenByParent.get(parentKey).push(m);
  });

  const roots = (childrenByParent.get("__ROOT__") || [])
    .filter((m) => !(m.parentId && byId.has(String(m.parentId))))
    .sort(compareEldestFirst);

  function assignCode(member, segments, visited = new Set()) {
    const key = getKey(member);
    if (visited.has(key)) return;
    visited.add(key);

    const manual = String(member.orderCode || member.lineageCode || member.code || "").trim();
    const computed = manual || formatLineageCode(segments);
    map.set(key, computed);

    const kids = (childrenByParent.get(String(member.id)) || []).sort(compareEldestFirst);
    kids.forEach((kid, idx) => {
      const nextSegment = Number.isFinite(Number(kid.siblingOrder)) && Number(kid.siblingOrder) > 0
        ? Number(kid.siblingOrder)
        : idx + 1;
      assignCode(kid, [...segments, nextSegment], visited);
    });
  }

  roots.forEach((root, idx) => {
    const branchNum = Number(root.branch) || 1;
    const divLetter = getDivisionLetter(root.division);
    const rootSegment =
      Number.isFinite(Number(root.siblingOrder)) && Number(root.siblingOrder) > 0
        ? Number(root.siblingOrder)
        : idx + 1;
    const basePrefix = root.orderCode
      ? []
      : [branchNum, ...(divLetter ? [divLetter] : []), rootSegment];
    assignCode(root, basePrefix);
  });

  return map;
}

export function buildDirectoryTree(members) {
  const codeMap = computeLineageCodeMap(members);
  const byId = new Map();
  const byCode = new Map();
  const childrenMap = new Map();

  const getKey = (m) => m.id ?? m.orderCode ?? m.lineageCode ?? m.code ?? m.name;

  members.forEach((m) => {
    const key = getKey(m);
    if (m.id != null) byId.set(m.id, m);
    const code = codeMap.get(String(key)) || m.orderCode || m.lineageCode || m.code;
    if (code) byCode.set(String(code).trim(), m);
    childrenMap.set(key, []);
  });

  const roots = [];

  members.forEach((m) => {
    const code = String(m.orderCode || m.lineageCode || m.code || "").trim();
    let parent =
      (m.parentId != null && m.parentId !== "" && byId.get(m.parentId)) ||
      (m.fatherId != null && byId.get(m.fatherId)) ||
      null;

    if (!parent && code.includes(".")) {
      const parentCode = code.split(".").slice(0, -1).join(".");
      parent = byCode.get(parentCode) || null;
    }

    if (parent && getKey(parent) !== getKey(m)) {
      childrenMap.get(getKey(parent)).push(m);
    } else {
      roots.push(m);
    }
  });

  function buildNode(member, prefix) {
    const key = getKey(member);
    const kids = (childrenMap.get(key) || []).sort(compareEldestFirst);
    const displayCode = codeMap.get(String(key)) || member.orderCode || prefix;
    return {
      member,
      displayCode,
      children: kids.map((kid, idx) =>
        buildNode(kid, formatLineageCode([...getCodeParts(displayCode), idx + 1]))
      ),
    };
  }

  return roots.sort(compareEldestFirst).map((root, idx) => buildNode(root, `${idx + 1}`));
}

export function getMemberChildren(allMembers, parentId) {
  return allMembers
    .filter((member) => (member.parentId || null) === parentId)
    .sort((a, b) => {
      const orderA = Number.isFinite(Number(a.siblingOrder))
        ? Number(a.siblingOrder)
        : Number.MAX_SAFE_INTEGER;
      const orderB = Number.isFinite(Number(b.siblingOrder))
        ? Number(b.siblingOrder)
        : Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return (
        String(a.createdAt || "").localeCompare(String(b.createdAt || "")) ||
        String(a.name || "").localeCompare(String(b.name || ""))
      );
    });
}

export function collectDescendantIds(allMembers, memberId) {
  const result = new Set([memberId]);
  const visit = (id) => {
    allMembers
      .filter((member) => member.parentId === id)
      .forEach((child) => {
        if (!result.has(child.id)) {
          result.add(child.id);
          visit(child.id);
        }
      });
  };
  visit(memberId);
  return result;
}

export function downloadFamilyBookPDF() {
  document.body.classList.add("printing-family-book");
  setTimeout(() => {
    window.print();
    setTimeout(() => {
      document.body.classList.remove("printing-family-book");
    }, 1000);
  }, 300);
}
