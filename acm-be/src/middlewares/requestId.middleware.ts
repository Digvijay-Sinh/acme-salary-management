import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { isMonitoredPerformanceRoute, QueryTimingTracker } from '../utils/queryTiming';
import { requestContext } from '../utils/requestContext';

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incomingId = req.header('x-request-id') || req.header('x-correlation-id');
  const requestId = incomingId && incomingId.trim().length > 0 ? incomingId.trim() : randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const queryTracker = isMonitoredPerformanceRoute(req.path)
    ? new QueryTimingTracker(req.path)
    : undefined;

  requestContext.run({ requestId, queryTracker }, () => {
    next();
  });
}
