import { useEffect, useState } from "react";

/**
 * Bộ hiệu ứng chuyển động chung của web — tự viết, không thư viện animation (không tải thêm gì).
 * Keyframes, thời gian và easing nằm ở mục "Motion" cuối src/app/globals.css; file này đặt tên cho
 * component dùng và làm phần CSS không tự làm được. Hiệu ứng mới thêm vào bộ này, không viết riêng
 * @keyframes hay class animate-* trong trang.
 *
 *   Hộp thoại tự vẽ  → nền: MOTION.backdrop + ref={exitWithGhost}; hộp: MOTION.dialog
 *   Ngăn kéo cạnh    → MOTION.drawer (nền như trên)
 *   Ảnh toàn màn hình → MOTION.zoom
 *   Menu / dropdown  → MOTION.pop (mở xuống) hoặc MOTION.popUp (mở lên)
 *   Nút              → không cần làm gì: mọi <button> tự lún khi bấm (data-no-press để tắt)
 *   Chuyển trang     → <PageEnter /> trong layout + data-page lên khung nội dung
 *
 * Chỉ import từ client component (có hook React). Máy bật "giảm chuyển động" thì mọi thứ tắt
 * (globals.css và prefersReducedMotion).
 */
export const MOTION = {
  backdrop: "motion-backdrop",
  dialog: "motion-dialog",
  drawer: "motion-drawer",
  pop: "motion-pop",
  popUp: "motion-pop-up",
  zoom: "motion-zoom",
} as const;

/** Bằng các biến CSS --motion-fast / --motion-base / --motion-slow (ms). */
export const MOTION_MS = { fast: 150, base: 220, slow: 300 } as const;

/** Easing của mọi thứ đi vào (CSS --ease-out-soft). */
export const EASE_OUT_SOFT = "cubic-bezier(0.16, 1, 0.3, 1)";

/**
 * Lò xo dạng easing CSS `linear()`: lao tới, vượt nhẹ rồi dừng. `damping` 1 = không vượt, nhỏ hơn =
 * nảy nhiều hơn (0.7 vượt khoảng 5%). Biến CSS --ease-spring là kết quả của hàm này với giá trị mặc
 * định — muốn đổi cảm giác thì chạy lại hàm và chép dòng mới vào globals.css.
 */
export function springEasing(damping = 0.7, samples = 40): string {
  // Lò xo dao động tắt dần, đi từ 0 tới 1; thời gian co lại để tại t = 1 đã dừng (lệch < 0,1%).
  const omega = Math.log(1000) / damping;
  const omegaD = omega * Math.sqrt(Math.max(1 - damping * damping, 1e-6));
  const points: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const decay = Math.exp(-damping * omega * t);
    const x =
      i === samples
        ? 1
        : 1 - decay * (Math.cos(omegaD * t) + ((damping * omega) / omegaD) * Math.sin(omegaD * t));
    points.push(String(Math.round(x * 1000) / 1000));
  }
  return `linear(${points.join(", ")})`;
}

export const EASE_SPRING = springEasing();

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

function canAnimate(el: Element | null | undefined): el is HTMLElement {
  return !!el && typeof (el as HTMLElement).animate === "function" && !prefersReducedMotion();
}

// ───────────────────────────── Đóng hộp thoại có hiệu ứng ─────────────────────────────

/**
 * Ref callback cho phần ngoài cùng (nền tối) của một hộp thoại hiện bằng `{open && …}`: khi React gỡ
 * nó ra — dù đóng bằng ✕, Esc, bấm nền hay trang tự đóng sau khi lưu — một bản sao ở lại màn hình
 * chừng 150 ms để chạy hiệu ứng đóng (`[data-closing]` trong globals.css) rồi mới mất. Bản sao không
 * nhận bấm, không nhận focus; hộp thật đã đi rồi nên không gì phải chờ.
 *
 * Khai báo ở cấp module để không đổi danh tính (ref callback mới mỗi lần render = gỡ ra gắn lại).
 */
export function exitWithGhost(el: HTMLElement | null) {
  if (!el) return;
  return () => playExitGhost(el);
}

function playExitGhost(el: HTMLElement) {
  if (prefersReducedMotion() || !el.isConnected || typeof document === "undefined") return;
  const ghost = el.cloneNode(true) as HTMLElement;
  // cloneNode chỉ chép thuộc tính, không chép những gì đổi sau đó: vị trí cuộn và chữ đang gõ → chép tay.
  const from = [el, ...el.querySelectorAll<HTMLElement>("*")];
  const to = [ghost, ...ghost.querySelectorAll<HTMLElement>("*")];
  const scrolls: Array<[HTMLElement, number, number]> = [];
  from.forEach((src, i) => {
    const dst = to[i];
    if (!dst) return;
    if (src.scrollTop || src.scrollLeft) scrolls.push([dst, src.scrollTop, src.scrollLeft]);
    if (src instanceof HTMLInputElement && dst instanceof HTMLInputElement) {
      dst.value = src.value;
      dst.checked = src.checked;
    } else if (
      (src instanceof HTMLTextAreaElement || src instanceof HTMLSelectElement) &&
      (dst instanceof HTMLTextAreaElement || dst instanceof HTMLSelectElement)
    ) {
      dst.value = src.value;
    }
  });
  // React gỡ phần tử ngay sau đây; ở chế độ dev StrictMode chỉ giả vờ gỡ (phần tử vẫn còn) → đợi commit
  // xong (một microtask, vẫn trước lần vẽ kế tiếp) và chỉ chạy khi nó thật sự đã đi.
  queueMicrotask(() => {
    if (el.isConnected) return;
    ghost.setAttribute("data-closing", "");
    ghost.setAttribute("aria-hidden", "true");
    ghost.inert = true;
    for (const node of [ghost, ...ghost.querySelectorAll("[id]")]) node.removeAttribute("id");
    document.body.appendChild(ghost);
    for (const [node, top, left] of scrolls) {
      node.scrollTop = top;
      node.scrollLeft = left;
    }
    const remove = () => ghost.remove();
    ghost.addEventListener("animationend", (e) => e.target === ghost && remove());
    setTimeout(remove, MOTION_MS.slow + 100);
  });
}

/**
 * Giữ một thứ đang đóng lại trên màn hình thêm `ms` để chạy hiệu ứng đóng: `present` = đang mở hoặc
 * đang đóng dở. Dùng khi component tự quyết định lúc gỡ phần tử (không gỡ ngay theo `open`).
 */
export function usePresence(open: boolean, ms: number = MOTION_MS.fast): boolean {
  const [lingering, setLingering] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  if (prevOpen !== open) {
    setPrevOpen(open);
    setLingering(!open);
  }
  useEffect(() => {
    if (!lingering) return;
    const timer = setTimeout(() => setLingering(false), prefersReducedMotion() ? 0 : ms);
    return () => clearTimeout(timer);
  }, [lingering, ms]);
  return open || lingering;
}

// ───────────────────────────── Trang ─────────────────────────────

/**
 * Hiệu ứng vào trang trên `el`: chỉ mờ dần (không dịch chuyển — transform trên khung trang sẽ làm
 * phần tử position:fixed bên trong nhảy chỗ trong lúc chạy). Không gỡ / gắn lại nội dung nên trang
 * giữ trạng thái; Web Animations API, chạy xong không để lại gì.
 */
export function playPageEnter(el: HTMLElement | null) {
  if (!canAnimate(el)) return;
  return el.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: MOTION_MS.base,
    easing: EASE_OUT_SOFT,
  });
}
