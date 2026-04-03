import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ApiEnvelope, ApiErrorInfo } from '@openclaw-web-panel/admin-contract';

type HttpErrorOptions = {
  status?: number;
  code?: string;
  hints?: string[];
  details?: unknown;
};

export class AdminHttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly hints?: string[];
  readonly details?: unknown;

  constructor(message: string, options: HttpErrorOptions = {}) {
    super(message);
    this.name = 'AdminHttpError';
    this.status = options.status ?? 400;
    this.code = options.code ?? 'REQUEST_FAILED';
    this.hints = options.hints;
    this.details = options.details;
  }
}

function normalizeErrorInfo(error: unknown, fallbackStatus = 400): ApiErrorInfo {
  if (error instanceof AdminHttpError) {
    return {
      code: error.code,
      message: error.message,
      hints: error.hints,
      details: error.details,
      status: error.status,
    };
  }

  if (error instanceof Error) {
    const candidate = error as Error & {
      code?: unknown;
      hints?: unknown;
      details?: unknown;
      status?: unknown;
    };

    return {
      code: typeof candidate.code === 'string' && candidate.code.trim() ? candidate.code.trim() : 'REQUEST_FAILED',
      message: error.message || 'Request failed',
      hints: Array.isArray(candidate.hints)
        ? candidate.hints.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        : undefined,
      details: candidate.details,
      status: typeof candidate.status === 'number' && Number.isFinite(candidate.status)
        ? candidate.status
        : fallbackStatus,
    };
  }

  if (error && typeof error === 'object') {
    const candidate = error as {
      code?: unknown;
      message?: unknown;
      hints?: unknown;
      details?: unknown;
      status?: unknown;
    };

    return {
      code: typeof candidate.code === 'string' && candidate.code.trim() ? candidate.code.trim() : 'REQUEST_FAILED',
      message: typeof candidate.message === 'string' && candidate.message.trim()
        ? candidate.message.trim()
        : 'Request failed',
      hints: Array.isArray(candidate.hints)
        ? candidate.hints.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        : undefined,
      details: candidate.details,
      status: typeof candidate.status === 'number' && Number.isFinite(candidate.status)
        ? candidate.status
        : fallbackStatus,
    };
  }

  return {
    code: 'REQUEST_FAILED',
    message: String(error || 'Request failed'),
    status: fallbackStatus,
  };
}

export function ok<T>(res: Response, data: T, message?: string): void {
  const payload: ApiEnvelope<T> = {
    success: true,
    message,
    data,
  };
  res.json(payload);
}

export function fail(res: Response, error: unknown, status = 400): void {
  const errorInfo = normalizeErrorInfo(error, status);
  const payload: ApiEnvelope<never> = {
    success: false,
    error: errorInfo.message,
    message: errorInfo.message,
    errorInfo,
  };
  res.status(errorInfo.status ?? status).json(payload);
}

export function badRequest(
  res: Response,
  message: string,
  options: Omit<HttpErrorOptions, 'status'> = {},
): void {
  fail(res, new AdminHttpError(message, { status: 400, ...options }), 400);
}

export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void> | void,
): RequestHandler {
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      fail(res, error);
    }
  };
}
