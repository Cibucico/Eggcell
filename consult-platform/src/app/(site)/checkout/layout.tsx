import { notFound } from "next/navigation";
import { brand } from "@/config/brand";

/** Checkout exists only for brands that take payments. */
export default function CheckoutLayout({ children }: LayoutProps<"/checkout">) {
  if (!brand.features.payments) notFound();
  return children;
}
