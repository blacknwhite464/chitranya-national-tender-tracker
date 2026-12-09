import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
export const metadata: Metadata = {
 title: { default: "CHITRANYA | Nepal National Tender & Auction Tracker", template: "%s | CHITRANYA Tender Tracker" },
 description: "Discover Nepal public tenders, quotations, expressions of interest and government auctions. Verify every opportunity against its original official source.",
 keywords: ["Nepal tender","Nepal government tender","Nepal auction","bolpatra","public procurement","CHITRANYA"],
 openGraph: { title: "CHITRANYA National Tender Tracker", description: "Nepal public procurement and auction discovery.", type: "website" }
};
export default function RootLayout({children}:{children:ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
