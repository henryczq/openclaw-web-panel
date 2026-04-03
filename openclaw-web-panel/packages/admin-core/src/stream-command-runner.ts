import { spawn } from 'node:child_process';
import { StringDecoder } from 'node:string_decoder';

export interface StreamingCommandResult {
  success: boolean;
  code: number | null;
  stdout: string;
  stderr: string;
  error?: string;
}

export interface StreamingCommandOptions {
  timeoutMs: number;
  onStdout?: (chunk: string) => void | Promise<void>;
  onStderr?: (chunk: string) => void | Promise<void>;
}

function quoteWindowsShellArg(value: string): string {
  if (!/[\s"&<>|^()]/u.test(value)) {
    return value;
  }

  return `"${value.replace(/"/g, '""')}"`;
}

function resolveSpawnCommand(command: string, args: string[]) {
  if (process.platform === 'win32') {
    const shellCommand = [command, ...args].map((part) => quoteWindowsShellArg(part)).join(' ');
    return {
      command: 'cmd.exe',
      args: ['/d', '/s', '/c', shellCommand],
    };
  }

  return { command, args };
}

export async function runStreamingCommand(
  command: string,
  args: string[],
  options: StreamingCommandOptions,
): Promise<StreamingCommandResult> {
  const resolved = resolveSpawnCommand(command, args);

  return new Promise<StreamingCommandResult>((resolve) => {
    const stdoutDecoder = new StringDecoder('utf8');
    const stderrDecoder = new StringDecoder('utf8');
    let stdout = '';
    let stderr = '';
    let settled = false;
    let timedOut = false;

    const finish = (result: StreamingCommandResult) => {
      if (settled) {
        return;
      }
      settled = true;
      resolve(result);
    };

    let child;
    try {
      child = spawn(resolved.command, resolved.args, {
        env: process.env,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (error) {
      finish({
        success: false,
        code: null,
        stdout,
        stderr,
        error: error instanceof Error ? error.message : String(error),
      });
      return;
    }

    const pushStdout = async (chunk: string) => {
      if (!chunk) {
        return;
      }
      stdout += chunk;
      await options.onStdout?.(chunk);
    };

    const pushStderr = async (chunk: string) => {
      if (!chunk) {
        return;
      }
      stderr += chunk;
      await options.onStderr?.(chunk);
    };

    child.stdout?.on('data', (chunk: Buffer | string) => {
      const text = typeof chunk === 'string' ? chunk : stdoutDecoder.write(chunk);
      void pushStdout(text);
    });

    child.stderr?.on('data', (chunk: Buffer | string) => {
      const text = typeof chunk === 'string' ? chunk : stderrDecoder.write(chunk);
      void pushStderr(text);
    });

    child.stdout?.on('end', () => {
      const rest = stdoutDecoder.end();
      if (rest) {
        void pushStdout(rest);
      }
    });

    child.stderr?.on('end', () => {
      const rest = stderrDecoder.end();
      if (rest) {
        void pushStderr(rest);
      }
    });

    const timeout = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, options.timeoutMs);

    child.on('error', (error) => {
      clearTimeout(timeout);
      finish({
        success: false,
        code: null,
        stdout,
        stderr,
        error: error.message,
      });
    });

    child.on('close', (code) => {
      clearTimeout(timeout);
      finish({
        success: !timedOut && code === 0,
        code,
        stdout,
        stderr,
        error: timedOut ? `Command timed out after ${options.timeoutMs}ms` : undefined,
      });
    });
  });
}
