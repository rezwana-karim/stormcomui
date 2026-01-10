/**
 * POS Services
 * Export all POS service modules
 */

export { POSService } from './pos.service';
export type {
  ProcessSaleParams,
  OpenShiftParams,
  CloseShiftParams,
} from './pos.service';

export { PrescriptionService } from './prescription.service';
export type {
  CreatePrescriptionParams,
  VerifyPrescriptionParams,
  CheckInteractionsParams,
  InteractionResult,
} from './prescription.service';
