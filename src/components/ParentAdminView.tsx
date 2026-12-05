import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  Download,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Shield,
  Trash2,
  Upload,
  Users,
  ListChecks,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  Camera,
} from 'lucide-react';
import {
  AppData,
  ChoreIconKey,
  ChoreTask,
  FamilyMember,
  MemberRole,
} from '../types';
import { hashPassword, verifyPassword } from '../utils/crypto';
import { compressAvatarFile } from '../utils/imageUpload';
import {
  exportBackupJson,
  formatDobAndAge,
  formatExactDateTime,
  parseBackupJson,
} from '../utils/storage';
import {
  CHORE_COLOR_OPTIONS,
  CHORE_ICON_OPTIONS,
  ChoreIcon,
  MemberAvatar,
  getChoreColorTheme,
} from './ChoreIcon';
import { ConfirmDialog } from './ConfirmDialog';
import { PWAInstallButton } from './PWAControls';

interface ParentAdminViewProps {
  data: AppData;
  isUnlocked: boolean;
  unlockedParent: FamilyMember | null;
  onUnlock: (parent: FamilyMember) => void;
  onLock: () => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onForceSave: () => void;
  onResetDemo: () => void;
}

type AdminSubTab = 'metrics' | 'chores' | 'family';

interface PendingConfirmation {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

const ACCENT_CHOICES = [
  '#2563EB', // Cobalt Blue
  '#0D9488', // Teal
  '#EA580C', // Orange
  '#7C3AED', // Violet
  '#E11D48', // Rose
  '#059669', // Emerald
];

export const ParentAdminView: React.FC<ParentAdminViewProps> = ({
  data,
  isUnlocked,
  unlockedParent,
  onUnlock,
  onLock,
  onUpdateData,
  onForceSave,
  onResetDemo,
}) => {
  const parents = data.members.filter((m) => m.role === 'parent');
  const children = data.members.filter((m) => m.role === 'child');

  const [selectedParentId, setSelectedParentId] = useState<string>(parents[0]?.id ?? '');
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  const [subTab, setSubTab] = useState<AdminSubTab>('metrics');
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);

  // Form refs for auto-scrolling to top when Edit is clicked
  const choreFormRef = useRef<HTMLFormElement>(null);
  const memberFormRef = useRef<HTMLFormElement>(null);

  // Add/Edit Chore state
  const [choreTitle, setChoreTitle] = useState('');
  const [choreDesc, setChoreDesc] = useState('');
  const [choreIcon, setChoreIcon] = useState<ChoreIconKey>('dishwasher');
  const [choreColor, setChoreColor] = useState<ChoreTask['color']>('blue');
  const [choreParticipants, setChoreParticipants] = useState<string[]>(children.map((c) => c.id));
  const [editingChoreId, setEditingChoreId] = useState<string | null>(null);

  // Add/Edit Member state
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState<MemberRole>('child');
  const [memberDob, setMemberDob] = useState('');
  const [memberPassword, setMemberPassword] = useState('');
  const [showMemberPassword, setShowMemberPassword] = useState(false);
  const [memberPhoto, setMemberPhoto] = useState('');
  const [memberAccent, setMemberAccent] = useState(ACCENT_CHOICES[0]);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memberError, setMemberError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Inline quick password editor state
  const [passwordTargetId, setPasswordTargetId] = useState<string | null>(null);
  const [quickNewPassword, setQuickNewPassword] = useState('');
  const [showQuickPassword, setShowQuickPassword] = useState(false);

  const backupFileInputRef = useRef<HTMLInputElement>(null);

  const flashBanner = (msg: string) => {
    setSaveBanner(msg);
    window.setTimeout(() => setSaveBanner(null), 3500);
  };

  const scrollToFormTop = (ref: React.RefObject<HTMLFormElement | null>) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  // Fairness & Activity Metrics (derived strictly from real verified logs)
  const metrics = useMemo(() => {
    const childMetrics = children.map((child) => {
      const childLogs = data.logs.filter((l) => l.childId === child.id);
      const countByChore = new Map<string, number>();
      childLogs.forEach((l) => {
        countByChore.set(l.choreTitle, (countByChore.get(l.choreTitle) ?? 0) + 1);
      });
      return {
        child,
        totalCount: childLogs.length,
        lastDone: childLogs[0]?.completedAt ?? null,
        countByChore,
      };
    });

    const maxCompleted = Math.max(1, ...childMetrics.map((m) => m.totalCount));

    const last7Days: { label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const count = data.logs.filter((l) => {
        const ld = new Date(l.completedAt);
        const lKey = `${ld.getFullYear()}-${String(ld.getMonth() + 1).padStart(2, '0')}-${String(
          ld.getDate()
        ).padStart(2, '0')}`;
        return lKey === key;
      }).length;
      last7Days.push({
        label: d.toLocaleDateString([], { weekday: 'short' }),
        count,
      });
    }
    const maxDayCount = Math.max(1, ...last7Days.map((d) => d.count));

    return { childMetrics, maxCompleted, last7Days, maxDayCount };
  }, [children, data.logs]);

  if (!isUnlocked) {
    const selectedParent = parents.find((p) => p.id === selectedParentId) ?? parents[0];
    const handleUnlockSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedParent) return;
      if (!verifyPassword(pinInput, selectedParent.passwordHash)) {
        setUnlockError(`Incorrect password for ${selectedParent.name}.`);
        return;
      }
      setPinInput('');
      setUnlockError(null);
      onUnlock(selectedParent);
    };

    return (
      <div className="max-w-md mx-auto py-8">
        <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Parent Admin Login</h1>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Select a parent profile and enter your private password to manage chores, family photos, passwords, and metrics.
          </p>

          <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Select Parent
              </label>
              <div className="flex flex-wrap gap-2">
                {parents.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedParentId(p.id);
                      setUnlockError(null);
                    }}
                    className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border min-h-[44px] transition-colors ${
                      selectedParent?.id === p.id
                        ? 'border-blue-600 bg-blue-50 text-blue-950 ring-2 ring-blue-600/20'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <MemberAvatar member={p} sizeClass="w-8 h-8" textSizeClass="text-xs" />
                    <span className="text-sm font-semibold">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="admin-pin" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Parent Password
              </label>
              <div className="relative">
                <input
                  id="admin-pin"
                  type={showPin ? 'text' : 'password'}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setUnlockError(null);
                  }}
                  placeholder="Enter parent password"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-12 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700"
                  aria-label={showPin ? 'Hide password' : 'Show password'}
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {unlockError && (
              <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-800">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{unlockError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 py-3.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors min-h-[48px]"
            >
              Log In to Parent Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- Chore Handlers ---
  const resetChoreForm = () => {
    setChoreTitle('');
    setChoreDesc('');
    setChoreIcon('dishwasher');
    setChoreColor('blue');
    setChoreParticipants(children.map((c) => c.id));
    setEditingChoreId(null);
  };

  const handleSaveChore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!choreTitle.trim()) return;
    const participantList =
      choreParticipants.length > 0 ? choreParticipants : children.map((c) => c.id);

    if (editingChoreId) {
      onUpdateData((prev) => ({
        ...prev,
        chores: prev.chores.map((c) =>
          c.id === editingChoreId
            ? {
                ...c,
                title: choreTitle.trim(),
                description:
                  choreDesc.trim() ||
                  'Complete the task and have a parent sign off.',
                icon: choreIcon,
                color: choreColor,
                participantIds: participantList,
                currentTurnIndex: c.currentTurnIndex % Math.max(1, participantList.length),
              }
            : c
        ),
      }));
      flashBanner('Chore updated and saved.');
    } else {
      const newChore: ChoreTask = {
        id: `chore-${Date.now()}`,
        title: choreTitle.trim(),
        description:
          choreDesc.trim() || 'Complete the task and have a parent sign off.',
        icon: choreIcon,
        color: choreColor,
        participantIds: participantList,
        currentTurnIndex: 0,
        pendingClaim: null,
        lastCompletedAt: null,
        lastCompletedById: null,
        lastVerifiedById: null,
      };
      onUpdateData((prev) => ({
        ...prev,
        chores: [...prev.chores, newChore],
      }));
      flashBanner(`Added "${newChore.title}" to rotation.`);
    }
    resetChoreForm();
  };

  const handleEditChore = (chore: ChoreTask) => {
    setEditingChoreId(chore.id);
    setChoreTitle(chore.title);
    setChoreDesc(chore.description);
    setChoreIcon(chore.icon);
    setChoreColor(chore.color ?? 'blue');
    setChoreParticipants(chore.participantIds);
    scrollToFormTop(choreFormRef);
  };

  const requestDeleteChore = (chore: ChoreTask) => {
    setPendingConfirm({
      title: 'Delete Chore?',
      message: `Are you sure you want to delete "${chore.title}" from the chore rotation? Existing verified history entries will stay in the log.`,
      confirmLabel: 'Yes, Delete Chore',
      onConfirm: () => {
        onUpdateData((prev) => ({
          ...prev,
          chores: prev.chores.filter((c) => c.id !== chore.id),
        }));
        if (editingChoreId === chore.id) resetChoreForm();
        setPendingConfirm(null);
        flashBanner('Chore deleted.');
      },
    });
  };

  const handleSetChoreTurn = (choreId: string, newIndex: number) => {
    onUpdateData((prev) => ({
      ...prev,
      chores: prev.chores.map((c) =>
        c.id === choreId ? { ...c, currentTurnIndex: newIndex } : c
      ),
    }));
    flashBanner('Turn order updated.');
  };

  const handleMoveParticipant = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= choreParticipants.length) return;
    const copy = [...choreParticipants];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setChoreParticipants(copy);
  };

  const requestRemoveParticipantFromChore = (cid: string, childName: string) => {
    setPendingConfirm({
      title: 'Remove from Rotation?',
      message: `Are you sure you want to remove ${childName} from this chore's turn rotation?`,
      confirmLabel: 'Yes, Remove',
      onConfirm: () => {
        setChoreParticipants((prev) => prev.filter((id) => id !== cid));
        setPendingConfirm(null);
      },
    });
  };

  // --- Member Handlers ---
  const resetMemberForm = () => {
    setMemberName('');
    setMemberRole('child');
    setMemberDob('');
    setMemberPassword('');
    setShowMemberPassword(false);
    setMemberPhoto('');
    setMemberAccent(ACCENT_CHOICES[0]);
    setEditingMemberId(null);
    setMemberError(null);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressAvatarFile(file);
      setMemberPhoto(compressed);
      setMemberError(null);
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : 'Failed to load photo.');
    }
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError(null);
    if (!memberName.trim()) {
      setMemberError('Please enter a name.');
      return;
    }
    if (!editingMemberId && !memberPassword.trim()) {
      setMemberError('Please set a private password for this family member.');
      return;
    }

    if (editingMemberId) {
      onUpdateData((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === editingMemberId
            ? {
                ...m,
                name: memberName.trim(),
                role: memberRole,
                dob: memberRole === 'child' ? memberDob || undefined : undefined,
                photoDataUrl: memberPhoto || m.photoDataUrl,
                accentColor: memberAccent,
                passwordHash: memberPassword.trim()
                  ? hashPassword(memberPassword)
                  : m.passwordHash,
              }
            : m
        ),
      }));
      flashBanner('Family member updated.');
    } else {
      const newMember: FamilyMember = {
        id: `${memberRole}-${Date.now()}`,
        name: memberName.trim(),
        role: memberRole,
        dob: memberRole === 'child' ? memberDob || undefined : undefined,
        photoDataUrl: memberPhoto,
        accentColor: memberAccent,
        passwordHash: hashPassword(memberPassword),
      };
      onUpdateData((prev) => ({
        ...prev,
        members: [...prev.members, newMember],
        chores:
          memberRole === 'child'
            ? prev.chores.map((c) => ({
                ...c,
                participantIds: [...c.participantIds, newMember.id],
              }))
            : prev.chores,
      }));
      flashBanner(`Added ${newMember.name}.`);
    }
    resetMemberForm();
  };

  const handleEditMember = (member: FamilyMember) => {
    setEditingMemberId(member.id);
    setMemberName(member.name);
    setMemberRole(member.role);
    setMemberDob(member.dob ?? '');
    setMemberPassword('');
    setMemberPhoto(member.photoDataUrl);
    setMemberAccent(member.accentColor);
    setMemberError(null);
    scrollToFormTop(memberFormRef);
  };

  const handleQuickPasswordSave = (e: React.FormEvent, member: FamilyMember) => {
    e.preventDefault();
    if (!quickNewPassword.trim()) return;
    onUpdateData((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === member.id
          ? { ...m, passwordHash: hashPassword(quickNewPassword) }
          : m
      ),
    }));
    setPasswordTargetId(null);
    setQuickNewPassword('');
    setShowQuickPassword(false);
    flashBanner(`Password updated for ${member.name}.`);
  };

  const requestRemoveMember = (member: FamilyMember) => {
    if (member.role === 'parent' && parents.length <= 1) {
      setMemberError('At least one parent account must remain.');
      return;
    }
    setPendingConfirm({
      title: `Remove ${member.name}?`,
      message: `Are you sure you want to remove ${member.name} from the family board? They will be removed from all chore rotations.`,
      confirmLabel: `Yes, Remove ${member.name}`,
      onConfirm: () => {
        onUpdateData((prev) => ({
          ...prev,
          members: prev.members.filter((m) => m.id !== member.id),
          chores: prev.chores.map((c) => {
            const nextIds = c.participantIds.filter((id) => id !== member.id);
            return {
              ...c,
              participantIds: nextIds,
              currentTurnIndex: nextIds.length > 0 ? c.currentTurnIndex % nextIds.length : 0,
              pendingClaim: c.pendingClaim?.childId === member.id ? null : c.pendingClaim,
            };
          }),
        }));
        if (editingMemberId === member.id) resetMemberForm();
        if (passwordTargetId === member.id) setPasswordTargetId(null);
        setPendingConfirm(null);
        flashBanner(`Removed ${member.name}.`);
      },
    });
  };

  const requestResetDemo = () => {
    setPendingConfirm({
      title: 'Reset All Data?',
      message:
        'Are you sure you want to reset all chores, family members, photos, and verified history back to the clean starter board?',
      confirmLabel: 'Yes, Reset Everything',
      onConfirm: () => {
        onResetDemo();
        setPendingConfirm(null);
        flashBanner('Reset to clean starter board.');
      },
    });
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseBackupJson(text);
      onUpdateData(() => restored);
      flashBanner('Backup restored and saved.');
    } catch (err) {
      flashBanner(err instanceof Error ? err.message : 'Invalid backup file.');
    }
    e.target.value = '';
  };

  const renderMemberRow = (m: FamilyMember, isParentRow: boolean) => {
    const isEditingPw = passwordTargetId === m.id;
    const isBeingEdited = editingMemberId === m.id;
    const subtitle = isParentRow
      ? 'Parent Administrator'
      : formatDobAndAge(m.dob) ?? 'Child participant';

    return (
      <div key={m.id} className="py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <MemberAvatar member={m} sizeClass="w-11 h-11" ring />
            <div className="min-w-0">
              <p className="font-bold text-slate-900 truncate">{m.name}</p>
              <p className="text-xs text-slate-500 tabular-nums">{subtitle}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (isEditingPw) {
                  setPasswordTargetId(null);
                  setQuickNewPassword('');
                } else {
                  setPasswordTargetId(m.id);
                  setQuickNewPassword('');
                  setShowQuickPassword(false);
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold min-h-[36px] transition-colors ${
                isEditingPw
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Password
            </button>
            <button
              type="button"
              onClick={() => handleEditMember(m)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold min-h-[36px] transition-colors ${
                isBeingEdited
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Edit / Photo
            </button>
            {(!isParentRow || parents.length > 1) && (
              <button
                type="button"
                onClick={() => requestRemoveMember(m)}
                className="rounded-lg p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 min-h-[36px] min-w-[36px] flex items-center justify-center"
                aria-label={`Remove ${m.name}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {isEditingPw && (
          <form
            onSubmit={(e) => handleQuickPasswordSave(e, m)}
            className="rounded-2xl bg-slate-50 border border-slate-200 p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
          >
            <div className="relative flex-1">
              <input
                type={showQuickPassword ? 'text' : 'password'}
                required
                value={quickNewPassword}
                onChange={(e) => setQuickNewPassword(e.target.value)}
                placeholder={`New password for ${m.name}`}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 pr-10 text-sm text-slate-900"
              />
              <button
                type="button"
                onClick={() => setShowQuickPassword((v) => !v)}
                aria-label={showQuickPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
              >
                {showQuickPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 sm:flex-initial rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 min-h-[38px]"
              >
                Save Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setPasswordTargetId(null);
                  setQuickNewPassword('');
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 min-h-[38px]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <Shield className="w-4 h-4" />
            <span>Logged in as {unlockedParent?.name ?? 'Parent'} (Admin Mode)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-0.5">
            Parent Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onForceSave();
              flashBanner('All changes saved to device storage.');
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            Save Data
          </button>
          <button
            type="button"
            onClick={onLock}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors min-h-[44px] whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            Log Out Admin
          </button>
        </div>
      </div>

      {saveBanner && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-900 flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveBanner}</span>
        </div>
      )}

      {/* Admin Sub-Navigation */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            { id: 'metrics', label: 'Turn Fairness', icon: BarChart3 },
            { id: 'chores', label: 'Tasks & Turns', icon: ListChecks },
            { id: 'family', label: 'Family, Passwords & Backup', icon: Users },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors min-h-[44px] whitespace-nowrap ${
                active
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Performance & Fairness Metrics */}
      {subTab === 'metrics' && (
        <div className="space-y-6">
          {data.logs.length === 0 ? (
            <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center">
              <BarChart3 className="w-10 h-10 text-slate-300 mx-auto" />
              <h2 className="mt-3 text-lg font-bold text-slate-900">
                No Verified Chores Yet
              </h2>
              <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
                Turn counts, 7-day activity, and chore balance comparisons will appear here once parents start signing off on completed chores.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-3xl bg-white border border-slate-200 p-6">
                  <h2 className="text-lg font-bold text-slate-900">Turns Completed Per Child</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Total parent-verified completions logged
                  </p>

                  <div className="mt-5 space-y-4">
                    {metrics.childMetrics.map(({ child, totalCount, lastDone }) => {
                      const pct = Math.round((totalCount / metrics.maxCompleted) * 100);
                      return (
                        <div key={child.id} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2.5">
                              <MemberAvatar member={child} sizeClass="w-8 h-8" textSizeClass="text-xs" ring />
                              <span className="font-semibold text-slate-900">{child.name}</span>
                            </div>
                            <span className="text-xs text-slate-600 tabular-nums">
                              <strong className="text-slate-900">{totalCount}</strong> chores
                              {lastDone ? ` · Last: ${formatExactDateTime(lastDone)}` : ''}
                            </span>
                          </div>
                          <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${totalCount > 0 ? Math.max(4, pct) : 0}%`,
                                backgroundColor: child.accentColor,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-3xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">7-Day Activity</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Parent sign-offs over the last week
                    </p>
                  </div>

                  <div className="mt-6 grid grid-cols-7 gap-2 items-end h-40 pt-4">
                    {metrics.last7Days.map((day, idx) => {
                      const barHeightPct = Math.round((day.count / metrics.maxDayCount) * 100);
                      return (
                        <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end">
                          <span className="text-xs font-semibold text-slate-700 tabular-nums">
                            {day.count}
                          </span>
                          <div className="w-full max-w-[36px] flex-1 bg-slate-100 rounded-xl flex items-end overflow-hidden">
                            <div
                              className="w-full bg-blue-600 rounded-t-xl transition-all"
                              style={{ height: `${Math.max(day.count > 0 ? 12 : 0, barHeightPct)}%` }}
                            />
                          </div>
                          <span className="text-xs text-slate-500">{day.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-white border border-slate-200 p-6 overflow-x-auto">
                <h2 className="text-lg font-bold text-slate-900">Turn Balance Breakdown</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  How many times each child completed each rotating chore
                </p>
                <table className="mt-4 w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-3 pr-4">Chore</th>
                      {children.map((c) => (
                        <th key={c.id} className="py-3 px-4 text-right">
                          {c.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.chores.map((chore) => (
                      <tr key={chore.id}>
                        <td className="py-3 pr-4 font-medium text-slate-900">{chore.title}</td>
                        {metrics.childMetrics.map(({ child, countByChore }) => (
                          <td
                            key={child.id}
                            className="py-3 px-4 text-right font-semibold text-slate-700 tabular-nums"
                          >
                            {countByChore.get(chore.title) ?? 0}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* 2. Manage Chores & Turns */}
      {subTab === 'chores' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            ref={choreFormRef}
            onSubmit={handleSaveChore}
            className="lg:col-span-5 scroll-mt-24 rounded-3xl bg-white border border-slate-200 p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-slate-900">
              {editingChoreId ? 'Edit Rotating Chore' : 'Add Rotating Chore'}
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Chore Name
              </label>
              <input
                type="text"
                required
                value={choreTitle}
                onChange={(e) => setChoreTitle(e.target.value)}
                placeholder="e.g. Empty the Dishwasher"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Short Instructions
              </label>
              <input
                type="text"
                value={choreDesc}
                onChange={(e) => setChoreDesc(e.target.value)}
                placeholder="e.g. Put clean dishes away and load sink"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Icon</label>
                <select
                  value={choreIcon}
                  onChange={(e) => setChoreIcon(e.target.value as ChoreIconKey)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
                >
                  {CHORE_ICON_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Card Color
                </label>
                <select
                  value={choreColor}
                  onChange={(e) => setChoreColor(e.target.value as ChoreTask['color'])}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
                >
                  {CHORE_COLOR_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Rotation Order
              </label>
              <div className="space-y-1.5">
                {choreParticipants.map((cid, idx) => {
                  const child = children.find((c) => c.id === cid);
                  if (!child) return null;
                  return (
                    <div
                      key={cid}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-slate-400">{idx + 1}.</span>
                        <span className="font-semibold text-slate-900">{child.name}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveParticipant(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                          aria-label="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveParticipant(idx, 1)}
                          disabled={idx === choreParticipants.length - 1}
                          className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                          aria-label="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => requestRemoveParticipantFromChore(cid, child.name)}
                          className="px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}

                {children
                  .filter((c) => !choreParticipants.includes(c.id))
                  .map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setChoreParticipants((prev) => [...prev, c.id])}
                      className="w-full flex items-center justify-between rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <span>+ Include {c.name} in rotation</span>
                    </button>
                  ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 px-4 text-sm font-semibold text-white hover:bg-blue-700 min-h-[44px]"
              >
                <Plus className="w-4 h-4" />
                {editingChoreId ? 'Save Changes' : 'Add Chore'}
              </button>
              {editingChoreId && (
                <button
                  type="button"
                  onClick={resetChoreForm}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 min-h-[44px]"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {data.chores.map((chore) => {
              const participants = chore.participantIds
                .map((id) => children.find((c) => c.id === id))
                .filter((c): c is FamilyMember => Boolean(c));
              const colorTheme = getChoreColorTheme(chore.color);
              return (
                <div
                  key={chore.id}
                  className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl ${colorTheme.bgSoft} border ${colorTheme.border} ${colorTheme.text} flex items-center justify-center`}
                      >
                        <ChoreIcon icon={chore.icon} className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900">{chore.title}</h3>
                        <p className="text-xs text-slate-500">
                          {participants.map((p) => p.name).join(' → ')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEditChore(chore)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold min-h-[36px] transition-colors ${
                          editingChoreId === chore.id
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => requestDeleteChore(chore)}
                        aria-label={`Delete ${chore.title}`}
                        className="rounded-lg p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 min-h-[36px] min-w-[36px] flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {participants.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                      <span className="text-xs font-medium text-slate-500">Set current turn:</span>
                      {participants.map((p, idx) => {
                        const isTurn =
                          chore.currentTurnIndex % participants.length === idx;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSetChoreTurn(chore.id, idx)}
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                              isTurn
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {p.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Family Members, Passwords, Photos & Backup */}
      {subTab === 'family' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              ref={memberFormRef}
              onSubmit={handleSaveMember}
              className={`lg:col-span-5 scroll-mt-24 rounded-3xl bg-white border p-6 space-y-4 transition-colors ${
                editingMemberId ? 'border-blue-400 ring-2 ring-blue-500/10' : 'border-slate-200'
              }`}
            >
              <h2 className="text-lg font-bold text-slate-900">
                {editingMemberId ? `Editing: ${memberName}` : 'Add Family Member'}
              </h2>

              <div className="flex items-center gap-4">
                <MemberAvatar
                  name={memberName || 'New'}
                  photoUrl={memberPhoto}
                  accentColor={memberAccent}
                  sizeClass="w-16 h-16"
                  textSizeClass="text-lg"
                  ring
                />
                <div className="space-y-1.5">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 min-h-[40px]"
                  >
                    <Camera className="w-4 h-4" />
                    Upload Photo
                  </button>
                  <p className="text-xs text-slate-500">
                    Auto-cropped &amp; saved offline on this device.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Name</label>
                  <input
                    type="text"
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="e.g. James"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Role</label>
                  <select
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value as MemberRole)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
                  >
                    <option value="child">Child</option>
                    <option value="parent">Parent (Admin)</option>
                  </select>
                </div>
              </div>

              {memberRole === 'child' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Date of Birth (Optional)
                  </label>
                  <input
                    type="date"
                    value={memberDob}
                    onChange={(e) => setMemberDob(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {editingMemberId
                    ? 'New Private Password (leave blank to keep current)'
                    : 'Private Password'}
                </label>
                <div className="relative">
                  <input
                    type={showMemberPassword ? 'text' : 'password'}
                    value={memberPassword}
                    onChange={(e) => setMemberPassword(e.target.value)}
                    placeholder={editingMemberId ? 'Unchanged' : 'Enter private password'}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowMemberPassword((v) => !v)}
                    aria-label={showMemberPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
                  >
                    {showMemberPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Signature Color
                </label>
                <div className="flex gap-2">
                  {ACCENT_CHOICES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setMemberAccent(hex)}
                      aria-label={`Color ${hex}`}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${
                        memberAccent === hex ? 'border-slate-900 scale-110' : 'border-white shadow-sm'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              {memberError && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{memberError}</span>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 px-4 text-sm font-semibold text-white hover:bg-blue-700 min-h-[44px]"
                >
                  <Plus className="w-4 h-4" />
                  {editingMemberId ? 'Save Member' : 'Add Member'}
                </button>
                {editingMemberId && (
                  <button
                    type="button"
                    onClick={resetMemberForm}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 min-h-[44px]"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-3xl bg-white border border-slate-200 p-6">
                <h3 className="text-base font-bold text-slate-900 mb-2">
                  Parents ({parents.length})
                </h3>
                <div className="divide-y divide-slate-100">
                  {parents.map((p) => renderMemberRow(p, true))}
                </div>
              </div>

              <div className="rounded-3xl bg-white border border-slate-200 p-6">
                <h3 className="text-base font-bold text-slate-900 mb-2">
                  Children ({children.length})
                </h3>
                <div className="divide-y divide-slate-100">
                  {children.map((c) => renderMemberRow(c, false))}
                </div>
              </div>
            </div>
          </div>

          {/* Save & JSON Backup */}
          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Save &amp; Local Backup
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Last saved locally:{' '}
                  <span className="tabular-nums">{formatExactDateTime(data.lastSavedAt)}</span>
                </p>
              </div>
              <PWAInstallButton variant="panel" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => exportBackupJson(data)}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 min-h-[44px]"
              >
                <Download className="w-4 h-4" />
                Download Backup (.json)
              </button>

              <input
                ref={backupFileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleRestoreFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => backupFileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 min-h-[44px]"
              >
                <Upload className="w-4 h-4" />
                Restore Backup (.json)
              </button>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex-1 max-w-sm">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Family Board Name
                </label>
                <input
                  type="text"
                  value={data.familyName}
                  onChange={(e) =>
                    onUpdateData((prev) => ({
                      ...prev,
                      familyName: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>

              <button
                type="button"
                onClick={requestResetDemo}
                className="inline-flex items-center gap-2 text-xs font-semibold text-red-700 hover:text-red-900 py-2.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to Starter Data
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingConfirm && (
        <ConfirmDialog
          title={pendingConfirm.title}
          message={pendingConfirm.message}
          confirmLabel={pendingConfirm.confirmLabel}
          onConfirm={pendingConfirm.onConfirm}
          onCancel={() => setPendingConfirm(null)}
        />
      )}
    </div>
  );
};
