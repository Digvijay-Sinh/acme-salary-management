"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";

function DataThemeSync() {
  const { resolvedTheme } = useTheme();

  React.useEffect(() => {
    const theme = resolvedTheme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
  }, [resolvedTheme]);

  return null;
}

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      disableTransitionOnChange
    >
      <DataThemeSync />
      {children}
    </NextThemesProvider>
  );
}
