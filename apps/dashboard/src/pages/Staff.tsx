import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  UserCog,
  Plus,
  Pencil,
  ShieldCheck,
  Power,
  Trash2,
  Lock,
} from 'lucide-react';
import { staffApi } from '../services/hmsApi';
import { STAFF_ROLES } from '../lib/enums';
import { useToast } from '../components/ui/Toast';
import Modal from '../components/ui/Modal';
import type { StaffDto, StaffRole } from '../types/hms';

export default function Staff() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [roleFilter, setRoleFilter] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<StaffDto | null>(null);
  const [roleTarget, setRoleTarget] = useState<StaffDto | null>(null);

  // Create form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('Receptionist');

  // Edit form
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [newRole, setNewRole] = useState<StaffRole>('Receptionist');

  const {
    data: staff = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['staff', roleFilter, includeInactive],
    queryFn: () =>
      staffApi.getAll({
        role: roleFilter || undefined,
        includeInactive,
      }),
    retry: (count, err: unknown) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 403 || status === 401) return false;
      return count < 1;
    },
  });

  const isForbidden =
    (error as { response?: { status?: number } } | null)?.response?.status === 403;

  const createStaff = useMutation({
    mutationFn: () =>
      staffApi.create({
        fullName: fullName.trim(),
        email: email.trim(),
        phoneNumber: phoneNumber.trim() || undefined,
        password,
        role,
      }),
    onSuccess: () => {
      toast('success', 'Staff member created.');
      queryClient.invalidateQueries({ queryKey: ['staff'] });
      setCreateOpen(false);
      setFullName('');
      setEmail('');
      setPhoneNumber('');
      setPassword('');
      setRole('Receptionist');
    },
  });

  const updateStaff = useMutation({
    mutationFn: () =>
      staffApi.patch(editTarget!.id, {
        fullName: editName.trim(),
        phoneNumber: editPhone.trim(),
      }),
    onSuccess: () => {
      toast('success', 'Staff details updated.');
      queryClient.invalidateQueries({ queryKey: ['staff'] });
      setEditTarget(null);
    },
  });

  const toggleStatus = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      staffApi.updateStatus(id, isActive),
    onSuccess: (_res, { isActive }) => {
      toast('success', isActive ? 'Staff member activated.' : 'Staff member deactivated.');
      queryClient.invalidateQueries({ queryKey: ['staff'] });
    },
  });

  const changeRole = useMutation({
    mutationFn: () => staffApi.updateRole(roleTarget!.id, newRole),
    onSuccess: () => {
      toast('success', 'Staff role updated.');
      queryClient.invalidateQueries({ queryKey: ['staff'] });
      setRoleTarget(null);
    },
  });

  const deleteStaff = useMutation({
    mutationFn: (id: string) => staffApi.remove(id),
    onSuccess: () => {
      toast('success', 'Staff member deactivated.');
      queryClient.invalidateQueries({ queryKey: ['staff'] });
    },
  });

  function openEdit(member: StaffDto) {
    setEditTarget(member);
    setEditName(member.fullName);
    setEditPhone(member.phoneNumber ?? '');
  }

  function openRoleModal(member: StaffDto) {
    setRoleTarget(member);
    const current = (member.roles[0] as StaffRole) || 'Receptionist';
    setNewRole(STAFF_ROLES.includes(current) ? current : 'Receptionist');
  }

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || password.length < 8) return;
    createStaff.mutate();
  }

  function handleEditSubmit(e: FormEvent) {
    e.preventDefault();
    if (!editName.trim()) return;
    updateStaff.mutate();
  }

  function handleRoleSubmit(e: FormEvent) {
    e.preventDefault();
    changeRole.mutate();
  }

  if (isForbidden) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-10 max-w-lg mx-auto mt-10 text-center">
        <div className="w-12 h-12 rounded-full bg-telivity-orange/10 flex items-center justify-center mx-auto mb-4">
          <Lock size={22} className="text-telivity-orange" />
        </div>
        <h2 className="text-lg font-semibold text-telivity-navy">Owner or Manager Access Required</h2>
        <p className="text-sm text-telivity-slate mt-2">
          Your account role does not have permission to view or manage property staff accounts.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-telivity-teal/10 text-telivity-teal">
            <UserCog size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-telivity-navy">Staff & Team</h1>
            <p className="text-xs text-telivity-mid-grey">
              Manage Managers, Receptionists, Housekeeping, and Accountants
            </p>
          </div>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 bg-telivity-teal text-white rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-telivity-light-teal transition-colors"
        >
          <Plus size={16} /> Add Staff Member
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All Roles</option>
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-telivity-slate cursor-pointer">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
              className="rounded border-gray-300 accent-telivity-teal"
            />
            Show inactive staff
          </label>
        </div>

        <span className="text-xs text-telivity-mid-grey">
          {staff.length} team member{staff.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-telivity-teal/5 border-b border-gray-100 text-left text-xs font-semibold text-telivity-slate uppercase">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {staff.map((m, i) => (
                <tr
                  key={m.id}
                  className={`border-b border-gray-50 ${i % 2 === 1 ? 'bg-gray-50/40' : ''}`}
                >
                  <td className="px-4 py-3 text-sm font-semibold text-telivity-navy">
                    {m.fullName}
                  </td>
                  <td className="px-4 py-3 text-sm text-telivity-slate">{m.email}</td>
                  <td className="px-4 py-3 text-sm text-telivity-slate">
                    {m.phoneNumber || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {m.roles.map((r) => (
                        <span
                          key={r}
                          className="bg-telivity-deep-blue/10 text-telivity-deep-blue text-xs font-semibold px-2.5 py-0.5 rounded-full"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        m.isActive
                          ? 'bg-telivity-dark-teal/15 text-telivity-dark-teal'
                          : 'bg-gray-200 text-telivity-slate'
                      }`}
                    >
                      {m.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => openEdit(m)}
                        className="p-1.5 rounded-lg hover:bg-telivity-light-grey text-telivity-slate hover:text-telivity-navy"
                        title="Edit details"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => openRoleModal(m)}
                        className="p-1.5 rounded-lg hover:bg-telivity-light-grey text-telivity-teal"
                        title="Change role"
                      >
                        <ShieldCheck size={14} />
                      </button>
                      <button
                        onClick={() =>
                          toggleStatus.mutate({ id: m.id, isActive: !m.isActive })
                        }
                        className={`p-1.5 rounded-lg hover:bg-telivity-light-grey ${
                          m.isActive ? 'text-telivity-orange' : 'text-telivity-dark-teal'
                        }`}
                        title={m.isActive ? 'Deactivate' : 'Activate'}
                      >
                        <Power size={14} />
                      </button>
                      {m.isActive && (
                        <button
                          onClick={() => deleteStaff.mutate(m.id)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"
                          title="Soft delete staff"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && staff.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-telivity-mid-grey">
                    No staff accounts found. Click “Add Staff Member” to invite team members.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Staff Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add Staff Member">
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Full Name *
            </label>
            <input
              required
              maxLength={150}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Priya Sharma"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              maxLength={256}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="priya@hotel.com"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">Phone</label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-telivity-slate mb-1">Role *</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as StaffRole)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
              >
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Initial Password * (min 8 characters, mixed case, digit & symbol)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Staff@1234"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <button
            type="submit"
            disabled={createStaff.isPending}
            className="w-full bg-telivity-teal text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50"
          >
            {createStaff.isPending ? 'Creating Staff…' : 'Create Staff Account'}
          </button>
        </form>
      </Modal>

      {/* Edit Details Modal */}
      <Modal
        open={!!editTarget}
        onClose={() => setEditTarget(null)}
        title={`Edit ${editTarget?.fullName ?? 'Staff'}`}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Full Name *
            </label>
            <input
              required
              maxLength={150}
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Phone Number
            </label>
            <input
              type="tel"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>
          <button
            type="submit"
            disabled={updateStaff.isPending}
            className="w-full bg-telivity-teal text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50"
          >
            {updateStaff.isPending ? 'Saving…' : 'Save Details'}
          </button>
        </form>
      </Modal>

      {/* Change Role Modal */}
      <Modal
        open={!!roleTarget}
        onClose={() => setRoleTarget(null)}
        title={`Change Role — ${roleTarget?.fullName ?? ''}`}
      >
        <form onSubmit={handleRoleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Assigned Role *
            </label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as StaffRole)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            >
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={changeRole.isPending}
            className="w-full bg-telivity-teal text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50"
          >
            {changeRole.isPending ? 'Updating Role…' : 'Update Role'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
