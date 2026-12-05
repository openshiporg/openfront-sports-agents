import Link from "next/link";
import { Shell, page } from "@/features/storefront/screens/Shell";
import { StoreLogoMark } from "@/features/storefront/components/StoreLogoMark";
import { getRoster } from "@/features/storefront/lib/data";

export const metadata = { title: "Page not found" };

export default async function NotFound() {
  const { name } = await getRoster();
  return (
    <Shell name={name} mark={<StoreLogoMark />}>
      <div className={`${page} py-16 md:py-24`}>
      <p className="eyebrow">404</p>
      <h1 className="display mt-4 text-4xl font-extrabold uppercase leading-none tracking-tight text-white md:text-6xl">Page not found</h1>
      <p className="mt-4 max-w-md text-zinc-400">This address does not match a page here. An invoice link only works with the full address from the invoice email.</p>
      <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
        <Link href="/" className="link inline-flex min-h-11 items-center">See the athletes</Link>
        <Link href="/invoice" className="link inline-flex min-h-11 items-center">Pay an invoice</Link>
      </p>
      </div>
    </Shell>
  );
}
