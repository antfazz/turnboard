import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { FamilyMember } from '../types';
import { MemberAvatar } from './ChoreIcon';

export interface CelebrationPayload {
  choreTitle: string;
  completedBy: FamilyMember;
  verifiedBy: FamilyMember;
  nextChild: FamilyMember | null;
  timestamp: string;
}

interface CelebrationOverlayProps {
  payload: CelebrationPayload;
  onClose: () => void;
}

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({ payload, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signoff-confirmed-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-2xl text-center"
      >
        <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <h2 id="signoff-confirmed-title" className="mt-4 text-2xl font-bold text-slate-900">
          Chore Signed Off
        </h2>

        <p className="mt-1.5 text-sm text-slate-600">
          <strong className="text-slate-900">{payload.choreTitle}</strong> completed by{' '}
          <strong className="text-slate-900">{payload.completedBy.name}</strong>
        </p>

        <div className="mt-4 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-950">
          Verified by <strong>{payload.verifiedBy.name}</strong> ·{' '}
          <span className="tabular-nums font-medium">
            {new Date(payload.timestamp).toLocaleDateString([], {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}{' '}
            at{' '}
            {new Date(payload.timestamp).toLocaleTimeString([], {
              hour: 'numeric',
              minute: '2-digit',
            })}
          </span>
        </div>

        {payload.nextChild && (
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3.5 text-sm">
            <span className="text-slate-600 font-medium">Up next</span>
            <div className="flex items-center gap-2.5 font-bold text-slate-900">
              <ArrowRight className="w-4 h-4 text-blue-600" />
              <MemberAvatar member={payload.nextChild} sizeClass="w-8 h-8" textSizeClass="text-xs" ring />
              <span>{payload.nextChild.name}</span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-slate-900 py-3.5 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition-all min-h-[48px]"
        >
          Back to Board
        </button>
      </motion.div>
    </div>
  );
};
