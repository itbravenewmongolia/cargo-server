export const permissionGroups = [
  { code: "MAIN", name: "Үндсэн" },
  { code: "FINANCE", name: "Санхүү" },
  { code: "SYSTEM", name: "Систем" },
];

type Flag = "on" | "off";

interface PermissionDef {
  name: string;
  group: string;
  code: string;
  description: string;
  isFull: Flag;
  isRead: Flag;
  isWrite: Flag;
  isEdit: Flag;
  isRemove: Flag;
  isExport: Flag;
  isApprove: Flag;
}

const def = (
  code: string,
  name: string,
  description: string,
  group: string,
  extra: Partial<PermissionDef> = {},
): PermissionDef => ({
  code,
  name,
  description,
  group,
  isFull: "on",
  isRead: "on",
  isWrite: "on",
  isEdit: "on",
  isRemove: "on",
  isExport: "off",
  isApprove: "off",
  ...extra,
});

export const MAIN_PERMISSIONS = {
  DASHBOARD: def("DASHBOARD", "Дашбоард", "Нийт ачаа, орлого, төлөв, анхааруулга", "MAIN", {
    isWrite: "off",
    isEdit: "off",
    isRemove: "off",
  }),
  CUSTOMER: def("CUSTOMER", "Хэрэглэгч", "Хэрэглэгч бүртгэх, засах, хайх", "MAIN"),
  PACKAGE: def("PACKAGE", "Ачаа", "Ачаа хайх, мэдээлэл харах, удирдах", "MAIN"),
  SHIPMENT: def("SHIPMENT", "Тээвэр", "Тээвэр, рейс, ачаа хуваарилах", "MAIN"),
  WAREHOUSE: def("WAREHOUSE", "Агуулах", "Гадаад болон Монгол агуулах", "MAIN"),
  ROUTE: def("ROUTE", "Чиглэл", "Тээврийн чиглэл, гарал, очих цэг", "MAIN"),
  TARIFF: def(
    "TARIFF",
    "Тариф",
    "Кг үнэ, эзлэхүүний жин, нэмэлт төлбөр",
    "FINANCE",
  ),
  INVOICE: def("INVOICE", "Нэхэмжлэл", "Ачааны төлбөрийн нэхэмжлэл", "FINANCE"),
  PAYMENT: def(
    "PAYMENT",
    "Төлбөр",
    "Төлбөр бүртгэх, үлдэгдэл харах",
    "FINANCE",
    { isApprove: "on" },
  ),
  STAFF: def("STAFF", "Ажилтан", "Ажилтан болон агуулахын хандалт", "SYSTEM"),
  ROLE: def("ROLE", "Эрх", "Role болон ажилтны эрх", "SYSTEM"),
  NOTIFICATION: def(
    "NOTIFICATION",
    "Мэдэгдэл",
    "SMS, push, мэдэгдлийн түүх",
    "SYSTEM",
    { isEdit: "off" },
  ),
  SETTING: def(
    "SETTING",
    "Тохиргоо",
    "Компанийн болон системийн тохиргоо",
    "SYSTEM",
    { isRemove: "off" },
  ),
};

export const permissions = Object.values(MAIN_PERMISSIONS);

export const PERMISSION_CODE = {
  DASHBOARD: "DASHBOARD",
  CUSTOMER: "CUSTOMER",
  PACKAGE: "PACKAGE",
  SHIPMENT: "SHIPMENT",
  WAREHOUSE: "WAREHOUSE",
  ROUTE: "ROUTE",
  TARIFF: "TARIFF",
  INVOICE: "INVOICE",
  PAYMENT: "PAYMENT",
  STAFF: "STAFF",
  ROLE: "ROLE",
  NOTIFICATION: "NOTIFICATION",
  SETTING: "SETTING",
} as const;

export type PermissionCode =
  (typeof PERMISSION_CODE)[keyof typeof PERMISSION_CODE];

export const PERMISSION_CODES = Object.values(PERMISSION_CODE);
