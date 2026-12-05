"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { playPageEnter } from "@/lib/motion";

/**
 * Chuyển trang: nội dung trang mới mờ dần vào (src/lib/motion.ts). Lần tải đầu không chạy — trang đã
 * có sẵn từ máy chủ, làm mờ chỉ khiến nó hiện chậm hơn. Gắn `data-page` lên khung nội dung của layout.
 */
export function PageEnter() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const animation = playPageEnter(document.querySelector<HTMLElement>("[data-page]"));
    return () => animation?.cancel();
  }, [pathname]);
  return null;
}
