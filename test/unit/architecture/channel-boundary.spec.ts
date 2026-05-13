import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative, resolve } from 'path';

const repoRoot = resolve(__dirname, '../../..');
const coreRoot = join(repoRoot, 'src', 'core');
const scenarioRoot = join(coreRoot, 'scenarios');

const forbiddenImportSpecifiers = [
  /^grammy(?:\/|$)/i,
  /^@maxhub\/max-bot-api(?:\/|$)/i,
  /^@\/channels(?:\/|$)/i,
  /^@\/content(?:\/|$)/i,
  /^@app\/channels(?:\/|$)/i,
  /^@app\/content(?:\/|$)/i,
  /^src\/channels(?:\/|$)/i,
  /^src\/content(?:\/|$)/i,
  /(?:^|\/|\\)channels(?:\/|\\)/i,
  /(?:^|\/|\\)content(?:\/|\\)/i,
];

const forbiddenScenarioTerms = [
  'TelegramAdapter',
  'TelegramMapper',
  'TelegramRenderer',
  'MaxAdapter',
  'MaxMapper',
  'MaxRenderer',
  'VkAdapter',
  'grammy',
  '@maxhub/max-bot-api',
  'max-bot-api',
];

describe('architecture channel boundary', () => {
  it('keeps channel adapters and platform SDKs out of core imports', () => {
    const offenders = collectTypeScriptFiles(coreRoot).flatMap((filePath) => {
      const source = readFileSync(filePath, 'utf8');
      const imports = Array.from(source.matchAll(/import[\s\S]*?from\s+['"]([^'"]+)['"]/g));

      return imports
        .map((match) => match[1])
        .filter((specifier): specifier is string => Boolean(specifier))
        .filter((specifier) =>
          forbiddenImportSpecifiers.some((pattern) => pattern.test(specifier)),
        )
        .map(
          (specifier) =>
            `${relative(repoRoot, filePath)} imports ${JSON.stringify(specifier)}`,
        );
    });

    expect(offenders).toEqual([]);
  });

  it('keeps scenario handlers free of platform rendering and parsing details', () => {
    const offenders = collectTypeScriptFiles(scenarioRoot).flatMap((filePath) => {
      const source = readFileSync(filePath, 'utf8');

      return forbiddenScenarioTerms
        .filter((term) => source.includes(term))
        .map((term) => `${relative(repoRoot, filePath)} contains ${term}`);
    });

    expect(offenders).toEqual([]);
  });
});

function collectTypeScriptFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const filePath = join(directory, entry);
    const stat = statSync(filePath);

    if (stat.isDirectory()) {
      return collectTypeScriptFiles(filePath);
    }

    if (!entry.endsWith('.ts') || entry.endsWith('.spec.ts')) {
      return [];
    }

    return [filePath];
  });
}
