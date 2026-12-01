"use client";

import { createContext, type ReactNode } from "react";
import { KATEGORIEN } from "@/lib/categories";
import type { Kategorie } from "@/lib/types";

export const CategoryContext = createContext<readonly Kategorie[]>(KATEGORIEN);

export function CategoryProvider({ categories, children }: {
  categories: readonly Kategorie[];
  children: ReactNode;
}) {
  return <CategoryContext.Provider value={categories}>{children}</CategoryContext.Provider>;
}
