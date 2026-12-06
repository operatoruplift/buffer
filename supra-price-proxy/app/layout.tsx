import type { ReactNode } from "react";

export const metadata = {
  title: "Supra price proxy",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="/brand-kit/lk-brand.css" />
        <script src="/brand-kit/lk-brand.js" defer />
      </head>
      <body className="lk">{children}</body>
    </html>
  );
}
