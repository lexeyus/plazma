export type WorkflowStatus =
  | "received"
  | "sourcing"
  | "clarification"
  | "offer_ready"
  | "processing"
  | "shipped"
  | "completed"
  | "cancelled";

export type PaymentStatus = "unpaid" | "processing" | "paid" | "failed" | "refunded";

export type OrderDisplayState = WorkflowStatus | "payment_processing" | "payment_failed";

export type ItemStatus = "matched" | "pending" | "not_offered" | "removed" | "clarification";

export interface ClarificationOption {
  id: number;
  title: string;
  supplierSku: string | null;
  unitPriceKopecks: number;
  shippingEta: string | null;
}

export interface Payer {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
  note: string;
}

export interface InvoiceInfo {
  number: string;
  revision: number;
  filename: string;
  downloadUrl: string;
  isTraining: boolean;
  note: string;
  createdAt: string;
}

export interface OrderItem {
  position: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
  imageUrl: string;
  clarificationQuestion: string | null;
  clarificationOptions: ClarificationOption[];
}

export interface Order {
  number: string;
  createdAt: string;
  workflowStatus: WorkflowStatus;
  paymentStatus: PaymentStatus;
  offerRevision: number;
  totalCount: number;
  matchedCount: number;
  pendingCount: number;
  notOfferedCount: number;
  removedCount: number;
  clarificationCount: number;
  totalKopecks: number;
  totalIsFinal: boolean;
  canEdit: boolean;
  canDemoPay: boolean;
  canCancel: boolean;
  payer: Payer;
  invoice: InvoiceInfo | null;
  items: OrderItem[];
}

export interface OrderPreviewItem {
  position: number;
  clientName: string;
  imageUrl: string;
}

export interface OrderSummary {
  number: string;
  createdAt: string;
  workflowStatus: WorkflowStatus;
  paymentStatus: PaymentStatus;
  totalCount: number;
  matchedCount: number;
  pendingCount: number;
  notOfferedCount: number;
  removedCount: number;
  clarificationCount: number;
  totalKopecks: number;
  totalIsFinal: boolean;
  previewItems: OrderPreviewItem[];
  invoice: InvoiceInfo | null;
}

export interface Profile {
  name: string;
  email: string;
  inn: string;
}

export interface EditItemPayload {
  position: number;
  quantity: number;
  included: boolean;
}

export interface EditPayload {
  expectedRevision: number;
  items: EditItemPayload[];
}

export type ClarificationChoiceValue = number | "remove";
export type ClarificationDraft = Record<number, ClarificationChoiceValue>;

export interface ConfirmClarificationPayload {
  expectedRevision: number;
  choices: Array<{ position: number; optionId: number | null }>;
}

export type UiColor = "primary" | "secondary" | "success" | "info" | "warning" | "error" | "neutral";

export interface DraftRow {
  position: number;
  supplierName: string;
  supplierSku: string | null;
  unit: string;
  unitPriceKopecks: number;
  originalQuantity: number;
  originalIncluded: boolean;
  quantity: number;
  included: boolean;
}