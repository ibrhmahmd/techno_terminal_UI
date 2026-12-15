/**
 * Finance API - Barrel Export
 * Main entry point for all finance API functions
 * 
 * @see docs/api/finance.md
 */

// Balance Operations
export {
  getStudentBalance,
  getUnpaidEnrollments,
} from './balance'

// Receipt Management
export {
  createReceipt,
  searchReceipts,
  getReceiptDetails,
  downloadReceiptPdf,
  generateReceiptText,
  batchGenerateReceipts,
} from './receipts'

// Refunds & Credits
export {
  issueRefund,
  previewOverpaymentRisk,
} from './refunds'

// Competition Fees
export {
  getUnpaidCompetitionFees,
} from './competition'

// Reporting
export {
  getDailyCollections,
  getDailyReceipts,
} from './reporting'

// Types
export type * from './types'
