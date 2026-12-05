"use client";

import { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { usePathname } from "@/i18n/routing";
import type { RootState, AppDispatch } from "@/store";
import {
  fetchEffectSettings,
  updateFromSocket,
  EffectSettings,
} from "@/store/effectSettingsSlice"; // Need to create this slice
import { useSettingsSocket } from "@/components/providers/SettingsSocketProvider";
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

export default function EffectManager() {
  const dispatch = useDispatch<AppDispatch>(); // Ensure AppDispatch type exists
  const pathname = usePathname();
  
  // Select from store - assumed structure
  const {
    enabled,
    activeEffects,
    intensity,
    redEnvelopeSettings,
    snowSettings,
    santaSettings,
    excludedPaths,
    loaded,
  } = useSelector((state: RootState) => state.effectSettings);

  const { socket } = useSettingsSocket();

  // Fetch settings on mount (skip if already loaded)
  useEffect(() => {
    if (!loaded) {
      dispatch(fetchEffectSettings());
    }
  }, [dispatch, loaded]);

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
  // admin "excluded paths" setting. Red envelopes stay off the product pages.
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
    </>
  );
}
