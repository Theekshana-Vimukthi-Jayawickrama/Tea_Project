import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SABRA — Through the Mist",
  description: "Journey through the mist-covered mountains of Sabaragamuwa, from the hills to a cup of SABRA Ceylon Tea.",
  icons: { icon: "/media/favicon.png" },
  openGraph: { title: "SABRA — Through the Mist", type: "website", images: ["/media/opening.webp"] },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
