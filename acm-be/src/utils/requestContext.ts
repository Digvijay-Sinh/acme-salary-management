import { AsyncLocalStorage } from 'node:async_hooks';
import { QueryTimingTracker } from './queryTiming';

export interface RequestContextStore {
  requestId: string;
  userId?: string;
  queryTracker?: QueryTimingTracker;
}

export const requestContext = new AsyncLocalStorage<RequestContextStore>();

export function getRequestId(): string | undefined {
  return requestContext.getStore()?.requestId;
}

export function getUserId(): string | undefined {
  return requestContext.getStore()?.userId;
}

export function getQueryTracker(): QueryTimingTracker | undefined {
  return requestContext.getStore()?.queryTracker;
}

export function setRequestUserId(userId: string): void {
  const store = requestContext.getStore();
  if (store) {
    store.userId = userId;
  }
}
