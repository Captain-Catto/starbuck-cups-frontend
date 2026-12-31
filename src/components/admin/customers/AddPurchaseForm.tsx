"use client";

import OptimizedImage from "@/components/OptimizedImage";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, ShoppingBag, Save, MapPin } from "lucide-react";
import { getAdminAuthHeaders } from "@/lib/admin-token";
import { formatHot, hotColor, type HotLog } from "@/components/admin/products/ProductHotModal";
import { formatPoints } from "@/lib/customerTier";
import { formatK, isPlainAmount, parseRevenueFormula, toThousands } from "@/lib/revenueFormula";

export interface FoundProduct {
  /** Empty for a line that is only a doanh số (no product picked); `name` is then its label */
  id: string;
  name: string;
  unitPrice?: number | string;
  contributionPoints?: number | string;
  /** Độ hot, shown in the search results once rated */
  hotLevel?: number | string;
  capacity?: { name: string } | null;
  productImages?: { url: string }[];
}

/** The độ hot rating (lô) a line was sold at, as copied onto the order */
export interface PurchaseHot {
  logId: string;
  level: number;
  /** YYYY-MM-DD */
  loggedOn: string;
  /** Số lượng nhập of that rating */
  quantity?: number | null;
  note?: string | null;
}

/** One line for a rating: điểm · ngày (giờ ghi) · số lượng nhập · ghi chú */
export function hotLabel(h: Pick<PurchaseHot, "level" | "loggedOn" | "quantity" | "note">, time = "") {
  const day = [h.loggedOn.split("-").reverse().join("/"), time].filter(Boolean).join(" ");
  return [formatHot(h.level), day, h.quantity ? `nhập ${h.quantity}` : "", h.note?.trim()].filter(Boolean).join(" · ");
}

interface Line {
  key: number;
  product: FoundProduct;
  quantity: number;
  /** Doanh số as typed, in nghìn đ: a number or a sum like "1310-25+1270+900" */
  formula: string;
  /** Độ cống hiến per unit */
  points: number;
  /** The points box as typed, so "0." or "0,5" can be typed without being reformatted */
  pointsText?: string;
  /** Rating (lô) picked; null = none, undefined = not touched yet (a product with a single rating gets that one) */
  hotLogId?: string | null;
  /** The rating saved on the order being edited, still offered if it was deleted from the history since */
  savedHot?: PurchaseHot;
}

const DEFAULT_ADDRESS = "__default";

const todayVn = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

/** An address as stored on a recorded purchase (a copy, so it stays even if the customer's address changes) */
export interface PurchaseAddress {
  addressId?: string;
  recipientName?: string | null;
  recipientPhone?: string | null;
  addressLine?: string;
  note?: string | null;
}

interface CustomerAddressOption {
  id: string;
  recipientName?: string | null;
  recipientPhone?: string | null;
  addressLine: string;
  isDefault: boolean;
}

/** One line for an address: tên · SĐT · địa chỉ */
export function addressLabel(a: { recipientName?: string | null; recipientPhone?: string | null; addressLine?: string }) {
  return [a.recipientName, a.recipientPhone, a.addressLine].map((v) => v?.trim()).filter(Boolean).join(" · ") || "(địa chỉ trống)";
}

/** A recorded purchase opened for editing (an order whose number starts with MUA). */
export interface EditablePurchase {
  orderId: string;
  orderNumber?: string;
  /** YYYY-MM-DD, Vietnam day */
  date: string;
  notes: string;
  /** Copy of the address the order was sent to, as stored on the order */
  address?: PurchaseAddress | null;
  lines: { product: FoundProduct; quantity: number; formula: string; points: number; hot?: PurchaseHot | null }[];
}

/** Picks which of the product's độ hot ratings (lô) a line was sold at */
function HotPicker({
  productId,
  logs,
  saved,
  value,
  onChange,
  onReload,
  className,
}: {
  productId: string;
  logs?: HotLog[] | "error";
  saved?: PurchaseHot;
  value: string;
  onChange: (logId: string) => void;
  onReload: (productId: string) => void;
  className: string;
}) {
  if (!productId) return <span className="text-gray-500">—</span>;
  if (logs === undefined && !saved) return <span className="text-xs text-gray-400">Đang tải…</span>;
  if (logs === "error" && !saved) {
    return (
      <button type="button" onClick={() => onReload(productId)} className="whitespace-nowrap text-xs text-red-400 underline">
        Không tải được, thử lại
      </button>
    );
  }
  const list = Array.isArray(logs) ? logs : [];
  const savedGone = saved && !list.some((log) => log.id === saved.logId) ? saved : null;
  if (!list.length && !savedGone) return <span className="whitespace-nowrap text-xs text-gray-500">Chưa chấm</span>;
  // Two ratings that read the same are told apart by when they were entered
  const plain = list.map((log) => hotLabel(log));
  const labels = list.map((log, i) =>
    plain.filter((label) => label === plain[i]).length > 1
      ? hotLabel(log, new Date(log.createdAt).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }))
      : plain[i]
  );
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onFocus={() => onReload(productId)}
      aria-label="Độ hot lúc khách mua"
      className={`${className} w-64 ${value ? "font-semibold" : "text-gray-400"}`}
    >
      <option value="">Chọn độ hot…</option>
      {savedGone && (
        <option value={savedGone.logId}>
          {hotLabel(savedGone)}
          {Array.isArray(logs) ? " (đã xoá khỏi lịch sử)" : ""}
        </option>
      )}
      {list.map((log, i) => (
        <option key={log.id} value={log.id}>
          {labels[i]}
        </option>
      ))}
    </select>
  );
}

/**
 * Record products a customer bought straight from their page, without the order wizard. Saved as one
 * delivered order dated the chosen day, so it counts in doanh số, số lượng SP and độ cống hiến.
 * With `editing`, the same form changes or deletes a purchase recorded this way. With `copyFrom`, it
 * starts filled from another order (dated today) and saves a new one.
 */
export function AddPurchaseForm({
  customerId,
  onAdded,
  editing,
  copyFrom,
  onClose,
}: {
  customerId: string;
  onAdded: () => void;
  editing?: EditablePurchase;
  /** Start a new purchase with this order's products, quantities, doanh số and points */
  copyFrom?: EditablePurchase;
  /** Called when an edit is saved, deleted or cancelled */
  onClose?: () => void;
}) {
  const source = editing ?? copyFrom;
  const [open, setOpen] = useState(Boolean(source));
  const [date, setDate] = useState(() => editing?.date ?? todayVn());
  const [notes, setNotes] = useState(source?.notes ?? "");
  const [lines, setLines] = useState<Line[]>(() =>
    (source?.lines ?? []).map(({ hot, ...l }, i) => ({
      ...l,
      key: -(i + 1),
      // A copy is a new sale, possibly from another lô, so its độ hot is picked again
      ...(editing && { hotLogId: hot?.logId ?? null, savedHot: hot ?? undefined }),
    }))
  );
  // Each product's ratings, by product id; "error" when they could not be loaded
  const [hotLogs, setHotLogs] = useState<Record<string, HotLog[] | "error">>({});
  const [deleting, setDeleting] = useState(false);
  // "" = no address; a new purchase picks the default address once the list loads
  const [addressId, setAddressId] = useState<string>(() => (source ? (source.address?.addressId ?? "") : DEFAULT_ADDRESS));
  const [addresses, setAddresses] = useState<CustomerAddressOption[] | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoundProduct[]>([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const nextKey = useRef(1);
  const searchAbort = useRef<AbortController | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const editingAddressId = editing?.address?.addressId;
  // The customer's addresses, loaded when the form opens and again when the picker is focused,
  // so one just added in "Danh sách địa chỉ" shows up without reloading the page
  const loadAddresses = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/customers/${customerId}`, { headers: getAdminAuthHeaders() });
      const data = await res.json();
      if (!res.ok || !data?.success) return;
      const list: CustomerAddressOption[] = data.data?.addresses ?? [];
      setAddresses(list);
      setAddressId((cur) => {
        if (cur === DEFAULT_ADDRESS) return list.find((a) => a.isDefault)?.id ?? list[0]?.id ?? "";
        // A copied order's address that the customer no longer has: start with none instead
        if (cur && cur !== editingAddressId && cur !== "__saved" && !list.some((a) => a.id === cur)) return "";
        return cur;
      });
    } catch {
      // Leave the picker as it is
    }
  }, [customerId, editingAddressId]);

  useEffect(() => {
    // State is only set after the fetch resolves (syncing with the server), not synchronously here
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) loadAddresses();
  }, [open, loadAddresses]);

  // Loaded when a product is added and again when its picker is focused, so a new rating shows up
  const loadHotLogs = useCallback(async (productId: string) => {
    try {
      const res = await fetch(`/api/admin/products/${productId}/hot-logs`, { headers: getAdminAuthHeaders() });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error();
      const logs: HotLog[] = data.data ?? [];
      setHotLogs((prev) => ({ ...prev, [productId]: logs }));
      if (logs.length === 1) {
        setLines((prev) =>
          prev.map((l) => (l.product.id === productId && l.hotLogId === undefined ? { ...l, hotLogId: logs[0].id } : l))
        );
      }
    } catch {
      setHotLogs((prev) => (Array.isArray(prev[productId]) ? prev : { ...prev, [productId]: "error" }));
    }
  }, []);

  // Products the form starts with (editing or copying an order)
  const startProductIds = useRef([...new Set((source?.lines ?? []).map((l) => l.product.id).filter(Boolean))]);
  useEffect(() => {
    startProductIds.current.forEach((id) => loadHotLogs(id));
  }, [loadHotLogs]);

  // The order's saved address when it is no longer in the customer's list (edited or deleted since)
  const savedAddress =
    editing?.address && !addresses?.some((a) => a.id === editing.address?.addressId) ? editing.address : null;
  const KEEP_SAVED = "__saved"; // same value as checked in loadAddresses

  const search = (term: string) => {
    setQuery(term);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (!term.trim()) {
      setResults([]);
      return;
    }
    searchTimer.current = setTimeout(async () => {
      searchAbort.current?.abort();
      const controller = new AbortController();
      searchAbort.current = controller;
      setSearching(true);
      try {
        const res = await fetch(`/api/admin/products?search=${encodeURIComponent(term)}&limit=8`, {
          headers: getAdminAuthHeaders(),
          signal: controller.signal,
        });
        const data = await res.json();
        setResults(data?.success ? data.data?.items ?? [] : []);
      } catch (e) {
        if (!(e instanceof Error && e.name === "AbortError")) setResults([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 250);
  };

  const addProduct = (product: FoundProduct) => {
    setLines((prev) => [
      ...prev,
      {
        key: nextKey.current++,
        product,
        quantity: 1,
        // Products have no price on the site (0), so start empty for the admin to type it
        formula: Number(product.unitPrice) > 0 ? toThousands(Number(product.unitPrice)) : "",
        points: product.contributionPoints != null ? Number(product.contributionPoints) : 1,
      },
    ]);
    setQuery("");
    setResults([]);
    loadHotLogs(product.id);
  };

  /** A line with only a doanh số, for loading old totals when the products are not known */
  const addRevenueOnly = () => {
    setLines((prev) => [
      ...prev,
      { key: nextKey.current++, product: { id: "", name: "" }, quantity: 1, formula: "", points: 1 },
    ]);
  };

  const update = (key: number, patch: Partial<Line>) =>
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const setQuantity = (line: Line, quantity: number) => {
    // A plain amount follows the quantity (same price per unit); a typed formula is left as it is.
    if (!isPlainAmount(line.formula)) return update(line.key, { quantity });
    const total = parseRevenueFormula(line.formula).total ?? 0;
    const unit = line.quantity > 0 ? total / line.quantity : Number(line.product.unitPrice) || 0;
    update(line.key, { quantity, formula: toThousands(unit * quantity) });
  };

  const parsed = new Map(lines.map((l) => [l.key, parseRevenueFormula(l.formula)]));
  const invalid = lines.some((l) => parsed.get(l.key)?.total == null || (parsed.get(l.key)?.total ?? 0) < 0);
  const totals = lines.reduce(
    (t, l) => {
      const p = parsed.get(l.key)!;
      return {
        qty: t.qty + l.quantity,
        revenue: t.revenue + (p.total ?? 0),
        discount: t.discount + p.discount,
        points: t.points + l.points * l.quantity,
      };
    },
    { qty: 0, revenue: 0, discount: 0, points: 0 }
  );

  const reset = () => {
    setLines([]);
    setNotes("");
    setAddressId(addresses?.find((a) => a.isDefault)?.id ?? addresses?.[0]?.id ?? "");
    setDate(todayVn());
    setQuery("");
    setResults([]);
  };

  const save = async () => {
    if (!lines.length || invalid) return;
    setSaving(true);
    try {
      const url = editing
        ? `/api/admin/customers/${customerId}/purchases/${editing.orderId}`
        : `/api/admin/customers/${customerId}/purchases`;
      const res = await fetch(url, {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
        body: JSON.stringify({
          date,
          notes: notes.trim() || undefined,
          // Keep the saved copy as it is when that is what's still picked; "" clears it
          addressId:
            addressId === KEEP_SAVED || (savedAddress && addressId === savedAddress.addressId)
              ? undefined
              : addressId === DEFAULT_ADDRESS
                ? undefined
                : addressId || null,
          items: lines.map((l) => ({
            productId: l.product.id || undefined,
            name: l.product.id ? undefined : l.product.name.trim() || undefined,
            hotLogId: l.product.id ? (l.hotLogId ?? null) : undefined,
            quantity: l.quantity,
            revenue: parsed.get(l.key)?.total ?? 0,
            formula: l.formula.trim(),
            discount: parsed.get(l.key)?.discount ?? 0,
            points: l.points,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.message || "Không lưu được");
      toast.success(
        editing ? `Đã lưu đơn ${data.data?.orderNumber ?? ""}` : `Đã thêm ${totals.qty} sản phẩm (${data.data?.orderNumber ?? ""})`
      );
      if (editing || copyFrom) onClose?.();
      else {
        reset();
        setOpen(false);
      }
      onAdded();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không lưu được");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editing || !window.confirm(`Xoá đơn ${editing.orderNumber ?? ""}? Doanh số và độ CH của đơn này sẽ bị trừ ra.`)) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/customers/${customerId}/purchases/${editing.orderId}`, {
        method: "DELETE",
        headers: getAdminAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.message || "Không xoá được");
      toast.success(`Đã xoá đơn ${editing.orderNumber ?? ""}`);
      onClose?.();
      onAdded();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không xoá được");
    } finally {
      setDeleting(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gray-600 bg-gray-800 px-4 py-3 text-sm font-medium text-gray-200 hover:border-gray-400 hover:bg-gray-700"
      >
        <ShoppingBag className="size-4" />
        Thêm sản phẩm khách đã mua
      </button>
    );
  }

  const input = "rounded-md border border-gray-600 bg-gray-700 px-2 py-1.5 text-sm text-white";

  return (
    <div className="rounded-lg border border-gray-700 bg-gray-800 p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-white">
          {editing
            ? `Sửa đơn #${editing.orderNumber ?? ""}`
            : copyFrom
              ? `Nhân bản đơn #${copyFrom.orderNumber ?? ""} thành đơn mới`
              : "Thêm sản phẩm khách đã mua"}
        </h3>
        <label className="flex items-center gap-2 text-sm text-gray-300">
          Ngày mua
          <input type="date" value={date} max={todayVn()} onChange={(e) => setDate(e.target.value)} className={input} />
        </label>
      </div>

      {/* Product search */}
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Tìm sản phẩm theo tên để thêm…"
          aria-label="Tìm sản phẩm"
          className={`${input} w-full py-2`}
        />
        {(searching || results.length > 0) && (
          <div className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-md border border-gray-600 bg-gray-900 shadow-lg">
            {searching && <div className="px-3 py-2 text-sm text-gray-400">Đang tìm…</div>}
            {results.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => addProduct(p)}
                className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm text-gray-200 hover:bg-gray-700"
              >
                {p.productImages?.[0]?.url && (
                  <OptimizedImage src={p.productImages[0].url} alt="" width={32} height={32} className="size-8 shrink-0 rounded object-cover" />
                )}
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="min-w-0 break-words sm:truncate">{p.name}</span>
                  {Number(p.hotLevel) > 0 && (
                    <span
                      title="Độ hot"
                      className={`shrink-0 rounded-md border border-gray-600 px-1.5 py-0.5 text-xs font-semibold tabular-nums ${hotColor(Number(p.hotLevel))}`}
                    >
                      Hot {formatHot(Number(p.hotLevel))}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-xs text-gray-400">
                  {Number(p.unitPrice) > 0 && `${formatK(Number(p.unitPrice))} · `}
                  {formatPoints(p.contributionPoints ?? 1)} điểm
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={addRevenueOnly}
        className="mt-2 inline-flex items-center gap-1 rounded-md border border-dashed border-gray-600 px-3 py-1.5 text-xs text-gray-300 hover:bg-gray-700"
      >
        <Plus className="size-3.5" />
        Chỉ nhập doanh số (không chọn sản phẩm)
      </button>

      {/* Lines */}
      {lines.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-gray-400">
              <tr>
                <th className="py-2 pr-3 font-medium">Sản phẩm</th>
                <th className="hidden py-2 pr-3 font-medium sm:table-cell" title="Khách mua lúc sản phẩm ở độ hot nào (lô nào)">
                  Độ hot
                </th>
                <th className="py-2 pr-3 font-medium">SL</th>
                <th className="py-2 pr-3 font-medium" title="Nghìn đồng, gõ được phép cộng trừ như trong Sheet: 1310-25+900. Phần trừ được tính là giảm / hỗ trợ.">
                  Doanh số (nghìn đ)
                </th>
                <th className="py-2 pr-3 font-medium">Điểm / SP</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.key} className="border-t border-gray-700">
                  <td className="max-w-xs py-2 pr-3 text-gray-200" title={l.product.name}>
                    {!l.product.id ? (
                      <input
                        type="text"
                        value={l.product.name}
                        onChange={(e) => update(l.key, { product: { id: "", name: e.target.value } })}
                        placeholder="Mô tả (tuỳ chọn), vd: Doanh số 2025"
                        className={`${input} w-full`}
                        aria-label="Mô tả dòng doanh số"
                      />
                    ) : (
                    <div className="flex items-center gap-2">
                      {l.product.productImages?.[0]?.url && (
                              <OptimizedImage src={l.product.productImages[0].url} alt="" width={32} height={32} className="size-8 shrink-0 rounded object-cover" />
                      )}
                      <span className="truncate">{l.product.name}</span>
                    </div>
                    )}
                    {/* Phones: under the name, since the column would be off screen */}
                    {l.product.id && (
                      <div className="mt-2 flex items-center gap-2 sm:hidden">
                        <span className="shrink-0 text-xs text-gray-400">Độ hot</span>
                        <HotPicker
                          productId={l.product.id}
                          logs={hotLogs[l.product.id]}
                          saved={l.savedHot}
                          value={l.hotLogId ?? ""}
                          onChange={(id) => update(l.key, { hotLogId: id || null })}
                          onReload={loadHotLogs}
                          className={input}
                        />
                      </div>
                    )}
                  </td>
                  <td className="hidden py-2 pr-3 sm:table-cell">
                    <HotPicker
                      productId={l.product.id}
                      logs={hotLogs[l.product.id]}
                      saved={l.savedHot}
                      value={l.hotLogId ?? ""}
                      onChange={(id) => update(l.key, { hotLogId: id || null })}
                      onReload={loadHotLogs}
                      className={input}
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <input
                      type="number"
                      min="1"
                      value={l.quantity}
                      onChange={(e) => setQuantity(l, Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                      className={`${input} w-16`}
                      aria-label="Số lượng"
                    />
                  </td>
                  <td className="py-2 pr-3">
                    <input
                      type="text"
                      value={l.formula}
                      onChange={(e) => update(l.key, { formula: e.target.value })}
                      placeholder="1310-25"
                      className={`${input} w-44 font-mono ${parsed.get(l.key)?.total == null ? "border-red-500" : ""}`}
                      aria-label="Doanh số (nghìn đồng, gõ được phép cộng trừ)"
                    />
                    {(() => {
                      const p = parsed.get(l.key)!;
                      if (p.total == null) return <div className="mt-1 text-xs text-red-400">Chỉ gõ số và dấu + -</div>;
                      if (p.total < 0) return <div className="mt-1 text-xs text-red-400">Doanh số bị âm</div>;
                      return (
                        <div className="mt-1 text-xs text-gray-400">
                          = {formatK(p.total)}
                          {p.discount > 0 && <span className="ml-1 text-amber-300">(giảm {formatK(p.discount)})</span>}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="py-2 pr-3">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={l.pointsText ?? String(l.points)}
                      onChange={(e) => {
                        const text = e.target.value.replace(/[^\d.,]/g, "");
                        const points = Math.max(0, Math.round((Number(text.replace(",", ".")) || 0) * 1000) / 1000);
                        update(l.key, { pointsText: text, points });
                      }}
                      placeholder="1"
                      className={`${input} w-20`}
                      aria-label="Điểm cống hiến mỗi sản phẩm"
                    />
                  </td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => setLines((prev) => prev.filter((x) => x.key !== l.key))}
                      className="rounded p-1 text-gray-400 hover:bg-gray-700 hover:text-white"
                      aria-label="Bỏ sản phẩm này"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 flex flex-wrap gap-4 border-t border-gray-700 pt-3 text-sm text-gray-300">
            <span>
              Doanh số: <b className="text-green-400">{formatK(totals.revenue)}</b>
            </span>
            <span>
              Số lượng SP: <b className="text-white">{totals.qty}</b>
            </span>
            <span>
              Độ CH: <b className="text-amber-300">{formatPoints(totals.points)}</b>
            </span>
            {totals.discount > 0 && (
              <span>
                Giảm / hỗ trợ: <b className="text-amber-300">{formatK(totals.discount)}</b>
              </span>
            )}
          </div>
        </div>
      )}

      <label className="mt-4 flex items-center gap-2 text-sm text-gray-300">
        <MapPin className="size-4 shrink-0 text-gray-400" aria-hidden />
        <span className="shrink-0">Địa chỉ giao</span>
        <select
          value={savedAddress && addressId === savedAddress.addressId ? KEEP_SAVED : addressId}
          onChange={(e) => setAddressId(e.target.value)}
          onFocus={loadAddresses}
          aria-label="Địa chỉ giao"
          className={`${input} min-w-0 flex-1 py-2`}
        >
          {addresses === null && addressId === DEFAULT_ADDRESS && <option value={DEFAULT_ADDRESS}>Đang tải địa chỉ…</option>}
          <option value="">Không có địa chỉ</option>
          {savedAddress && <option value={KEEP_SAVED}>{addressLabel(savedAddress)} (đã lưu trong đơn)</option>}
          {addresses?.map((a) => (
            <option key={a.id} value={a.id}>
              {addressLabel(a)}
              {a.isDefault ? " (mặc định)" : ""}
            </option>
          ))}
        </select>
      </label>
      {addresses?.length === 0 && (
        <p className="mt-1 text-xs text-gray-500">Khách chưa có địa chỉ, thêm ở khung &quot;Danh sách địa chỉ&quot; rồi chọn lại ở đây.</p>
      )}

      <input
        type="text"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Ghi chú (tuỳ chọn)"
        aria-label="Ghi chú"
        className={`${input} mt-4 w-full py-2`}
      />

      <div className="mt-4 flex justify-end gap-2">
        {editing && (
          <button
            type="button"
            onClick={remove}
            disabled={deleting || saving}
            className="mr-auto inline-flex items-center gap-2 rounded-lg border border-red-700 px-4 py-2 text-sm text-red-300 hover:bg-red-900/40 disabled:opacity-50"
          >
            <Trash2 className="size-4" />
            {deleting ? "Đang xoá…" : "Xoá đơn"}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (editing || copyFrom) return onClose?.();
            reset();
            setOpen(false);
          }}
          className="rounded-lg bg-gray-700 px-4 py-2 text-sm text-gray-200 hover:bg-gray-600"
        >
          Huỷ
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving || deleting || !lines.length || invalid}
          className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2 text-sm font-medium text-white hover:bg-green-600 disabled:opacity-50"
        >
          {editing ? <Save className="size-4" /> : <Plus className="size-4" />}
          {saving ? "Đang lưu…" : "Lưu"}
        </button>
      </div>
    </div>
  );
}
