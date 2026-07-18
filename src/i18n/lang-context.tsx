"use client";

import { createContext, useContext } from "react";
import { getDictionary, type Dict, type Lang } from "@/i18n/dictionaries";

// Language flows from the `lang` cookie (read server-side in the root layout
// to avoid hydration mismatches) into this client context.

const LangContext = createContext<Lang>("en");

export function LangProvider({
  lang,
  children,
}: {
  lang: Lang;
  children: React.ReactNode;
}) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LangContext);
}

export function useDict(): Dict {
  return getDictionary(useContext(LangContext));
}
