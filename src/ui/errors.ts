import type { NightConflict } from "@/domain/cart";
import type { ApiError } from "@/shared/contract";
import type { Lang } from "@/shared/lang";
import { TEXT } from "./text";

const isNightConflict = (reason: unknown): reason is NightConflict => typeof reason === "string" && Object.hasOwn(TEXT.ru.errors.nightReason, reason);

/** API error codes in human words; the words live in text.ts. */
export function errorMessage(error: ApiError, lang: Lang = "ru"): string {
  const text = TEXT[lang].errors;
  switch (error.error) {
    case "not_enough_stock":
      return error.details?.available ? text.onlyLeft(Number(error.details.available)) : text.soldOut;
    case "night_conflict":
      return isNightConflict(error.details?.reason) ? text.nightReason[error.details.reason] : text.nightConflict;
    case "qty_limit":
      return text.qtyLimit;
    case "bad_night":
      return text.badNight;
    case "cart_empty":
      return text.cartEmpty;
    case "no_session":
      return text.noSession;
    default:
      return text.other;
  }
}
