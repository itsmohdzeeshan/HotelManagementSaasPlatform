import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Sparkles,
  LayoutGrid,
  List,
  Plus,
  Trash2,
  ArrowRight,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { cleaningTasksApi, dashboardApi, roomsApi } from '../services/hmsApi';
import {
  CLEANING_TASK_STATUS_META,
  CLEANING_TASK_TRANSITIONS,
  CleaningTaskStatus,
  HOUSEKEEPING_STATUS_META,
  HousekeepingStatus,
  normalizeCleaningTaskStatus,
  normalizeHousekeepingStatus,
} from '../lib/enums';
import { useToast } from '../components/ui/Toast';
import { CleaningTaskStatusBadge, HousekeepingStatusBadge } from '../components/ui/HmsBadges';
import Modal from '../components/ui/Modal';
import type { CleaningTaskDto } from '../types/hms';

const TASK_STAGES: CleaningTaskStatus[] = [
  CleaningTaskStatus.Pending,
  CleaningTaskStatus.Assigned,
  CleaningTaskStatus.InProgress,
  CleaningTaskStatus.Completed,
  CleaningTaskStatus.Inspected,
];

const TASK_PRESETS = [
  'Standard checkout turnover cleaning',
  'Stayover linen & towel refresh',
  'Deep sanitization & HVAC check',
  'Pre-arrival VIP inspection',
];

export default function Housekeeping() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [view, setView] = useState<'board' | 'list'>('board');
  const [statusFilter, setStatusFilter] = useState('');
  const [roomFilter, setRoomFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [newRoomId, setNewRoomId] = useState('');
  const [newDesc, setNewDesc] = useState(TASK_PRESETS[0]);

  const [detailTask, setDetailTask] = useState<CleaningTaskDto | null>(null);
  const [editDesc, setEditDesc] = useState('');

  const invalidDateRange = Boolean(fromDate && toDate && toDate < fromDate);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['cleaning-tasks', statusFilter, roomFilter, fromDate, toDate],
    queryFn: () =>
      cleaningTasksApi.getAll({
        status: statusFilter !== '' ? (Number(statusFilter) as CleaningTaskStatus) : undefined,
        roomId: roomFilter ? Number(roomFilter) : undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
    enabled: !invalidDateRange,
  });

  const { data: rooms = [] } = useQuery({
    queryKey: ['rooms'],
    queryFn: () => roomsApi.getAll(),
  });

  const { data: hkReport } = useQuery({
    queryKey: ['dashboard', 'housekeeping-report'],
    queryFn: () => dashboardApi.getHousekeepingReport(),
  });

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const roomHkCounts = useMemo(() => {
    const map = new Map<HousekeepingStatus, number>();
    for (const item of hkReport?.roomStatusBreakdown ?? []) {
      map.set(normalizeHousekeepingStatus(item.housekeepingStatus), item.count);
    }
    return map;
  }, [hkReport]);

  const createTask = useMutation({
    mutationFn: () =>
      cleaningTasksApi.create({
        roomId: Number(newRoomId),
        taskDescription: newDesc.trim(),
      }),
    onSuccess: (created) => {
      toast('success', `Cleaning task created for Room ${created.roomNumber}.`);
      queryClient.invalidateQueries({ queryKey: ['cleaning-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setCreateOpen(false);
    },
  });

  const updateDesc = useMutation({
    mutationFn: () => cleaningTasksApi.patch(detailTask!.cleaningTaskId, editDesc.trim()),
    onSuccess: async () => {
      toast('success', 'Task description updated.');
      queryClient.invalidateQueries({ queryKey: ['cleaning-tasks'] });
      const refreshed = await cleaningTasksApi.getById(detailTask!.cleaningTaskId);
      setDetailTask(refreshed);
    },
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: CleaningTaskStatus }) =>
      cleaningTasksApi.updateStatus(id, status),
    onSuccess: async (_res, { id }) => {
      toast('success', 'Cleaning task status updated.');
      queryClient.invalidateQueries({ queryKey: ['cleaning-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (detailTask?.cleaningTaskId === id) {
        const refreshed = await cleaningTasksApi.getById(id);
        setDetailTask(refreshed);
      }
    },
  });

  const deleteTask = useMutation({
    mutationFn: (id: number) => cleaningTasksApi.remove(id),
    onSuccess: () => {
      toast('success', 'Pending cleaning task deleted.');
      queryClient.invalidateQueries({ queryKey: ['cleaning-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setDetailTask(null);
    },
  });

  function openTask(task: CleaningTaskDto) {
    setDetailTask(task);
    setEditDesc(task.taskDescription);
  }

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    if (!newRoomId || !newDesc.trim()) return;
    createTask.mutate();
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-telivity-teal/10 text-telivity-teal">
            <Sparkles size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-telivity-navy">Housekeeping</h1>
            <p className="text-xs text-telivity-mid-grey">
              Live room cleanliness tracking & 5-stage cleaning task workflow
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-white border border-gray-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setView('board')}
              className={`p-2 ${view === 'board' ? 'bg-telivity-teal text-white' : 'text-telivity-slate hover:bg-telivity-light-grey'}`}
              title="Kanban Board"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setView('list')}
              className={`p-2 ${view === 'list' ? 'bg-telivity-teal text-white' : 'text-telivity-slate hover:bg-telivity-light-grey'}`}
              title="Table View"
            >
              <List size={16} />
            </button>
          </div>
          <button
            onClick={() => {
              const dirtyRoom = rooms.find(
                (r) => normalizeHousekeepingStatus(r.housekeepingStatus) === HousekeepingStatus.Dirty,
              );
              setNewRoomId(dirtyRoom ? String(dirtyRoom.roomId) : rooms[0] ? String(rooms[0].roomId) : '');
              setNewDesc(TASK_PRESETS[0]);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 bg-telivity-teal text-white rounded-xl px-4 py-2 text-sm font-semibold hover:bg-telivity-light-teal transition-colors"
          >
            <Plus size={16} /> Create Cleaning Task
          </button>
        </div>
      </div>

      {/* Room Cleanliness Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(Object.entries(HOUSEKEEPING_STATUS_META) as [string, { label: string }][]).map(
          ([val]) => {
            const st = Number(val) as HousekeepingStatus;
            return (
              <div
                key={val}
                className="bg-white rounded-xl shadow-sm p-4 flex items-center justify-between"
              >
                <HousekeepingStatusBadge status={st} />
                <span className="text-xl font-bold text-telivity-navy">
                  {roomHkCounts.get(st) ?? 0}
                </span>
              </div>
            );
          },
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">
            Task Status
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All Stages</option>
            {TASK_STAGES.map((st) => (
              <option key={st} value={st}>
                {CLEANING_TASK_STATUS_META[st].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">Room</label>
          <select
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          >
            <option value="">All Rooms</option>
            {rooms.map((r) => (
              <option key={r.roomId} value={r.roomId}>
                Room {r.roomNumber}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-telivity-slate mb-1">To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:border-telivity-teal"
          />
        </div>
      </div>

      {invalidDateRange && (
        <p className="text-xs text-telivity-orange font-medium">
          “To” date cannot be earlier than “From” date.
        </p>
      )}

      {/* Kanban Board View */}
      {view === 'board' && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {TASK_STAGES.map((stage) => {
            const stageTasks = tasks.filter(
              (t) => normalizeCleaningTaskStatus(t.cleaningTaskStatus) === stage,
            );
            const meta = CLEANING_TASK_STATUS_META[stage];
            const nextStages = CLEANING_TASK_TRANSITIONS[stage] ?? [];
            const primaryNext = nextStages[nextStages.length - 1];

            return (
              <div key={stage} className="bg-white rounded-xl shadow-sm p-3 flex flex-col">
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-gray-100">
                  <span className="text-xs font-semibold text-telivity-navy uppercase tracking-wider">
                    {meta.label}
                  </span>
                  <span className="text-xs font-semibold bg-telivity-light-grey text-telivity-navy px-2 py-0.5 rounded-full">
                    {stageTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {stageTasks.map((task) => (
                    <div
                      key={task.cleaningTaskId}
                      onClick={() => openTask(task)}
                      className="border border-gray-100 hover:border-telivity-teal/60 rounded-xl p-3 cursor-pointer transition-all bg-telivity-light-grey/25"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-telivity-navy">
                          Room {task.roomNumber}
                        </span>
                        <span className="text-[10px] text-telivity-mid-grey">
                          #{task.cleaningTaskId}
                        </span>
                      </div>
                      <p className="text-xs text-telivity-slate mt-1 line-clamp-2">
                        {task.taskDescription}
                      </p>
                      <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-telivity-mid-grey">
                          {task.createdAt.slice(0, 10)}
                        </span>
                        {primaryNext !== undefined && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateStatus.mutate({
                                id: task.cleaningTaskId,
                                status: primaryNext,
                              });
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-telivity-teal hover:underline"
                          >
                            {CLEANING_TASK_STATUS_META[primaryNext].label}
                            <ArrowRight size={10} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {stageTasks.length === 0 && (
                    <p className="text-xs text-telivity-mid-grey text-center py-6">No tasks</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {view === 'list' && (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-telivity-teal/5 border-b border-gray-100 text-left text-xs font-semibold text-telivity-slate uppercase">
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Started</th>
                  <th className="px-4 py-3">Completed</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t, i) => (
                  <tr
                    key={t.cleaningTaskId}
                    onClick={() => openTask(t)}
                    className={`border-b border-gray-50 cursor-pointer hover:bg-telivity-light-grey/60 ${
                      i % 2 === 1 ? 'bg-gray-50/40' : ''
                    }`}
                  >
                    <td className="px-4 py-3 text-xs font-mono text-telivity-mid-grey">
                      #{t.cleaningTaskId}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-telivity-navy">
                      Room {t.roomNumber}
                    </td>
                    <td className="px-4 py-3 text-sm text-telivity-slate max-w-md truncate">
                      {t.taskDescription}
                    </td>
                    <td className="px-4 py-3">
                      <CleaningTaskStatusBadge status={t.cleaningTaskStatus} />
                    </td>
                    <td className="px-4 py-3 text-xs text-telivity-mid-grey">
                      {t.createdAt.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3 text-xs text-telivity-mid-grey">
                      {t.startedAt ? t.startedAt.slice(0, 10) : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-telivity-mid-grey">
                      {t.completedAt ? t.completedAt.slice(0, 10) : '—'}
                    </td>
                  </tr>
                ))}
                {!isLoading && tasks.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-telivity-mid-grey">
                      No cleaning tasks found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Cleaning Task Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Cleaning Task"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">Room *</label>
            <select
              required
              value={newRoomId}
              onChange={(e) => setNewRoomId(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            >
              <option value="">Select room…</option>
              {rooms.map((r) => {
                const hk = HOUSEKEEPING_STATUS_META[normalizeHousekeepingStatus(r.housekeepingStatus)].label;
                return (
                  <option key={r.roomId} value={r.roomId}>
                    Room {r.roomNumber} ({r.roomTypeName} · {hk})
                  </option>
                );
              })}
            </select>
            <p className="text-[11px] text-telivity-mid-grey mt-1">
              Note: Rooms can only have one open cleaning task at a time, and creating a task marks
              the room Dirty.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1.5">
              Quick Presets
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TASK_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setNewDesc(preset)}
                  className={`text-[11px] px-2.5 py-1 rounded-lg border transition-colors ${
                    newDesc === preset
                      ? 'border-telivity-teal bg-telivity-teal/10 text-telivity-teal font-semibold'
                      : 'border-gray-200 text-telivity-slate hover:border-telivity-teal'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-telivity-slate mb-1">
              Task Description *
            </label>
            <textarea
              required
              rows={3}
              maxLength={500}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal"
            />
          </div>

          <button
            type="submit"
            disabled={!newRoomId || !newDesc.trim() || createTask.isPending}
            className="w-full bg-telivity-teal text-white rounded-xl py-2.5 text-sm font-semibold hover:bg-telivity-light-teal disabled:opacity-50"
          >
            {createTask.isPending ? 'Scheduling…' : 'Create Cleaning Task'}
          </button>
        </form>
      </Modal>

      {/* Task Detail Modal */}
      <Modal
        open={!!detailTask}
        onClose={() => setDetailTask(null)}
        title={`Room ${detailTask?.roomNumber ?? ''} · Cleaning Task #${detailTask?.cleaningTaskId ?? ''}`}
      >
        {detailTask && (() => {
          const st = normalizeCleaningTaskStatus(detailTask.cleaningTaskStatus);
          const nextStatuses = CLEANING_TASK_TRANSITIONS[st] ?? [];
          const editable =
            st === CleaningTaskStatus.Pending || st === CleaningTaskStatus.Assigned;
          const deletable = st === CleaningTaskStatus.Pending;

          return (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <CleaningTaskStatusBadge status={st} />
                {deletable && (
                  <button
                    onClick={() => deleteTask.mutate(detailTask.cleaningTaskId)}
                    disabled={deleteTask.isPending}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                  >
                    <Trash2 size={13} /> Delete Pending Task
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center bg-telivity-light-grey/50 rounded-xl p-3 text-xs">
                <div>
                  <p className="text-telivity-mid-grey flex items-center justify-center gap-1">
                    <Clock size={11} /> Created
                  </p>
                  <p className="font-semibold text-telivity-navy mt-0.5">
                    {detailTask.createdAt.slice(0, 10)}
                  </p>
                </div>
                <div>
                  <p className="text-telivity-mid-grey">Started</p>
                  <p className="font-semibold text-telivity-navy mt-0.5">
                    {detailTask.startedAt ? detailTask.startedAt.slice(0, 10) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-telivity-mid-grey">Completed</p>
                  <p className="font-semibold text-telivity-navy mt-0.5">
                    {detailTask.completedAt ? detailTask.completedAt.slice(0, 10) : '—'}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-telivity-slate mb-1">
                  Task Instructions
                </label>
                <textarea
                  rows={3}
                  disabled={!editable}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-telivity-teal disabled:bg-gray-50"
                />
                {editable && editDesc.trim() !== detailTask.taskDescription && (
                  <button
                    onClick={() => updateDesc.mutate()}
                    disabled={!editDesc.trim() || updateDesc.isPending}
                    className="mt-2 bg-telivity-navy text-white rounded-lg px-3 py-1.5 text-xs font-semibold"
                  >
                    {updateDesc.isPending ? 'Saving…' : 'Save Description'}
                  </button>
                )}
              </div>

              {nextStatuses.length > 0 && (
                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs font-semibold text-telivity-mid-grey uppercase tracking-wider mb-2">
                    Advance Task Status
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {nextStatuses.map((nextSt) => (
                      <button
                        key={nextSt}
                        onClick={() =>
                          updateStatus.mutate({
                            id: detailTask.cleaningTaskId,
                            status: nextSt,
                          })
                        }
                        disabled={updateStatus.isPending}
                        className="inline-flex items-center gap-1.5 bg-telivity-teal text-white rounded-xl px-4 py-2 text-xs font-semibold hover:bg-telivity-light-teal disabled:opacity-50"
                      >
                        <CheckCircle2 size={13} />
                        Mark {CLEANING_TASK_STATUS_META[nextSt].label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
