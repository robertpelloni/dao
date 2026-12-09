/**
 * Log rotation (moved from scripts/tray.ts into src/ so tests import it from
 * a module EVERY analysis context resolves — the tests→scripts import kept
 * tripping module-resolution in tooling even though the project tsc was
 * clean. The CLI now consumes this tested helper instead of owning it).
 *
 * WHY ROTATION AT ALL: daemon.log is opened in append mode and grows without
 * limit. One generation is kept — the log is a debugging aid, not an archive;
 * real retention belongs to logrotate/journald in a managed deployment.
 */
import * as fs from 'fs';
import * as path from 'path';

export function rotateLogIfOversized(filePath: string, maxBytes: number): void {
  try {
    if (!fs.existsSync(filePath) || fs.statSync(filePath).size < maxBytes) return;
    const rotated = `${filePath}.1`;
    if (fs.existsSync(rotated)) fs.unlinkSync(rotated);
    fs.renameSync(filePath, rotated);
    console.log(`[log-rotation] ${path.basename(filePath)} -> ${path.basename(rotated)} (exceeded ${Math.round(maxBytes / 1024)}KB).`);
  } catch {
    // Rotation is best-effort: a locked/unrenamable log must never block a
    // daemon start (Windows can hold the file handle if a watcher is open).
  }
}
