import { memo } from "react";
import { Edit2, Trash2, Eye, EyeOff, Package } from "lucide-react";
import type { Capacity, PaginationMeta } from "@/types";
import { Pagination } from "@/components/ui/Pagination";
import { TableSkeletonRows } from "@/components/admin/TableSkeletonRows";
import { useRole } from "@/hooks/useRole";
import { PERMISSIONS } from "@/lib/permissions";

interface CapacityWithCount extends Capacity {
  _count?: {
    products: number;
  };
}

interface CapacitiesTableProps {
  capacities: CapacityWithCount[];
  loading: boolean;
  actionLoading: string | null;
  searchQuery: string;
  pagination: PaginationMeta | null;
  onEdit: (capacity: Capacity) => void;
  onDelete: (capacity: CapacityWithCount) => void;
  onToggleStatus: (capacity: CapacityWithCount) => void;
  onPageChange: (page: number) => void;
}

interface CapacityRowProps {
  capacity: CapacityWithCount;
  actionLoading: string | null;
  onEdit: (capacity: Capacity) => void;
  onDelete: (capacity: CapacityWithCount) => void;
  onToggleStatus: (capacity: CapacityWithCount) => void;
}

const CapacityRow = memo(function CapacityRow({
  capacity,
  actionLoading,
  onEdit,
  onDelete,
  onToggleStatus,
}: CapacityRowProps) {
  // View-only accounts see the rows but not the edit / toggle / delete controls
  const { can } = useRole();
  const canManage = can(PERMISSIONS.CATALOG_MANAGE);
  const isLoading = actionLoading === capacity.id;
  return (
    <tr
      role="button"
      tabIndex={0}
      className={`hover:bg-gray-700 ${canManage ? "cursor-pointer" : ""}`}
      onClick={() => canManage && onEdit(capacity)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && canManage && onEdit(capacity)}
    >
      <td className="px-6 py-4 whitespace-nowrap">
        <div>
          <div className="text-sm font-medium text-white">{capacity.name}</div>
          {capacity.slug && (
            <div className="text-xs text-gray-300 bg-gray-700 px-2 py-1 rounded mt-1 inline-block">
              slug: {capacity.slug}
            </div>
          )}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-white">{capacity.volumeMl}ml</div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-white">{capacity._count?.products || 0}</div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span
          className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
            capacity.isActive ? "bg-gray-700 text-white" : "bg-gray-600 text-white"
          }`}
        >
          {capacity.isActive ? "Hoạt động" : "Không hoạt động"}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-white">
          {new Date(capacity.createdAt).toLocaleDateString("vi-VN")}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
        <div className={`flex items-center justify-end gap-2 ${canManage ? "" : "hidden"}`}>
          <button type="button"
            onClick={(e) => { e.stopPropagation(); onEdit(capacity); }}
            disabled={isLoading}
            className="text-white hover:bg-gray-600 p-1 rounded transition-colors cursor-pointer disabled:opacity-50"
            title="Chỉnh sửa"
          >
            <Edit2 className="size-4" />
          </button>
          <button type="button"
            onClick={(e) => { e.stopPropagation(); onToggleStatus(capacity); }}
            disabled={isLoading}
            className="text-white hover:bg-gray-600 p-1 rounded transition-colors cursor-pointer disabled:opacity-50"
            title={capacity.isActive ? "Vô hiệu hóa" : "Kích hoạt"}
          >
            {isLoading ? (
              <div className="animate-spin rounded-full size-4 border-b-2 border-white" />
            ) : capacity.isActive ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
          <button type="button"
            onClick={(e) => { e.stopPropagation(); onDelete(capacity); }}
            disabled={isLoading}
            className="text-white hover:bg-gray-600 p-1 rounded transition-colors cursor-pointer disabled:opacity-50"
            title="Xóa"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </td>
    </tr>
  );
});

export function CapacitiesTable({
  capacities,
  loading,
  actionLoading,
  searchQuery,
  pagination,
  onEdit,
  onDelete,
  onToggleStatus,
  onPageChange,
}: CapacitiesTableProps) {
  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-700">
          <thead className="bg-gray-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Tên dung tích
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Dung tích (ml)
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                Số sản phẩm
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
            ) : capacities.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <Package className="size-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">
                    {searchQuery ? "Không tìm thấy dung tích nào" : "Chưa có dung tích nào"}
                  </p>
                </td>
              </tr>
            ) : (
              capacities.map((capacity) => (
                <CapacityRow
                  key={capacity.id}
                  capacity={capacity}
                  actionLoading={actionLoading}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onToggleStatus={onToggleStatus}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.total_pages > 1 && (
        <div className="px-6 py-4 border-t border-gray-700">
          <Pagination data={pagination} onPageChange={onPageChange} />
        </div>
      )}
    </div>
  );
}
