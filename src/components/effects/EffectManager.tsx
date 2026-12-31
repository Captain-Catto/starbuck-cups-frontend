"use client";

import { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { usePathname } from "@/i18n/routing";
import type { RootState, AppDispatch } from "@/store";
import {
  fetchEffectSettings,
  setPreviewTheme,
  updateFromSocket,
  EffectSettings,
} from "@/store/effectSettingsSlice"; // Need to create this slice
import { useSettingsSocket } from "@/components/providers/SettingsSocketProvider";
import { isSeasonTheme, themeEffects } from "@/lib/seasonTheme";
import dynamic from "next/dynamic";

// Dynamically import effects
const SnowEffect = dynamic(() => import("./SnowEffect"), {
  ssr: false,
});

const SantaEffect = dynamic(() => import("./SantaEffect"), {
  ssr: false,
});

const RedEnvelopeEffect = dynamic(() => import("./RedEnvelopeEffect"), {
  ssr: false,
});

const SheepEffect = dynamic(() => import("./tet/SheepEffect"), {
  ssr: false,
});

export default function EffectManager() {
  const dispatch = useDispatch<AppDispatch>(); // Ensure AppDispatch type exists
  const pathname = usePathname();
  
  // Select from store - assumed structure
  const {
    enabled: savedEnabled,
    activeEffects: savedEffects,
    intensity,
    redEnvelopeSettings,
    snowSettings,
    santaSettings,
    excludedPaths,
    loaded,
    previewTheme,
  } = useSelector((state: RootState) => state.effectSettings);

  // While previewing a theme, show its own effects whatever is switched on for everyone.
  const enabled = previewTheme ? true : savedEnabled;
  const activeEffects = previewTheme ? themeEffects(previewTheme) : savedEffects;

  const { socket } = useSettingsSocket();

  // Fetch settings on mount (skip if already loaded)
  useEffect(() => {
    if (!loaded) {
      dispatch(fetchEffectSettings());
    }
  }, [dispatch, loaded]);

  // ?theme=tet previews a theme in this tab only, until the page is reloaded without it
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("theme");
    if (isSeasonTheme(requested)) dispatch(setPreviewTheme(requested));
  }, [dispatch]);

  // Listen for socket updates
  useEffect(() => {
    if (!socket) return;

    const handleSettingsUpdate = (newSettings: EffectSettings) => {
      dispatch(updateFromSocket(newSettings));
    };

    socket.on("settings:updated", handleSettingsUpdate);

    return () => {
      socket.off("settings:updated", handleSettingsUpdate);
    };
  }, [socket, dispatch]);

  const isAdminPage = pathname?.startsWith("/admin");
  // Snow and Santa run everywhere (snow is lighter on phones, see SnowEffect); other pages are excluded from the
  // admin "excluded paths" setting. Red envelopes and sheep stay off the product pages.
  const isProductPage =
    pathname === "/products" || pathname?.startsWith("/products/");

  // Check exclusions
  const isExcluded = excludedPaths?.some((path: string) => {
    if (path === pathname) return true;
    if (pathname?.startsWith(path + "/")) return true;
    return false;
  });

  if (
    isAdminPage ||
    isExcluded ||
    !enabled ||
    !activeEffects ||
    activeEffects.length === 0
  ) {
    return null;
  }

  return (
    <>
      {activeEffects.includes("snow") && (
        <SnowEffect intensity={intensity} snowSettings={snowSettings} />
      )}
      {activeEffects.includes("santa") && <SantaEffect santaSettings={santaSettings} />}
      {activeEffects.includes("redEnvelope") && !isProductPage && (
        <RedEnvelopeEffect
          intensity={intensity}
          redEnvelopeSettings={redEnvelopeSettings}
        />
      )}
      {activeEffects.includes("sheep") && !isProductPage && <SheepEffect />}
    </>
  );
}
