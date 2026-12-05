import React from 'react';
import { CheckCircle2, Clock, ArrowRight, ShieldAlert } from 'lucide-react';
import { AppData, ChoreTask, FamilyMember } from '../types';
import { formatExactDateTime } from '../utils/storage';
import { ChoreIcon, MemberAvatar, getChoreColorTheme } from './ChoreIcon';

interface TurnsBoardProps {
  data: AppData;
  onOpenChoreModal: (chore: ChoreTask, initialMode?: 'child' | 'parent') => void;
  onOpenParentAdmin: () => void;
}

export const TurnsBoard: React.FC<TurnsBoardProps> = ({
  data,
  onOpenChoreModal,
  onOpenParentAdmin,
}) => {
  const children = data.members.filter((m) => m.role === 'child');
  const pendingChores = data.chores.filter((c) => Boolean(c.pendingClaim));

  return (
    <div className="space-y-6">
      {/* Pending Parent Sign-Offs Banner */}
      {pendingChores.length > 0 && (
        <section
          aria-label="Waiting for Parent Sign-Off"
          className="rounded-2xl bg-amber-50 border border-amber-200 p-4 sm:p-5"
        >
          <div className="flex items-center gap-2 text-amber-950 font-bold text-sm">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Waiting for Parent Sign-Off ({pendingChores.length})</span>
          </div>
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingChores.map((chore) => {
              const claim = chore.pendingClaim!;
              const claimant = data.members.find((m) => m.id === claim.childId);
              return (
                <div
                  key={chore.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white border border-amber-200 px-4 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <MemberAvatar member={claimant} sizeClass="w-10 h-10" ring />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {claimant?.name ?? 'Child'} finished {chore.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        Marked {formatExactDateTime(claim.claimedAt)}
                        {claim.note ? ` · "${claim.note}"` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenChoreModal(chore, 'parent')}
                    className="animate-signoff-pulse rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
                  >
                    Sign Off
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Rotating Chores Board */}
      <section aria-label="Rotating Household Chores">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Whose Turn Is It?
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Turns advance to the next person only after a parent digitally signs off.
            </p>
          </div>
        </div>

        {data.chores.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center">
            <p className="text-base font-semibold text-slate-900">No rotating chores yet</p>
            <p className="mt-1 text-sm text-slate-600">
              Add chores like &ldquo;Empty the Dishwasher&rdquo; in Parent Admin to start tracking turns.
            </p>
            <button
              type="button"
              onClick={onOpenParentAdmin}
              className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors min-h-[44px]"
            >
              Open Parent Admin
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {data.chores.map((chore) => {
              const participants = chore.participantIds
                .map((id) => children.find((c) => c.id === id))
                .filter((c): c is FamilyMember => Boolean(c));

              const safeIndex =
                participants.length > 0 ? chore.currentTurnIndex % participants.length : 0;
              const currentChild = participants[safeIndex] ?? null;

              const upcomingOrder: FamilyMember[] = [];
              if (participants.length > 1) {
                for (let offset = 1; offset < participants.length; offset++) {
                  upcomingOrder.push(participants[(safeIndex + offset) % participants.length]);
                }
              }

              const lastChild = data.members.find((m) => m.id === chore.lastCompletedById);
              const lastParent = data.members.find((m) => m.id === chore.lastVerifiedById);
              const hasPending = Boolean(chore.pendingClaim);
              const pendingChild = hasPending
                ? data.members.find((m) => m.id === chore.pendingClaim?.childId)
                : null;
              const colorTheme = getChoreColorTheme(chore.color);

              return (
                <article
                  key={chore.id}
                  className="rounded-3xl bg-white border border-slate-200 overflow-hidden flex flex-col justify-between"
                >
                  <div className={`h-2 w-full ${colorTheme.bar}`} />

                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                    <div>
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-12 h-12 rounded-2xl ${colorTheme.bgSoft} border ${colorTheme.border} ${colorTheme.text} flex items-center justify-center shrink-0`}
                        >
                          <ChoreIcon icon={chore.icon} className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-xl font-bold text-slate-900 leading-snug">
                            {chore.title}
                          </h2>
                          <p className="text-sm text-slate-600 mt-0.5 line-clamp-2">
                            {chore.description}
                          </p>
                        </div>
                      </div>

                      {currentChild ? (
                        <div
                          className="mt-5 rounded-2xl p-4 flex items-center justify-between gap-4 border"
                          style={{
                            backgroundColor: `${currentChild.accentColor}12`,
                            borderColor: `${currentChild.accentColor}38`,
                          }}
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <MemberAvatar
                              member={currentChild}
                              sizeClass="w-16 h-16"
                              textSizeClass="text-xl"
                              ring
                            />
                            <div className="min-w-0">
                              <p
                                className="text-xs font-bold"
                                style={{ color: currentChild.accentColor }}
                              >
                                Current Turn
                              </p>
                              <p className="text-2xl font-bold text-slate-900 truncate">
                                {currentChild.name}&apos;s Turn
                              </p>
                              {upcomingOrder.length > 0 && (
                                <p className="mt-0.5 text-xs text-slate-600 truncate">
                                  Next: {upcomingOrder.map((m) => m.name).join(' → ')}
                                </p>
                              )}
                            </div>
                          </div>

                          {upcomingOrder.length > 0 && (
                            <div
                              className="hidden sm:flex items-center -space-x-2 shrink-0"
                              aria-hidden="true"
                            >
                              {upcomingOrder.slice(0, 3).map((m) => (
                                <div key={m.id} className="ring-2 ring-white rounded-full">
                                  <MemberAvatar
                                    member={m}
                                    sizeClass="w-9 h-9"
                                    textSizeClass="text-xs"
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="mt-5 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-600">
                          Assign children to this chore in Parent Admin to start rotating turns.
                        </div>
                      )}

                      <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {chore.lastCompletedAt && lastChild ? (
                          <span className="truncate">
                            Last done by{' '}
                            <strong className="font-semibold text-slate-700">
                              {lastChild.name}
                            </strong>
                            {' · '}
                            <span className="tabular-nums">
                              {formatExactDateTime(chore.lastCompletedAt)}
                            </span>
                            {lastParent ? ` · Signed off by ${lastParent.name}` : ''}
                          </span>
                        ) : (
                          <span>No verified completions yet</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                      {hasPending ? (
                        <button
                          type="button"
                          onClick={() => onOpenChoreModal(chore, 'parent')}
                          className="animate-signoff-pulse w-full rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-800 active:scale-[0.99] transition-all flex items-center justify-center gap-2 min-h-[48px]"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            Parent Sign-Off ({pendingChild?.name ?? 'Pending'})
                          </span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenChoreModal(chore, 'child')}
                            disabled={!currentChild}
                            className="flex-1 rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-200/80 active:scale-[0.99] transition-all flex items-center justify-center gap-2 min-h-[48px] disabled:opacity-50"
                          >
                            <span>Mark Done</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenChoreModal(chore, 'parent')}
                            disabled={!currentChild}
                            className={`flex-1 rounded-xl px-4 py-3 text-sm font-semibold active:scale-[0.99] transition-all flex items-center justify-center gap-2 min-h-[48px] disabled:opacity-50 ${colorTheme.button}`}
                          >
                            <span>Parent Sign-Off</span>
                            <ArrowRight className="w-4 h-4 shrink-0" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
