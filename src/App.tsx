/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  History,
  Lock,
  LogOut,
  Shield,
  ShieldCheck,
  User,
} from 'lucide-react';
import { AppData, AppTab, ChoreLogEntry, ChoreTask, FamilyMember } from './types';
import { createInitialAppData } from './data/seedData';
import { loadAppData, saveAppData } from './utils/storage';
import { TurnsBoard } from './components/TurnsBoard';
import { HistoryView } from './components/HistoryView';
import { ParentAdminView } from './components/ParentAdminView';
import { ChoreActionModal } from './components/ChoreActionModal';
import { CelebrationOverlay, CelebrationPayload } from './components/CelebrationOverlay';
import { ProfileSwitchModal } from './components/ProfileSwitchModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { MemberAvatar } from './components/ChoreIcon';

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<AppTab>('turns');
  const [activeUser, setActiveUser] = useState<FamilyMember | null>(null);
  const [unlockedParent, setUnlockedParent] = useState<FamilyMember | null>(null);

  const [modalChoreState, setModalChoreState] = useState<{
    chore: ChoreTask;
    initialMode?: 'child' | 'parent';
  } | null>(null);
  const [celebration, setCelebration] = useState<CelebrationPayload | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const updateAndPersist = (updater: (prev: AppData) => AppData) => {
    setData((prev) => {
      const next = updater(prev);
      return saveAppData(next);
    });
  };

  const handleChildClaim = (choreId: string, childId: string, note: string) => {
    const nowIso = new Date().toISOString();
    updateAndPersist((prev) => ({
      ...prev,
      chores: prev.chores.map((c) =>
        c.id === choreId
          ? {
              ...c,
              pendingClaim: {
                childId,
                claimedAt: nowIso,
                note: note || undefined,
              },
            }
          : c
      ),
    }));
    setModalChoreState(null);
  };

  const handleParentVerify = (
    choreId: string,
    childId: string,
    parentId: string,
    note: string
  ) => {
    const nowIso = new Date().toISOString();
    const chore = data.chores.find((c) => c.id === choreId);
    const completedBy = data.members.find((m) => m.id === childId);
    const verifiedBy = data.members.find((m) => m.id === parentId);
    if (!chore || !completedBy || !verifiedBy) return;

    const children = data.members.filter((m) => m.role === 'child');
    const participants = chore.participantIds
      .map((id) => children.find((c) => c.id === id))
      .filter((c): c is FamilyMember => Boolean(c));

    let nextIndex = chore.currentTurnIndex;
    if (participants.length > 0) {
      const idxOfCompleted = participants.findIndex((p) => p.id === childId);
      if (idxOfCompleted >= 0) {
        nextIndex = (idxOfCompleted + 1) % participants.length;
      } else {
        nextIndex = (chore.currentTurnIndex + 1) % participants.length;
      }
    }
    const nextChild = participants[nextIndex] ?? null;

    const newLog: ChoreLogEntry = {
      id: `log-${Date.now()}`,
      choreId: chore.id,
      choreTitle: chore.title,
      childId: completedBy.id,
      childName: completedBy.name,
      verifiedById: verifiedBy.id,
      verifiedByName: verifiedBy.name,
      completedAt: nowIso,
      note: note || undefined,
    };

    updateAndPersist((prev) => ({
      ...prev,
      chores: prev.chores.map((c) =>
        c.id === choreId
          ? {
              ...c,
              currentTurnIndex: nextIndex,
              pendingClaim: null,
              lastCompletedAt: nowIso,
              lastCompletedById: completedBy.id,
              lastVerifiedById: verifiedBy.id,
            }
          : c
      ),
      logs: [newLog, ...prev.logs],
    }));

    setModalChoreState(null);
    setCelebration({
      choreTitle: chore.title,
      completedBy,
      verifiedBy,
      nextChild,
      timestamp: nowIso,
    });
  };

  const handleParentRejectClaim = (choreId: string) => {
    updateAndPersist((prev) => ({
      ...prev,
      chores: prev.chores.map((c) =>
        c.id === choreId ? { ...c, pendingClaim: null } : c
      ),
    }));
    setModalChoreState(null);
  };

  const handleParentSkipTurn = (choreId: string) => {
    updateAndPersist((prev) => ({
      ...prev,
      chores: prev.chores.map((c) => {
        if (c.id !== choreId || c.participantIds.length === 0) return c;
        return {
          ...c,
          currentTurnIndex: (c.currentTurnIndex + 1) % c.participantIds.length,
          pendingClaim: null,
        };
      }),
    }));
    setModalChoreState(null);
  };

  const handleLogoutAdmin = () => {
    setUnlockedParent(null);
    if (activeUser?.role === 'parent') {
      setActiveUser(null);
    }
  };

  const pendingCount = data.chores.filter((c) => Boolean(c.pendingClaim)).length;
  const currentActiveUser = activeUser
    ? data.members.find((m) => m.id === activeUser.id) ?? null
    : null;
  const currentUnlockedParent = unlockedParent
    ? data.members.find((m) => m.id === unlockedParent.id) ?? null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-100/80 text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('turns')}
            className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            TurnBoard
          </button>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveTab('turns')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'turns'
                  ? 'border-blue-600 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Whose Turn{pendingCount > 0 ? ` (${pendingCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'history'
                  ? 'border-blue-600 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              History
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('parent')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'parent'
                  ? 'border-blue-600 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Parent Admin
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {currentActiveUser ? (
                <>
                  <MemberAvatar
                    member={currentActiveUser}
                    sizeClass="w-6 h-6"
                    textSizeClass="text-[10px]"
                  />
                  <span>{currentActiveUser.name}</span>
                </>
              ) : (
                <>
                  <User className="w-4 h-4 text-slate-500" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Strip: Local Save Status + Quick Admin Mode Login/Logout + PWA Install */}
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>
            <strong className="font-semibold text-slate-800">{data.familyName}</strong>
            {' · '}Saved locally on this device
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentUnlockedParent ? (
            <button
              type="button"
              onClick={handleLogoutAdmin}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
              <span>Admin: {currentUnlockedParent.name}</span>
              <span className="text-emerald-400" aria-hidden="true">·</span>
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Log Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('parent')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Admin Login</span>
            </button>
          )}
          <PWAInstallButton variant="compact" />
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12">
        {activeTab === 'turns' && (
          <TurnsBoard
            data={data}
            onOpenChoreModal={(chore, initialMode) =>
              setModalChoreState({ chore, initialMode })
            }
            onOpenParentAdmin={() => setActiveTab('parent')}
          />
        )}

        {activeTab === 'history' && <HistoryView data={data} />}

        {activeTab === 'parent' && (
          <ParentAdminView
            data={data}
            isUnlocked={Boolean(currentUnlockedParent)}
            unlockedParent={currentUnlockedParent}
            onUnlock={(parent) => {
              setUnlockedParent(parent);
              setActiveUser(parent);
            }}
            onLock={handleLogoutAdmin}
            onUpdateData={updateAndPersist}
            onForceSave={() => updateAndPersist((prev) => prev)}
            onResetDemo={() => {
              const fresh = createInitialAppData();
              updateAndPersist(() => fresh);
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 pb-safe bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-3 items-center"
      >
        {(
          [
            { id: 'turns', label: 'Turns', icon: ClipboardList },
            { id: 'history', label: 'History', icon: History },
            { id: 'parent', label: 'Parent', icon: Shield },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center h-full transition-colors ${
                active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-semibold mt-0.5 tracking-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Overlays */}
      {modalChoreState && (
        <ChoreActionModal
          chore={modalChoreState.chore}
          members={data.members}
          initialMode={modalChoreState.initialMode}
          activeUser={currentActiveUser}
          onClose={() => setModalChoreState(null)}
          onChildClaim={handleChildClaim}
          onParentVerify={handleParentVerify}
          onParentRejectClaim={handleParentRejectClaim}
          onParentSkipTurn={handleParentSkipTurn}
        />
      )}

      {celebration && (
        <CelebrationOverlay
          payload={celebration}
          onClose={() => setCelebration(null)}
        />
      )}

      {showProfileModal && (
        <ProfileSwitchModal
          members={data.members}
          activeUser={currentActiveUser}
          isAdminUnlocked={Boolean(currentUnlockedParent)}
          onSelectUser={(member) => {
            setActiveUser(member);
            if (member.role === 'parent') {
              setUnlockedParent(member);
            } else {
              setUnlockedParent(null);
            }
            setShowProfileModal(false);
          }}
          onSignOut={() => {
            setActiveUser(null);
            setUnlockedParent(null);
            setShowProfileModal(false);
          }}
          onClose={() => setShowProfileModal(false)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
