import type { InvoiceInfo, Order, OrderItem, OrderSummary } from "../../app/types/order";

export function makeOrder(overrides: Partial<Order> = {}): Order {
  const items: OrderItem[] = [
    {
      position: 1,
      clientName: "Труба НПВХ для наружной канализации SN4 Ду110, 3 м",
      supplierName: "Труба ПВХ Sinikon DN110×3,2 SN4, 3000 мм",
      supplierSku: "DEMO-001",
      quantity: 8,
      unit: "шт.",
      unitPriceKopecks: 203_800,
      lineTotalKopecks: 1_630_400,
      shippingEta: "2-3 рабочих дня после оплаты",
      status: "matched",
      imageUrl: "/images/products/pipe-110-3000.webp",
      clarificationQuestion: null,
      clarificationOptions: [],
    },
    {
      position: 2,
      clientName: "Муфта DN110",
      supplierName: "Муфта ПВХ соединительная для наружной канализации DN110",
      supplierSku: "DEMO-006",
      quantity: 14,
      unit: "шт.",
      unitPriceKopecks: 26_500,
      lineTotalKopecks: 371_000,
      shippingEta: "2-3 рабочих дня после оплаты",
      status: "matched",
      imageUrl: "/images/products/coupling-110.webp",
      clarificationQuestion: null,
      clarificationOptions: [],
    },
    {
      position: 3,
      clientName: "Тройник DN160/110 45°",
      supplierName: null,
      supplierSku: null,
      quantity: 4,
      unit: "шт.",
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
      status: "pending",
      imageUrl: "/images/products/tee-160-110-45.webp",
      clarificationQuestion: null,
      clarificationOptions: [],
    },
  ];

  return {
    number: "853933",
    createdAt: "2026-12-18T10:00:00+00:00",
    workflowStatus: "sourcing",
    paymentStatus: "unpaid",
    offerRevision: 0,
    totalCount: 3,
    matchedCount: 2,
    pendingCount: 1,
    notOfferedCount: 0,
    removedCount: 0,
    clarificationCount: 0,
    totalKopecks: 2_001_400,
    totalIsFinal: false,
    canEdit: false,
    canDemoPay: false,
    canCancel: true,
    payer: {
      name: "ООО Учебный покупатель",
      inn: "0000000000",
      kpp: "000000000",
      address: "Учебный адрес, дом 0",
      email: "buyer@example.com",
      isFictional: true,
      note: "Вымышленные учебные реквизиты. Не для реальных платежей.",
    },
    invoice: {
      number: "DEMO-853933",
      revision: 0,
      filename: "invoice-demo.pdf",
      downloadUrl: "/api/orders/853933/invoice",
      isTraining: true,
      note: "Учебный счёт. Не для реальных платежей.",
      createdAt: "2026-12-18T10:00:00+00:00",
    },
    items,
    ...overrides,
  };
}

export function makeInvoice(overrides: Partial<InvoiceInfo> = {}): InvoiceInfo {
  return {
    number: "DEMO-853933",
    revision: 0,
    filename: "invoice-demo.pdf",
    downloadUrl: "/api/orders/853933/invoice",
    isTraining: true,
    note: "Учебный счёт. Не для реальных платежей.",
    createdAt: "2026-12-18T10:00:00+00:00",
    ...overrides,
  };
}

export function makeSummary(
  overrides: Partial<OrderSummary> & Pick<OrderSummary, "number" | "createdAt">,
): OrderSummary {
  return {
    workflowStatus: "sourcing",
    paymentStatus: "unpaid",
    totalCount: 10,
    matchedCount: 9,
    pendingCount: 1,
    notOfferedCount: 0,
    removedCount: 0,
    clarificationCount: 0,
    totalKopecks: 13_178_600,
    totalIsFinal: false,
    previewItems: [1, 2, 3, 4, 5].map((position) => ({
      position,
      clientName: `Товар ${position}`,
      imageUrl: `/images/products/item-${position}.webp`,
    })),
    invoice: makeInvoice(),
    ...overrides,
  };
}