import { X } from "lucide-react";
import { TranslatedNameFields } from "@/components/admin/TranslatedNameFields";
import type { Capacity } from "@/types";
import { exitWithGhost } from "@/lib/motion";

interface CapacityFormData {
  name: string;
  nameEn: string;
  nameZh: string;
  volumeMl: number;
  isActive: boolean;
}

interface CapacityFormErrors {
  name?: string;
  volumeMl?: string;
  isActive?: string;
}

interface CapacityFormModalProps {
  showModal: boolean;
  editingCapacity: Capacity | null;
  formData: CapacityFormData;
  formErrors: CapacityFormErrors;
  actionLoading: string | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onFormDataChange: (data: CapacityFormData) => void;
}

export function CapacityFormModal({
  showModal,
  editingCapacity,
  formData,
  formErrors,
  actionLoading,
  onClose,
  onSubmit,
  onFormDataChange,
}: CapacityFormModalProps) {
  if (!showModal) return null;

  return (
    <div ref={exitWithGhost} className="motion-backdrop fixed inset-0 bg-zinc-950 bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="motion-dialog bg-gray-800 rounded-lg max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h3 className="text-lg font-semibold text-white">
            {editingCapacity ? "Chỉnh sửa dung tích" : "Thêm dung tích mới"}
          </h3>
          <button type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-300 cursor-pointer"
          >
            <X className="size-6" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6">
          <div className="space-y-4">
            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="capacityformmodal-vd-size-l-size-xl">
                Tên dung tích *
              </label>
              <input aria-label="Vd: Size L, Size XL..."
                type="text"
                value={formData.name}
                onChange={(e) =>
                  onFormDataChange({ ...formData, name: e.target.value })
                }
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-gray-700 text-white ${
                  formErrors.name ? "border-red-500" : "border-gray-600"
                }`}
                placeholder="Vd: Size L, Size XL..." id="capacityformmodal-vd-size-l-size-xl"
              />
              {formErrors.name && (
                <p className="text-red-400 text-sm mt-1">
                  {formErrors.name}
                </p>
              )}
            </div>

            <TranslatedNameFields value={formData} onChange={onFormDataChange} idPrefix="capacity" />

            {/* Volume */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="capacityformmodal-473">
                Dung tích (ml) *
              </label>
              <input aria-label="473"
                type="number"
                value={formData.volumeMl}
                onChange={(e) =>
                  onFormDataChange({
                    ...formData,
                    volumeMl: parseInt(e.target.value) || 0,
                  })
                }
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-gray-700 text-white ${
                  formErrors.volumeMl ? "border-red-500" : "border-gray-600"
                }`}
                placeholder="473"
                min="1"
                max="10000" id="capacityformmodal-473"
              />
              {formErrors.volumeMl && (
                <p className="text-red-400 text-sm mt-1">
                  {formErrors.volumeMl}
                </p>
              )}
            </div>

            {/* Active Status */}
            <div className="flex items-center">
              <input aria-label="is Active"
                type="checkbox"
                id="isActive"
                checked={formData.isActive}
                onChange={(e) =>
                  onFormDataChange({ ...formData, isActive: e.target.checked })
                }
                className="rounded border-gray-600 text-green-600 focus:ring-gray-500 bg-gray-700"
              />
              <label
                htmlFor="isActive"
                className="ml-2 text-sm text-gray-300"
              >
                Kích hoạt ngay
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-300 border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={actionLoading === "submit"}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 flex items-center gap-2 transition-colors cursor-pointer"
            >
              {actionLoading === "submit" && (
                <div className="animate-spin rounded-full size-4 border-b-2 border-white"></div>
              )}
              {editingCapacity ? "Cập nhật" : "Tạo mới"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
