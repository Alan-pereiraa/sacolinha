import { LogoSacolinha } from "@/components/logo-sacolinha";
import Link from "next/link";
import type { Store } from "@/lib/tipos";
import { fonteDaLoja } from "@/lib/temas";
import { RedesSociais } from "@/components/vitrine/secoes";


export function CabecalhoLoja({ loja, children }: { loja: Store; children?: React.ReactNode }) {
  const fonte = fonteDaLoja(loja.font);
  return (
    <header className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-5">
      <Link href={`/${loja.slug}`} className="flex items-center gap-3">
        {loja.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={loja.logo_url} alt="" className="size-12 rounded-full object-cover" />
        ) : (
          <span className={`flex size-12 items-center justify-center rounded-full bg-deep text-[22px] text-white ${fonte}`}>
            {loja.name.trim()[0]?.toUpperCase()}
          </span>
        )}
        <span className="flex flex-col">
          <span className={`text-[26px] leading-none ${fonte}`}>{loja.name}</span>
          {loja.city && <span className="text-xs tracking-[0.12em] text-muted uppercase">{loja.city}</span>}
        </span>
      </Link>
      {children}
    </header>
  );
}

export function RodapeLoja({ loja }: { loja: Store }) {
  return (
    <footer className="mx-auto mt-16 flex max-w-[1240px] flex-wrap justify-between gap-4 border-t border-petal px-6 pt-8 pb-10 text-sm text-muted">
      <span className="flex flex-col gap-2">
        <span>{loja.name}{loja.city ? ` · ${loja.city}` : ""}</span>
        <RedesSociais loja={loja} />
      </span>
      <span>
        Loja criada com <Link href="/" aria-label="Sacolinha" className="inline-flex align-middle"><LogoSacolinha tamanho={15} /></Link>
      </span>
    </footer>
  );
}
