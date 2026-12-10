"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { getApiErrorMessage } from "@/lib/api-client";
import {
  auditTrailService,
  serializeAuditTrailQueryToSearchParams,
  type AuditActor,
  type AuditEntitySummary,
  type AuditRecordType,
  type AuditTimelineResponse,
  type AuditTrailListResponse,
  type AuditTrailQuery,
} from "@/services/audit-trail.service";

const EMPTY_LIST_RESPONSE: AuditTrailListResponse = {
  items: [],
  pagination: { page: 1, pageSize: 8, total: 0, totalPages: 1 },
  summary: { totalEvents: 0, employeeEvents: 0, frameworkEvents: 0, softDeletes: 0 },
};

export function useAuditTrail(initialQuery: AuditTrailQuery) {
  const router = useRouter();
  const pathname = usePathname();

  const [query, setQuery] = React.useState<AuditTrailQuery>(initialQuery);
  const [listData, setListData] = React.useState<AuditTrailListResponse>(EMPTY_LIST_RESPONSE);
  const [actors, setActors] = React.useState<AuditActor[]>([]);
  const [entities, setEntities] = React.useState<AuditEntitySummary[]>([]);
  const [selectedTarget, setSelectedTarget] = React.useState<{
    recordType: AuditRecordType;
    entityId: string;
  } | null>(
    initialQuery.entityId && initialQuery.recordType !== "all"
      ? { recordType: initialQuery.recordType, entityId: initialQuery.entityId }
      : null
  );
  const [timeline, setTimeline] = React.useState<AuditTimelineResponse | null>(null);
  const [isLoadingList, setIsLoadingList] = React.useState(true);
  const [isLoadingTimeline, setIsLoadingTimeline] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const listSeqRef = React.useRef(0);
  const timelineSeqRef = React.useRef(0);

  const syncUrl = React.useCallback(
    (nextQuery: AuditTrailQuery) => {
      const params = serializeAuditTrailQueryToSearchParams(nextQuery);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router]
  );

  const fetchTimeline = React.useCallback(
    async (recordType: AuditRecordType, entityId: string) => {
      const seq = ++timelineSeqRef.current;
      setIsLoadingTimeline(true);
      try {
        const res = await auditTrailService.getTimeline(recordType, entityId, "desc");
        if (seq === timelineSeqRef.current) {
          setTimeline(res);
        }
      } catch (error) {
        if (seq === timelineSeqRef.current) {
          setErrorMessage(getApiErrorMessage(error, "Unable to load entity timeline."));
        }
      } finally {
        if (seq === timelineSeqRef.current) {
          setIsLoadingTimeline(false);
        }
      }
    },
    []
  );

  const loadList = React.useCallback(
    async (nextQuery: AuditTrailQuery, seq: number) => {
      try {
        const res = await auditTrailService.list(nextQuery);
        if (seq !== listSeqRef.current) return;
        setListData(res);

        if (res.items.length > 0) {
          setSelectedTarget((prev) => {
            if (prev) return prev;
            const first = res.items[0];
            void fetchTimeline(first.recordType, first.entityId);
            return { recordType: first.recordType, entityId: first.entityId };
          });
        }
      } catch (error) {
        if (seq === listSeqRef.current) {
          setErrorMessage(getApiErrorMessage(error, "Unable to load audit trail."));
        }
      } finally {
        if (seq === listSeqRef.current) {
          setIsLoadingList(false);
        }
      }
    },
    [fetchTimeline]
  );

  const fetchList = React.useCallback(
    async (nextQuery: AuditTrailQuery, shouldSyncUrl = true) => {
      const seq = ++listSeqRef.current;
      setQuery(nextQuery);
      if (shouldSyncUrl) {
        syncUrl(nextQuery);
      }
      setIsLoadingList(true);
      setErrorMessage(null);
      await loadList(nextQuery, seq);
    },
    [loadList, syncUrl]
  );

  const selectEntity = React.useCallback(
    (recordType: AuditRecordType, entityId: string) => {
      setSelectedTarget({ recordType, entityId });
      void fetchTimeline(recordType, entityId);
    },
    [fetchTimeline]
  );

  React.useEffect(() => {
    const seq = ++listSeqRef.current;
    void loadList(initialQuery, seq);
    void auditTrailService
      .getFilters()
      .then((res) => {
        setActors(res.actors);
        setEntities(res.entities);
      })
      .catch(() => {
        // Non-fatal: dropdowns fall back to empty lists
      });
    if (initialQuery.entityId && initialQuery.recordType !== "all") {
      void fetchTimeline(initialQuery.recordType, initialQuery.entityId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    query,
    listData,
    actors,
    entities,
    selectedTarget,
    timeline,
    isLoadingList,
    isLoadingTimeline,
    errorMessage,
    fetchList,
    selectEntity,
  };
}
