export const ACTION_LABEL: Record<string, string> = {
  CREATE: "ایجاد",
  UPDATE: "ویرایش",
  DELETE: "حذف",
  LOGIN: "ورود",
  LOGOUT: "خروج",
};

export const ACTION_TONE: Record<string, "success" | "teal" | "danger" | "neutral"> = {
  CREATE: "success",
  UPDATE: "teal",
  DELETE: "danger",
  LOGIN: "neutral",
  LOGOUT: "neutral",
};

export const ENTITY_LABEL: Record<string, string> = {
  News: "اخبار",
  AdminUser: "حساب مدیر",
};
