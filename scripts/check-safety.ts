/**
 * Safety scanner (FR-SAF-003, docs/21 §2).
 *
 * Fails the build when the codebase contains anything that could sign or send a real
 * transaction, or that looks like key material. This is a backstop to the ESLint bans:
 * it also covers string-based RPC calls and files that ESLint does not parse.
 *
 * Usage: node scripts/check-safety.ts
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';

export interface Violation {
  /** Path relative to the scan root, with forward slashes. */
  file: string;
  line: number;
  rule: string;
  excerpt: string;
}

export interface ScanOptions {
  /** Paths in violations are reported relative to this directory. */
  root: string;
  /** File extensions whose contents are scanned. */
  extensions: string[];
  /** Root-relative paths that are exempt, each with a documented reason at the call site. */
  allowlist: string[];
  /** Root-relative path prefixes that are never scanned. */
  excludePrefixes?: string[];
}

interface ContentRule {
  id: string;
  pattern: RegExp;
}

const LINE_RULES: ContentRule[] = [
  { id: 'send-transaction', pattern: /\bsendTransaction\b/ },
  { id: 'send-raw-transaction', pattern: /\bsendRawTransaction\b/ },
  { id: 'simulate-transaction', pattern: /\bsimulateTransaction\b/ },
  { id: 'request-airdrop', pattern: /\brequestAirdrop\b/ },
  { id: 'keypair', pattern: /\bKeypair\b/ },
  { id: 'generate-key-pair-signer', pattern: /\bgenerateKeyPairSigner\b/ },
  { id: 'create-key-pair-signer', pattern: /\bcreateKeyPairSigner\w*/ },
  { id: 'sign-transaction', pattern: /\bsignTransaction\b/ },
  { id: 'mnemonic', pattern: /\b(mnemonic|bip39)\b/i },
];

/** A JSON-style array of 64 small integers: the shape of a serialized Solana secret key. */
const SECRET_KEY_ARRAY = /\[\s*(?:\d{1,3}\s*,\s*){63}\d{1,3}\s*,?\s*\]/g;

/** File names that suggest key material, regardless of contents. */
const FORBIDDEN_FILE_NAMES = [/^id\.json$/, /\.keypair\.json$/, /^wallet.*\.json$/];

const SKIPPED_DIRS = new Set(['node_modules', 'dist', 'coverage', '.lint-probes', '.git']);

function toPosix(path: string): string {
  return path.split(sep).join('/');
}

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (!SKIPPED_DIRS.has(entry)) yield* walk(full);
    } else {
      yield full;
    }
  }
}

function lineOf(text: string, index: number): number {
  return text.slice(0, index).split('\n').length;
}

function scanContent(file: string, text: string): Violation[] {
  const violations: Violation[] = [];
  text.split('\n').forEach((lineText, i) => {
    for (const rule of LINE_RULES) {
      if (rule.pattern.test(lineText)) {
        violations.push({
          file,
          line: i + 1,
          rule: rule.id,
          excerpt: lineText.trim().slice(0, 120),
        });
      }
    }
  });
  for (const match of text.matchAll(SECRET_KEY_ARRAY)) {
    violations.push({
      file,
      line: lineOf(text, match.index),
      rule: 'secret-key-array',
      excerpt: match[0].slice(0, 40) + '…',
    });
  }
  return violations;
}

export function scan(dirs: string[], options: ScanOptions): Violation[] {
  const allow = new Set(options.allowlist);
  const excluded = options.excludePrefixes ?? [];
  const violations: Violation[] = [];
  for (const dir of dirs) {
    for (const full of walk(dir)) {
      const file = toPosix(relative(options.root, full));
      if (allow.has(file) || excluded.some((p) => file.startsWith(p))) continue;
      const name = basename(full);
      if (FORBIDDEN_FILE_NAMES.some((p) => p.test(name))) {
        violations.push({ file, line: 0, rule: 'key-file-name', excerpt: name });
        continue;
      }
      if (!options.extensions.some((ext) => name.endsWith(ext))) continue;
      violations.push(...scanContent(file, readFileSync(full, 'utf8')));
    }
  }
  return violations;
}

/** Repository defaults. Every allowlist entry needs a reason. */
export const REPO_SCAN = {
  dirs: ['apps', 'packages', 'scripts'],
  extensions: ['.ts', '.tsx', '.js', '.cjs', '.mjs', '.json'],
  excludePrefixes: ['scripts/__tests__/fixtures/'],
  allowlist: [
    // The scanner and its tests necessarily spell out the banned patterns.
    'scripts/check-safety.ts',
    'scripts/__tests__/check-safety.test.ts',
    // ESLint rule tests contain banned imports as inline samples.
    'scripts/__tests__/eslint-rules.test.ts',
  ],
};

if (import.meta.main) {
  const root = process.cwd();
  const dirs = REPO_SCAN.dirs.map((d) => join(root, d));
  const violations = scan(dirs, { root, ...REPO_SCAN });
  for (const v of violations) {
    console.error(`${v.file}:${String(v.line)}  [${v.rule}]  ${v.excerpt}`);
  }
  if (violations.length > 0) {
    console.error(
      `\ncheck:safety failed: ${String(violations.length)} violation(s). See docs/21 §2.`,
    );
    process.exit(1);
  }
  console.log('check:safety passed: no signing, sending or key-material patterns found.');
}
