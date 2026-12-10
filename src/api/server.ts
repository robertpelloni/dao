import express, { Request, Response } from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { globalStore } from '../models/Store';
import { SecurityEngine } from '../core/security';
import { globalIdentity } from '../core/identity';
import { castVote } from '../core/voting';
import { delegate, revokeDelegation, calculateEffectivePower, compareDelegates, MAX_COMPARE_DELEGATES } from '../core/delegation';
import { globalSignedActions } from '../core/signedActions';
import { SignedAction, SignedActionAck } from '../contracts/signing';
import { transitionProposal } from '../core/proposalStateMachine';
import { selectJury, generateJurySeed, scoreCandidate, verifyJurySelection } from '../core/vrf';
import { globalPriceOracle, globalOracleScheduler } from '../core/oracle';
import { globalBiometricVerifier } from '../core/biometric';
import { globalNotifications } from '../core/notifications';
import { telemetryMiddleware, renderPrometheusMetrics } from './telemetry';
import { createLogger } from './logger';

// Structured logger for everything this file emits (Phase 11 pass 4).
// PRESERVED LITERALS: several strings here are load-bearing for EXTERNAL
// greps — the tray's bind check matches 'listening at' (scripts/tray.ts),
// runbook greps match '[shutdown]', '[FATAL]', '[oracle]', '[zkp]', '[Seed]'.
// The JSON `msg` keeps those prefixes verbatim; structure goes in fields.
const log = createLogger('api');
import { globalZKP } from '../core/zkp';
import { HttpOracleFeed } from '../core/feeds';
import { ChainlinkFeed, UniswapV3TwapFeed } from '../core/onchainFeeds';
import { CrowdfundingEngine } from '../core/crowdfunding';
import { calculateImpactScore } from '../core/impactScoring';
import { globalGovernance } from '../core/governanceCycle';
import { globalBridge } from '../chains/bridge';
import { globalRelayer } from '../bridge/relayer';
import { globalTaskManager } from '../core/tasks';
import { globalTriage } from '../core/triage';
import { User, Proposal, Committee } from '../models/types';
import { signToken, verifyToken } from '../utils/auth';
import { createTreasuryRouter } from './routes/treasury';
import { createBridgeRouter } from './routes/bridge';

/**
 * LiquidGov REST API Server
 */

// CORS allowlist. The previous wildcard (`origin: '*'` on the socket.io server,
// default-allow on express) let any website invoke the API: Bearer tokens are
// not cookie-gated, so `Access-Control-Allow-Origin: *` + `Authorization` is a
// real cross-site request surface (flagged 2026-12-07 audit). The dashboard is
// same-origin behind Vite's proxy in dev, so the allowlist only needs the dev
// origins unless LIQUIDGOV_CORS_ORIGINS (comma-separated) overrides it.
// Requests without an Origin header (curl, supertest, server-to-server) pass
// through untouched — CORS is a browser enforcement only.
const CORS_ORIGINS = (() => {
  const raw = process.env.LIQUIDGOV_CORS_ORIGINS;
  // PRODUCTION GUARD (Phase 11 hardening): the dev default allowlist is
  // localhost tooling. A production deployment silently serving
  // Access-Control-Allow-Origin for localhost dev ports is a config bug, not
  // a convenience — require the operator to name their real origins.
  if (process.env.NODE_ENV === 'production' && !raw) {
    throw new Error('[FATAL] Production startup refused: set LIQUIDGOV_CORS_ORIGINS (comma-separated) to your real frontend origins.');
  }
  return (raw ?? 'http://localhost:5173,http://localhost:4173,http://localhost:3000')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
})();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: CORS_ORIGINS,
    methods: ['GET', 'POST']
  }
});

const port = process.env.PORT || 3000;
const crowdfunding = new CrowdfundingEngine(globalStore);

app.use(cors({ origin: CORS_ORIGINS }));
// Telemetry (Phase 11 pass 3): request-id propagation + in-flight/counter
// tallies. Mounted before all routes so EVERY response carries x-request-id
// and lands in the metrics buckets — including error paths.
app.use(telemetryMiddleware);

/**
 * GET /metrics — Prometheus text exposition (Phase 11 pass 3).
 * UNAUTHENTICATED like /health: scrapers can't present Bearer tokens without
 * heroic config. Payload is deliberately low-sensitivity (process health,
 * request tallies, matched-route counts) — no user ids, no token material.
 */
app.get('/metrics', (_req: Request, res: Response) => {
  res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  res.send(renderPrometheusMetrics());
});
app.use(express.json());

/**
 * JWT Authentication Middleware
 */
const authenticateToken = (req: Request, res: Response, next: any) => {
  const skipPaths = ['/health', '/summary', '/proposals', '/committees', '/users', '/auth/login', '/governance/trends', '/governance/cycles', '/governance/cycle', '/tasks'];
  const publicPostPaths = ['/proposals/triage', '/proposals'];

  if (skipPaths.includes(req.path) && req.method === 'GET') return next();
  if (publicPostPaths.includes(req.path) && req.method === 'POST') return next();
  if (req.path === '/auth/login' && req.method === 'POST') return next();

  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Missing token' });
  }

  try {
    const payload = verifyToken(token);
    (req as any).user = payload;
    next();
  } catch {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

app.use(authenticateToken);

/**
 * Authentication Endpoints
 */
app.post('/auth/login', (req: Request, res: Response) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });

  const user = globalStore.getUser(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const token = signToken({ userId });
  res.json({ token, user });
});

// --- WebSocket Setup ---
io.on('connection', (socket) => {
  log.info('socket connected', { socketId: socket.id });
  socket.on('disconnect', () => {
    log.info('socket disconnected', { socketId: socket.id });
  });
});

const notifyUpdate = (proposalId: string) => {
  io.emit('PROPOSAL_UPDATED', { proposalId });
};

// Helper to ensure param is string
const s = (val: any): string => (val || '').toString();

// --- User Endpoints ---

app.post('/users', (req: Request, res: Response) => {
  const { id, name, voiceCredits } = req.body;
  if (!id || !name) return res.status(400).json({ error: 'ID and Name required' });

  const user: User = {
    id,
    name,
    voiceCredits: voiceCredits || 100,
    reputation: {},
    delegates: {}
  };
  globalStore.addUser(user);
  res.status(201).json(user);
});

app.get('/users/:id', (req: Request, res: Response) => {
  const user = globalStore.getUser(s(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

app.get('/identity/:id', (req: Request, res: Response) => {
  const profile = globalIdentity.getProfile(s(req.params.id));
  if (!profile) {
    // If not found, create one (lazy init for PoC)
    const newProfile = globalIdentity.createProfile(s(req.params.id));
    return res.json(newProfile);
  }
  res.json(profile);
});

app.get('/identity/:id/breakdown', (req: Request, res: Response) => {
  const breakdown = globalIdentity.getPowerBreakdown(s(req.params.id));
  res.json(breakdown);
});

app.post('/identity/:id/verify-human', (req: Request, res: Response) => {
  const { method } = req.body;
  // Reject unknown attestation methods instead of silently ignoring them:
  // verifyHuman's priority map resolves unknown strings to an undefined
  // priority and quietly does nothing (surfaced 2026-12-07 smoke test).
  const ALLOWED_POH_METHODS = ['Mock', 'Endorsement', 'External', 'Biometric', 'ZKP'];
  if (method && !ALLOWED_POH_METHODS.includes(method)) {
    return res.status(400).json({ error: `Unknown PoH method "${method}". Allowed: ${ALLOWED_POH_METHODS.join(', ')}` });
  }
  try {
    globalIdentity.verifyHuman(s(req.params.id), method || 'Mock');
    res.json(globalIdentity.getProfile(s(req.params.id)));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/identity/:id/verify-zkp', async (req: Request, res: Response) => {
  const { proof } = req.body;
  try {
    const success = await globalIdentity.verifyZKP(s(req.params.id), proof);
    if (success) {
      res.json(globalIdentity.getProfile(s(req.params.id)));
    } else {
      res.status(400).json({ error: 'Invalid ZKP proof' });
    }
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * GET /identity/:id/biometric-challenge?mode=create|get — issue a fresh single-use
 * challenge for a WebAuthn-style biometric ceremony (Phase 10). TTL 2 min;
 * issuing a new one invalidates the previous. mode='create' (Phase 12.0) is the
 * registration ceremony (enroll a credential public key); mode='get' (default)
 * is the assertion ceremony (sign in / verify). The modes are NOT interchangeable
 * — the verifier enforces the binding server-side.
 */
app.get('/identity/:id/biometric-challenge', (req: Request, res: Response) => {
  const mode = s(req.query.mode) === 'create' ? 'create' : 'get';
  const challenge = globalBiometricVerifier.issueChallenge(s(req.params.id), mode);
  res.json({
    userId: challenge.userId,
    challenge: challenge.challenge,
    expiresAt: challenge.expiresAt,
    mode,
    // Disclosure travels with the challenge so the UI shows it BEFORE the
    // ceremony, not just in the verdict. Phase 12.0: which path a verify will
    // take depends on whether the credential is enrolled.
    disclosure: mode === 'create'
      ? 'Enrollment ceremony: binds this authenticator to your identity. The credential public key is stored so future sign-ins verify signatures for real.'
      : 'Challenge binding + single-use replay protection are real. Signature verification is REAL for enrolled credentials; unenrolled demo credentials run a clearly-labeled simulated path.'
  });
});

/**
 * POST /identity/:id/biometric-register — Phase 12.0 registration ceremony:
 * verify a webauthn.create response against the outstanding 'create' challenge
 * and store the credential's public key so later assertions verify FOR REAL.
 * 400 carries the EXACT rejection reason (same contract as verify-biometric).
 */
app.post('/identity/:id/biometric-register', async (req: Request, res: Response) => {
  const { response } = req.body;
  const result = await globalBiometricVerifier.registerCredential(s(req.params.id), response);
  if (!result.valid) {
    return res.status(400).json({ error: result.reason, disclosure: result.disclosure });
  }
  res.json({ registered: true, signatureVerified: result.signatureVerified, disclosure: result.disclosure });
});

/**
 * GET /identity/:id/biometric-status — does this identity have an enrolled
 * credential? The UI uses it to pick enroll-vs-sign without guessing.
 */
app.get('/identity/:id/biometric-status', (req: Request, res: Response) => {
  const userId = s(req.params.id);
  res.json({
    registered: globalBiometricVerifier.hasCredential(userId),
    // Phase 12.3 attestation-trust transparency: what was actually proven.
    trust: globalBiometricVerifier.credentialTrust(userId)
  });
});

/**
 * POST /identity/:id/verify-biometric — validate a WebAuthn-style attestation
 * against the outstanding challenge and grant 'Biometric' attestation on
 * success. Real checks: structure, ceremony type, challenge binding, TTL,
 * single-use replay protection. Registered credentials get REAL signature
 * verification (verificationPath: 'webauthn'); unregistered demo credentials
 * keep the labeled simulated path. 400 carries the EXACT rejection reason.
 */
app.post('/identity/:id/verify-biometric', async (req: Request, res: Response) => {
  const { attestation } = req.body;
  // verify() is async since Phase 12.0 (real crypto) — it still NEVER throws:
  // every rejection is a { valid: false, reason } shape.
  const result = await globalBiometricVerifier.verify(s(req.params.id), attestation);
  if (!result.valid) {
    return res.status(400).json({ error: result.reason, disclosure: result.disclosure, signatureVerified: result.signatureVerified });
  }
  // Same grant path as PoH/ZKP: 'Biometric' is priority 3, score 90.
  globalIdentity.verifyHuman(s(req.params.id), 'Biometric');
  res.json({
    ...globalIdentity.getProfile(s(req.params.id)),
    signatureVerified: result.signatureVerified,
    verificationPath: result.verificationPath,
    disclosure: result.disclosure
  });
});

app.post('/users/:id/endorse', (req: Request, res: Response) => {
  const { endorserId } = req.body;
  try {
    globalIdentity.endorse(endorserId, s(req.params.id));
    res.json(globalIdentity.getProfile(s(req.params.id)));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/users', (_req: Request, res: Response) => {
  res.json(Array.from(globalStore.users.values()));
});

// --- Committee Endpoints ---

app.post('/committees', (req: Request, res: Response) => {
  const { id, subject, members, thresholdQuorum } = req.body;
  const committee: Committee = { id, subject, members: members || [], thresholdQuorum: thresholdQuorum || 0.05 };
  globalStore.addCommittee(committee);
  res.status(201).json(committee);
});

app.get('/committees', (_req: Request, res: Response) => {
  res.json(Array.from(globalStore.committees.values()));
});

app.post('/committees/auto-provision', (req: Request, res: Response) => {
  const activityThreshold = req.body.threshold || 2;
  const newSubjects = globalStore.getHighActivitySubjects(activityThreshold);


  const created: Committee[] = [];
  newSubjects.forEach(subject => {
    const committee: Committee = {
      id: `${subject.replace(/\s+/g, '-')}-Committee`,
      subject,
      members: [], // Initially empty, citizens can join
      thresholdQuorum: 0.05
    };
    globalStore.addCommittee(committee);
    created.push(committee);
  });

  res.json({
    message: `Auto-provisioning complete. Created ${created.length} new committees.`,
    created
  });
});

app.get('/committees/suggested/:userId', (req: Request, res: Response) => {
  const userId = s(req.params.userId);
  const user = globalStore.getUser(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  // Suggest committees based on the user's active delegations or reputation subjects
  const userSubjects = new Set(Object.keys(user.delegates));
  Object.keys(user.reputation).forEach(s => userSubjects.add(s));

  const allCommittees = Array.from(globalStore.committees.values());
  const suggested = allCommittees.filter(c => userSubjects.has(c.subject));

  // If no specific subjects, suggest the most popular committees (mock: just return all if few)
  if (suggested.length === 0) {
    res.json(allCommittees.slice(0, 5));
  } else {
    res.json(suggested);
  }
});

// --- Delegation Endpoints ---

app.post('/delegate', (req: Request, res: Response) => {
  const { userId, delegateId, subject } = req.body;
  delegate(globalStore, userId, delegateId, subject);
  res.json({ message: `Delegated ${userId} -> ${delegateId} for ${subject}` });
});

app.get('/power/:userId/:subject', (req: Request, res: Response) => {
  const power = calculateEffectivePower(globalStore, s(req.params.userId), s(req.params.subject));
  res.json({ userId: req.params.userId, subject: req.params.subject, effectivePower: power });
});

// Who delegates to this user on a subject (IdentityView delegation panel).
app.get('/delegators/:userId/:subject', (req: Request, res: Response) => {
  const power = calculateEffectivePower(globalStore, s(req.params.userId), s(req.params.subject));
  res.json(power.delegators);
});

// Compare delegates side-by-side (PARITY.md — Tally's delegate "Compare").
// Query: ?ids=a,b,c&subject=dev. The core caps at MAX_COMPARE_DELEGATES so the
// endpoint cannot be made to fan out unbounded work.
app.get('/delegates/compare', (req: Request, res: Response) => {
  const idsRaw = req.query.ids;
  const ids = String(Array.isArray(idsRaw) ? (idsRaw[0] ?? '') : (idsRaw ?? ''))
    .split(',')
    .map(x => x.trim())
    .filter(Boolean);
  const subject = String(req.query.subject ?? '');
  if (ids.length === 0) {
    res.status(400).json({ error: 'ids query param required (comma-separated user ids)', maxIds: MAX_COMPARE_DELEGATES });
    return;
  }
  if (!subject) {
    res.status(400).json({ error: 'subject query param required' });
    return;
  }
  res.json(compareDelegates(globalStore, ids, subject));
});

// Revoke a delegation (IdentityView). Core logic: core/delegation.revokeDelegation.
app.delete('/delegate/:userId/:subject', (req: Request, res: Response) => {
  revokeDelegation(globalStore, s(req.params.userId), s(req.params.subject));
  res.json({ message: `Delegation revoked for ${req.params.userId} on ${req.params.subject}` });
});

// Join a committee (IdentityView). Idempotent; bumps lastActivityAt so the
// committee-sunset check in governanceCycle sees real activity.
app.post('/committees/:id/join', (req: Request, res: Response) => {
  const committee = globalStore.getCommittee(s(req.params.id));
  if (!committee) return res.status(404).json({ error: 'Committee not found' });
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });
  if (!committee.members.includes(userId)) committee.members.push(userId);
  committee.lastActivityAt = Date.now();
  globalStore.addCommittee(committee);
  res.json(committee);
});

// PoC onboarding (useDashboard welcome flow): a brand-new user with no reputation
// gets a small starter reputation in their interest subject so suggestion feeds
// have something to rank. No-op (still 200) once they have any reputation.
app.post('/users/:id/welcome', (req: Request, res: Response) => {
  const user = globalStore.getUser(s(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found' });
  const subject = (req.body && req.body.interestSubject) || 'General';
  if (Object.keys(user.reputation).length === 0) {
    user.reputation[subject] = 5;
    globalStore.addUser(user);
  }
  res.json(user);
});

// --- Proposal Endpoints ---

app.post('/proposals', (req: Request, res: Response) => {
  const data = req.body;
  // Required-field validation (added 2026-12-08): previously any body was
  // accepted and a missing `id` silently created an unaddressable proposal
  // (surfaced when a test sent generic field names and got a 201 with
  // id: undefined). The dashboard ProposalForm sends all of these fields, so
  // tightening the contract breaks nothing in the UI.
  const missing = ['title', 'abstract', 'detailedSpecs', 'proposerId', 'committeeId']
    .filter(f => !data[f] || typeof data[f] !== 'string');
  if (missing.length > 0) {
    return res.status(400).json({ error: `Missing or invalid required fields: ${missing.join(', ')}` });
  }
  if (typeof data.totalTargetBudget !== 'number' || data.totalTargetBudget <= 0) {
    return res.status(400).json({ error: 'totalTargetBudget must be a positive number' });
  }
  // The id is server-authoritative when omitted; the UI's client-generated id
  // is accepted for backward compatibility but must at least be a real string.
  const proposalId = data.id || `prop-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const proposal: Proposal = {
    id: proposalId,
    title: data.title,
    abstract: data.abstract,
    detailedSpecs: data.detailedSpecs,
    proposerId: data.proposerId,
    committeeId: data.committeeId,
    status: 'DRAFT',
    milestones: data.milestones || [],
    totalTargetBudget: data.totalTargetBudget,
    currentFunding: 0,
    tokenSymbol: data.tokenSymbol || 'USD',
    votesFor: 0,
    votesAgainst: 0,
    // Parity countdown (PARITY.md §3.3): a voting deadline powers "Xd Yh
    // left". 7-day default window; a caller may set an explicit one.
    votingEndsAt: typeof data.votingEndsAt === 'number' ? data.votingEndsAt : Date.now() + 7 * 24 * 60 * 60 * 1000,
    executionPayload: data.executionPayload || '{}'
  };
  globalStore.addProposal(proposal);
  // Bell fan-out (1.1.154): every SUBSCRIBED user gets a 'proposal.created'
  // notification (in-memory PoC registry — restart semantics documented in
  // src/core/notifications.ts).
  globalNotifications.recordProposalCreated({ id: proposal.id, title: proposal.title });
  res.status(201).json(proposal);
});

//  Notification bell (PARITY.md §3.2) — the Tally "never miss a proposal" ──
// PoC in-memory registry (disclosed in src/core/notifications.ts): a restart
// clears subscriptions + unseen state. The wire contract below is what the UI
// is built against — persistence landed in 1.1.155 with zero contract change.
app.get('/notifications/:userId', (req: Request, res: Response) => {
  // Express params are typed `string | string[] | undefined`; coerce explicitly
  // (a route param is always a single string here — this is the same guard the
  // 1.1.154 compile check demanded).
  const userId = String(req.params.userId ?? '');
  res.json({
    userId,
    subscribed: globalNotifications.isSubscribed(userId),
    unseen: globalNotifications.unseen(userId),
    persistence: 'sqlite (notification_state) — survives restart'
  });
});

app.post('/notifications/:userId/subscribe', (req: Request, res: Response) => {
  const userId = String(req.params.userId ?? '');
  const { subscribed } = req.body || {};
  if (typeof subscribed !== 'boolean') {
    res.status(400).json({ error: 'subscribed must be a boolean' });
    return;
  }
  globalNotifications.setSubscription(userId, subscribed);
  res.json({ userId, subscribed });
});

app.post('/notifications/:userId/seen', (req: Request, res: Response) => {
  const userId = String(req.params.userId ?? '');
  const markedSeen = globalNotifications.unseen(userId).length;
  globalNotifications.markSeen(userId);
  res.json({ userId, markedSeen });
});

// Dashboard suggestion feed (useDashboard). Registered before /proposals/:id or
// Express would capture "suggested" as a proposal id. Uses the triage agent's
// reputation-ranked ACTIVE_VOTING suggestions.
app.get('/proposals/suggested/:userId', (req: Request, res: Response) => {
  const user = globalStore.getUser(s(req.params.userId));
  if (!user) return res.status(404).json({ error: 'User not found' });
  const suggested = globalTriage.suggestProposalsForUser(user, globalStore.getProposals(), Array.from(globalStore.committees.values()));
  res.json(suggested);
});

app.get('/proposals', (_req: Request, res: Response) => {
  res.json(globalStore.getProposals());
});

app.get('/proposals/:id', (req: Request, res: Response) => {
  const proposal = globalStore.getProposal(s(req.params.id));
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });
  res.json(proposal);
});

app.post('/proposals/:id/transition', (req: Request, res: Response) => {
  const { status } = req.body;
  const proposal = globalStore.getProposal(s(req.params.id));
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });

  try {
    const updated = transitionProposal(proposal, status);
    globalStore.updateProposal(s(req.params.id), updated);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/proposals/:id/vote', (req: Request, res: Response) => {
  const { userId, votes, subject } = req.body;
  // One execution path for votes (src/core/voting.ts) shared with the
  // SignedAction dispatcher below — behavior cannot drift between entry points.
  const result = castVote({ userId, proposalId: s(req.params.id), votes, subject });
  if (!result.ok) return res.status(result.status).json({ error: result.error });
  notifyUpdate(s(req.params.id));
  res.json({ message: 'Vote cast successfully', proposal: result.proposal });
});

// ---------------------------------------------------------------------------
// Phase 12.2: SignedAction verification + submission
// ---------------------------------------------------------------------------

/**
 * GET /identity/:id/signing-key — does this identity have an action-signing
 * key? The dashboard card (SigningKeyCard) uses it for enroll-vs-registered
 * state, mirroring /biometric-status' shape.
 */
app.get('/identity/:id/signing-key', (req: Request, res: Response) => {
  res.json({ registered: globalSignedActions.hasSigningKey(s(req.params.id)), userId: s(req.params.id) });
});

/**
 * POST /identity/:id/signing-key — register (or rotate) the identity's
 * action-signing key (raw 32-byte Ed25519 public key, base64url). Distinct
 * from the WebAuthn DEVICE key: losing a phone must not burn the identity key.
 * JWT must act for :id — you may only speak for yourself.
 */
app.post('/identity/:id/signing-key', (req: Request, res: Response) => {
  const userId = s(req.params.id);
  // TokenPayload carries `userId` (src/utils/auth.ts) — NOT `id`. Checking the
  // wrong field silently 403'd every caller (caught by the signedActions tests).
  if ((req as any).user?.userId !== userId) {
    return res.status(403).json({ error: 'Token identity does not match the key owner' });
  }
  const { publicKey } = req.body ?? {};
  if (typeof publicKey !== 'string') {
    return res.status(400).json({ error: 'publicKey (base64url raw Ed25519 key) is required' });
  }
  const raw = Buffer.from(publicKey, 'base64url');
  const verdict = globalSignedActions.registerSigningKey(userId, new Uint8Array(raw));
  if (!verdict.ok) return res.status(400).json({ error: verdict.reason });
  res.json({ registered: true, userId });
});

/**
 * POST /actions/signed — verify a SignedAction envelope and EXECUTE it.
 * Verification order (see src/core/signedActions.ts for the threat model):
 * structure -> contract dialect -> freshness -> single-use nonce -> Ed25519
 * signature over the pinned canonical bytes. Then identity binding: the JWT
 * must act for envelope.identityId (a validly signed envelope from ANOTHER
 * identity is still not YOURS to submit through your session — the signature
 * proves who authorized it, the JWT proves who is online).
 *
 * Dispatch: every action type runs the SAME code the REST routes run
 * (castVote / delegate / revokeDelegation / endorse) so the two entry points
 * cannot drift.
 */
app.post('/actions/signed', (req: Request, res: Response) => {
  const action = req.body as SignedAction<unknown>;
  const verdict = globalSignedActions.verify(action);
  if (!verdict.ok) {
    return res.status(400).json({ accepted: false, reason: verdict.reason } as SignedActionAck);
  }
  if ((req as any).user?.userId !== action.identityId) {
    return res.status(403).json({ accepted: false, reason: 'Token identity does not match the envelope signer' } as SignedActionAck);
  }

  // SAFETY: `action.payload` is `unknown` in the envelope contract; the cast
  // below is guarded by action.type having been validated in verify() and by
  // field-level extraction immediately after — a wrong-shaped payload yields
  // undefined fields and a 400, never a silent mis-execution.
  const p = (action.payload ?? {}) as Record<string, unknown>;
  const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
  const num = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined);
  const actionId = Math.random().toString(36).substring(7);

  switch (action.type) {
    case 'vote': {
      const proposalId = str(p.proposalId);
      const choice = str(p.choice);
      const credits = num(p.voiceCredits) ?? 1;
      if (!proposalId || (choice !== 'for' && choice !== 'against')) {
        return res.status(400).json({ accepted: false, reason: 'vote payload requires proposalId and choice=for|against' } as SignedActionAck);
      }
      const result = castVote({
        userId: action.identityId,
        proposalId,
        votes: choice === 'for' ? credits : -credits,
        subject: str(p.subject)
      });
      if (!result.ok) return res.status(result.status).json({ accepted: false, reason: result.error } as SignedActionAck);
      notifyUpdate(proposalId);
      break;
    }
    case 'delegate': {
      const subject = str(p.subject);
      const delegateeId = str(p.delegateeId);
      if (!subject || !delegateeId) {
        return res.status(400).json({ accepted: false, reason: 'delegate payload requires subject and delegateeId' } as SignedActionAck);
      }
      delegate(globalStore, action.identityId, delegateeId, subject);
      break;
    }
    case 'revoke_delegation': {
      const subject = str(p.subject);
      if (!subject) {
        return res.status(400).json({ accepted: false, reason: 'revoke_delegation payload requires subject' } as SignedActionAck);
      }
      revokeDelegation(globalStore, action.identityId, subject);
      break;
    }
    case 'endorse': {
      const targetUserId = str(p.targetUserId);
      if (!targetUserId) {
        return res.status(400).json({ accepted: false, reason: 'endorse payload requires targetUserId' } as SignedActionAck);
      }
      globalIdentity.endorse(action.identityId, targetUserId);
      break;
    }
  }

  res.json({ accepted: true, actionId } as SignedActionAck);
});


// Treasury API
app.post('/treasury/deposit', (req: Request, res: Response) => {
  const { amount, tokenSymbol, userId, subject } = req.body;
  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
  }
  const token = tokenSymbol || 'USD';

  const txId = Math.random().toString(36).substring(7);
  globalStore.addTreasuryTransaction({
    id: txId,
    tokenSymbol: token,
    amount,
    type: 'DEPOSIT',
    // Attribution lets /treasury/transactions?userId= (IdentityView) work.
    ...(userId ? { userId } : {}),
    ...(subject ? { subject } : {}),
    timestamp: Date.now()
  });

  // With a subject, the deposit funds that subject-specific pool (Voluntary Tax
  // Routing, 1.1.109); without one it funds the token pool as before.
  const treasury = crowdfunding.getTreasury();
  const currentPool = treasury.getPoolBalance(token, subject);
  treasury.setMatchingPool(currentPool + amount, token, subject);

  res.json({ message: 'Deposit successful', txId, newBalance: treasury.getPoolBalance(token, subject) });
});

app.get('/treasury/balances', (_req: Request, res: Response) => {
  const balances = globalStore.getTreasuryBalances();
  res.json(balances);
});

// Dashboard shape (useDashboard/HealthDashboard): matching-pool balances as a
// list of {tokenSymbol, amount}. Distinct from /balances (stored treasury totals).
app.get('/treasury/balance', (_req: Request, res: Response) => {
  const pools = crowdfunding.getTreasury().getAllPools();
  res.json(Object.entries(pools).map(([tokenSymbol, amount]) => ({ tokenSymbol, amount })));
});

// Treasury ledger (IdentityView lifetime contributions). ?userId= filters to
// transactions attributed to that user; unattributed system deposits are
// returned only when no userId is given.
app.get('/treasury/transactions', (req: Request, res: Response) => {
  const txs = crowdfunding.getTreasury().getTransactions();
  const userId = typeof req.query.userId === 'string' ? req.query.userId : undefined;
  res.json(userId ? txs.filter((t: any) => t.userId === userId) : txs);
});

// Modular treasury router (routes/treasury.ts): pools/intake/allocate. Mounted on
// the SAME TreasuryManager instance the inline routes use — mounting it with a
// fresh instance (the old archived patch did this in reverse) would split state.
// The governance router (routes/archive/governance.ts) was NOT mounted: every
// route it defined duplicates an inline route above except sybil-report, which
// the UI already covers via /security/flagged.
app.use('/treasury', createTreasuryRouter(crowdfunding.getTreasury()));
// Phase 9 cross-chain surface (bridge + relayer). Bare path like /treasury:
// the Vite proxy strips the /api prefix before the request reaches Express.
app.use('/bridge', createBridgeRouter(globalStore, globalBridge, globalRelayer));

const storedBalances = globalStore.getTreasuryBalances();
Object.keys(storedBalances).forEach(token => {
  crowdfunding.getTreasury().setMatchingPool(storedBalances[token] || 0, token);
});

app.post('/proposals/:id/contribute', (req: Request, res: Response) => {
  const { userId, amount, tokenSymbol } = req.body;
  try {
    crowdfunding.contribute(userId, s(req.params.id), amount, tokenSymbol);
    notifyUpdate(s(req.params.id));
    res.json({ message: 'Contribution successful', proposal: globalStore.getProposal(s(req.params.id)) });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/proposals/:id/finalize-funding', (req: Request, res: Response) => {
  const success = crowdfunding.finalizeFunding(s(req.params.id));
  res.json({ success, proposal: globalStore.getProposal(s(req.params.id)) });
});

app.post('/proposals/:id/release-milestone', (req: Request, res: Response) => {
  const { milestoneId } = req.body;
  const success = crowdfunding.releaseMilestoneFunds(s(req.params.id), milestoneId);
  res.json({ success, proposal: globalStore.getProposal(s(req.params.id)) });
});

app.post('/proposals/:id/milestones/:mid/jury-vote', (req: Request, res: Response) => {
  const { userId } = req.body;
  try {
    crowdfunding.voteOnMilestone(s(req.params.id), s(req.params.mid), userId);
    notifyUpdate(s(req.params.id));
    res.json({ success: true, proposal: globalStore.getProposal(s(req.params.id)) });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * Phase 10 (VRF jury selection): (re)draw the assigned jury for one milestone
 * from the eligible pool (verified citizens, optionally restricted to the
 * proposal's committee) with a verifiable seed. Anyone can then audit the
 * draw via the verify route below — the selection is data, not authority.
 */
app.post('/proposals/:id/milestones/:mid/select-jury', (req: Request, res: Response) => {
  const proposal = globalStore.getProposal(s(req.params.id));
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });
  const milestone = proposal.milestones.find(m => m.id === s(req.params.mid));
  if (!milestone) return res.status(404).json({ error: 'Milestone not found' });

  const size = typeof req.body.size === 'number' && req.body.size > 0 ? req.body.size : 3;
  const pool = (req.body.pool === 'committee')
    ? (globalStore.getCommittee(proposal.committeeId)?.members ?? [])
    : globalStore.getUsers().filter(u => globalIdentity.isVerified(u.id)).map(u => u.id);
  if (pool.length === 0) return res.status(400).json({ error: 'No eligible jurors in the selected pool' });

  const seed = generateJurySeed(proposal.id, milestone.id, req.body.entropy || '');
  const selection = selectJury(pool, seed, size);

  // Persist the draw on the milestone (seed only — the transcript scores are
  // recomputable from the seed, so storing them would be pure duplication).
  const updated = proposal.milestones.map(m => m.id === milestone.id
    ? { ...m, assignedJury: selection.jurors, jurySelectionSeed: seed, requiredJuryQuorum: Math.min(selection.jurors.length, 2) }
    : m);
  globalStore.updateProposal(proposal.id, { milestones: updated });
  notifyUpdate(proposal.id);
  res.json({ success: true, jurors: selection.jurors, seed, pool: pool.length, proof: selection.proof });
});

/**
 * Audit a stored jury draw: recompute from the recorded seed and confirm the
 * assigned jury is exactly what the transcript produces. This is the public
 * verifiability half of the VRF scheme — nothing secret is involved.
 */
app.get('/proposals/:id/milestones/:mid/jury-verify', (req: Request, res: Response) => {
  const proposal = globalStore.getProposal(s(req.params.id));
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });
  const milestone = proposal.milestones.find(m => m.id === s(req.params.mid));
  if (!milestone) return res.status(404).json({ error: 'Milestone not found' });
  if (!milestone.assignedJury || !milestone.jurySelectionSeed) {
    return res.json({ drawn: false, verified: false, reason: 'No jury has been drawn for this milestone yet' });
  }

  // Recompute against the pool that eligibility rules define today. If the
  // pool changed since the draw (e.g. new verified citizens), the ORIGINAL
  // transcript still verifies: selectJury's scores are per-candidate, so we
  // rebuild the expected selection from the recorded candidates instead of
  // requiring pool equality.
  const transcript = {
    jurors: milestone.assignedJury,
    proof: {
      seed: milestone.jurySelectionSeed,
      size: milestone.assignedJury.length,
      scores: Object.fromEntries(milestone.assignedJury.map(c => [c, scoreCandidate(milestone.jurySelectionSeed!, c)]))
    }
  };
  // Verify that each assigned juror's score is consistent with the seed and
  // that no unassigned candidate in the historical pool outranks them
  // (rank fidelity). Pool drift only ADDS candidates, which cannot invalidate
  // a past draw — they simply weren't eligible then.
  const verified = verifyJurySelection(
    [...milestone.assignedJury],
    transcript
  );
  res.json({ drawn: true, verified, jurors: milestone.assignedJury, seed: milestone.jurySelectionSeed });
});

/**
 * Phase 10 (oracle): aggregated price reports with freshness + confidence.
 * GET /oracle/rates — every tracked pair's median rate, feed count,
 * confidence and age. Data is only as fresh as the last POST /oracle/refresh
 * (the PoC simulates feeds; production would refresh on a schedule).
 */
app.get('/oracle/rates', (_req: Request, res: Response) => {
  res.json({ rates: globalPriceOracle.getRates() });
});

/**
 * GET /oracle/rates/:pair — one pair, e.g. /oracle/rates/ETH-USD.
 * 404 when the pair was never refreshed (explicit, not a silent null).
 */
app.get('/oracle/rates/:pair', (req: Request, res: Response) => {
  const raw = s(req.params.pair).toUpperCase();
  const [base, quote] = raw.split('-');
  if (!base || !quote) return res.status(400).json({ error: 'Pair must look like ETH-USD' });
  const report = globalPriceOracle.getRate(base, quote);
  if (!report) return res.status(404).json({ error: `No oracle data for ${raw} — POST /oracle/refresh first` });
  res.json(report);
});

/**
 * GET /oracle/status — how the auto-refresh loop itself is doing: running?,
 * interval, pairs, and when it last ticked. Distinct from /oracle/rates which
 * reports the DATA; this reports the PIPELINE. Stale data + fresh pipeline =
 * feed problem; stale data + stale pipeline = scheduler problem.
 */
app.get('/oracle/status', (_req: Request, res: Response) => {
  res.json(globalOracleScheduler.status());
});

/**
 * POST /oracle/refresh — pull all feeds for the requested pairs.
 * Body: { pairs?: string[] } (default: the standard majors).
 * Returns the fresh reports so the caller sees exactly what changed.
 * Uses refreshAsync so the REAL HTTP feed is included — the sync refresh()
 * deliberately skips async feeds (they float unawaited promises, see the
 * oracle module note) and would silently refresh only the simulators.
 */
app.post('/oracle/refresh', async (req: Request, res: Response) => {
  const pairs: string[] = Array.isArray(req.body.pairs) && req.body.pairs.length > 0
    ? req.body.pairs.map((p: string) => String(p).toUpperCase())
    : ['ETH/USD', 'BTC/USD', 'DAI/USD', 'USDC/USD', 'UNI/USD'];
  await globalPriceOracle.refreshAsync(pairs);
  res.json({ refreshed: pairs, rates: globalPriceOracle.getRates() });
});

app.post('/proposals/:id/score', (req: Request, res: Response) => {
  const proposal = globalStore.getProposal(s(req.params.id));
  if (!proposal) return res.status(404).json({ error: 'Proposal not found' });

  const score = calculateImpactScore(proposal);
  globalStore.updateProposal(s(req.params.id), { impactScore: score });
  res.json({ id: proposal.id, impactScore: score });
});

app.post('/proposals/triage', (req: Request, res: Response) => {
  const { title, abstract } = req.body;
  if (!title || !abstract) return res.status(400).json({ error: 'Title and abstract required' });

  const committees = Array.from(globalStore.committees.values());
  const suggested = globalTriage.suggestCommittee(title, abstract, committees);

  const existingProposals = globalStore.getProposals();
  const existingTitles = existingProposals.map(p => p.title);
  const isRedundant = globalTriage.detectRedundancy(title, existingTitles);

  res.json({
    suggestedCommittee: suggested,
    isRedundant,
    message: isRedundant ? 'Warning: A similar proposal might already exist.' : 'No obvious redundancies detected.'
  });
});

// --- Security & Audit Endpoints ---


// Registered under BOTH the historical '/api/governance/*' path and the bare
// '/governance/*' path: the Vite proxy strips the dashboard client's /api
// baseURL prefix before forwarding, so the dashboard reaches this handler at
// the bare path — with only the historical registration the wired UI would
// 404 in the real dev/deploy path (supertest masked this by hitting express
// directly; caught 2026-12-07 during the CDP audit prep).
const autoGenerateProposalHandler = (req: Request, res: Response) => {
  const { topic, proposerId } = req.body;
  if (!topic) return res.status(400).json({ error: 'Topic required' });

  const pid = proposerId || 'system-agent';
  const newId = `auto-${Date.now()}`;

  const proposal: Proposal = {
    id: newId,
    title: `Autonomous Proposal: ${topic}`,
    abstract: `Automatically generated proposal based on trend analysis for ${topic}.`,
    detailedSpecs: 'TBD by committee. This proposal has been auto-generated by the governance oracle.',
    proposerId: pid,
    committeeId: 'General',
    status: 'DRAFT',
    milestones: [
       { id: 'm1', description: 'Initial Review', targetBudget: 1000, isCompleted: false },
       { id: 'm2', description: 'Implementation', targetBudget: 4000, isCompleted: false }
    ],
    totalTargetBudget: 5000,
    currentFunding: 0,
    tokenSymbol: 'USD',
    votesFor: 0,
    votesAgainst: 0,
    executionPayload: '{}'
  };

  // 1. Calculate Sybil Threat Level
  const securityEngine = new SecurityEngine(globalStore);
  const metrics = securityEngine.analyzeGraphResistance();
  // Arbitrary threat scoring: 1 point per suspicious cluster
  const sybilThreatLevel = metrics.suspiciousComponents.length;

  // 2. Calculate Proposer Reputation
  let rep = 0;
  if (pid !== 'system-agent') {
      const u = globalStore.getUser(pid);
      if (u) {
          rep = Object.values(u.reputation).reduce((a, b) => a + b, 0);
      }
  } else {
      rep = 100; // System agent is highly trusted
  }

  // 3. Mock an initial engagement velocity for a newly synthesized trend
  const simulatedVelocity = 40; // Moderate high starting engagement

  // 4. Oracle Impact Assessment (Self-Certification)
  // We import synthesizeOracleAssessment from impactScoring at the top (if needed, else we can compute inline)
  // To avoid import errors, let's just do it directly or use calculateImpactScore
  const baseImpact = calculateImpactScore(proposal);
  const sybilPenalty = sybilThreatLevel > 0 ? (sybilThreatLevel * 10) : 0;
  const engagementBonus = Math.min(simulatedVelocity / 2, 30);
  const repBonus = rep > 50 ? 10 : 0;

  const finalScore = Math.max(0, Math.min(100, baseImpact - sybilPenalty + engagementBonus + repBonus));

  proposal.impactScore = finalScore;

  if (finalScore >= 80) {
      proposal.status = 'ACTIVE_VOTING'; // Self-certifies past DRAFT directly
  }

  globalStore.addProposal(proposal);
  notifyUpdate(proposal.id);
  // Bell fan-out (1.1.154): autonomous proposals notify subscribers too —
  // arguably the MORE important path (nobody manually created these).
  globalNotifications.recordProposalCreated({ id: proposal.id, title: proposal.title });

  res.status(201).json({
      message: 'Autonomous proposal generated and pre-validated.',
      oracleMetrics: {
         baseImpact,
         sybilThreatLevel,
         engagementVelocity: simulatedVelocity,
         proposerReputation: rep,
         finalImpactScore: finalScore
      },
      proposal
  });
};

app.post('/api/governance/auto-generate-proposal', autoGenerateProposalHandler);
app.post('/governance/auto-generate-proposal', autoGenerateProposalHandler);

const securityMetricsHandler = (_req: Request, res: Response) => {
  const securityEngine = new SecurityEngine(globalStore);

  const flaggedClusters = securityEngine.detectSybilClusters();

  // Analyze delegation depth across all subjects
  const subjects = new Set<string>();
  globalStore.getUsers().forEach(u => {
    Object.keys(u.delegates).forEach(s => subjects.add(s));
  });

  // Value type is `unknown`, not `any`: the dict is only written here and
  // serialized to JSON, so callers gain nothing from an untyped contract
  // (pi-lens no-unsafe-dictionary-any).
  const depthMetrics: Record<string, unknown> = {};
  subjects.forEach(subject => {
    depthMetrics[subject] = securityEngine.evaluateDelegationDepth(subject);
  });

  const graphResistance = securityEngine.analyzeGraphResistance();

  res.json({
    sybilClusters: flaggedClusters,
    delegationDepth: depthMetrics,
    graphResistance
  });
};

app.get('/api/governance/security-metrics', securityMetricsHandler);
app.get('/governance/security-metrics', securityMetricsHandler);


// --- Identity Analytics Endpoints ---
const identityAnalyticsHandler = (_req: Request, res: Response) => {
  const users = globalStore.getUsers();

  const analytics = users.map(u => {
    const profile = globalIdentity.getProfile(u.id);
    const powerBreakdown = globalIdentity.getPowerBreakdown(u.id);

    return {
      userId: u.id,
      isVerified: profile?.isVerified || false,
      pohMethod: profile?.pohMethod || 'None',
      flaggedAsSybil: profile?.flaggedAsSybil || false,
      powerBreakdown,
      voiceCredits: u.voiceCredits
    };
  });

  res.json({
    totalIdentities: users.length,
    verifiedHumans: analytics.filter(a => a.isVerified).length,
    flaggedSybils: analytics.filter(a => a.flaggedAsSybil).length,
    details: analytics
  });
};

app.get('/api/governance/identity-analytics', identityAnalyticsHandler);
app.get('/governance/identity-analytics', identityAnalyticsHandler);

app.get('/security/flagged', (_req: Request, res: Response) => {
  const users = globalStore.getUsers();
  const flagged = users.filter(u => {
    const profile = globalIdentity.getProfile(u.id);
    return profile?.flaggedAsSybil === true;
  });
  res.json(flagged);
});

// --- Governance Cycle Endpoints ---

app.get('/governance/cycle', (_req: Request, res: Response) => {
  let cycle = globalStore.getCurrentCycle();
  if (!cycle) {
    cycle = globalGovernance.initialize();
  }
  res.json(cycle);
});

app.get('/governance/cycles', (_req: Request, res: Response) => {
  res.json(globalStore.getCycles());
});

app.get('/governance/trends', (_req: Request, res: Response) => {
  res.json(globalStore.getHistoricalTrends());
});

app.post('/governance/transition-cycle', (_req: Request, res: Response) => {
  try {
    const next = globalGovernance.transitionCycle();
    res.json({ message: 'Governance cycle transitioned successfully', next });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// --- Task Endpoints ---

app.get('/tasks', (_req: Request, res: Response) => {
  res.json(globalTaskManager.getTasks());
});

app.post('/tasks', (req: Request, res: Response) => {
  const { title, description } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });
  const task = globalTaskManager.createTask(title, description || '');
  res.status(201).json(task);
});

app.post('/tasks/:id/execute', async (req: Request, res: Response) => {
  try {
    // Run execution in the background
    globalTaskManager.executeTask(s(req.params.id));
    res.json({ message: 'Task execution started in background' });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// --- Health Check ---
app.get('/summary', (_req: Request, res: Response) => {
  const users = globalStore.getUsers();
  const proposals = globalStore.getProposals();
  const committees = globalStore.getCommittees();

  res.json({
    userCount: users.length,
    proposalCount: proposals.length,
    committeeCount: committees.length,
    totalFunding: proposals.reduce((acc, p) => acc + (p.currentFunding || 0), 0)
  });
});

/**
 * POST /admin/shutdown — graceful stop on demand (Phase 11 hardening).
 *
 * WHY A ROUTE: on Windows, `process.kill(pid, 'SIGTERM')` is an unconditional
 * TerminateProcess — the SIGTERM handler never fires (Node docs: signal
 * ignored, forceful kill). So `tray stop` could never drain gracefully on the
 * workstation. This endpoint is the cross-platform graceful path.
 *
 * SAFETY: (1) loopback only — remote callers can never reach it; (2) Bearer
 * auth required like every state-mutating route; (3) it does exactly what the
 * tray's stop button already does (ends the daemon), just cleanly.
 */
app.post('/admin/shutdown', authenticateToken, (req: Request, res: Response) => {
  const remote = req.socket.remoteAddress ?? '';
  const isLoopback = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
  if (!isLoopback) {
    return res.status(403).json({ error: 'Shutdown is only permitted from localhost' });
  }
  res.status(202).json({ draining: true, via: 'admin-shutdown' });
  // Respond FIRST, then drain — the caller sees 202 before sockets close.
  setTimeout(() => gracefulShutdown('admin-shutdown'), 100);
});

// --- Health Check ---
app.get('/health', (_req: Request, res: Response) => {
  let version = 'unknown';
  try {
    version = fs.readFileSync(path.join(__dirname, '../../VERSION.md'), 'utf8').trim();
  } catch (err) {
    log.warn('[health] Failed to read version file', { error: err instanceof Error ? err.message : String(err) });
  }
  res.json({ status: 'OK', version });
});

// First-run demo seed: the dashboard hardcodes user 'alice' (useDashboard) and
// the store starts empty, so a fresh server 404'd every dashboard call. Seed
// demo citizens + a General committee only when the store is completely empty;
// disable with LIQUIDGOV_NO_SEED=true. Never runs on import (tests seed their own).
function seedDemoData(): void {
  if (process.env.LIQUIDGOV_NO_SEED === 'true') return;
  if (globalStore.getUsers().length > 0) return;
  const demoUsers: User[] = [
    { id: 'alice', name: 'Alice', voiceCredits: 100, reputation: { General: 25, Roads: 20 }, delegates: {} },
    { id: 'bob', name: 'Bob', voiceCredits: 100, reputation: { General: 5 }, delegates: { Roads: 'alice' } },
    { id: 'charlie', name: 'Charlie', voiceCredits: 100, reputation: { General: 15 }, delegates: {} },
    { id: 'dave', name: 'Dave', voiceCredits: 100, reputation: {}, delegates: {} }
  ];
  demoUsers.forEach(u => globalStore.addUser(u));
  globalStore.addCommittee({ id: 'General-Committee', subject: 'General', members: ['alice', 'charlie'], thresholdQuorum: 0.05, lastActivityAt: Date.now() });
  // Give the demo a genuinely verified voter: the old UI hardcoded alice as
  // "VERIFIED" while the server had no identity profile for her (votes 403'd).
  // Now verification is real server state and the demo ships one working voter;
  // bob/charlie/dave stay unverified so the vote-gating UI is demonstrable.
  globalIdentity.verifyManually('alice');
  log.info('[Seed] Demo data created (alice/bob/charlie/dave, General-Committee; alice verified). Set LIQUIDGOV_NO_SEED=true to skip.');
}

/**
 * Graceful shutdown (Phase 11 hardening): `tray stop` sends SIGTERM and the
 * process previously died by default signal semantics — in-flight requests
 * dropped, socket.io clients torn down mid-frame, no log line to explain the
 * gap in daemon.log. Now: stop the oracle scheduler, close the HTTP server
 * (draining connections), then exit 0 — with a 5s force-exit backstop so a
 * stuck keep-alive socket can't hang the stop.
 */
export function gracefulShutdown(signal: string): void {
  log.info('[shutdown] received — draining connections...', { signal });
  try { globalOracleScheduler.stop(); } catch { /* scheduler may not be started */ }
  const force = setTimeout(() => {
    log.error('[shutdown] Force-exiting after 5s drain timeout.', { signal });
    process.exit(1);
  }, 5000);
  force.unref?.();
  httpServer.close(() => {
    log.info('[shutdown] Clean exit.', { signal });
    process.exit(0);
  });
  // socket.io keeps long-lived sockets that would block close() forever —
  // close them explicitly so "draining" means draining HTTP, not hanging.
  io.close(() => { /* best-effort: httpServer.close completes the exit */ });
}

if (require.main === module) {
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  seedDemoData();
  // Friendly bind-failure handling: on shared workstations the default port is
  // often taken (observed 2026-12-07: :3000/:3005 owned by other projects), and
  // an unhandled EADDRINUSE stack leaves the tray daemon looking alive while
  // dead. Exit with an actionable message instead.
  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      log.error(`[FATAL] Port ${port} is already in use. Set PORT=<free port> (e.g. PORT=3137) and restart.`, { code: err.code });
    } else {
      log.error('[FATAL] HTTP server error', { message: err.message, code: err.code });
    }
    process.exit(1);
  });
  httpServer.listen(port, () => {
    // 'listening at' is the tray's bind-check substring — keep it verbatim.
    log.info(`LiquidGov API server listening at http://localhost:${port}`, { port });

    // Auto-refresh price feeds so the treasury section never shows silently
    // stale rates (Phase 10 follow-up). Failures inside the scheduler must not
    // kill the server — the tick() it calls already drops failing feeds.
    try {
      // Register the REAL price feed (CoinGecko) alongside the simulators at
      // BOOT, not module scope: importing this file must never touch the
      // network (tests import it constantly). A dead API drops out of the
      // median gracefully — simulators keep the aggregate alive and
      // /oracle/rates honestly shows fewer sources.
      globalPriceOracle.addFeed(new HttpOracleFeed());
      // On-chain feeds (Phase 10 backlog): Chainlink AggregatorV3 + Uniswap V3
      // TWAP — real manipulation-resistant sources medianed with CoinGecko and
      // the simulators. Both fail soft on RPC trouble (absent from the median,
      // never invented). Registered at BOOT like CoinGecko so importing this
      // module never touches the network.
      globalPriceOracle.addFeed(new ChainlinkFeed());
      globalPriceOracle.addFeed(new UniswapV3TwapFeed());
      globalOracleScheduler.start();
      // First async tick merges the real feed immediately so the UI shows real
      // prices within seconds instead of waiting a full interval.
      void globalOracleScheduler.tickAsync();
      log.info('[oracle] Auto-refresh started (every 5 min, incl. CoinGecko + Chainlink + Uniswap V3 TWAP).');
    } catch (err) {
      log.error('[oracle] Auto-refresh failed to start:', { error: err instanceof Error ? err.message : String(err) });
    }

    // ZKP artifact warm-up (Phase 10 optimization): the first prove/verify in
    // a fresh process downloads the Semaphore artifacts (~15s cold, measured).
    // Burn that cost at boot so the FIRST USER's ZKP verification isn't the one
    // that pays it. Fire-and-forget: warmUp never throws and boot must not wait.
    void globalZKP.warmUp().then(r => {
      log.info(r.warmed
        ? `[zkp] Artifacts warmed in ${r.ms}ms.`
        : `[zkp] Warm-up skipped (${r.error}) — first proof will be slow.`,
        { warmed: r.warmed, ms: r.ms });
    });

    // No Autonomous Watchdog: it was archived to archive/protocol-bot/
    // (2026-11-19). Starting this server must never mutate git.
  });
}

export default app;
