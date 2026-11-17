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
  DASHBOARD: def("DASHBOARD", "Дашбоард", "Дашбоард харах", "MAIN", {
    isWrite: "off",
    isEdit: "off",
    isRemove: "off",
  }),
  LESSON: def(
    "LESSON",
    "Хичээл / календар",
    "Календар харах, хичээл товлох, зөөх, цуцлах",
    "MAIN",
  ),
  STUDENT: def(
    "STUDENT",
    "Сурагч",
    "Сурагчийн бүртгэл, тогтмол хуваарь, багш солих",
    "MAIN",
  ),
  TEACHER: def(
    "TEACHER",
    "Багш",
    "Багшийн бүртгэл, нэвтрэх эрх, нууц үг",
    "MAIN",
  ),
  INSTRUMENT: def(
    "INSTRUMENT",
    "Хөгжмийн төрөл",
    "Хөгжмийн төрөл болон цалингийн ханш",
    "MAIN",
  ),
  ROOM: def("ROOM", "Өрөө", "Хичээлийн өрөө удирдах", "MAIN"),
  ATTENDANCE: def(
    "ATTENDANCE",
    "Ирц",
    "Ирц бүртгэх, засах (админ хугацааны хязгааргүй)",
    "MAIN",
    { isRemove: "off" },
  ),
  LEAVE: def(
    "LEAVE",
    "Багшийн чөлөө",
    "Чөлөө бүртгэх, зохицуулагдаагүй хичээл шийдвэрлэх",
    "MAIN",
  ),

  SALARY: def(
    "SALARY",
    "Цалин",
    "Цалин тооцох, олгох, түүх харах",
    "FINANCE",
    { isApprove: "on", isExport: "on" },
  ),
  PAYMENT: def(
    "PAYMENT",
    "Сурагчийн төлбөр",
    "Сарын төлбөр төлөгдсөн эсэхийг тэмдэглэх",
    "FINANCE",
    { isApprove: "on", isRemove: "off" },
  ),

  SETTING: def(
    "SETTING",
    "Тохиргоо",
    "Сургуулийн тохиргоо, цагийн сүлжээ",
    "SYSTEM",
    { isRemove: "off" },
  ),
  ROLE: def("ROLE", "Эрх", "Role болон ажилтны эрх", "SYSTEM"),
};

export const permissions = Object.values(MAIN_PERMISSIONS);

export const PERMISSION_CODE = {
  DASHBOARD: "DASHBOARD",
  LESSON: "LESSON",
  STUDENT: "STUDENT",
  TEACHER: "TEACHER",
  INSTRUMENT: "INSTRUMENT",
  ROOM: "ROOM",
  ATTENDANCE: "ATTENDANCE",
  LEAVE: "LEAVE",
  SALARY: "SALARY",
  PAYMENT: "PAYMENT",
  SETTING: "SETTING",
  ROLE: "ROLE",
} as const;

export type PermissionCode =
  (typeof PERMISSION_CODE)[keyof typeof PERMISSION_CODE];
