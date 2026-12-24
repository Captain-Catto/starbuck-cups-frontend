"use client";

import {
  useEffect,
  useCallback,
  useReducer,
  useRef,
  useState,
  type SetStateAction,
} from "react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import type { RootState } from "@/store";
import type {
  ProductLocale,
  ProductTranslationsInput,
  ProductTranslationsMap,
} from "@/types";
import { invalidateProductDependentCaches } from "@/lib/adminCacheInvalidation";

// Never leave the save button spinning forever on a flaky mobile connection.
const SUBMIT_TIMEOUT_MS = 60_000;

type TranslationField = "name" | "description" | "metaTitle" | "metaDescription";

// Builds the translations payload. Fields are always sent (as "" when empty) so the
// backend can tell "cleared" apart from "not sent". For en/zh an empty name means
// "no translation": the backend removes an existing one, or ignores it if none exists.
const buildTranslationsPayload = (
  translations: ProductTranslationsInput,
  fallbackName: string,
  fallbackDescription: string
) => {
  const buildLocale = (locale: ProductLocale): Record<string, string> => {
    const source = translations[locale];
    const isDefault = locale === "vi";

    const name = isDefault
      ? source.name.trim() || fallbackName.trim()
      : source.name.trim();
    if (!name) return { name: "" };

    return {
      name,
      description: isDefault
        ? source.description.trim() || fallbackDescription.trim()
        : source.description.trim(),
      metaTitle: source.metaTitle.trim(),
      metaDescription: source.metaDescription.trim(),
    };
  };

  return {
    vi: buildLocale("vi"),
    en: buildLocale("en"),
    zh: buildLocale("zh"),
  };
};

const createDefaultTranslations = (
  name = "",
  description = "",
  translations?: ProductTranslationsMap
): ProductTranslationsInput => {
  return {
    vi: {
      name: translations?.vi?.name || name,
      description: translations?.vi?.description || description,
      metaTitle: translations?.vi?.metaTitle || "",
      metaDescription: translations?.vi?.metaDescription || "",
    },
    en: {
      name: translations?.en?.name || "",
      description: translations?.en?.description || "",
      metaTitle: translations?.en?.metaTitle || "",
      metaDescription: translations?.en?.metaDescription || "",
    },
    zh: {
      name: translations?.zh?.name || "",
      description: translations?.zh?.description || "",
      metaTitle: translations?.zh?.metaTitle || "",
      metaDescription: translations?.zh?.metaDescription || "",
    },
  };
};

export interface UpdateProductFormData {
  name: string;
  description: string;
  categoryIds: string[];
  colorIds: string[];
  capacityId: string;
  stockQuantity: number;
  contributionPoints: number;
  images: string[];
  productUrl: string;
  isActive: boolean;
  isVip: boolean;
  hasVariants: boolean;
  isFeatured: boolean;
  isPinned: boolean;
  // Pin state when the product was loaded, to project the pinned count while editing
  initialIsPinned: boolean;
  translations: ProductTranslationsInput;
  newImages?: File[];
  keepExistingImages?: boolean;
}

export interface ValidationErrors {
  [key: string]: string;
}

export interface UseUpdateProductOptions {
  productId: string;
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export interface PinStats {
  count: number;
  max: number;
}

export interface UseUpdateProductReturn {
  formData: UpdateProductFormData;
  pinStats: PinStats | null;
  errors: ValidationErrors;
  loading: boolean;
  isSubmitting: boolean;
  updateField: (field: keyof UpdateProductFormData, value: unknown) => void;
  updateTranslation: (
    locale: ProductLocale,
    field: TranslationField,
    value: string
  ) => void;
  toggleArrayField: (field: "categoryIds" | "colorIds", value: string) => void;
  validateForm: () => boolean;
  submitForm: () => Promise<void>;
  loadProductData: () => Promise<void>;
}

const initialFormData: UpdateProductFormData = {
  name: "",
  description: "",
  categoryIds: [],
  colorIds: [],
  capacityId: "",
  stockQuantity: 0,
  contributionPoints: 1,
  images: [],
  productUrl: "",
  isActive: true,
  isVip: false,
  hasVariants: true,
  isFeatured: false,
  isPinned: false,
  initialIsPinned: false,
  translations: createDefaultTranslations(),
  newImages: [],
  keepExistingImages: true,
};

interface UpdateProductState {
  loading: boolean;
  isSubmitting: boolean;
  errors: ValidationErrors;
  formData: UpdateProductFormData;
}

type UpdateProductAction =
  | { type: "LOAD_START" }
  | { type: "LOAD_SUCCESS"; formData: UpdateProductFormData }
  | { type: "LOAD_ERROR" }
  | { type: "SUBMIT_START" }
  | { type: "SUBMIT_FINISH" }
  | { type: "SET_ERRORS"; errors: ValidationErrors }
  | {
      type: "SET_FORM_DATA";
      value: SetStateAction<UpdateProductFormData>;
    }
  | { type: "CLEAR_ERROR"; field: string };

function resolveStateValue<T>(value: SetStateAction<T>, current: T): T {
  return typeof value === "function"
    ? (value as (previous: T) => T)(current)
    : value;
}

function updateProductReducer(
  state: UpdateProductState,
  action: UpdateProductAction
): UpdateProductState {
  switch (action.type) {
    case "LOAD_START":
      return { ...state, loading: true };
    case "LOAD_SUCCESS":
      return { ...state, formData: action.formData, loading: false };
    case "LOAD_ERROR":
      return { ...state, loading: false };
    case "SUBMIT_START":
      return { ...state, isSubmitting: true };
    case "SUBMIT_FINISH":
      return { ...state, isSubmitting: false };
    case "SET_ERRORS":
      return { ...state, errors: action.errors };
    case "SET_FORM_DATA":
      return {
        ...state,
        formData: resolveStateValue(action.value, state.formData),
      };
    case "CLEAR_ERROR":
      if (!state.errors[action.field]) return state;
      return {
        ...state,
        errors: {
          ...state.errors,
          [action.field]: "",
        },
      };
    default:
      return state;
  }
}

function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function useUpdateProduct(
  options: UseUpdateProductOptions
): UseUpdateProductReturn {
  // react-doctor-disable-next-line react-doctor/no-event-handler -- initialization fetch triggered by productId, not a user event
  const { productId, onSuccess, onError } = options;

  const [state, dispatch] = useReducer(updateProductReducer, {
    loading: true,
    isSubmitting: false,
    errors: {},
    formData: initialFormData,
  });
  const { loading, isSubmitting, errors, formData } = state;
  const [pinStats, setPinStats] = useState<PinStats | null>(null);

  const token = useSelector((state: RootState) => state.auth.token);

  // Token and callbacks are read through refs so that a silent token refresh (or an
  // inline callback from the parent) never recreates loadProductData. Otherwise the
  // load effect re-runs mid-edit and overwrites the user's unsaved changes.
  const tokenRef = useRef(token);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    tokenRef.current = token;
    onErrorRef.current = onError;
  });

  const getAuthHeaders = useCallback((): Record<string, string> => {
    const current = tokenRef.current;
    return current ? { Authorization: `Bearer ${current}` } : {};
  }, []);

  const loadProductData = useCallback(async () => {
    try {
      dispatch({ type: "LOAD_START" });

      const response = await fetch(`/api/admin/products/${productId}`, {
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Không thể tải thông tin sản phẩm");
      }

      const product = data.data as {
        name?: string;
        description?: string;
        productCategories?: { category: { id: string } }[];
        productColors?: { color: { id: string } }[];
        capacity?: { id?: string };
        stockQuantity?: number;
        contributionPoints?: number | string;
        productImages?: { url: string }[];
        productUrl?: string;
        isActive?: boolean;
        isVip?: boolean;
        isFeatured?: boolean;
        pinnedAt?: string | null;
        translations?: ProductTranslationsMap;
      };

      const mappedData: UpdateProductFormData = {
        name: product.name || "",
        description: product.description || "",
        categoryIds:
          product.productCategories?.map((pc) => pc.category.id) || [],
        colorIds: product.productColors?.map((pc) => pc.color.id) || [],
        capacityId: product.capacity?.id || "",
        stockQuantity: product.stockQuantity || 0,
        // DECIMAL comes back from the API as a string
        contributionPoints: product.contributionPoints != null ? Number(product.contributionPoints) : 1,
        images: product.productImages?.map((img) => img.url) || [],
        productUrl: product.productUrl || "",
        isActive: product.isActive ?? true,
        isVip: product.isVip ?? false,
        hasVariants:
          Boolean(product.capacity?.id != null) ||
          Boolean(product.productColors && product.productColors.length > 0),
        isFeatured: product.isFeatured ?? false,
        isPinned: Boolean(product.pinnedAt),
        initialIsPinned: Boolean(product.pinnedAt),
        translations: createDefaultTranslations(
          product.name || "",
          product.description || "",
          product.translations
        ),
        newImages: [],
        keepExistingImages: true,
      };

      dispatch({ type: "LOAD_SUCCESS", formData: mappedData });

      // Best-effort: the pin counter is informational, the backend enforces the limit
      try {
        const statsResponse = await fetch("/api/admin/products/stats/pinned", {
          headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        });
        const stats = await statsResponse.json();
        if (statsResponse.ok && stats.success) setPinStats(stats.data);
      } catch {}
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? error.message
          : "Có lỗi xảy ra khi tải dữ liệu";
      toast.error(errorMsg);
      onErrorRef.current?.(errorMsg);
      dispatch({ type: "LOAD_ERROR" });
    }
  }, [productId, getAuthHeaders]);

  useEffect(() => {
    if (productId) {
      // react-doctor-disable-next-line react-doctor/no-pass-data-to-parent -- initialization fetch, data flows down via hook return value
      // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount: the load callback sets its loading state when the request starts
      loadProductData();
    }
  }, [productId, loadProductData]);

  const updateField = useCallback(
    (field: keyof UpdateProductFormData, value: unknown) => {
      dispatch({
        type: "SET_FORM_DATA",
        value: (prev) => {
        const next = {
          ...prev,
          [field]: value,
        } as UpdateProductFormData;

        if (field === "name" && typeof value === "string") {
          next.translations = {
            ...prev.translations,
            vi: {
              ...prev.translations.vi,
              name: value,
            },
          };
        }

        if (field === "description" && typeof value === "string") {
          next.translations = {
            ...next.translations,
            vi: {
              ...next.translations.vi,
              description: value,
            },
          };
        }

        return next;
        },
      });

      dispatch({ type: "CLEAR_ERROR", field });
    },
    []
  );

  const updateTranslation = useCallback(
    (locale: ProductLocale, field: TranslationField, value: string) => {
      dispatch({
        type: "SET_FORM_DATA",
        value: (prev) => {
        const nextTranslations: ProductTranslationsInput = {
          ...prev.translations,
          [locale]: {
            ...prev.translations[locale],
            [field]: value,
          },
        };

        const nextData: UpdateProductFormData = {
          ...prev,
          translations: nextTranslations,
        };

        if (locale === "vi" && field === "name") {
          nextData.name = value;
        }
        if (locale === "vi" && field === "description") {
          nextData.description = value;
        }

        return nextData;
        },
      });

      dispatch({ type: "CLEAR_ERROR", field });
    },
    []
  );

  const toggleArrayField = useCallback(
    (field: "categoryIds" | "colorIds", value: string) => {
      dispatch({
        type: "SET_FORM_DATA",
        value: (prev) => {
        const currentArray = prev[field] || [];
        const newArray = currentArray.includes(value)
          ? currentArray.filter((item) => item !== value)
          : [...currentArray, value];
        return {
          ...prev,
          [field]: newArray,
        };
        },
      });

      dispatch({ type: "CLEAR_ERROR", field });
    },
    []
  );

  const validateForm = useCallback((): boolean => {
    const newErrors: ValidationErrors = {};
    const viName = formData.translations.vi.name.trim() || formData.name.trim();

    if (!viName) {
      newErrors.name = "Tên sản phẩm là bắt buộc";
    }

    if (!formData.categoryIds || formData.categoryIds.length === 0) {
      newErrors.categoryIds = "Vui lòng chọn ít nhất một danh mục";
    }

    if (formData.hasVariants && (!formData.colorIds || formData.colorIds.length === 0)) {
      newErrors.colorIds = "Vui lòng chọn ít nhất một màu sắc";
    }

    if (formData.hasVariants && !formData.capacityId) {
      newErrors.capacityId = "Dung tích là bắt buộc";
    }

    if (formData.stockQuantity < 0) {
      newErrors.stockQuantity = "Số lượng tồn kho không thể âm";
    }

    if (formData.productUrl && !isValidUrl(formData.productUrl)) {
      newErrors.productUrl = "URL sản phẩm không hợp lệ";
    }

    formData.images.forEach((url, index) => {
      if (url && !isValidUrl(url)) {
        newErrors[`image_${index}`] = `URL hình ảnh ${index + 1} không hợp lệ`;
      }
    });

    dispatch({ type: "SET_ERRORS", errors: newErrors });
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const submitForm = useCallback(async () => {
    if (!validateForm()) {
      toast.error("Vui lòng kiểm tra lại thông tin");
      return;
    }

    try {
      dispatch({ type: "SUBMIT_START" });

      const canonicalName = formData.translations.vi.name.trim() || formData.name.trim();
      const canonicalDescription =
        formData.translations.vi.description.trim() || formData.description.trim();
      const translationsPayload = buildTranslationsPayload(
        formData.translations,
        canonicalName,
        canonicalDescription
      );
      const hasNewFiles = formData.newImages && formData.newImages.length > 0;

      if (hasNewFiles) {
        const formDataToSend = new FormData();
        formDataToSend.append("name", canonicalName);
        formDataToSend.append("description", canonicalDescription);
        formDataToSend.append("categoryIds", JSON.stringify(formData.categoryIds));
        formDataToSend.append("colorIds", JSON.stringify(formData.hasVariants ? formData.colorIds : []));
        formDataToSend.append("capacityId", formData.hasVariants ? formData.capacityId : "");
        formDataToSend.append("stockQuantity", formData.stockQuantity.toString());
        formDataToSend.append("contributionPoints", formData.contributionPoints.toString());
        formDataToSend.append("isActive", formData.isActive.toString());
        formDataToSend.append("isVip", formData.isVip.toString());
        formDataToSend.append("isFeatured", formData.isFeatured.toString());
        formDataToSend.append("isPinned", formData.isPinned.toString());
        formDataToSend.append("translations", JSON.stringify(translationsPayload));

        const productUrlValue = formData.productUrl.trim();
        if (productUrlValue) {
          try {
            new URL(productUrlValue);
            formDataToSend.append("productUrl", productUrlValue);
          } catch {}
        }

        formDataToSend.append(
          "keepExistingImages",
          formData.keepExistingImages?.toString() || "true"
        );

        formData.newImages?.forEach((file) => {
          formDataToSend.append("images", file);
        });

        const response = await fetch(`/api/admin/products/${productId}/upload`, {
          method: "PUT",
          headers: {
            ...getAuthHeaders(),
          },
          body: formDataToSend,
          signal: AbortSignal.timeout(SUBMIT_TIMEOUT_MS),
        });

        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Không thể cập nhật sản phẩm");
        }
      } else {
        const payload = {
          name: canonicalName,
          description: canonicalDescription,
          categoryIds: formData.categoryIds,
          colorIds: formData.hasVariants ? formData.colorIds : [],
          capacityId: formData.hasVariants ? (formData.capacityId || null) : null,
          stockQuantity: formData.stockQuantity,
          contributionPoints: formData.contributionPoints,
          productUrl: formData.productUrl.trim() || "",
          isActive: formData.isActive,
          isVip: formData.isVip,
          isFeatured: formData.isFeatured,
          isPinned: formData.isPinned,
          translations: translationsPayload,
          productImages: formData.images.map((url, index) => ({
            url,
            order: index,
          })),
        };

        const response = await fetch(`/api/admin/products/${productId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(SUBMIT_TIMEOUT_MS),
        });

        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Không thể cập nhật sản phẩm");
        }
      }

      invalidateProductDependentCaches();
      toast.success("Cập nhật sản phẩm thành công!");
      if (onSuccess) onSuccess();
    } catch (error) {
      const isTimeout =
        error instanceof DOMException &&
        (error.name === "TimeoutError" || error.name === "AbortError");
      const errorMsg = isTimeout
        ? "Máy chủ phản hồi quá lâu, vui lòng kiểm tra mạng và thử lại"
        : error instanceof Error
        ? error.message
        : "Có lỗi xảy ra";
      toast.error(errorMsg);
      if (onError) onError(errorMsg);
    } finally {
      dispatch({ type: "SUBMIT_FINISH" });
    }
  }, [formData, productId, validateForm, onSuccess, onError, getAuthHeaders]);

  return {
    formData,
    pinStats,
    errors,
    loading,
    isSubmitting,
    updateField,
    updateTranslation,
    toggleArrayField,
    validateForm,
    submitForm,
    loadProductData,
  };
}
