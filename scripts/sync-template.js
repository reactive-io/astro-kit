import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  rmSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SYNC_PAIRS = [
  { src: 'app', dest: 'template/app' },
  { src: 'web', dest: 'template/web' },
];

const EXCLUDED_PATHS = new Set([
  'app/pages/examples',
  'app/actions/examples.js',
  'app/actions/index.js',
  'app/layouts/Authenticated.astro',
]);

function isExcluded(relPath, excluded) {
  for (const entry of excluded) {
    if (relPath === entry || relPath.startsWith(`${entry}/`)) return true;
  }
  return false;
}

function walkFiles(baseDir, logicalPrefix, excluded) {
  const files = [];
  if (!existsSync(baseDir)) return files;

  function visit(currentDir, relPrefix) {
    const entries = readdirSync(currentDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      const logicalPath = `${logicalPrefix}/${rel}`;
      if (isExcluded(logicalPath, excluded)) continue;

      const fullPath = join(currentDir, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath, rel);
      }
      else if (entry.isFile()) {
        files.push(rel);
      }
    }
  }

  visit(baseDir, '');
  return files;
}

function pruneEmptyDirs(filePath, stopDir) {
  let current = dirname(filePath);
  const resolvedStop = resolve(stopDir);
  while (resolve(current) !== resolvedStop && resolve(current).startsWith(`${resolvedStop}/`)) {
    if (readdirSync(current).length > 0) break;
    rmdirSync(current);
    current = dirname(current);
  }
}

export function syncTemplate({
  rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..'),
  check = false,
  pairs = SYNC_PAIRS,
  excluded = EXCLUDED_PATHS,
} = {}) {
  const added = [];
  const updated = [];
  const removed = [];

  for (const { src, dest } of pairs) {
    const srcRoot = join(rootDir, src);
    const destRoot = join(rootDir, dest);

    const srcFiles = walkFiles(srcRoot, src, excluded);
    const srcSet = new Set(srcFiles);
    const destFiles = walkFiles(destRoot, src, excluded);

    for (const rel of srcFiles) {
      const srcFile = join(srcRoot, rel);
      const destFile = join(destRoot, rel);
      const targetPath = `${dest}/${rel}`;

      if (!existsSync(destFile)) {
        added.push(targetPath);
        if (!check) {
          mkdirSync(dirname(destFile), { recursive: true });
          copyFileSync(srcFile, destFile);
        }
      }
      else if (!readFileSync(srcFile).equals(readFileSync(destFile))) {
        updated.push(targetPath);
        if (!check) {
          copyFileSync(srcFile, destFile);
        }
      }
    }

    for (const rel of destFiles) {
      if (srcSet.has(rel)) continue;
      const destFile = join(destRoot, rel);
      removed.push(`${dest}/${rel}`);
      if (!check) {
        rmSync(destFile);
        pruneEmptyDirs(destFile, destRoot);
      }
    }
  }

  return { added, updated, removed };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const { added, updated, removed } = syncTemplate({ check });
  const total = added.length + updated.length + removed.length;

  if (total === 0) {
    console.log(check ? 'template/ is in sync.' : 'template/ is already in sync.');
  }
  else {
    for (const file of added) console.log(`+ ${file}`);
    for (const file of updated) console.log(`~ ${file}`);
    for (const file of removed) console.log(`- ${file}`);

    if (check) {
      console.error('template/ is out of sync. Run "npm run sync:template" to update.');
      process.exitCode = 1;
    }
    else {
      console.log(`Synced template/ (${added.length} added, ${updated.length} updated, ${removed.length} removed).`);
    }
  }
}
