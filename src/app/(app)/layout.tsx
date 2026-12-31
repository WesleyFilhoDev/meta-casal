import Link from "next/link";
import { Nav } from "@/components/nav";
import { getSpace } from "@/lib/space";
import { themeCss } from "@/lib/theme";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { space } = await getSpace();
  return (
    <>
      {/* No :root (repetido para vencer o tema padrão), para que o fundo e os modais também sigam o tema.
          As cores são validadas como hex antes de serem gravadas. */}
      <style>{`:root:root{${themeCss(space)}}`}</style>
      <header className="border-line border-b bg-white">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-4 px-4">
          <Link href="/" className="font-display text-primary-text truncate text-xl">
            {space.name}
          </Link>
          <Nav />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-6 pb-28 md:pt-10 md:pb-16">{children}</main>
    </>
  );
}
