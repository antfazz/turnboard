import React, { useState } from 'react';
import { X, Eye, EyeOff, AlertCircle, LogOut, ShieldCheck } from 'lucide-react';
import { FamilyMember } from '../types';
import { verifyPassword } from '../utils/crypto';
import { MemberAvatar } from './ChoreIcon';

interface ProfileSwitchModalProps {
  members: FamilyMember[];
  activeUser: FamilyMember | null;
  isAdminUnlocked: boolean;
  onSelectUser: (member: FamilyMember) => void;
  onSignOut: () => void;
  onClose: () => void;
}

export const ProfileSwitchModal: React.FC<ProfileSwitchModalProps> = ({
  members,
  activeUser,
  isAdminUnlocked,
  onSelectUser,
  onSignOut,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(activeUser?.id ?? members[0]?.id ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedMember = members.find((m) => m.id === selectedId) ?? members[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;
    if (!verifyPassword(password, selectedMember.passwordHash)) {
      setError(`Incorrect password for ${selectedMember.name}.`);
      return;
    }
    onSelectUser(selectedMember);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-switch-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between">
          <h2 id="profile-switch-title" className="text-xl font-bold text-slate-900">
            Family Sign-In
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-1 text-sm text-slate-600">
          Pick your profile and enter your private password. Signing in as a parent unlocks Admin mode.
        </p>

        {(activeUser || isAdminUnlocked) && (
          <div className="mt-4 rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {isAdminUnlocked && (
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span className="text-xs font-semibold text-slate-800 truncate">
                {activeUser
                  ? `Signed in as ${activeUser.name}${activeUser.role === 'parent' ? ' (Admin)' : ''}`
                  : 'Admin mode active'}
              </span>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 min-h-[36px]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {members.map((member) => {
              const selected = member.id === selectedMember?.id;
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(member.id);
                    setPassword('');
                    setError(null);
                  }}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 transition-all min-h-[44px] ${
                    selected
                      ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <MemberAvatar member={member} sizeClass="w-11 h-11" ring={selected} />
                  <span className="text-xs font-bold text-slate-900 truncate max-w-full">
                    {member.name}
                  </span>
                  <span className="text-[11px] text-slate-500 capitalize">
                    {member.role}
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <label
              htmlFor="profile-password"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              {selectedMember?.name ?? 'User'}&apos;s Private Password
            </label>
            <div className="relative">
              <input
                id="profile-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Enter private password"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-blue-600 py-3.5 text-sm font-semibold text-white hover:bg-blue-700 min-h-[48px]"
          >
            Sign In as {selectedMember?.name}
          </button>
        </form>
      </div>
    </div>
  );
};
