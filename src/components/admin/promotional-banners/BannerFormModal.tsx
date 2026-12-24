"use client";

import { useState } from "react";
import { X } from "lucide-react";
import {
  PromotionalBanner,
  CreatePromotionalBannerData,
  UpdatePromotionalBannerData,
} from "@/hooks/admin/usePromotionalBanner";
import { exitWithGhost } from "@/lib/motion";

interface BannerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    data: CreatePromotionalBannerData | UpdatePromotionalBannerData
  ) => Promise<boolean>;
  banner?: PromotionalBanner | null;
  loading?: boolean;
}

const createInitialFormData = (banner?: PromotionalBanner | null) =>
  banner
    ? {
        title: banner.title || "",
        highlightText: banner.highlightText || "",
        highlightColor: banner.highlightColor || "",
        description: banner.description || "",
        buttonText: banner.buttonText || "",
        buttonLink: banner.buttonLink || "",
        titleEn: banner.titleEn || "",
        titleZh: banner.titleZh || "",
        highlightTextEn: banner.highlightTextEn || "",
        highlightTextZh: banner.highlightTextZh || "",
        descriptionEn: banner.descriptionEn || "",
        descriptionZh: banner.descriptionZh || "",
        buttonTextEn: banner.buttonTextEn || "",
        buttonTextZh: banner.buttonTextZh || "",
        priority: Number(banner.priority) || 0, // BIGINT column: the API returns it as a string
        validFrom: banner.validFrom ? banner.validFrom.split("T")[0] : "",
        validUntil: banner.validUntil ? banner.validUntil.split("T")[0] : "",
      }
    : {
        title: "",
        highlightText: "",
        highlightColor: "",
        description: "",
        buttonText: "Khám Phá Ngay",
        buttonLink: "/products",
        titleEn: "",
        titleZh: "",
        highlightTextEn: "",
        highlightTextZh: "",
        descriptionEn: "",
        descriptionZh: "",
        buttonTextEn: "",
        buttonTextZh: "",
        priority: 0,
        validFrom: "",
        validUntil: "",
      };

export function BannerFormModal({
  isOpen,
  onClose,
  onSubmit,
  banner,
  loading = false,
}: BannerFormModalProps) {
  const formStateKey = `${isOpen ? "open" : "closed"}:${banner?.id ?? "new"}`;

  if (!isOpen) return null;

  return (
    <BannerFormModalContent
      key={formStateKey}
      isOpen={isOpen}
      onClose={onClose}
      onSubmit={onSubmit}
      banner={banner}
      loading={loading}
    />
  );
}

function BannerFormModalContent({
  onClose,
  onSubmit,
  banner,
  loading = false,
}: BannerFormModalProps) {
  const [formData, setFormData] = useState(() => createInitialFormData(banner));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const submitData: CreatePromotionalBannerData = {
      title: formData.title,
      highlightText: formData.highlightText || null,
      highlightColor: formData.highlightColor || null,
      description: formData.description,
      buttonText: formData.buttonText,
      buttonLink: formData.buttonLink,
      titleEn: formData.titleEn.trim() || null,
      titleZh: formData.titleZh.trim() || null,
      highlightTextEn: formData.highlightTextEn.trim() || null,
      highlightTextZh: formData.highlightTextZh.trim() || null,
      descriptionEn: formData.descriptionEn.trim() || null,
      descriptionZh: formData.descriptionZh.trim() || null,
      buttonTextEn: formData.buttonTextEn.trim() || null,
      buttonTextZh: formData.buttonTextZh.trim() || null,
      priority: formData.priority,
      validFrom: formData.validFrom || null,
      validUntil: formData.validUntil || null,
    };

    const success = await onSubmit(submitData);
    if (success) {
      onClose();
    }
  };

  return (
    <div ref={exitWithGhost} className="motion-backdrop fixed inset-0 bg-zinc-950 bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="motion-dialog bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-xl font-semibold text-white">
            {banner ? "Chỉnh sửa Banner" : "Tạo Banner mới"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="size-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="bannerformmodal-b-s-u-t-p">
              Tiêu đề chính *
            </label>
            <input aria-label="Bộ Sưu Tập"
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
              placeholder="Bộ Sưu Tập"
              required id="bannerformmodal-b-s-u-t-p"
            />
          </div>

          {/* Highlight Text */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="bannerformmodal-ly-starbucks">
              Highlight Text
            </label>
            <input aria-label="Ly Starbucks"
              type="text"
              value={formData.highlightText}
              onChange={(e) =>
                setFormData({ ...formData, highlightText: e.target.value })
              }
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
              placeholder="Ly Starbucks" id="bannerformmodal-ly-starbucks"
            />
          </div>

          {/* Highlight Color */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="bannerformmodal-color">
              Màu Highlight Text
            </label>
            <div className="flex gap-3 items-center">
              <input aria-label="color"
                type="color"
                value={formData.highlightColor || "#10b981"}
                onChange={(e) =>
                  setFormData({ ...formData, highlightColor: e.target.value })
                }
                className="w-16 h-10 bg-gray-700 border border-gray-600 rounded-lg cursor-pointer" id="bannerformmodal-color"
              />
              <input aria-label="#10b981"
                type="text"
                value={formData.highlightColor || "#10b981"}
                onChange={(e) =>
                  setFormData({ ...formData, highlightColor: e.target.value })
                }
                className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                placeholder="#10b981"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Chọn màu cho highlight text (mặc định: xanh lá)
            </p>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="bannerformmodal-kh-m-ph-b-s-u-t-p-ly-starbucks-a">
              Mô tả *
            </label>
            <textarea aria-label="Khám phá bộ sưu tập ly Starbucks đa dạng với nhiều màu sắc và dung tích..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
              placeholder="Khám phá bộ sưu tập ly Starbucks đa dạng với nhiều màu sắc và dung tích..."
              rows={3}
              required id="bannerformmodal-kh-m-ph-b-s-u-t-p-ly-starbucks-a"
            />
          </div>

          {/* Button Text and Link */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="bannerformmodal-kh-m-ph-ngay">
                Text Button *
              </label>
              <input aria-label="Khám Phá Ngay"
                type="text"
                value={formData.buttonText}
                onChange={(e) =>
                  setFormData({ ...formData, buttonText: e.target.value })
                }
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                placeholder="Khám Phá Ngay"
                required id="bannerformmodal-kh-m-ph-ngay"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="bannerformmodal-products">
                Link Button *
              </label>
              <input aria-label="/products"
                type="text"
                value={formData.buttonLink}
                onChange={(e) =>
                  setFormData({ ...formData, buttonLink: e.target.value })
                }
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                placeholder="/products"
                required id="bannerformmodal-products"
              />
            </div>
          </div>

          {/* English / Chinese: optional, empty shows the Vietnamese text on /en and /zh */}
          <details className="rounded-lg border border-gray-700 bg-gray-900/30 p-3" open={Boolean(formData.titleEn || formData.titleZh)}>
            <summary className="cursor-pointer text-sm font-medium text-white">Bản dịch tiếng Anh / tiếng Trung</summary>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(
                [
                  ["titleEn", "Tiêu đề (EN)"],
                  ["titleZh", "Tiêu đề (ZH)"],
                  ["highlightTextEn", "Dòng nổi bật (EN)"],
                  ["highlightTextZh", "Dòng nổi bật (ZH)"],
                  ["buttonTextEn", "Chữ trên nút (EN)"],
                  ["buttonTextZh", "Chữ trên nút (ZH)"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor={`bannerformmodal-${key}`}>
                    {label}
                  </label>
                  <input
                    id={`bannerformmodal-${key}`}
                    type="text"
                    maxLength={255}
                    value={formData[key]}
                    onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                    placeholder="Để trống = dùng tiếng Việt"
                    className="w-full px-3 py-2 border border-gray-600 rounded-lg bg-gray-700 text-white placeholder-gray-400"
                  />
                </div>
              ))}
              {(
                [
                  ["descriptionEn", "Mô tả (EN)"],
                  ["descriptionZh", "Mô tả (ZH)"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor={`bannerformmodal-${key}`}>
                    {label}
                  </label>
                  <textarea
                    id={`bannerformmodal-${key}`}
                    rows={3}
                    value={formData[key]}
                    onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                    placeholder="Để trống = dùng tiếng Việt"
                    className="w-full px-3 py-2 border border-gray-600 rounded-lg bg-gray-700 text-white placeholder-gray-400"
                  />
                </div>
              ))}
            </div>
          </details>

          {/* Priority */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="bannerformmodal-number">
              Độ ưu tiên
            </label>
            <input aria-label="number"
              type="number"
              value={formData.priority}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  priority: parseInt(e.target.value) || 0,
                })
              }
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
              min="0" id="bannerformmodal-number"
            />
            <p className="text-xs text-gray-400 mt-1">
              Số càng cao càng ưu tiên hiển thị
            </p>
          </div>

          {/* Valid Date Range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="bannerformmodal-date">
                Hiệu lực từ ngày
              </label>
              <input aria-label="date"
                type="date"
                value={formData.validFrom}
                onChange={(e) =>
                  setFormData({ ...formData, validFrom: e.target.value })
                }
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-gray-500" id="bannerformmodal-date"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="bannerformmodal-date-2">
                Hết hạn ngày
              </label>
              <input aria-label="date"
                type="date"
                value={formData.validUntil}
                onChange={(e) =>
                  setFormData({ ...formData, validUntil: e.target.value })
                }
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-gray-500" id="bannerformmodal-date-2"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 justify-end pt-4 border-t border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-300 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? "Đang xử lý..." : banner ? "Cập nhật" : "Tạo Banner"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
