"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Toaster, toast } from "sonner";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { clearLastAction } from "@/store/slices/cartSlice";
import { useLocalizedCart } from "@/hooks/useLocalizedCart";
import { SettingsSocketProvider } from "@/components/providers/SettingsSocketProvider";
import Header from "@/components/layout/Header";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { PageEnter } from "@/components/PageEnter";

// Dynamic imports for non-critical interactive widgets
const EffectManager = dynamic(() => import("@/components/effects/EffectManager"), {
  ssr: false,
});

const Cart = dynamic(() => import("@/components/ui/Cart"), {
  ssr: false,
});

const FloatingContactButton = dynamic(
  () =>
    import("@/components/ui/FloatingContactButton").then((mod) => ({
      default: mod.FloatingContactButton,
    })),
  {
    ssr: false,
  }
);

const BackToTopButton = dynamic(
  () =>
    import("@/components/ui/BackToTopButton").then((mod) => ({
      default: mod.BackToTopButton,
    })),
  {
    ssr: false,
  }
);

interface ClientLayoutProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function ClientLayout({ children, footer }: ClientLayoutProps) {
  const dispatch = useAppDispatch();
  // Cart products follow the language being viewed (they were saved in the language they were added in)
  useLocalizedCart();
  const t = useTranslations("cartNotification");
  const tError = useTranslations("error");
  const [isRuntimeReady, setIsRuntimeReady] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);

  // Get cart state for global notifications
  const { isOpen: isCartOpen, lastAction } = useAppSelector(
    (state) => state.cart
  );

  // Global cart notification handler
  useEffect(() => {
    if (lastAction) {
      switch (lastAction.type) {
        case "added":
          toast.success(t("added", { name: lastAction.productName ?? "" }), {
            duration: 3000,
          });
          break;
        case "already_exists":
          toast.info(t("alreadyExists", { name: lastAction.productName ?? "" }), {
            duration: 3000,
          });
          break;
      }
      dispatch(clearLastAction());
    }
  }, [lastAction, dispatch, t]);

  useEffect(() => {
    const idleCallback = window.requestIdleCallback;

    if (idleCallback) {
      const id = idleCallback(() => setIsRuntimeReady(true), { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }

    const timer = window.setTimeout(() => setIsRuntimeReady(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-black flex flex-col">
      <ScrollToTop />
      <PageEnter />
      <Header />
      <SettingsSocketProvider>
        {isRuntimeReady && <EffectManager />}
        <main data-page className="flex-1">
          <ErrorBoundary
            messages={{
              title: tError("title"),
              description: tError("description"),
              retry: tError("retry"),
              detailLabel: tError("detailLabel"),
            }}
          >
            {children}
          </ErrorBoundary>
        </main>
      </SettingsSocketProvider>
      {footer}
      {isCartOpen && <Cart />}
      {isRuntimeReady && (
        <FloatingContactButton
          isOpen={isContactOpen}
          onToggle={() => setIsContactOpen((open) => !open)}
        />
      )}
      {isRuntimeReady && <BackToTopButton raised={isContactOpen} />}
      <Toaster
        position="top-right"
        richColors
        closeButton
        toastOptions={{
          style: {
            fontFamily: "Inter, sans-serif",
          },
        }}
      />
    </div>
  );
}

export default ClientLayout;
