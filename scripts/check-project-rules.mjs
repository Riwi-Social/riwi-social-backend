import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT_DIR = join(import.meta.dirname, '..');
const SOURCE_DIRS = ['src', 'test'];

const errors = [];

/**
 * Recursively collects files matching an optional predicate.
 */
function walkFiles(dirPath, predicate = () => true) {
  if (!existsSync(dirPath)) return [];
  const results = [];
  for (const entry of readdirSync(dirPath)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.git')
      continue;
    const fullPath = join(dirPath, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      results.push(...walkFiles(fullPath, predicate));
    } else if (predicate(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

/**
 * Strips single-line and block comments so checks do not trigger on documentation comments.
 * Preserves string literals while ignoring comments.
 */
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function addError(filePath, rule, message) {
  const rel = filePath
    ? relative(ROOT_DIR, filePath).replaceAll('\\', '/')
    : 'repo';
  errors.push(`[${rule}] ${rel}: ${message}`);
}

function checkTypeScriptFiles() {
  const tsFiles = SOURCE_DIRS.flatMap((dir) =>
    walkFiles(join(ROOT_DIR, dir), (p) => p.endsWith('.ts')),
  );

  for (const filePath of tsFiles) {
    const raw = readFileSync(filePath, 'utf8');
    const code = stripComments(raw);

    // 1. TypeORM synchronize: true is strictly forbidden
    if (/\bsynchronize\s*:\s*true\b/.test(code)) {
      addError(
        filePath,
        'TYPEORM-SYNC',
        'synchronize: true is forbidden; must remain false.',
      );
    }

    // 2. Strict ESM: forbid CommonJS globals/helpers
    if (/\b(__dirname|__filename)\b/.test(code)) {
      addError(
        filePath,
        'ESM-STRICT',
        '__dirname / __filename are not available in ESM; use import.meta.dirname / import.meta.filename.',
      );
    }
    if (
      /\bmodule\.exports\b/.test(code) ||
      /(?:^|[^\w.])require\s*\(/.test(code)
    ) {
      addError(
        filePath,
        'ESM-STRICT',
        'CommonJS require()/module.exports is forbidden in ESM.',
      );
    }

    // 3. Vitest only: forbid Jest test APIs
    if (
      /\bjest\.(fn|mock|spyOn|clearAllMocks|resetAllMocks|restoreAllMocks|useFakeTimers)\b/.test(
        code,
      ) ||
      /from\s+['"]@jest\//.test(code)
    ) {
      addError(
        filePath,
        'VITEST-ONLY',
        'Use Vitest (vi.fn/vi.mock/vi.spyOn), not Jest APIs.',
      );
    }

    // 4. Relative imports must end with explicit extension (.js / .json / .mjs / .cjs)
    const relativeImportRegex =
      /(?:(?:import|export)\s+[^;'"]*\bfrom\s+|import\s+)['"](\.[^'"]+)['"]/g;
    let match;
    while ((match = relativeImportRegex.exec(code)) !== null) {
      const specifier = match[1];
      if (!/\.(js|mjs|cjs|json)$/.test(specifier)) {
        addError(
          filePath,
          'ESM-IMPORT-EXT',
          `Relative import "${specifier}" must include an explicit .js extension.`,
        );
      }
    }

    // 5. Never expose password_hash or is_flagged in DTOs
    if (
      filePath.endsWith('.dto.ts') &&
      /\b(password_hash|is_flagged)\b/.test(code)
    ) {
      addError(
        filePath,
        'DTO-PII',
        'Sensitive database field (password_hash / is_flagged) must not appear in DTOs.',
      );
    }

    // 6. Hardcoded AWS keys or private keys
    if (
      /AKIA[0-9A-Z]{16}/.test(raw) ||
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(raw)
    ) {
      addError(
        filePath,
        'SECRETS',
        'Potential hardcoded credential or private key detected.',
      );
    }
  }
}

function checkConfigs() {
  const tsconfigPath = join(ROOT_DIR, 'tsconfig.json');
  if (existsSync(tsconfigPath)) {
    const tsconfig = JSON.parse(readFileSync(tsconfigPath, 'utf8'));
    if (tsconfig.compilerOptions?.strict !== true) {
      addError(
        tsconfigPath,
        'TS-STRICT',
        'tsconfig.json must set compilerOptions.strict = true.',
      );
    }
    if (tsconfig.compilerOptions?.module?.toLowerCase() !== 'nodenext') {
      addError(
        tsconfigPath,
        'ESM-CONFIG',
        'tsconfig.json must use module = "nodenext".',
      );
    }
  }

  const dockerfilePath = join(ROOT_DIR, 'Dockerfile');
  if (existsSync(dockerfilePath)) {
    const dockerfile = readFileSync(dockerfilePath, 'utf8');
    if (!/^\s*USER\s+(?!root\b)\S+/m.test(dockerfile)) {
      addError(
        dockerfilePath,
        'DOCKER-NONROOT',
        'Dockerfile must switch to a non-root USER in the runtime stage.',
      );
    }
  }

  const composePath = join(ROOT_DIR, 'docker-compose.yml');
  if (existsSync(composePath)) {
    const compose = readFileSync(composePath, 'utf8');
    if (
      /AWS_SECRET_ACCESS_KEY\s*[:=]\s*['"]?[A-Za-z0-9/+=]{20,}/.test(compose)
    ) {
      addError(
        composePath,
        'IAM-INSTANCE-PROFILE',
        'Hardcoded AWS_SECRET_ACCESS_KEY in docker-compose.yml; use EC2 IAM Instance Profile.',
      );
    }
  }
}

function checkTrackedEnvFiles() {
  try {
    const tracked = execSync('git ls-files', {
      cwd: ROOT_DIR,
      encoding: 'utf8',
    })
      .split(/\r?\n/)
      .filter(Boolean);
    for (const file of tracked) {
      if (
        /(^|\/)\.env($|\.)/.test(file) &&
        !file.endsWith('.env.example') &&
        !file.endsWith('.env.template')
      ) {
        addError(
          join(ROOT_DIR, file),
          'ENV-TRACKED',
          'Environment file must not be tracked in git.',
        );
      }
    }
  } catch {
    // Skip git check if git is unavailable in the execution environment
  }
}

checkTypeScriptFiles();
checkConfigs();
checkTrackedEnvFiles();

if (errors.length > 0) {
  console.error('❌ Project rule checks failed:\n');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log('✅ All Riwi Social backend project rule checks passed.');
