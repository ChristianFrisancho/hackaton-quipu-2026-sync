import { CordRecord, EmptyRecord, GroupRecord, KnotRecord, PrimaryRecord } from "./records.jsx";

// Which record card to show for the current selection: a knot, a cord, the primary cord, a catalog group, or nothing yet.
export default function RecordPanel({ world, selection, groups, huanuco, activeKey, onSelect }) {
  const { node, knot, group } = selection;
  if (!world || (!node && group === null)) return <EmptyRecord huanuco={huanuco} activeKey={activeKey} />;
  if (!node) return <GroupRecord group={groups.find((g) => g.number === group)} world={world} />;
  if (node === world.primary) {
    return <PrimaryRecord cord={node.userData} groups={groups} huanuco={huanuco} activeKey={activeKey} />;
  }
  if (knot !== null && node.userData.knots?.[knot]) return <KnotRecord node={node} knot={knot} onSelect={onSelect} />;
  return <CordRecord node={node} world={world} onSelect={onSelect} />;
}
