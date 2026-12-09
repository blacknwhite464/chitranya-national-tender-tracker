import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "CHITRANYA | National Tender Tracker", description: "Nepal-wide public tender and auction discovery." };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
