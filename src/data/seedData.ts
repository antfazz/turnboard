import { AppData } from '../types';
import { hashPassword } from '../utils/crypto';
import momAvatar from '../assets/images/avatar_parent_mom_1796461732631.jpg';
import dadAvatar from '../assets/images/avatar_parent_dad_1796461731780.jpg';
import jamesAvatar from '../assets/images/avatar_child_leo_1796461731436.jpg';
import zoeAvatar from '../assets/images/avatar_child_maya_1796461731748.jpg';
import danielAvatar from '../assets/images/avatar_child_sam_1796461732413.jpg';

export const STARTER_AVATARS = {
  mom: momAvatar,
  dad: dadAvatar,
  james: jamesAvatar,
  zoe: zoeAvatar,
  daniel: danielAvatar,
};

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export function createInitialAppData(): AppData {
  const now = new Date().toISOString();

  return {
    version: 2,
    familyName: 'Family Chore Board',
    lastSavedAt: now,
    hasDismissedWelcomeHint: false,
    members: [
      {
        id: 'parent-mom',
        name: 'Mom',
        role: 'parent',
        photoDataUrl: STARTER_AVATARS.mom,
        accentColor: '#3B82F6',
        passwordHash: hashPassword('1234'),
      },
      {
        id: 'parent-dad',
        name: 'Dad',
        role: 'parent',
        photoDataUrl: STARTER_AVATARS.dad,
        accentColor: '#6366F1',
        passwordHash: hashPassword('1234'),
      },
      {
        id: 'child-james',
        name: 'James',
        role: 'child',
        dob: '2012-02-18',
        photoDataUrl: STARTER_AVATARS.james,
        accentColor: '#2563EB',
        passwordHash: hashPassword('1111'),
      },
      {
        id: 'child-zoe',
        name: 'Zoe',
        role: 'child',
        dob: '2013-08-23',
        photoDataUrl: STARTER_AVATARS.zoe,
        accentColor: '#0D9488',
        passwordHash: hashPassword('2222'),
      },
      {
        id: 'child-daniel',
        name: 'Daniel',
        role: 'child',
        dob: '2015-09-18',
        photoDataUrl: STARTER_AVATARS.daniel,
        accentColor: '#EA580C',
        passwordHash: hashPassword('3333'),
      },
    ],
    chores: [
      {
        id: 'chore-dishwasher',
        title: 'Empty the Dishwasher',
        description: 'Put clean dishes away and load any rinsed dishes from the sink.',
        icon: 'dishwasher',
        color: 'blue',
        participantIds: ['child-james', 'child-zoe', 'child-daniel'],
        currentTurnIndex: 1, // James went last -> Zoe's turn now
        pendingClaim: null,
        lastCompletedAt: hoursAgoIso(14),
        lastCompletedById: 'child-james',
        lastVerifiedById: 'parent-mom',
      },
      {
        id: 'chore-trash',
        title: 'Take Out Bins & Recycling',
        description: 'Tie up kitchen bag, take to outdoor bins, and put in a fresh liner.',
        icon: 'trash',
        color: 'emerald',
        participantIds: ['child-james', 'child-zoe', 'child-daniel'],
        currentTurnIndex: 2, // Zoe went last -> Daniel's turn now
        pendingClaim: null,
        lastCompletedAt: hoursAgoIso(28),
        lastCompletedById: 'child-zoe',
        lastVerifiedById: 'parent-dad',
      },
      {
        id: 'chore-table',
        title: 'Clear & Wipe Kitchen Table',
        description: 'Clear plates to the dishwasher and wipe down the dining table.',
        icon: 'table',
        color: 'violet',
        participantIds: ['child-james', 'child-zoe', 'child-daniel'],
        currentTurnIndex: 0, // Daniel went last -> James's turn now
        pendingClaim: null,
        lastCompletedAt: hoursAgoIso(19),
        lastCompletedById: 'child-daniel',
        lastVerifiedById: 'parent-mom',
      },
    ],
    logs: [
      {
        id: 'log-1',
        choreId: 'chore-dishwasher',
        choreTitle: 'Empty the Dishwasher',
        childId: 'child-james',
        childName: 'James',
        verifiedById: 'parent-mom',
        verifiedByName: 'Mom',
        completedAt: hoursAgoIso(14),
      },
      {
        id: 'log-2',
        choreId: 'chore-table',
        choreTitle: 'Clear & Wipe Kitchen Table',
        childId: 'child-daniel',
        childName: 'Daniel',
        verifiedById: 'parent-mom',
        verifiedByName: 'Mom',
        completedAt: hoursAgoIso(19),
      },
      {
        id: 'log-3',
        choreId: 'chore-trash',
        choreTitle: 'Take Out Bins & Recycling',
        childId: 'child-zoe',
        childName: 'Zoe',
        verifiedById: 'parent-dad',
        verifiedByName: 'Dad',
        completedAt: hoursAgoIso(28),
      },
      {
        id: 'log-4',
        choreId: 'chore-dishwasher',
        choreTitle: 'Empty the Dishwasher',
        childId: 'child-daniel',
        childName: 'Daniel',
        verifiedById: 'parent-dad',
        verifiedByName: 'Dad',
        completedAt: hoursAgoIso(42),
      },
      {
        id: 'log-5',
        choreId: 'chore-dishwasher',
        choreTitle: 'Empty the Dishwasher',
        childId: 'child-zoe',
        childName: 'Zoe',
        verifiedById: 'parent-mom',
        verifiedByName: 'Mom',
        completedAt: hoursAgoIso(61),
      },
    ],
  };
}
