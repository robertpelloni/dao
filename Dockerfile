# LiquidGov API — production image (Phase 11 hardening pass 2).
#
# WHY THIS SHAPE: the old Dockerfile ran `npx tsc` (tsconfig.json has NO
# rootDir), producing dist/src/api/server.js — a DIFFERENT layout than the
# local build (tsconfig.build.json, rootDir ./src → dist/api/server.js). One
# wrong CMD path away from a broken image, and impossible to smoke-test the
# container against local scripts. Now the image uses the SAME verified build
# (`npm run build:backend`) and the same entry path as `scripts/tray.ts`.
FROM node:20-slim

WORKDIR /app

# better-sqlite3 is a native module — needs a toolchain to compile the binding.
# apt-get clean (not a blanket rm) keeps the layer tidy within policy.
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    make \
    g++ \
    && apt-get clean

COPY package*.json ./
# npm ci (not install): reproducible installs from the lockfile. Full
# devDependencies are needed because the build runs tsc (a devDep).
RUN npm ci

COPY . .

# SAME build as local dev/release (tsconfig.build.json → dist/api/server.js).
RUN npm run build:backend

EXPOSE 3000

# Healthcheck on the /health route (which reports the VERSION.md version).
# staging compose already had one; the image now carries it for every runtime.
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/api/server.js"]
