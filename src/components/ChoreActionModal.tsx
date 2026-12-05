import React, { useEffect, useState } from 'react';
import { X, ShieldCheck, UserCheck, Eye, EyeOff, SkipForward, AlertCircle } from 'lucide-react';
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

interface ViewportBox {
  top: number;
  height: number;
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
  const [error, setError] = useState<string | null>(null);
  const [confirmClearClaim, setConfirmClearClaim] = useState(false);

  // Track visualViewport so iPad/mobile soft keyboards never obscure the action footer
  const [viewportBox, setViewportBox] = useState<ViewportBox | null>(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return null;
    return {
      top: window.visualViewport.offsetTop,
      height: window.visualViewport.height,
    };
  });

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const syncViewport = () => {
      setViewportBox({
        top: vv.offsetTop,
        height: vv.height,
      });
    };

    syncViewport();
    vv.addEventListener('resize', syncViewport);
    vv.addEventListener('scroll', syncViewport);
    return () => {
      vv.removeEventListener('resize', syncViewport);
      vv.removeEventListener('scroll', syncViewport);
    };
  }, []);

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

  const handleFieldFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    const target = e.currentTarget;
    window.setTimeout(() => {
      target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 150);
  };

  const overlayStyle: React.CSSProperties | undefined = viewportBox
    ? {
        top: `${viewportBox.top}px`,
        height: `${viewportBox.height}px`,
      }
    : undefined;

  return (
    <div
      style={overlayStyle}
      className="fixed left-0 right-0 top-0 bottom-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chore-modal-title"
    >
      <div className="w-full sm:max-w-lg max-h-full rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-2.5 sm:hidden shrink-0" />

        {/* Pinned Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 pt-4 pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl ${colorTheme.bgSoft} border ${colorTheme.border} ${colorTheme.text} flex items-center justify-center shrink-0`}
            >
              <ChoreIcon icon={chore.icon} className="w-5 h-5 sm:w-6 sm:h-6" />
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
        <div className="px-5 sm:px-6 pt-3 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => handleModeSwitch('child')}
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-colors min-h-[42px] whitespace-nowrap ${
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
              className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-colors min-h-[42px] whitespace-nowrap ${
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

        {/* Form with Scrollable Middle & Sticky Bottom Action Footer */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                {mode === 'child' ? 'Who finished this chore?' : 'Which child completed this?'}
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
                      className={`flex flex-col items-center gap-1 p-2 rounded-2xl border text-center transition-all min-h-[44px] ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <MemberAvatar member={child} sizeClass="w-10 h-10" ring={isSelected} />
                      <span className="text-sm font-semibold text-slate-900 truncate max-w-full">
                        {child.name}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {isTheirTurn ? 'Up now' : 'In queue'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {mode === 'parent' && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-2">
                    Signing off as Parent
                  </label>
                  <div className="flex flex-wrap gap-2">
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
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all min-h-[42px] ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/70 text-blue-950 ring-2 ring-blue-600/20'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <MemberAvatar member={parent} sizeClass="w-7 h-7" textSizeClass="text-xs" />
                          <span className="text-sm font-semibold">{parent.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="chore-verify-password"
                    className="block text-sm font-semibold text-slate-800 mb-1.5"
                  >
                    {selectedParent?.name ?? 'Parent'}&apos;s Password
                  </label>
                  <div className="relative">
                    <input
                      id="chore-verify-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onFocus={handleFieldFocus}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError(null);
                        setConfirmClearClaim(false);
                      }}
                      placeholder="Enter parent password to sign off"
                      autoComplete="off"
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 pr-12 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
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
                  <p className="mt-1 text-xs text-slate-500">
                    Records digital signature at {new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.
                  </p>
                </div>
              </>
            )}

            <div>
              <label htmlFor="chore-note" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Note (Optional)
              </label>
              <input
                id="chore-note"
                type="text"
                value={note}
                onFocus={handleFieldFocus}
                onChange={(e) => setNote(e.target.value)}
                maxLength={80}
                placeholder="e.g. Swapped with Zoe for tonight"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {mode === 'child' && (
                <p className="mt-1.5 text-xs text-slate-500">
                  No password needed — alerts a parent to verify and advance the turn.
                </p>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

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
          </div>

          {/* Sticky Bottom Action Bar — always visible above iPad/mobile keyboard */}
          <div className="shrink-0 px-5 sm:px-6 py-3.5 pb-safe border-t border-slate-100 bg-white">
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
          </div>
        </form>
      </div>
    </div>
  );
};
