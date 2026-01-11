/**
 * PrescriptionService - Prescription management for pharmacy POS
 * Handles prescription entry, verification, and drug interaction checks
 * 
 * @module PrescriptionService
 */

import { ErpBaseService } from '../erp/erp-base.service';

/**
 * Prescription creation parameters
 */
export interface CreatePrescriptionParams {
  organizationId: string;
  storeId: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  prescriberName: string;
  prescriberLicense: string;
  prescriptionDate: Date;
  expiryDate?: Date;
  medications: Array<{
    itemId: string;
    quantity: number;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
  }>;
  diagnosis?: string;
  notes?: string;
}

/**
 * Prescription verification parameters
 */
export interface VerifyPrescriptionParams {
  prescriptionId: string;
  pharmacistId: string;
  verificationNotes?: string;
}

/**
 * Drug interaction check parameters
 */
export interface CheckInteractionsParams {
  prescriptionId: string;
  customerId?: string;
}

/**
 * Drug interaction result
 */
export interface InteractionResult {
  hasInteractions: boolean;
  interactions: Array<{
    severity: 'MAJOR' | 'MODERATE' | 'MINOR';
    drug1: string;
    drug2: string;
    description: string;
    recommendation: string;
  }>;
  warnings: string[];
}

/**
 * PrescriptionService manages pharmacy prescriptions
 * Includes pharmacist verification and basic drug interaction checking
 */
export class PrescriptionService extends ErpBaseService {
  private static instance: PrescriptionService;

  private constructor() {
    super('PrescriptionService');
  }

  /**
   * Get singleton instance
   */
  static getInstance(): PrescriptionService {
    if (!PrescriptionService.instance) {
      PrescriptionService.instance = new PrescriptionService();
    }
    return PrescriptionService.instance;
  }

  /**
   * Create a new prescription
   * 
   * @param data - Prescription parameters
   * @returns Created prescription
   * 
   * @example
   * ```typescript
   * const prescription = await prescriptionService.createPrescription({
   *   organizationId: 'org_123',
   *   storeId: 'store_456',
   *   customerName: 'John Doe',
   *   customerPhone: '+1234567890',
   *   prescriberName: 'Dr. Smith',
   *   prescriberLicense: 'MD123456',
   *   prescriptionDate: new Date(),
   *   medications: [
   *     {
   *       itemId: 'item_001',
   *       quantity: 30,
   *       dosage: '500mg',
   *       frequency: 'Twice daily',
   *       duration: '15 days'
   *     }
   *   ]
   * });
   * ```
   */
  async createPrescription(data: CreatePrescriptionParams) {
    return this.executeWithErrorHandling('createPrescription', async () => {
      this.validateRequired(data, [
        'organizationId',
        'storeId',
        'customerName',
        'customerPhone',
        'prescriberName',
        'prescriberLicense',
        'prescriptionDate',
        'medications',
      ], 'Prescription');

      if (!data.medications || data.medications.length === 0) {
        throw new Error('Prescription must have at least one medication');
      }

      // Generate prescription number
      const count = await this.prisma.posPrescription.count({
        where: { organizationId: data.organizationId },
      });
      const prescriptionNumber = `RX-${data.storeId.slice(-4)}-${(count + 1).toString().padStart(8, '0')}`;

      // Calculate expiry date (default 1 year from prescription date)
      const expiryDate = data.expiryDate || new Date(data.prescriptionDate);
      if (!data.expiryDate) {
        expiryDate.setFullYear(expiryDate.getFullYear() + 1);
      }

      const prescription = await this.prisma.posPrescription.create({
        data: {
          organizationId: data.organizationId,
          storeId: data.storeId,
          customerId: data.customerId,
          prescriptionNumber,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          // Legacy field - kept for backward compatibility with existing database
          // TODO: Consider migrating to use only prescriberName in future schema update
          prescribedBy: data.prescriberName,
          prescriberName: data.prescriberName,
          prescriberLicense: data.prescriberLicense,
          prescriptionDate: data.prescriptionDate,
          expiryDate,
          diagnosis: data.diagnosis,
          notes: data.notes,
          status: 'PENDING',
          medicationDetails: JSON.stringify(data.medications),
        },
      });

      this.logger.info('Prescription created', {
        prescriptionNumber,
        medications: data.medications.length,
      });

      return prescription;
    });
  }

  /**
   * Verify prescription by pharmacist
   * Required before dispensing controlled substances
   * 
   * @param data - Verification parameters
   * @returns Verified prescription
   */
  async verifyPrescription(data: VerifyPrescriptionParams) {
    return this.executeWithErrorHandling('verifyPrescription', async () => {
      const { prescriptionId, pharmacistId, verificationNotes } = data;

      const prescription = await this.prisma.posPrescription.findUnique({
        where: { id: prescriptionId },
      });

      if (!prescription) {
        throw new Error(`Prescription not found: ${prescriptionId}`);
      }

      if (prescription.status === 'VERIFIED') {
        throw new Error(`Prescription ${prescription.prescriptionNumber} is already verified`);
      }

      if (prescription.status === 'FILLED') {
        throw new Error(`Prescription ${prescription.prescriptionNumber} has already been filled`);
      }

      if (prescription.status === 'EXPIRED') {
        throw new Error(`Prescription ${prescription.prescriptionNumber} has expired`);
      }

      // Check expiry
      if (prescription.expiryDate < new Date()) {
        await this.prisma.posPrescription.update({
          where: { id: prescriptionId },
          data: { status: 'EXPIRED' },
        });
        throw new Error(`Prescription ${prescription.prescriptionNumber} has expired`);
      }

      const verified = await this.prisma.posPrescription.update({
        where: { id: prescriptionId },
        data: {
          status: 'VERIFIED',
          pharmacistApprovedBy: pharmacistId,
          pharmacistApprovedAt: new Date(),
          verificationNotes,
        },
      });

      this.logger.info('Prescription verified', {
        prescriptionNumber: prescription.prescriptionNumber,
        pharmacistId,
      });

      return verified;
    });
  }

  /**
   * Check for drug interactions
   * Simplified implementation - in production, integrate with drug interaction API
   * 
   * @param data - Interaction check parameters
   * @returns Interaction analysis result
   * 
   * @example
   * ```typescript
   * const result = await prescriptionService.checkInteractions({
   *   prescriptionId: 'rx_123',
   *   customerId: 'cust_456'
   * });
   * 
   * if (result.hasInteractions) {
   *   console.log('Interactions found:', result.interactions);
   * }
   * ```
   */
  async checkInteractions(data: CheckInteractionsParams): Promise<InteractionResult> {
    return this.executeWithErrorHandling('checkInteractions', async () => {
      const { prescriptionId, customerId } = data;

      const prescription = await this.prisma.posPrescription.findUnique({
        where: { id: prescriptionId },
      });

      if (!prescription) {
        throw new Error(`Prescription not found: ${prescriptionId}`);
      }

      const warnings: string[] = [];
      const interactions: InteractionResult['interactions'] = [];

      // Get current medications from prescription
      const medications = JSON.parse(prescription.medicationDetails) as Array<{
        itemId: string;
        quantity: number;
        dosage: string;
      }>;

      // Get item details
      const itemIds = medications.map((m) => m.itemId);
      const items = await this.prisma.erpItem.findMany({
        where: {
          id: { in: itemIds },
        },
        select: {
          id: true,
          name: true,
          genericName: true,
          isControlledSubstance: true,
          scheduleClass: true,
        },
      });

      // Check for controlled substances
      const controlledSubstances = items.filter((item) => item.isControlledSubstance);
      if (controlledSubstances.length > 0) {
        warnings.push(
          `Prescription contains ${controlledSubstances.length} controlled substance(s): ` +
          controlledSubstances.map((item) => `${item.name} (Schedule ${item.scheduleClass})`).join(', ')
        );
      }

      // If customer ID provided, check against recent prescriptions
      if (customerId) {
        const recentPrescriptions = await this.prisma.posPrescription.findMany({
          where: {
            customerId,
            status: {
              in: ['VERIFIED', 'FILLED'],
            },
            prescriptionDate: {
              gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // Last 90 days
            },
          },
          select: {
            id: true,
            prescriptionNumber: true,
            medicationDetails: true,
          },
        });

        if (recentPrescriptions.length > 0) {
          warnings.push(
            `Customer has ${recentPrescriptions.length} prescription(s) in the last 90 days. ` +
            `Review for potential duplicates or interactions.`
          );
        }
      }

      // TODO: In production, integrate with drug interaction API service
      // For now, return basic analysis
      const hasInteractions = interactions.length > 0;

      this.logger.info('Drug interaction check completed', {
        prescriptionId,
        hasInteractions,
        warnings: warnings.length,
      });

      return {
        hasInteractions,
        interactions,
        warnings,
      };
    });
  }

  /**
   * Mark prescription as filled
   * Called when prescription is used in a POS transaction
   * 
   * @param prescriptionId - Prescription ID
   * @param transactionId - POS transaction ID
   * @returns Updated prescription
   */
  async markAsFilled(prescriptionId: string, transactionId: string) {
    return this.executeWithErrorHandling('markAsFilled', async () => {
      const prescription = await this.prisma.posPrescription.update({
        where: { id: prescriptionId },
        data: {
          status: 'FILLED',
          filledAt: new Date(),
        },
      });

      this.logger.info('Prescription marked as filled', {
        prescriptionNumber: prescription.prescriptionNumber,
        transactionId,
      });

      return prescription;
    });
  }

  /**
   * Get active prescriptions for a customer
   * 
   * @param customerId - Customer ID
   * @param storeId - Store ID
   * @returns Active prescriptions
   */
  async getCustomerPrescriptions(customerId: string, storeId: string) {
    return this.executeWithErrorHandling('getCustomerPrescriptions', async () => {
      return await this.prisma.posPrescription.findMany({
        where: {
          customerId,
          storeId,
          status: {
            in: ['PENDING', 'VERIFIED'],
          },
          expiryDate: {
            gte: new Date(),
          },
        },
        orderBy: {
          prescriptionDate: 'desc',
        },
      });
    });
  }
}
