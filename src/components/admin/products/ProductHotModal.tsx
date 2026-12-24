"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Flame, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { getAdminAuthHeaders } from "@/lib/admin-token";
import { exitWithGhost } from "@/lib/motion";

export interface HotLog {
  id: string;
  level: number;
  /** YYYY-MM-DD */
  loggedOn: string;
  note: string | null;
  /** Số lượng nhập that day, if one was entered */
  quantity: number | null;
  createdAt: string;
  createdBy: string | null;
}

/** Shows a score as typed: 7, 7.5, -2 (dot decimals, no trailing zeros) */
export const formatHot = (v: number) => String(Math.round(v * 100) / 100);

const todayVn = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
const formatDay = (d: string) => {
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
};

/** Colour for a score: grey when not rated (0 or below), red otherwise; scores have no fixed range */
export function hotColor(level: number) {
  return level > 0 ? "text-red-400" : "text-gray-500";
}

/** Rounded grid values for the chart's y axis covering [min, max] */
function niceTicks(min: number, max: number) {
  if (min === max) return [min];
  const raw = (max - min) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  return ticks;
}

/**
 * Line chart of the scores over time, one point per rating, oldest on the left (like a price chart).
 * Points sit at their real dates so gaps between ratings show as gaps.
 */
function HotChart({ logs }: { logs: HotLog[] }) {
  const W = 520;
  const H = 160;
  const PAD = { l: 28, r: 12, t: 12, b: 24 };
  const points = useMemo(() => [...logs].reverse(), [logs]);
  if (points.length === 0) {
    return <div className="flex h-40 items-center justify-center text-sm text-gray-500">Chưa có điểm nào, nhập điểm đầu tiên bên dưới.</div>;
  }
  const times = points.map((p) => Date.parse(`${p.loggedOn}T00:00:00Z`));
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  const span = t1 - t0 || 1;
  const x = (t: number) => (points.length === 1 ? (PAD.l + W - PAD.r) / 2 : PAD.l + ((t - t0) / span) * (W - PAD.l - PAD.r));
  // The axis follows the scores entered (always including 0), since any number can be typed
  const levels = points.map((p) => p.level);
  const lo = Math.min(0, ...levels);
  const hi = Math.max(...levels, lo + 1);
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(times[i]).toFixed(1)},${y(p.level).toFixed(1)}`).join(" ");
  const area = `${path} L${x(times[times.length - 1]).toFixed(1)},${y(lo)} L${x(times[0]).toFixed(1)},${y(lo)} Z`;
  // Up to 5 date labels spread over the range
  const labelIdx = points.length <= 5 ? points.map((_, i) => i) : [0, 1, 2, 3, 4].map((k) => Math.round((k * (points.length - 1)) / 4));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-full" role="img" aria-label="Biểu đồ độ hot theo ngày">
      {niceTicks(lo, hi).map((v) => (
        <g key={v}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="stroke-gray-700" strokeDasharray="3 3" />
          <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end" className="fill-gray-500 text-[10px]">
            {formatHot(v)}
          </text>
        </g>
      ))}
      <path d={area} className="fill-red-500/10" />
      <path d={path} fill="none" className="stroke-red-400" strokeWidth={2} strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={p.id} cx={x(times[i])} cy={y(p.level)} r={3.5} className="fill-red-400">
          <title>{`${formatDay(p.loggedOn)}: ${formatHot(p.level)}${p.quantity ? ` · nhập ${p.quantity} cái` : ""}${p.note ? ` – ${p.note}` : ""}`}</title>
        </circle>
      ))}
      {points.map((p, i) =>
        p.quantity ? (
          <g key={`q${p.id}`}>
            <rect x={x(times[i]) - 3} y={H - PAD.b - 8} width={6} height={8} rx={1} className="fill-sky-400/80" />
            <title>{`${formatDay(p.loggedOn)}: nhập ${p.quantity} cái`}</title>
          </g>
        ) : null
      )}
      {[...new Set(labelIdx)].map((i) => (
        <text key={i} x={x(times[i])} y={H - 6} textAnchor="middle" className="fill-gray-400 text-[10px]">
          {formatDay(points[i].loggedOn).slice(0, 5)}
        </text>
      ))}
    </svg>
  );
}

/**
 * Small window for a product's độ hot: chart of past ratings, a form to rate it for a day (any number the
 * admin types, and an optional note such as what customers asked), and the history with a delete for mistakes.
 */
export function ProductHotModal({
  productId,
  productName,
  canManage,
  onClose,
  onLevelChange,
}: {
  productId: string;
  productName: string;
  canManage: boolean;
  onClose: () => void;
  /** Called with the new current score after a rating is added or removed */
  onLevelChange: (level: number) => void;
}) {
  const [logs, setLogs] = useState<HotLog[] | null>(null);
  const [date, setDate] = useState(todayVn);
  /** Kept as typed so "7." or "-" can be on the way to a number */
  const [level, setLevel] = useState("");
  const [note, setNote] = useState("");
  /** Số lượng nhập that day, optional */
  const [quantity, setQuantity] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/products/${productId}/hot-logs`, { headers: getAdminAuthHeaders() });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.message || "Không tải được lịch sử");
      setLogs(data.data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không tải được lịch sử");
      setLogs([]);
    }
  }, [productId]);

  useEffect(() => {
    // State is set after the fetch resolves (syncing with the server)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const levelNum = Number(level.replace(",", "."));
  const quantityNum = quantity.trim() === "" ? null : Number(quantity);
  const quantityOk = quantityNum === null || Number.isInteger(quantityNum);
  const levelOk = level.trim() !== "" && Number.isFinite(levelNum) && quantityOk;

  const save = async () => {
    if (!levelOk) {
      toast.error(quantityOk ? "Nhập điểm là một số" : "Số lượng là số nguyên");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}/hot-logs`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
        body: JSON.stringify({ level: levelNum, date, quantity: quantityNum, note: note.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.message || "Không lưu được");
      onLevelChange(data.data.hotLevel);
      setNote("");
      setLevel("");
      setQuantity("");
      toast.success(`Đã lưu độ hot ${formatHot(levelNum)} ngày ${formatDay(date)}`);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không lưu được");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (log: HotLog) => {
    try {
      const res = await fetch(`/api/admin/products/${productId}/hot-logs/${log.id}`, {
        method: "DELETE",
        headers: getAdminAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.message || "Không xoá được");
      onLevelChange(data.data.hotLevel);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không xoá được");
    }
  };

  const input = "rounded-md border border-gray-600 bg-gray-700 px-2 py-1.5 text-sm text-white";

  return (
    <div
      ref={exitWithGhost}
      className="motion-backdrop fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Độ hot: ${productName}`}
        className="motion-dialog flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-gray-700 bg-gray-800"
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-700 px-5 py-4">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-base font-semibold text-white">
              <Flame className="size-4 text-red-400" aria-hidden /> Độ hot
            </h3>
            <p className="mt-0.5 truncate text-sm text-gray-400" title={productName}>
              {productName}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded p-1 text-gray-400 hover:bg-gray-700 hover:text-white">
            <X className="size-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4">
          {logs === null ? <div className="h-40 animate-pulse rounded bg-gray-700/50" /> : <HotChart logs={logs} />}

          {canManage && (
            <div className="mt-4 rounded-lg border border-gray-700 bg-gray-900/40 p-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm text-gray-300">
                  Ngày
                  <input type="date" value={date} max={todayVn()} onChange={(e) => setDate(e.target.value)} className={input} />
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-300">
                  Điểm
                  <input
                    type="text"
                    inputMode="decimal"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !saving && save()}
                    placeholder={logs?.[0] ? formatHot(logs[0].level) : "vd: 7"}
                    className={`${input} w-24 font-bold tabular-nums`}
                    autoFocus
                  />
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-300">
                  SL nhập
                  <input
                    type="text"
                    inputMode="numeric"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !saving && save()}
                    placeholder="tuỳ chọn"
                    className={`${input} w-24 tabular-nums`}
                  />
                </label>
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !saving && save()}
                  placeholder="Ghi chú (tuỳ chọn), vd: khách hỏi nhiều, hết hàng nhanh…"
                  maxLength={500}
                  className={`${input} min-w-0 flex-1 py-2`}
                />
                <button
                  type="button"
                  onClick={save}
                  disabled={saving || !date || !levelOk}
                  className="shrink-0 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {saving ? "Đang lưu…" : "Lưu"}
                </button>
              </div>
            </div>
          )}

          <h4 className="mt-5 mb-2 text-sm font-medium text-gray-300">Lịch sử ({logs?.length ?? 0})</h4>
          {logs && logs.length > 0 ? (
            <ul className="divide-y divide-gray-700 rounded-lg border border-gray-700">
              {logs.map((log, i) => {
                const prev = logs[i + 1];
                const diff = prev ? log.level - prev.level : 0;
                return (
                  <li key={log.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span className="w-20 shrink-0 tabular-nums text-gray-300">{formatDay(log.loggedOn)}</span>
                    <span className={`w-14 shrink-0 font-bold tabular-nums ${hotColor(log.level)}`}>
                      {formatHot(log.level)}
                    </span>
                    <span className={`w-12 shrink-0 text-xs tabular-nums ${diff > 0 ? "text-green-400" : diff < 0 ? "text-red-400" : "text-gray-600"}`}>
                      {prev ? (diff > 0 ? `▲${formatHot(diff)}` : diff < 0 ? `▼${formatHot(-diff)}` : "–") : ""}
                    </span>
                    <span className="w-16 shrink-0 text-xs tabular-nums text-sky-300">{log.quantity ? `nhập ${log.quantity}` : ""}</span>
                    <span className="min-w-0 flex-1 truncate text-gray-400" title={log.note ?? undefined}>
                      {log.note || ""}
                    </span>
                    {log.createdBy && <span className="hidden shrink-0 text-xs text-gray-500 sm:inline">{log.createdBy}</span>}
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => remove(log)}
                        aria-label={`Xoá điểm ngày ${formatDay(log.loggedOn)}`}
                        className="shrink-0 rounded p-1 text-gray-500 hover:bg-gray-700 hover:text-red-400"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            logs && <p className="text-sm text-gray-500">Chưa có lịch sử.</p>
          )}
        </div>
      </div>
    </div>
  );
}
