import type { Metadata } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import "./globals.css";
import "./haven-light.css";
import "./tokens.css";
import "./workspace-shell.css";
import "./workspace-sidebar.css";
import "./workspace-topbar.css";
import "./dashboard-hero.css";
import "./dashboard-metrics.css";
import "./dashboard-panels.css";
import "./dashboard-press.css";
import "./dashboard-dark-compat.css";
import { AmbientBackground } from "@/components/motion/ambient-background";
import { MotionProvider } from "@/components/motion/motion-provider";
import { ThemeProvider } from "@/components/theme/theme-provider";

export const metadata: Metadata = {
  title: "Haven Management | Workspace",
  description: "Hostel operations management application.",
};

const themeBootstrap = `(function(){try{var t=localStorage.getItem('hms-theme');if(t!=='dark'&&t!=='light')t='light';var r=document.documentElement;r.dataset.theme=t;r.classList.toggle('dark',t==='dark')}catch(_){document.documentElement.dataset.theme='light';document.documentElement.classList.remove('dark')}})();`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const nonce = requestHeaders.get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
    >
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body suppressHydrationWarning>
        <ThemeProvider defaultTheme="light">
          <MotionProvider>
            <AmbientBackground />
            <div className="app-shell">{children}</div>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
