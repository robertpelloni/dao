/**
 * Core Data Models for LiquidGov
 */


export interface SyncMetadata {
  nodeOrigin: string;
  syncVersion: number;
  lastModified: number;
  stateHash: string;
}

export type ProposalStatus =
  | 'DRAFT'
  | 'EMERGENCY'
  | 'FAST_TRACKED'
  | 'SPONSORED'
  | 'ACTIVE_VOTING'
  | 'FUNDED'
  | 'REJECTED'
  | 'IN_PROGRESS'
  | 'COMPLETED';

export interface Milestone {
  id: string;
  description: string;
  targetBudget: number;
  isCompleted: boolean;
  completionProof?: string; // URL or hash
  juryVotes?: string[]; // IDs of users who verified this milestone
  rejectionVotes?: string[];
  isDisputed?: boolean;
  assignedJury?: string[]; // IDs of users randomly selected to verify this milestone
  // VRF-style selection transcript (Phase 10): the public seed the assigned
  // jury was derived from. With the proof scores this lets ANY observer
  // recompute the selection and confirm it was fair (see src/core/vrf.ts).
  jurySelectionSeed?: string;
  requiredJuryQuorum?: number; // Number of jury votes needed to release funds
}

export interface User {
  id: string;
  name: string;
  voiceCredits: number; // For Quadratic Voting
  reputation: Record<string, number>; // Subject-specific reputation
  delegates: Record<string, string>; // subject -> user_id
  syncMetadata?: SyncMetadata;
}

export interface Committee {
  id: string;
  subject: string; // e.g., "Infrastructure -> Roads"
  members: string[]; // user IDs
  thresholdQuorum: number; // e.g., 0.05 for 5%
  lastActivityAt?: number;
}

export interface Proposal {
  id: string;
  title: string;
  abstract: string;
  detailedSpecs: string;
  proposerId: string;
  committeeId: string;
  status: ProposalStatus;
  milestones: Milestone[];
  totalTargetBudget: number;
  currentFunding: number;
  tokenSymbol: string;
  votesFor: number;
  votesAgainst: number;
  /**
   * Voting deadline (epoch ms) — powers the parity countdown ("Xd Yh left",
   * PARITY.md §3.3). Optional: older proposals may lack it and the UI states
   * the window is unconfigured rather than inventing a deadline. Set on
   * creation (7-day default window, overridable per proposal).
   */
  votingEndsAt?: number;
  impactScore?: number; // Calculated by AI/Heuristics
  executionPayload: string; // JSON or script hash
  syncMetadata?: SyncMetadata;
}

export type CycleStatus = 'ACTIVE' | 'CALIBRATION' | 'ARCHIVED';

export interface GovernanceCycle {
  id: string;
  number: number;
  startTime: number; // Timestamp
  endTime: number; // Timestamp
  status: CycleStatus;
  totalVotesCast?: number;
  totalFundingAllocated?: number;
}

export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';

export interface AutonomousTask {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  branchName?: string;
  createdAt: number;
}

export interface Vote {
  userId: string;
  proposalId: string;
  amount: number;
  subject: string;
  timestamp: number;
}

export interface Contribution {
  userId: string;
  proposalId: string;
  amount: number;
  tokenSymbol: string;
  timestamp: number;
  syncMetadata?: SyncMetadata;
}
