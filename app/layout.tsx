import type { Metadata } from "next";
import "@xyflow/react/dist/style.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "مسیرنما | MasirNama",
  description: "فلو را بنویس، مسیر را ببین. ابزار تبدیل متن به فلوی تصویری برای تیم محصول، طراحی، توسعه و QA.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Defaults are Persian/RTL; the client adjusts <html dir/class> from the store.
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
