import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { runCommand } from './command-runner.js';

type VersionResolutionResult = {
  version: string | null;
  reason: 'exact' | 'runtime-match' | 'detection-failed' | 'fallback-latest';
  message: string;
};

const OPENCLAW_LARK_PACKAGE = '@larksuite/openclaw-lark';
const LOCAL_PACK_MIN_VERSION = '2026.3.22';

function extractOpenClawVersion(output: string): string | null {
  const lines = output
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const lastLine = lines[lines.length - 1];
  const match = lastLine ? lastLine.match(/(?:OpenClaw\s+)?(\d+\.\d+\.\d+)/) : null;
  return match?.[1] || null;
}

export function compareVersions(left: string, right: string): number {
  const leftParts = left.split('.').map(Number);
  const rightParts = right.split('.').map(Number);
  const maxLength = Math.max(leftParts.length, rightParts.length);

  for (let index = 0; index < maxLength; index += 1) {
    const leftPart = leftParts[index] || 0;
    const rightPart = rightParts[index] || 0;
    if (leftPart !== rightPart) {
      return leftPart > rightPart ? 1 : -1;
    }
  }

  return 0;
}

export async function detectOpenClawVersion(): Promise<string | null> {
  const result = await runCommand('openclaw', ['--version'], { timeoutMs: 30000 });
  if (!result.success) {
    return null;
  }

  return extractOpenClawVersion(result.stdout);
}

export async function resolveOpenClawLarkVersion(
  userSpecifiedVersion?: string,
): Promise<VersionResolutionResult> {
  if (userSpecifiedVersion) {
    return {
      version: userSpecifiedVersion,
      reason: 'exact',
      message: `Using user-specified version: ${userSpecifiedVersion}`,
    };
  }

  const localVersion = await detectOpenClawVersion();
  if (!localVersion) {
    return {
      version: null,
      reason: 'detection-failed',
      message: 'Could not detect OpenClaw version. Falling back to the latest openclaw-lark release.',
    };
  }

  return {
    version: localVersion,
    reason: 'runtime-match',
    message: `Using openclaw-lark ${localVersion} to match the detected OpenClaw release.`,
  };
}

function buildPackageIdentifier(version: string | null): string {
  return version ? `${OPENCLAW_LARK_PACKAGE}@${version}` : OPENCLAW_LARK_PACKAGE;
}

async function installFromLocalPack(packageIdentifier: string): Promise<string[]> {
  const npmPackDir = await fs.mkdtemp(path.join(os.tmpdir(), 'openclaw-lark-pack-'));
  const messages: string[] = [];
  try {
    const packResult = await runCommand('npm', ['pack', packageIdentifier, '--pack-destination', npmPackDir], {
      timeoutMs: 300000,
    });
    if (!packResult.success) {
      throw new Error(packResult.error || packResult.stderr || 'npm pack failed');
    }

    const tarballName = packResult.stdout.split('\n').pop()?.trim();
    if (!tarballName) {
      throw new Error('npm pack did not return a tarball path');
    }

    const tarballPath = path.join(npmPackDir, tarballName);
    messages.push(`Packed plugin locally: ${tarballPath}`);

    const installResult = await runCommand('openclaw', ['plugins', 'install', tarballPath], {
      timeoutMs: 300000,
    });
    if (!installResult.success) {
      throw new Error(installResult.error || installResult.stderr || 'openclaw plugins install failed');
    }

    messages.push(installResult.stdout || `Installed ${packageIdentifier} from local tarball.`);
    return messages;
  } finally {
    await fs.rm(npmPackDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

async function installPackageIdentifier(
  packageIdentifier: string,
  useLocalPack: boolean,
): Promise<string[]> {
  if (useLocalPack) {
    return await installFromLocalPack(packageIdentifier);
  }

  const installResult = await runCommand('openclaw', ['plugins', 'install', packageIdentifier], {
    timeoutMs: 300000,
  });
  if (!installResult.success) {
    throw new Error(installResult.error || installResult.stderr || 'openclaw plugins install failed');
  }

  return [installResult.stdout || `Installed ${packageIdentifier}.`];
}

function isMissingPackageVersionError(error: unknown): boolean {
  const detail = String(error || '').toLowerCase();
  return (
    detail.includes('no matching version found') ||
    detail.includes('notarget') ||
    detail.includes('404') ||
    detail.includes('e404')
  );
}

export async function installResolvedOpenClawLark(userSpecifiedVersion?: string): Promise<string[]> {
  const resolution = await resolveOpenClawLarkVersion(userSpecifiedVersion);
  const packageIdentifier = buildPackageIdentifier(resolution.version);
  const useLocalPack = resolution.version
    ? compareVersions(resolution.version, LOCAL_PACK_MIN_VERSION) >= 0
    : false;

  const messages = [resolution.message];
  try {
    return [...messages, ...(await installPackageIdentifier(packageIdentifier, useLocalPack))];
  } catch (error) {
    const canFallbackToLatest =
      !userSpecifiedVersion &&
      resolution.version !== null &&
      isMissingPackageVersionError(error);
    if (!canFallbackToLatest) {
      throw error;
    }

    messages.push(
      `openclaw-lark ${resolution.version} is not published yet. Falling back to the latest available release.`,
    );
    return [...messages, ...(await installPackageIdentifier(OPENCLAW_LARK_PACKAGE, false))];
  }
}
