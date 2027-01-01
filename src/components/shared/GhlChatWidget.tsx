"use client";

import { useEffect } from "react";
import Script from "next/script";

const WIDGET_ID = "6b36ea7ec7af6a9fc4789e56";
const STYLE_ID = "ef-widget-offset";

// Below 1024px the Call Now / Free Estimate bar is pinned to the bottom of the
// screen. The closed widget is lifted above it, level with the Alex chat button.
const OFFSET_CSS = `@media (max-width: 1023px) {
  .lc_text-widget, .lc_text-widget--bubble {
    bottom: calc(5.5rem + env(safe-area-inset-bottom, 0px)) !important;
  }
}`;

/**
 * GoHighLevel (LeadConnector) text-us widget with the A2P opt-in wording.
 * Waits until the page has loaded so it doesn't slow the first paint.
 */
export function GhlChatWidget() {
  useEffect(() => {
    // The widget draws itself inside its own shadow root, so the offset style
    // has to be added there once the widget exists.
    let tries = 0;
    const timer = window.setInterval(() => {
      const root = document.querySelector("chat-widget")?.shadowRoot;
      if (root && !root.getElementById(STYLE_ID)) {
        const style = document.createElement("style");
        style.id = STYLE_ID;
        style.textContent = OFFSET_CSS;
        root.appendChild(style);
      }
      if (++tries > 120) window.clearInterval(timer);
    }, 500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <Script
      id="ghl-chat-widget"
      src="https://widgets.leadconnectorhq.com/loader.js"
      data-resources-url="https://widgets.leadconnectorhq.com/chat-widget/loader.js"
      data-widget-id={WIDGET_ID}
      strategy="lazyOnload"
    />
  );
}
