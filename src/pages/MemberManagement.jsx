import { useEffect, useMemo, useState } from 'react';
import { UserPlus, Users, UserCheck, Snowflake, UserX, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppStore.jsx';
import { useUi } from '../store/UiContext.jsx';
import { computeStats, filterMembers } from '../utils/metrics.js';
import { Card, StatCard, Badge, Modal, Avatar, Button? } from '../components/ui.jsx';
import MembersTable, { MemberToolbar } from '../components/MembersTable.jsx';

export default function MemberManagement() {
  const { members, payments, plans, memberQuery, setMemberQuery, toggleFreeze, deleteMember, memberMap } = useApp();
  const { openAdd, openView, openEdit, openRenew } = useUi();
  const [planId, setPlanId] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const stats = useMemo(() => computeStats(members, payments, plans), [members, payments, plans]);
  const rows = useMemo(
    () => filterMembers(members, { search: memberQuery, planId, status, sort }),
    [members, memberQuery, planId, status, sort]
  );

  useEffect(() => {
    setPage(1);
  }, [memberQuery, planId, status, sort]);

  const pendingDelete = confirmDelete ? memberMap[confirmDelete] : null;

  return (
    <div className="page">
      <div className="stat-grid stat-grid-4">
        <StatCard label="Total Members" value={stats.total} icon={Users} tone="cyan" footnote="Full roster under management" />
        <StatCard label="Active" value={stats.active} icon={UserCheck} tone="green" footnote="Valid memberships" />
        <StatCard label="Frozen" value={stats.frozen} icon={Snowflake} tone="blue" footnote="Temporarily paused" />
        <StatCard label="Lapsed" value={stats.expired} icon={UserX} tone="red" footnote="Expired — ready for win-back" />
      </div>

      <Card
        title="Manage Members"
        subtitle="Add, edit, renew, freeze and remove members — changes live in this session"
        action={
          <div className="card-head-right">
            <Badge tone="gray">{rows.length} of {members.length}</Badge>
            <button className="btn btn-primary btn-sm" onClick={openAdd}>
              <UserPlus size={16} /> Add Member
            </button>
          </div>
        }
        padded={false}
      >
        <MemberToolbar
          search={memberQuery}
          setSearch={setMemberQuery}
          planId={planId}
          setPlanId={setPlanId}
          status={status}
          setStatus={setStatus}
          sort={sort}
          setSort={setSort}
          searchPlaceholder="Search roster by name, ID, email or phone…"
        />
        <MembersTable
          rows={rows}
          page={page}
          pageSize={10}
          onPage={setPage}
          onView={openView}
          onEdit={openEdit}
          onRenew={openRenew}
          onFreeze={toggleFreeze}
          onDelete={(id) => setConfirmDelete(id)}
          emptyTitle="No members match"
          emptyMessage="Adjust the search or filters, or add a new member to the roster."
        />
      </Card>

      <Modal
        open={!!confirmDelete}
        title="Remove member"
        subtitle="This removes the member from the roster in this session."
        onClose={() => setConfirmDelete(null)}
        size="sm"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button
              className="btn btn-danger"
              onClick={() => {
                if (pendingDelete) deleteMember(pendingDelete.id);
                setConfirmDelete(null);
              }}
            >
              <Trash2 size={16} /> Remove member
            </button>
          </>
        }
      >
        {pendingDelete && (
          <div className="confirm-row">
            <Avatar name={pendingDelete.name} color={pendingDelete.avatarColor} />
            <div>
              <strong>{pendingDelete.name}</strong>
              <em>{pendingDelete.id} · {pendingDelete.email}</em>
            </div>
          </div>
        )}
        <p className="muted confirm-note">Payment history stays in the ledger for reference. Demo data can always be restored from the sidebar.</p>
      </Modal>
    </div>
  );
}
