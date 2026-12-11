import React, { useState } from 'react';
import { X, ShieldCheck, UserCheck, Eye, EyeOff, SkipForward, AlertCircle, Lock } from 'lucide-react';
import { ChoreTask, FamilyMember } from '../types';
import { verifyPassword } from '../utils/crypto';
import { ChoreIcon, MemberAvatar, getChoreColorTheme } from './ChoreIcon';

interface ChoreActionModalProps {
  chore: ChoreTask;
  members: FamilyMember[];
  initialMode?: 'child' | 'parent';
  unlockedParent: FamilyMember | null;
  onClose: () => void;
  onChildClaim: (choreId: string, childId: string, note: string) => void;
  onParentVerify: (
    choreId: string,
    childId: string,
    parentId: string,
    note: string
  ) => void;
  onParentRejectClaim: (choreId: string) => void;
  onParentSkipTurn: (choreId: string, parentId: string) => void;
}

export const ChoreActionModal: React.FC<ChoreActionModalProps> = ({
  chore,
  members,
  initialMode,
  unlockedParent,
  onClose,
  onChildClaim,
  onParentVerify,
  onParentRejectClaim,
  onParentSkipTurn,
}) => {
  const parents = members.filter((m) => m.role === 'parent');
  const children = members.filter((m) => m.role === 'child');

  const participants = chore.participantIds
    .map((id) => children.find((c) => c.id === id))
    .filter((c): c is FamilyMember => Boolean(c));

  const currentChild =
    participants[chore.currentTurnIndex % Math.max(1, participants.length)] ??
    participants[0] ??
    children[0];

  const defaultMode: 'child' | 'parent' =
    initialMode ??
    (chore.pendingClaim
      ? 'parent'
      : unlockedParent
        ? 'parent'
        : 'child');

  const [mode, setMode] = useState<'child' | 'parent'>(defaultMode);
  const [selectedChildId, setSelectedChildId] = useState<string>(
    chore.pendingClaim?.childId ?? currentChild?.id ?? ''
  );
  const [selectedParentId, setSelectedParentId] = useState<string>(
    unlockedParent?.id ?? parents[0]?.id ?? ''
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [note, setNote] = useState(chore.pendingClaim?.note ?? '');
  const [showNoteField, setShowNoteField] = useState(Boolean(chore.pendingClaim?.note));
  const [error, setError] = useState<string | null>(null);
  const [confirmClearClaim, setConfirmClearClaim] = useState(false);

  const selectedChild = children.find((c) => c.id === selectedChildId) ?? currentChild;
  const selectedParent = parents.find((p) => p.id === selectedParentId) ?? parents[0];
  const colorTheme = getChoreColorTheme(chore.color);

  const handleModeSwitch = (next: 'child' | 'parent') => {
    setMode(next);
    setPassword('');
    setError(null);
    setConfirmClearClaim(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'child') {
      if (!selectedChild) {
        setError('Please select who completed the chore.');
        return;
      }
      onChildClaim(chore.id, selectedChild.id, note.trim());
      return;
    }

    if (!selectedParent) {
      setError('No parent profile found. Add a parent in Parent Admin.');
      return;
    }
    if (!selectedChild) {
      setError('Please select which child completed this chore.');
      return;
    }
    if (!verifyPassword(password, selectedParent.passwordHash)) {
      setError(`Incorrect parent password for ${selectedParent.name}.`);
      return;
    }
    onParentVerify(chore.id, selectedChild.id, selectedParent.id, note.trim());
  };

  const handleSkipTurn = () => {
    setError(null);
    if (!selectedParent) return;
    if (!verifyPassword(password, selectedParent.passwordHash)) {
      setError(`Enter ${selectedParent.name}'s parent password above to skip this turn.`);
      return;
    }
    onParentSkipTurn(chore.id, selectedParent.id);
  };

  const handleRejectClaim = () => {
    setError(null);
    if (!selectedParent) return;
    if (!verifyPassword(password, selectedParent.passwordHash)) {
      setConfirmClearClaim(false);
      setError(`Enter ${selectedParent.name}'s parent password above to clear this claim.`);
      return;
    }
    if (!confirmClearClaim) {
      setConfirmClearClaim(true);
      return;
    }
    setConfirmClearClaim(false);
    onParentRejectClaim(chore.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chore-modal-title"
    >
      <div className="flex min-h-full items-start justify-center p-3 pt-4 sm:p-6 sm:pt-8">
        <div className="w-full sm:max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 px-5 sm:px-6 pt-4 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-2xl ${colorTheme.bgSoft} border ${colorTheme.border} ${colorTheme.text} flex items-center justify-center shrink-0`}
              >
                <ChoreIcon icon={chore.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 id="chore-modal-title" className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {chore.title}
                </h2>
                <p className="text-xs text-slate-500">
                  {currentChild ? `Current turn: ${currentChild.name}` : 'Rotation ready'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mode Switcher */}
          <div className="px-5 sm:px-6 pt-3">
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => handleModeSwitch('child')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-colors min-h-[40px] whitespace-nowrap ${
                  mode === 'child'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-4 h-4 shrink-0" />
                Mark Done (Child)
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('parent')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-colors min-h-[40px] whitespace-nowrap ${
                  mode === 'parent'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Parent Sign-Off
              </button>
            </div>
          </div>

          {/* Form: Top-anchored and compact so Password + Verify button sit above iPad keyboard */}
          <form onSubmit={handleSubmit} className="px-5 sm:px-6 py-4 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {mode === 'child' ? 'Who finished this chore?' : 'Completed by'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(participants.length > 0 ? participants : children).map((child) => {
                  const isSelected = child.id === selectedChildId;
                  const isTheirTurn = currentChild?.id === child.id;
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => {
                        setSelectedChildId(child.id);
                        setError(null);
                      }}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all min-h-[44px] ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <MemberAvatar member={child} sizeClass="w-8 h-8" textSizeClass="text-xs" ring={isSelected} />
                      <div className="min-w-0">
                        <span className="block text-sm font-semibold text-slate-900 truncate">
                          {child.name}
                        </span>
                        <span className="block text-[11px] text-slate-500 leading-tight">
                          {isTheirTurn ? 'Up now' : 'Queue'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {mode === 'parent' && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700 mr-1">
                    Parent:
                  </span>
                  {parents.map((parent) => {
                    const isSelected = parent.id === selectedParentId;
                    return (
                      <button
                        key={parent.id}
                        type="button"
                        onClick={() => {
                          setSelectedParentId(parent.id);
                          setError(null);
                          setConfirmClearClaim(false);
                        }}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all min-h-[40px] ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/70 text-blue-950 ring-2 ring-blue-600/20'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <MemberAvatar member={parent} sizeClass="w-6 h-6" textSizeClass="text-[10px]" />
                        <span className="text-sm font-semibold">{parent.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-3">
                  <label
                    htmlFor="chore-verify-password"
                    className="flex items-center justify-between text-xs font-bold text-emerald-950 mb-1.5"
                  >
                    <span>Enter {selectedParent?.name ?? 'Parent'}&apos;s Password</span>
                    <span className="text-[11px] font-semibold text-emerald-700">Required</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="chore-verify-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      enterKeyHint="done"
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError(null);
                        setConfirmClearClaim(false);
                      }}
                      placeholder={`Type ${selectedParent?.name ?? 'parent'}'s password here`}
                      autoComplete="off"
                      className={`w-full rounded-xl border-2 bg-white pl-10 pr-12 py-3 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none ${
                        password.trim()
                          ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                          : 'border-emerald-500 animate-password-pulse focus:border-emerald-600'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Primary CTA positioned immediately below Password so it stays above iPad keyboard */}
            <button
              type="submit"
              className={`w-full rounded-xl py-3.5 px-4 text-base font-semibold text-white transition-all active:scale-[0.99] min-h-[48px] ${
                mode === 'parent'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {mode === 'parent'
                ? 'Verify & Advance Turn'
                : `Submit as ${selectedChild?.name ?? 'Child'} for Sign-Off`}
            </button>

            <div className="pt-0.5">
              {showNoteField ? (
                <div>
                  <label htmlFor="chore-note" className="block text-xs font-medium text-slate-500 mb-1">
                    Note (Optional)
                  </label>
                  <input
                    id="chore-note"
                    type="text"
                    value={note}
                    enterKeyHint="done"
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={80}
                    placeholder="e.g. Swapped with Zoe for tonight"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-base text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowNoteField(true)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-700 py-1 underline-offset-2 hover:underline"
                >
                  + Add optional note
                </button>
              )}
              <p className="mt-1 text-xs text-slate-400">
                {mode === 'child'
                  ? 'No password needed — alerts a parent to verify and advance the turn.'
                  : `Records digital signature at ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.`}
              </p>
            </div>

            {mode === 'parent' && (
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleSkipTurn}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 py-2 px-2.5 rounded-lg hover:bg-slate-100 transition-colors min-h-[40px]"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Skip to Next Child
                </button>
                {chore.pendingClaim && (
                  <button
                    type="button"
                    onClick={handleRejectClaim}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold py-2 px-2.5 rounded-lg transition-colors min-h-[40px] ${
                      confirmClearClaim
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'text-red-700 hover:text-red-900 hover:bg-red-50'
                    }`}
                  >
                    {confirmClearClaim
                      ? 'Are you sure? Click to Clear Claim'
                      : 'Not Done Yet — Clear Claim'}
                  </button>
                )}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
