"use client";

import { type Dispatch, type SetStateAction, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import {
  fetchEffectSettings,
  updateEffectSettings,
  EffectSettings,
  RedEnvelopeSettings,
  SnowSettings,
  SantaSettings,
  EffectType,
} from "@/store/effectSettingsSlice";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useRole } from "@/hooks/useRole";
import { PERMISSIONS, getHomePath } from "@/lib/permissions";
import { Save, RefreshCw } from "lucide-react";

// Sub-components import
import { RedEnvelopeSettingsPanel } from "@/components/admin/settings/RedEnvelopeSettingsPanel";
import { ThemePanel } from "@/components/admin/settings/ThemePanel";
import { resolveTheme, themeEffects, type SeasonTheme } from "@/lib/seasonTheme";
import { SnowSettingsPanel } from "@/components/admin/settings/SnowSettingsPanel";
import { SantaSettingsPanel } from "@/components/admin/settings/SantaSettingsPanel";
import { SheepSettingsPanel } from "@/components/admin/settings/SheepSettingsPanel";
import {
  WatermarkSettingsPanel,
  ProductWatermarkSettings,
} from "@/components/admin/settings/WatermarkSettingsPanel";
import { ExcludedPathsPanel } from "@/components/admin/settings/ExcludedPathsPanel";
import SettingsLoading from "./loading";

const WATERMARK_SETTINGS_API_URL = "/api/settings/watermark-settings";

const DEFAULT_WATERMARK_SETTINGS: ProductWatermarkSettings = {
  enabled: true,
  text: "hasron.vn",
  opacity: 0.92,
  backgroundOpacity: 0.4,
  fontSize: 20,
  margin: 12,
};

export default function SettingsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { can, permissions } = useRole();
  const allowed = can(PERMISSIONS.SETTINGS_MANAGE);

  // The API refuses everyone without settings.manage anyway
  useEffect(() => {
    if (!allowed) router.replace(getHomePath(permissions));
  }, [allowed, permissions, router]);

  const token = useSelector((state: RootState) => state.auth.token);
  const {
    enabled,
    theme,
    activeEffects,
    intensity,
    redEnvelopeSettings,
    snowSettings,
    santaSettings,
    excludedPaths,
    isLoading,
  } = useSelector((state: RootState) => state.effectSettings);

  const [watermarkSettings, setWatermarkSettings] =
    useState<ProductWatermarkSettings>(DEFAULT_WATERMARK_SETTINGS);
  const [isWatermarkLoading, setIsWatermarkLoading] = useState(true);

  const fetchWatermarkSettings = async () => {
    try {
      setIsWatermarkLoading(true);
      const response = await fetch(WATERMARK_SETTINGS_API_URL);
      const data = await response.json().catch(() => null);
      if (response.ok && data?.success && data?.data) {
        setWatermarkSettings({
          ...DEFAULT_WATERMARK_SETTINGS,
          ...data.data,
        });
      } else {
        setWatermarkSettings(DEFAULT_WATERMARK_SETTINGS);
      }
    } catch {
      setWatermarkSettings(DEFAULT_WATERMARK_SETTINGS);
    } finally {
      setIsWatermarkLoading(false);
    }
  };

  useEffect(() => {
    dispatch(fetchEffectSettings());
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount: the load callback sets its loading state when the request starts
    fetchWatermarkSettings();
  }, [dispatch]);

  const effectSettings: EffectSettings = {
    enabled,
    theme: resolveTheme({ theme, activeEffects }),
    activeEffects,
    intensity,
    redEnvelopeSettings,
    snowSettings,
    santaSettings,
    excludedPaths,
  };

  const effectSettingsKey = JSON.stringify(effectSettings);

  const handleRefresh = async () => {
    await Promise.all([
      dispatch(fetchEffectSettings()),
      fetchWatermarkSettings(),
    ]);
    toast.success("Đã tải lại cấu hình");
  };

  if (!allowed || (isLoading && !redEnvelopeSettings) || isWatermarkLoading) {
    return <SettingsLoading />;
  }

  return (
    <SettingsForm
      key={effectSettingsKey}
      initialSettings={effectSettings}
      token={token}
      watermarkSettings={watermarkSettings}
      setWatermarkSettings={setWatermarkSettings}
      onRefresh={handleRefresh}
    />
  );
}

function SettingsForm({
  initialSettings,
  token,
  watermarkSettings,
  setWatermarkSettings,
  onRefresh,
}: {
  initialSettings: EffectSettings;
  token: string | null;
  watermarkSettings: ProductWatermarkSettings;
  setWatermarkSettings: Dispatch<SetStateAction<ProductWatermarkSettings>>;
  onRefresh: () => Promise<void>;
}) {
  const dispatch = useDispatch<AppDispatch>();
  const [localSettings, setLocalSettings] =
    useState<EffectSettings>(initialSettings);

  const handleSave = async () => {
    try {
      await Promise.all([
        dispatch(updateEffectSettings(localSettings)).unwrap(),
        fetch(WATERMARK_SETTINGS_API_URL, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(watermarkSettings),
        }),
      ]);
      toast.success("Cập nhật cài đặt thành công!");
    } catch {
      toast.error("Lỗi khi cập nhật cài đặt");
    }
  };

  const updateWatermarkField = (
    key: keyof ProductWatermarkSettings,
    value: string | number | boolean
  ) => {
    setWatermarkSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const updateRedEnvelope = (key: keyof RedEnvelopeSettings, value: number) => {
    setLocalSettings((prev: EffectSettings) => ({
      ...prev,
      redEnvelopeSettings: {
        ...prev.redEnvelopeSettings!,
        [key]: value,
      },
    }));
  };

  const updateSnow = (key: keyof SnowSettings, value: number) => {
    setLocalSettings((prev) => ({
      ...prev,
      snowSettings: {
        ...prev.snowSettings!,
        [key]: value,
      },
    }));
  };

  const updateSanta = (key: keyof SantaSettings, value: number) => {
    setLocalSettings((prev) => ({
      ...prev,
      santaSettings: {
        ...prev.santaSettings!,
        [key]: value,
      },
    }));
  };

  // A theme brings its own effects; their sliders keep the values saved last time
  const selectTheme = (theme: SeasonTheme) => {
    setLocalSettings((prev) => ({
      ...prev,
      theme,
      enabled: theme === "default" ? prev.enabled : true,
      activeEffects: themeEffects(theme),
    }));
  };

  const toggleEffect = (effect: EffectType) => {
    setLocalSettings((prev) => {
      const current = prev.activeEffects || [];
      const isActive = current.includes(effect);
      return {
        ...prev,
        activeEffects: isActive
          ? current.filter((e) => e !== effect)
          : [...current, effect],
      };
    });
  };

  const addExcludedPath = (path: string) => {
    if (!path.trim()) return;
    setLocalSettings((prev) => ({
      ...prev,
      excludedPaths: [...(prev.excludedPaths || []), path.trim()],
    }));
  };

  const removeExcludedPath = (index: number) => {
    setLocalSettings((prev) => ({
      ...prev,
      excludedPaths: (prev.excludedPaths || []).filter((_, i) => i !== index),
    }));
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Giao diện &amp; Hiệu ứng</h1>
          <p className="text-gray-500 mt-1">
            Chọn giao diện theo mùa và chỉnh hiệu ứng Lì xì, Cừu rơi, Tuyết rơi, Ông già Noel
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onRefresh}
            className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors border border-gray-200"
          >
            <RefreshCw size={18} />
            Tải lại
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 px-6 py-2.5 bg-green-700 text-white rounded-lg hover:bg-green-800 transition-colors shadow-md font-medium"
          >
            <Save size={20} />
            Lưu thay đổi
          </button>
        </div>
      </div>

      <ThemePanel theme={localSettings.theme ?? "default"} onSelect={selectTheme} />

      {/* Main Switch */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-lg font-semibold text-gray-900">
            Bật trang trí và hiệu ứng toàn trang
          </span>
          <div className="relative inline-flex items-center cursor-pointer">
            <input
              aria-label="checkbox"
              type="checkbox"
              className="sr-only peer"
              checked={localSettings.enabled}
              onChange={(e) =>
                setLocalSettings({ ...localSettings, enabled: e.target.checked })
              }
            />
            <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:size-6 after:transition-all peer-checked:bg-green-600"></div>
          </div>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Red Envelope Settings */}
        <RedEnvelopeSettingsPanel
          enabled={localSettings.enabled}
          activeEffects={localSettings.activeEffects}
          redEnvelopeSettings={localSettings.redEnvelopeSettings}
          toggleEffect={toggleEffect}
          updateRedEnvelope={updateRedEnvelope}
        />

        {/* Snow Settings */}
        <SnowSettingsPanel
          enabled={localSettings.enabled}
          activeEffects={localSettings.activeEffects}
          snowSettings={localSettings.snowSettings}
          toggleEffect={toggleEffect}
          updateSnow={updateSnow}
        />

        {/* Santa's sleigh */}
        <SantaSettingsPanel
          enabled={localSettings.enabled}
          activeEffects={localSettings.activeEffects}
          santaSettings={localSettings.santaSettings}
          toggleEffect={toggleEffect}
          updateSanta={updateSanta}
        />

        {/* Tết sheep */}
        <SheepSettingsPanel
          enabled={localSettings.enabled}
          activeEffects={localSettings.activeEffects}
          toggleEffect={toggleEffect}
        />
      </div>

      {/* Product Watermark Settings */}
      <WatermarkSettingsPanel
        watermarkSettings={watermarkSettings}
        updateWatermarkField={updateWatermarkField}
      />

      {/* Excluded Paths */}
      <ExcludedPathsPanel
        excludedPaths={localSettings.excludedPaths}
        addExcludedPath={addExcludedPath}
        removeExcludedPath={removeExcludedPath}
      />
    </div>
  );
}
