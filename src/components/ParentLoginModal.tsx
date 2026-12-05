import React, { useEffect, useState } from 'react';
import { X, Eye, EyeOff, AlertCircle, Lock } from 'lucide-react';
import { FamilyMember } from '../types';
import { verifyPassword } from '../utils/crypto';
import { MemberAvatar } from './ChoreIcon';

interface ParentLoginModalProps {
  parents: FamilyMember[];
  onUnlock: (parent: FamilyMember) => void;
  onClose: () => void;
}

interface ViewportBox {
  top: number;
  height: number;
}

export const ParentLoginModal: React.FC<ParentLoginModalProps> = ({
  parents,
  onUnlock,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(parents[0]?.id ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const selectedParent = parents.find((p) => p.id === selectedId) ?? parents[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParent) return;
    if (!verifyPassword(password, selectedParent.passwordHash)) {
      setError(`Incorrect password for ${selectedParent.name}.`);
      return;
    }
    onUnlock(selectedParent);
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
      aria-labelledby="parent-login-modal-title"
    >
      <div className="w-full sm:max-w-md max-h-full rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mt-2.5 sm:hidden shrink-0" />

        <div className="flex items-center justify-between gap-3 px-6 pt-4 pb-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 id="parent-login-modal-title" className="text-lg font-bold text-slate-900">
                Parent Admin Login
              </h2>
              <p className="text-xs text-slate-500">
                Unlock editor rights to manage chores &amp; family
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] -mr-1 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-2">
                Select Parent
              </label>
              <div className="flex flex-wrap gap-2">
                {parents.map((parent) => {
                  const selected = parent.id === selectedParent?.id;
                  return (
                    <button
                      key={parent.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(parent.id);
                        setPassword('');
                        setError(null);
                      }}
                      className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 transition-all min-h-[44px] ${
                        selected
                          ? 'border-blue-600 bg-blue-50/70 text-blue-950 ring-2 ring-blue-600/20'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <MemberAvatar member={parent} sizeClass="w-8 h-8" textSizeClass="text-xs" ring={selected} />
                      <span className="text-sm font-bold">{parent.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="parent-modal-password"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                {selectedParent?.name ?? 'Parent'}&apos;s Password
              </label>
              <div className="relative">
                <input
                  id="parent-modal-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onFocus={(e) => {
                    const target = e.currentTarget;
                    window.setTimeout(() => {
                      target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                    }, 150);
                  }}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError(null);
                  }}
                  placeholder="Enter parent password"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 pr-12 text-base text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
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
          </div>

          <div className="shrink-0 px-6 py-3.5 pb-safe border-t border-slate-100 bg-white">
            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 py-3.5 text-sm font-semibold text-white hover:bg-slate-800 min-h-[48px]"
            >
              Log In as {selectedParent?.name ?? 'Parent'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
