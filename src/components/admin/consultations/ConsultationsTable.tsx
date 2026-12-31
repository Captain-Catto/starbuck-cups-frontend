import {
  MessageCircle,
  User,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Calendar,
  Trash2,
} from "lucide-react";
import type { Consultation, PaginationMeta } from "@/types";
import { Pagination } from "@/components/ui/Pagination";
import { TableSkeletonRows } from "@/components/admin/TableSkeletonRows";


interface ConsultationsTableProps {
  consultations: Consultation[];
  loading: boolean;
  pagination: PaginationMeta;
  onViewConsultation: (consultation: Consultation) => void;
  onDeleteConsultation: (consultationId: string) => void;
  onPageChange: (page: number) => void;
}

const statusConfig = {
  PENDING: {
    label: "Chờ xử lý",
    color: "bg-yellow-900 text-yellow-200",
    icon: Clock,
  },
  IN_PROGRESS: {
    label: "Đang xử lý",
    color: "bg-blue-900 text-blue-200",
    icon: MessageCircle,
  },
  RESOLVED: {
    label: "Đã giải quyết",
    color: "bg-gray-900 text-green-200",
    icon: CheckCircle,
  },
  CLOSED: {
    label: "Đã đóng",
    color: "bg-red-900 text-red-200",
    icon: XCircle,
  },
};

export function ConsultationsTable({
  consultations,
  loading,
  pagination,
  onViewConsultation,
  onDeleteConsultation,
  onPageChange,
}: ConsultationsTableProps) {
  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
      {/* Phone: one card per request instead of the wide table */}
      <ul className="divide-y divide-gray-700 md:hidden">
        {!loading && consultations.length === 0 && <li className="px-4 py-8 text-center text-sm text-gray-400">Chưa có yêu cầu tư vấn</li>}
        {consultations.map((consultation) => {
          const statusInfo = statusConfig[consultation.status as keyof typeof statusConfig];
          const StatusIcon = statusInfo?.icon ?? Clock;
          return (
            <li key={consultation.id} className="flex items-start gap-2 px-4 py-3">
              <button type="button" onClick={() => onViewConsultation(consultation)} className="min-w-0 flex-1 cursor-pointer text-left">
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate font-medium text-white">{consultation.customerName || "Khách hàng"}</span>
                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${statusInfo?.color ?? "bg-gray-700 text-white"}`}>
                    <StatusIcon className="size-3" />
                    {statusInfo?.label ?? consultation.status}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-gray-400">
                  {consultation.phoneNumber || "—"} · {new Date(consultation.createdAt).toLocaleDateString("vi-VN")}
                </div>
                {consultation.consultationItems.length > 0 && (
                  <div className="mt-0.5 truncate text-xs text-gray-300">
                    {consultation.consultationItems.length} SP: {consultation.consultationItems[0]?.productName}
                    {consultation.consultationItems.length > 1 && "…"}
                  </div>
                )}
              </button>
              <button
                type="button"
                onClick={() => onDeleteConsultation(consultation.id)}
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-400 active:bg-gray-700"
                aria-label="Xóa yêu cầu tư vấn"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-gray-700">
          <thead className="bg-gray-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Khách hàng
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Yêu cầu tư vấn
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Sản phẩm quan tâm
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Trạng thái
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Ngày tạo
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-white uppercase tracking-wider">
                Hành động
              </th>
            </tr>
          </thead>
          <tbody className="bg-gray-800 divide-y divide-gray-700">
            {loading ? (
              <TableSkeletonRows colSpan={6} />
            ) : consultations.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <MessageCircle className="size-12 text-white mx-auto mb-4" />
                  <p className="text-gray-300">Chưa có tư vấn nào</p>
                </td>
              </tr>
            ) : (
              consultations.map((consultation) => {
                const statusInfo = statusConfig[consultation.status as keyof typeof statusConfig];
                const StatusIcon = statusInfo?.icon ?? Clock;

                return (
                  <tr
                    key={consultation.id}
                    role="button"
                    tabIndex={0}
                    className="hover:bg-gray-700 cursor-pointer"
                    onClick={() => onViewConsultation(consultation)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onViewConsultation(consultation)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <User className="size-10 text-gray-500 p-2 bg-gray-700 rounded-full" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-white">
                            {consultation.customerName || "Khách hàng"}
                          </div>
                          <div className="text-sm text-gray-400">
                            {consultation.phoneNumber || "—"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-white max-w-xs">
                        <div className="truncate" title="Tư vấn sản phẩm">
                          Tư vấn {consultation.totalItems} sản phẩm
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-white">
                        {consultation.consultationItems.length > 0 ? (
                          <div>
                            <span className="font-medium">
                              {consultation.consultationItems.length} sản phẩm
                            </span>
                            <div className="text-xs text-gray-400 mt-1">
                              {consultation.consultationItems[0]?.productName}
                              {consultation.consultationItems.length > 1 && "…"}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-500">Không có</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full ${statusInfo?.color ?? "bg-gray-700 text-white"}`}>
                        <StatusIcon className="size-3" />
                        {statusInfo?.label ?? consultation.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-white">
                      <div className="flex items-center gap-1">
                        <Calendar className="size-4 text-gray-400" />
                        {new Date(consultation.createdAt).toLocaleDateString("vi-VN")}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button type="button"
                          onClick={() => onViewConsultation(consultation)}
                          className="text-white hover:bg-gray-700 p-1 rounded transition-colors cursor-pointer"
                          title="Xem chi tiết"
                        >
                          <Eye className="size-4" />
                        </button>
                        <button type="button"
                          onClick={(e) => { e.stopPropagation(); onDeleteConsultation(consultation.id); }}
                          className="text-white hover:bg-gray-700 p-1 rounded transition-colors cursor-pointer"
                          title="Xóa yêu cầu tư vấn"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.total_pages > 1 && (
        <div className="px-4 py-3 border-t border-gray-700">
          <Pagination
            data={pagination}
            onPageChange={onPageChange}
            className="justify-center"
          />
        </div>
      )}
    </div>
  );
}
