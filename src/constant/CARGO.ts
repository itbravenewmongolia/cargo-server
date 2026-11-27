export const PACKAGE_STATUS = [
  "EXPECTED",
  "RECEIVED_AT_ORIGIN",
  "READY_FOR_DISPATCH",
  "IN_TRANSIT",
  "CUSTOMS_PROCESSING",
  "ARRIVED_AT_DESTINATION",
  "RECEIVED_AT_DESTINATION",
  "READY_FOR_PICKUP",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "UNIDENTIFIED",
  "ON_HOLD",
  "DAMAGED",
  "MISSING",
  "RETURNED",
  "CANCELLED",
] as const;

export type PackageStatus = (typeof PACKAGE_STATUS)[number];

export const SHIPMENT_STATUS = [
  "DRAFT",
  "MANIFEST_CLOSED",
  "DISPATCHED",
  "AT_BORDER",
  "CUSTOMS_PROCESSING",
  "ARRIVED",
  "RECONCILING",
  "CLOSED",
  "CANCELLED",
] as const;

export type ShipmentStatus = (typeof SHIPMENT_STATUS)[number];

export const WAREHOUSE_TYPE = ["ORIGIN", "DESTINATION", "HUB"] as const;
export const SERVICE_TYPE = ["STANDARD", "EXPRESS", "ECONOMY"] as const;
export const WEIGHT_BASIS = ["ACTUAL", "VOLUMETRIC", "GREATER_OF"] as const;
export const CARGO_INVOICE_STATUS = [
  "DRAFT",
  "UNPAID",
  "PARTIALLY_PAID",
  "PAID",
  "VOID",
] as const;
export const CARGO_PAYMENT_METHOD = [
  "CASH",
  "TRANSFER",
  "QPAY",
  "CARD",
  "MANUAL",
] as const;
export const NOTIFY_CHANNEL = ["IN_APP", "SMS", "PUSH"] as const;

export const ALERT_PACKAGE_STATUSES: PackageStatus[] = [
  "UNIDENTIFIED",
  "ON_HOLD",
  "DAMAGED",
  "MISSING",
];
