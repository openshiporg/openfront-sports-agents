import Link from "next/link";
import { Shell } from "@/features/storefront/screens/Shell";
import { StoreLogoMark } from "@/features/storefront/components/StoreLogoMark";
import { getRoster } from "@/features/storefront/lib/data";

export const metadata = { title: "Page not found" };

export default async function NotFound() {
  const { name } = await getRoster();
  return (
    <Shell name={name} mark={<StoreLogoMark />}>
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Page not found</h1>
      <p className="mt-2 max-w-md text-zinc-700">This address does not match a page here. An invoice link only works with the full address from the invoice email.</p>
      <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
        <Link href="/" className="link inline-flex min-h-11 items-center">See the athletes</Link>
        <Link href="/invoice" className="link inline-flex min-h-11 items-center">Pay an invoice</Link>
      </p>
    </Shell>
  );
}
