import Database from 'better-sqlite3';
import { User, Committee, Proposal, GovernanceCycle, AutonomousTask, Vote, Contribution } from './types';

/**
 * SQLite Store for LiquidGov
 */
export class Store {
  private db: Database.Database;

  constructor(dbPath: string = ':memory:') {
    this.db = new Database(dbPath);
    this.init();
  }

  private init() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT,
        voiceCredits REAL,
        reputation TEXT,
        delegates TEXT,
        nodeOrigin TEXT,
        syncVersion INTEGER,
        lastModified INTEGER,
        stateHash TEXT
      );

      CREATE TABLE IF NOT EXISTS committees (
        id TEXT PRIMARY KEY,
        subject TEXT,
        members TEXT,
        thresholdQuorum REAL
      );

      CREATE TABLE IF NOT EXISTS proposals (
        id TEXT PRIMARY KEY,
        title TEXT,
        abstract TEXT,
        detailedSpecs TEXT,
        proposerId TEXT,
        committeeId TEXT,
        status TEXT,
        milestones TEXT,
        totalTargetBudget REAL,
        currentFunding REAL,
        tokenSymbol TEXT,
        votesFor REAL,
        votesAgainst REAL,
        impactScore REAL,
        executionPayload TEXT,
        nodeOrigin TEXT,
        syncVersion INTEGER,
        lastModified INTEGER,
        stateHash TEXT
      );

      CREATE TABLE IF NOT EXISTS governance_cycles (
        id TEXT PRIMARY KEY,
        number INTEGER,
        startTime INTEGER,
        endTime INTEGER,
        status TEXT,
        totalVotesCast INTEGER,
        totalFundingAllocated REAL
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT,
        description TEXT,
        status TEXT,
        branchName TEXT,
        createdAt INTEGER
      );

      CREATE TABLE IF NOT EXISTS votes (
        userId TEXT,
        proposalId TEXT,
        amount REAL,
        subject TEXT,
        timestamp INTEGER
      );

      CREATE TABLE IF NOT EXISTS treasury_transactions (
            id TEXT PRIMARY KEY,
            tokenSymbol TEXT,
            amount REAL,
            type TEXT,
            timestamp INTEGER,
            subject TEXT,
            userId TEXT,
            description TEXT
          );

          CREATE TABLE IF NOT EXISTS contributions (
        userId TEXT,
        proposalId TEXT,
        amount REAL,
        tokenSymbol TEXT,
        timestamp INTEGER,
        nodeOrigin TEXT,
        syncVersion INTEGER,
        lastModified INTEGER,
        stateHash TEXT
      );
    `);

    // Identity profile persistence (added 2026-12-08): IdentityManager used
    // to keep profiles in a bare in-memory Map, so a daemon restart silently
    // reset every citizen to unverified while store users survived in sqlite.
    // Profiles are stored as JSON blobs keyed by userId — simplest shape for
    // an interface that gains fields over time (no ALTER churn).
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS identity_profiles (
        userId TEXT PRIMARY KEY,
        profile TEXT NOT NULL
      );
    `);

    // Notification registry persistence (added 2026-12-09, 1.1.155): the bell
    // registry started in-memory, so a restart silently dropped subscriptions
    // and unseen state (disclosed as PoC until now). Same JSON-blob-per-user
    // shape as identity_profiles — no ALTER churn as records gain fields.
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS notification_state (
        userId TEXT PRIMARY KEY,
        state TEXT NOT NULL
      );
    `);

    // Phase 9 Migration: Add SyncMetadata columns if they don't exist
    try {
      this.db.exec(`
        ALTER TABLE users ADD COLUMN nodeOrigin TEXT;
        ALTER TABLE users ADD COLUMN syncVersion INTEGER;
        ALTER TABLE users ADD COLUMN lastModified INTEGER;
        ALTER TABLE users ADD COLUMN stateHash TEXT;
      `);
    } catch {
      // Column exists, ignore
    }

    try {
      this.db.exec(`
        ALTER TABLE proposals ADD COLUMN nodeOrigin TEXT;
        ALTER TABLE proposals ADD COLUMN syncVersion INTEGER;
        ALTER TABLE proposals ADD COLUMN lastModified INTEGER;
        ALTER TABLE proposals ADD COLUMN stateHash TEXT;
      `);
    } catch {
      // Column exists, ignore
    }

    try {
      this.db.exec(`
        ALTER TABLE contributions ADD COLUMN nodeOrigin TEXT;
        ALTER TABLE contributions ADD COLUMN syncVersion INTEGER;
        ALTER TABLE contributions ADD COLUMN lastModified INTEGER;
        ALTER TABLE contributions ADD COLUMN stateHash TEXT;
      `);
    } catch {
      // Column exists, ignore
    }
  }

  addUser(user: User) {
    const stmt = this.db.prepare('INSERT OR REPLACE INTO users (id, name, voiceCredits, reputation, delegates, nodeOrigin, syncVersion, lastModified, stateHash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    stmt.run(user.id, user.name, user.voiceCredits, JSON.stringify(user.reputation), JSON.stringify(user.delegates), user.syncMetadata?.nodeOrigin || 'local', user.syncMetadata?.syncVersion || 1, user.syncMetadata?.lastModified || Date.now(), user.syncMetadata?.stateHash || '');
  }

  getUser(id: string): User | undefined {
    const stmt = this.db.prepare('SELECT * FROM users WHERE id = ?');
    const row = stmt.get(id) as any;
    if (!row) return undefined;
    const res: any = {
      ...row,
      reputation: JSON.parse(row.reputation),
      delegates: JSON.parse(row.delegates)
    };
    if (row.nodeOrigin) {
      res.syncMetadata = {
        nodeOrigin: row.nodeOrigin,
        syncVersion: row.syncVersion,
        lastModified: row.lastModified,
        stateHash: row.stateHash
      };
    }
    return res as User;
  }

  getUsers(): User[] {
    const stmt = this.db.prepare('SELECT * FROM users');
    const rows = stmt.all() as any[];
    return rows.map((row: any) => {
      const res: any = {
        ...row,
        reputation: JSON.parse(row.reputation),
        delegates: JSON.parse(row.delegates)
      };
      if (row.nodeOrigin) {
        res.syncMetadata = {
          nodeOrigin: row.nodeOrigin,
          syncVersion: row.syncVersion,
          lastModified: row.lastModified,
          stateHash: row.stateHash
        };
      }
      return res as User;
    });
  }

  /**
   * Identity profile persistence. JSON blob per user (see schema note at the
   * identity_profiles table). getIdentityProfile returns null when absent so
   * callers can distinguish "not persisted yet" from parse issues.
   */
  getIdentityProfile(userId: string): any | null {
    const row = this.db.prepare('SELECT profile FROM identity_profiles WHERE userId = ?').get(userId) as { profile: string } | undefined;
    if (!row) return null;
    try {
      return JSON.parse(row.profile);
    } catch {
      // A corrupt blob must not crash the identity layer — treat as missing.
      return null;
    }
  }

  saveIdentityProfile(profile: { userId: string }): void {
    const stmt = this.db.prepare('INSERT OR REPLACE INTO identity_profiles (userId, profile) VALUES (?, ?)');
    stmt.run(profile.userId, JSON.stringify(profile));
  }

  getAllIdentityProfiles(): any[] {
    const rows = this.db.prepare('SELECT profile FROM identity_profiles').all() as { profile: string }[];
    return rows
      .map(r => { try { return JSON.parse(r.profile); } catch { return null; } })
      .filter((p): p is any => p !== null);
  }

  /**
   * Notification registry persistence (see the notification_state schema
   * note). Corrupt blobs are treated as missing — one bad row must never
   * crash the bell layer (same posture as getIdentityProfile).
   */
  getNotificationState(userId: string): any | null {
    const row = this.db.prepare('SELECT state FROM notification_state WHERE userId = ?').get(userId) as { state: string } | undefined;
    if (!row) return null;
    try {
      return JSON.parse(row.state);
    } catch {
      return null;
    }
  }

  saveNotificationState(userId: string, state: unknown): void {
    const stmt = this.db.prepare('INSERT OR REPLACE INTO notification_state (userId, state) VALUES (?, ?)');
    stmt.run(userId, JSON.stringify(state));
  }

  getAllNotificationStates(): { userId: string; state: any }[] {
    const rows = this.db.prepare('SELECT userId, state FROM notification_state').all() as { userId: string; state: string }[];
    return rows
      .map(r => {
        try {
          return { userId: r.userId, state: JSON.parse(r.state) };
        } catch {
          return null; // corrupt row — skip it, never crash the bell
        }
      })
      .filter((r): r is { userId: string; state: any } => r !== null);
  }

  get users() {
    return {
      values: () => this.getUsers()
    };
  }

  addCommittee(committee: Committee) {
    const stmt = this.db.prepare('INSERT OR REPLACE INTO committees (id, subject, members, thresholdQuorum) VALUES (?, ?, ?, ?)');
    stmt.run(committee.id, committee.subject, JSON.stringify(committee.members), committee.thresholdQuorum);
  }

  getCommittee(id: string): Committee | undefined {
    const stmt = this.db.prepare('SELECT * FROM committees WHERE id = ?');
    const row = stmt.get(id) as any;
    if (!row) return undefined;
    return {
      ...row,
      members: JSON.parse(row.members)
    };
  }

  getCommittees(): Committee[] {
    const stmt = this.db.prepare('SELECT * FROM committees');
    const rows = stmt.all() as any[];
    return rows.map(row => ({
      ...row,
      members: JSON.parse(row.members)
    }));
  }

  get committees() {
    return {
      values: () => this.getCommittees()
    };
  }

  addProposal(proposal: Proposal) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO proposals (
        id, title, abstract, detailedSpecs, proposerId, committeeId,
        status, milestones, totalTargetBudget, currentFunding, tokenSymbol,
        votesFor, votesAgainst, impactScore, executionPayload,
        nodeOrigin, syncVersion, lastModified, stateHash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      proposal.id, proposal.title, proposal.abstract, proposal.detailedSpecs, proposal.proposerId, proposal.committeeId,
      proposal.status, JSON.stringify(proposal.milestones), proposal.totalTargetBudget, proposal.currentFunding, proposal.tokenSymbol || 'USD',
      proposal.votesFor, proposal.votesAgainst, proposal.impactScore || 0, proposal.executionPayload,
      proposal.syncMetadata?.nodeOrigin || 'local', proposal.syncMetadata?.syncVersion || 1, proposal.syncMetadata?.lastModified || Date.now(), proposal.syncMetadata?.stateHash || ''
    );
  }

  getProposal(id: string): Proposal | undefined {
    const stmt = this.db.prepare('SELECT * FROM proposals WHERE id = ?');
    const row = stmt.get(id) as any;
    if (!row) return undefined;
    const res: any = {
      ...row,
      milestones: JSON.parse(row.milestones)
    };
    if (row.nodeOrigin) {
      res.syncMetadata = {
        nodeOrigin: row.nodeOrigin,
        syncVersion: row.syncVersion,
        lastModified: row.lastModified,
        stateHash: row.stateHash
      };
    }
    return res as Proposal;
  }

  getProposals(): Proposal[] {
    const stmt = this.db.prepare('SELECT * FROM proposals');
    const rows = stmt.all() as any[];
    return rows.map((row: any) => {
      const res: any = {
        ...row,
        milestones: JSON.parse(row.milestones)
      };
      if (row.nodeOrigin) {
        res.syncMetadata = {
          nodeOrigin: row.nodeOrigin,
          syncVersion: row.syncVersion,
          lastModified: row.lastModified,
          stateHash: row.stateHash
        };
      }
      return res as Proposal;
    });
  }

  get proposals() {
    return {
      values: () => this.getProposals()
    };
  }

  updateProposal(id: string, updates: Partial<Proposal>) {
    const proposal = this.getProposal(id);
    if (proposal) {
      this.addProposal({ ...proposal, ...updates });
    }
  }

  /**
   * Identifies subjects with significant delegation activity that lack a committee.
   */
  getHighActivitySubjects(threshold: number = 2): string[] {
    const users = this.getUsers();
    const subjectCounts: Record<string, number> = {};

    users.forEach(u => {
      Object.keys(u.delegates).forEach(subject => {
        subjectCounts[subject] = (subjectCounts[subject] || 0) + 1;
      });
    });

    const committees = this.getCommittees();
    const existingSubjects = new Set(committees.map(c => c.subject));

    return Object.entries(subjectCounts)
      .filter(([subject, count]) => count >= threshold && !existingSubjects.has(subject))
      .map(([subject]) => subject);
  }

  addCycle(cycle: GovernanceCycle) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO governance_cycles (id, number, startTime, endTime, status, totalVotesCast, totalFundingAllocated)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(cycle.id, cycle.number, cycle.startTime, cycle.endTime, cycle.status, cycle.totalVotesCast || 0, cycle.totalFundingAllocated || 0);
  }

  getCurrentCycle(): GovernanceCycle | undefined {
    // Check for ACTIVE cycle first
    const active = this.db.prepare("SELECT * FROM governance_cycles WHERE status = 'ACTIVE' LIMIT 1").get();
    if (active) return active as GovernanceCycle;

    // If no active, get the most recent one (could be expired/offline)
    const latest = this.db.prepare("SELECT * FROM governance_cycles ORDER BY number DESC LIMIT 1").get();
    return latest as GovernanceCycle | undefined;
  }

  getCycles(): GovernanceCycle[] {
    const stmt = this.db.prepare('SELECT * FROM governance_cycles ORDER BY number DESC');
    return stmt.all() as GovernanceCycle[];
  }

  getHistoricalTrends() {
    const cycles = this.db.prepare("SELECT number, totalVotesCast, totalFundingAllocated FROM governance_cycles WHERE status = 'ARCHIVED' ORDER BY number ASC").all();
    return cycles;
  }

  addTask(task: AutonomousTask) {
    const stmt = this.db.prepare('INSERT OR REPLACE INTO tasks (id, title, description, status, branchName, createdAt) VALUES (?, ?, ?, ?, ?, ?)');
    stmt.run(task.id, task.title, task.description, task.status, task.branchName || null, task.createdAt);
  }

  getTasks(): AutonomousTask[] {
    const stmt = this.db.prepare('SELECT * FROM tasks ORDER BY createdAt DESC');
    return stmt.all() as AutonomousTask[];
  }

  getTask(id: string): AutonomousTask | undefined {
    const stmt = this.db.prepare('SELECT * FROM tasks WHERE id = ?');
    return stmt.get(id) as AutonomousTask | undefined;
  }

  updateTask(id: string, updates: Partial<AutonomousTask>) {
    const task = this.getTask(id);
    if (task) {
      this.addTask({ ...task, ...updates });
    }
  }

  addVote(vote: Vote) {
    const stmt = this.db.prepare('INSERT INTO votes (userId, proposalId, amount, subject, timestamp) VALUES (?, ?, ?, ?, ?)');
    stmt.run(vote.userId, vote.proposalId, vote.amount, vote.subject, vote.timestamp);
  }

  getVotesByUser(userId: string): Vote[] {
    const stmt = this.db.prepare('SELECT * FROM votes WHERE userId = ?');
    return stmt.all(userId) as Vote[];
  }

  getAllVotes(): Vote[] {
    const stmt = this.db.prepare('SELECT * FROM votes');
    return stmt.all() as Vote[];
  }

  addContribution(contribution: Contribution) {
    const stmt = this.db.prepare('INSERT INTO contributions (userId, proposalId, amount, tokenSymbol, timestamp, nodeOrigin, syncVersion, lastModified, stateHash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    stmt.run(contribution.userId, contribution.proposalId, contribution.amount, contribution.tokenSymbol, contribution.timestamp, contribution.syncMetadata?.nodeOrigin || 'local', contribution.syncMetadata?.syncVersion || 1, contribution.syncMetadata?.lastModified || Date.now(), contribution.syncMetadata?.stateHash || '');
  }

  getAllContributions(): Contribution[] {
    const stmt = this.db.prepare('SELECT * FROM contributions');
    const rows = stmt.all() as any[];
    return rows.map((row: any) => ({
      userId: row.userId,
      proposalId: row.proposalId,
      amount: row.amount,
      tokenSymbol: row.tokenSymbol,
      timestamp: row.timestamp
    }));
  }

  getContributionsByUser(userId: string): Contribution[] {
    const stmt = this.db.prepare('SELECT * FROM contributions WHERE userId = ?');
    const rows = stmt.all(userId) as any[];
    return rows.map((row: any) => {
      const res: any = {
        userId: row.userId,
        proposalId: row.proposalId,
        amount: row.amount,
        tokenSymbol: row.tokenSymbol,
        timestamp: row.timestamp
      };
      if (row.nodeOrigin) {
        res.syncMetadata = {
          nodeOrigin: row.nodeOrigin,
          syncVersion: row.syncVersion,
          lastModified: row.lastModified,
          stateHash: row.stateHash
        };
      }
      return res as Contribution;
    });
  }


  addTreasuryTransaction(tx: { id: string; tokenSymbol: string; amount: number; type: string; subject?: string; userId?: string | null; description?: string; timestamp: number }) {
    try {
      this.db.exec(`
        ALTER TABLE treasury_transactions ADD COLUMN subject TEXT;
        ALTER TABLE treasury_transactions ADD COLUMN userId TEXT;
        ALTER TABLE treasury_transactions ADD COLUMN description TEXT;
      `);
    } catch {
      // Columns already exist from a previous migration — safe to ignore.
    }
    const stmt = this.db.prepare('INSERT INTO treasury_transactions (id, tokenSymbol, amount, type, timestamp, subject, userId, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    stmt.run(tx.id, tx.tokenSymbol, tx.amount, tx.type, tx.timestamp, tx.subject || 'General', tx.userId || null, tx.description || null);
  }

  getTreasuryTransactions(): any[] {
    try {
      const stmt = this.db.prepare('SELECT * FROM treasury_transactions ORDER BY timestamp DESC');
      return stmt.all();
    } catch {
      return [];
    }
  }

      getTreasuryBalances(): Record<string, number> {
        const stmt = this.db.prepare('SELECT tokenSymbol, amount, type FROM treasury_transactions');
        const rows = stmt.all() as { tokenSymbol: string, amount: number, type: string }[];
        const balances: Record<string, number> = {};
        for (const row of rows) {
          if (!balances[row.tokenSymbol]) balances[row.tokenSymbol] = 0;
          if (row.type === 'DEPOSIT') {
            balances[row.tokenSymbol] = (balances[row.tokenSymbol] || 0) + row.amount;
          } else {
            balances[row.tokenSymbol] = (balances[row.tokenSymbol] || 0) - row.amount;
          }
        }
        return balances;
      }

  clear() {
    this.db.exec('DELETE FROM users; DELETE FROM committees; DELETE FROM proposals; DELETE FROM governance_cycles; DELETE FROM tasks; DELETE FROM votes; DELETE FROM contributions; DELETE FROM treasury_transactions;');
  }
}

// Under Jest (NODE_ENV=test) the global store is in-memory: a shared
// file-backed dao.db made parallel test workers overwrite each other's
// users (addUser is INSERT OR REPLACE), which is why dashboardApi and
// docker.e2e flaked against each other in full-suite runs.
export const globalStore = new Store(process.env.NODE_ENV === 'test' ? ':memory:' : 'dao.db');
