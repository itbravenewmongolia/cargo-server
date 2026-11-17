/** Сурагчийн тогтмол хуваарийн төлөв. */
export enum ENROLLMENT_STATUS {
  ACTIVE = "ACTIVE",
  PAUSED = "PAUSED",
  ENDED = "ENDED",
}

export const ENROLLMENT_STATUS_LABEL: Record<ENROLLMENT_STATUS, string> = {
  [ENROLLMENT_STATUS.ACTIVE]: "Идэвхтэй",
  [ENROLLMENT_STATUS.PAUSED]: "Түр зогссон",
  [ENROLLMENT_STATUS.ENDED]: "Дууссан",
};

/** Цалингийн олголтын төлөв. */
export enum SALARY_STATUS {
  DRAFT = "DRAFT",
  PAID = "PAID",
}

export const SALARY_STATUS_LABEL: Record<SALARY_STATUS, string> = {
  [SALARY_STATUS.DRAFT]: "Ноорог",
  [SALARY_STATUS.PAID]: "Олгосон",
};

/**
 * Үйлдэл хийсэн этгээдийн төрөл. Утга нь mongoose model-ийн нэртэй яг таарна
 * (refPath-д шууд ашиглана).
 */
export enum ACTOR_MODEL {
  ADMIN = "Admin",
  TEACHER = "Teacher",
  STUDENT = "Student",
}
