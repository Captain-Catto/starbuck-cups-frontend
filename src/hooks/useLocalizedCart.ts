"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectCartItems } from "@/store/selectors";
import { refreshCartProducts } from "@/store/slices/cartSlice";
import type { Product } from "@/types";

/**
 * The cart keeps a copy of each product from when it was added, in that page's language. When the visitor
 * switches language (or adds something), reload the products in the current language so the cart, the
 * cart page and the consultation form show translated names, colours and capacities.
 */
export function useLocalizedCart() {
  const dispatch = useAppDispatch();
  const locale = useLocale();
  const items = useAppSelector(selectCartItems);
  const done = useRef<Set<string>>(new Set());

  useEffect(() => {
    // Products not yet loaded in this language (refreshed ones are marked done, so this does not loop)
    const todo = items.filter((i) => i.product.slug && !done.current.has(`${locale}:${i.product.id}`));
    if (!todo.length) return;
    const controller = new AbortController();
    (async () => {
      const results = await Promise.all(
        todo.map(async ({ product }) => {
          try {
            const res = await fetch(`/api/products/${encodeURIComponent(product.slug)}?locale=${locale}`, {
              signal: controller.signal,
            });
            if (!res.ok) return null;
            const json = await res.json();
            return json?.success && json.data?.id === product.id ? (json.data as Product) : null;
          } catch {
            return null;
          }
        })
      );
      if (controller.signal.aborted) return;
      todo.forEach(({ product }) => done.current.add(`${locale}:${product.id}`));
      const fresh = results.filter((p): p is Product => p !== null);
      if (fresh.length) dispatch(refreshCartProducts({ products: fresh }));
    })();
    return () => controller.abort();
  }, [items, locale, dispatch]);
}
