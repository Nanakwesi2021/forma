import Image from "next/image";
import Link from "next/link";
import { getContent } from "@/server/catalog";
import { Icon } from "./Icon";

/** Splits editable copy ("## heading" then paragraphs) into sections. */
export function sections(body: string) {
  const [lead, ...rest] = body.split(/^## /m);
  return { lead: lead.trim(), parts: rest.map((r) => { const [h, ...p] = r.split("\n"); return { heading: h.trim(), text: p.join("\n").trim().split(/\n{2,}/) }; }) };
}

export async function ContentPage({ id, folds, image }: { id: string; folds?: boolean; image?: boolean }) {
  const page = await getContent(id);
  const { lead, parts } = sections(page.body);
  return (
    <article className="wrap pt-[clamp(34px,8vh,96px)]">
      <h1 className="display max-w-[14ch]">{page.title}</h1>
      {page.draft && <p className="mt-6 text-sm text-muted">Draft copy, to be reviewed before launch.</p>}
      <div className={image ? "grid lg:grid-cols-2 gap-x-[8vw] gap-y-10 mt-14 items-start" : "mt-10 max-w-[760px]"}>
        {image && <div className="tile aspect-[.86] overflow-hidden"><Image src="/images/models/look-4.webp" alt="FORMA cropped bomber and loose fit denim" width={620} height={1330} sizes="(max-width: 1024px) 92vw, 44vw" className="object-cover! object-top scale-[1.12] translate-y-[5%]" /></div>}
        <div>
          {lead && <p className="text-xl leading-normal tracking-[-.02em]">{lead}</p>}
          {folds
            ? <div className="mt-6">{parts.map((s) => <details key={s.heading} className="fold"><summary>{s.heading}<Icon name="plus" size={17} /></summary><div className="prose-forma pb-6 pr-10">{s.text.map((t) => <p key={t}>{t}</p>)}</div></details>)}</div>
            : <div className="prose-forma">{parts.map((s) => <section key={s.heading}><h2>{s.heading}</h2>{s.text.map((t) => <p key={t}>{t}</p>)}</section>)}</div>}
          <p className="mt-12 text-muted">Still need help? <Link href="/contact" className="text-ink underline underline-offset-4">Contact us</Link>.</p>
        </div>
      </div>
    </article>
  );
}
