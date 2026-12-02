import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-purple-200 bg-gradient-to-r from-[#EDE9FE] via-[#F3E8FF] to-[#E9D5FF] py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <Link href="/" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/Glossy%20Violet%20aeMAIL%20Wordmark.png"
            alt="aeMAIL logo"
            className="h-8 w-auto object-contain"
          />
        </Link>

        <p className="text-sm font-medium text-[#4C1D95]">
          aeMAIL — Automated Email Outreach System &bull; FsudoLab &copy; 2026
        </p>
      </div>
    </footer>
  );
}
