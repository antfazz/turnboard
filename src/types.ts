export type MemberRole = 'parent' | 'child';

export type ChoreIconKey =
  | 'dishwasher'
  | 'trash'
  | 'pet'
  | 'table'
  | 'laundry'
  | 'tidy'
  | 'plants'
  | 'broom';

export interface FamilyMember {
  id: string;
  name: string;
  role: MemberRole;
  dob?: string; // YYYY-MM-DD
  photoDataUrl: string;
  accentColor: string; // Hex color used for member color identity
  passwordHash?: string;
}

export interface PendingClaim {
  childId: string;
  claimedAt: string;
  note?: string;
}

export interface ChoreTask {
  id: string;
  title: string;
  description: string;
  icon: ChoreIconKey;
  color: 'blue' | 'emerald' | 'violet' | 'amber' | 'rose' | 'teal';
  participantIds: string[];
  currentTurnIndex: number;
  pendingClaim?: PendingClaim | null;
  lastCompletedAt?: string | null;
  lastCompletedById?: string | null;
  lastVerifiedById?: string | null;
}

export interface ChoreLogEntry {
  id: string;
  choreId: string;
  choreTitle: string;
  childId: string;
  childName: string;
  verifiedById: string;
  verifiedByName: string;
  completedAt: string;
  note?: string;
}

export interface AppData {
  version: number;
  familyName: string;
  members: FamilyMember[];
  chores: ChoreTask[];
  logs: ChoreLogEntry[];
  lastSavedAt: string;
  hasDismissedWelcomeHint: boolean;
}

export type AppTab = 'turns' | 'history' | 'parent';
