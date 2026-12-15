import type { Locale } from "../i18n";
import { fr, type Dict } from "./fr";
import { en } from "./en";

const dicts: Record<Locale, Dict> = { fr, en };
export const getDict = (l: Locale): Dict => dicts[l];
export type { Dict };
