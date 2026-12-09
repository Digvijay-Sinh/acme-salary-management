import { Request, Response } from 'express';
import { auditTrailService } from '../services/auditTrail.service';
import {
  AuditRecordType,
  AuditSortOrder,
  AuditTrailQuery,
} from '../types/auditTrail.types';
import { sendSuccess } from '../utils/apiResponse';

export const auditTrailController = {
  async list(req: Request, res: Response): Promise<Response> {
    const query = req.query as unknown as AuditTrailQuery;
    const result = await auditTrailService.listAuditEvents(query);
    return sendSuccess(res, result, 'Audit trail retrieved');
  },

  async filters(_req: Request, res: Response): Promise<Response> {
    const result = await auditTrailService.getFilterMetadata();
    return sendSuccess(res, result, 'Audit trail filters retrieved');
  },

  async timeline(req: Request, res: Response): Promise<Response> {
    const recordType = req.params.recordType as AuditRecordType;
    const entityId = req.params.entityId as string;
    const sortOrder = (req.query.sortOrder as AuditSortOrder | undefined) ?? 'desc';
    const result = await auditTrailService.getEntityTimeline(recordType, entityId, sortOrder);
    return sendSuccess(res, result, 'Entity timeline retrieved');
  },
};
