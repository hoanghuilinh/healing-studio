"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

// No status icons: Lucide is not allowed and plain toasts read fine. The app passes
// its own theme (it does not use next-themes). At the bottom, above the bar of actions when
// there is one (--toast-bottom in globals.css). Sizes in rem, as everywhere.
// Its name comes from an element: Chrome never translates what comes later into a place whose
// aria-label it has translated (see ToolLayout), and here all of it comes later.
const named = (place: HTMLElement | null) => { place?.removeAttribute("aria-label"); place?.setAttribute("aria-labelledby", "toasts") }

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <>
      <span id="toasts" hidden>Notifications, Alt+T</span>
      <Sonner
        ref={named}
        className="toaster group"
        position="bottom-center"
        offset={{ bottom: "var(--toast-bottom)" }}
        mobileOffset={{ bottom: "var(--toast-bottom)" }}
        style={
          {
            "--normal-bg": "var(--popover)",
            "--normal-text": "var(--popover-foreground)",
            "--normal-border": "var(--border)",
            "--border-radius": "var(--radius)",
            "--width": "22.25rem",
          } as React.CSSProperties
        }
        toastOptions={{
          classNames: {
            toast: "cn-toast",
          },
          style: { fontSize: "0.8125rem" },
          actionButtonStyle: { height: "2.25rem", padding: "0 0.875rem", fontSize: "0.8125rem", borderRadius: "999px" },
        }}
        {...props}
      />
    </>
  )
}

export { Toaster }
