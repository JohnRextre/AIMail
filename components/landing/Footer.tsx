import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-purple-200 bg-gradient-to-r from-[#EDE9FE] via-[#F3E8FF] to-[#E9D5FF] py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <Link href="/" className="flex items-center">
          <BrandLogo size="sm" />
        </Link>

        <p className="text-sm font-medium text-[#4C1D95]">
          AImail — Automated Email Outreach System &bull; FsudoLab &copy; 2026
        </p>
      </div>
    </footer>
  );
}
