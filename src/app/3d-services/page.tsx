import Link from 'next/link';
import type { Metadata } from 'next';
import { BRAND } from '@/lib/brand';

const title = '3D character rigging, props and environments';
const description = 'Character rigging, model clean-up, props and stylised houses, set up in Blender and exported for your game engine.';

const SHARE_IMAGE = { url: '/images/services/og.jpg', width: 1200, height: 630, alt: 'Pink cartoon house with a pool, roof terrace and round trees' };

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/3d-services' },
  // openGraph and twitter replace the site-wide ones instead of merging, so every field is set here
  openGraph: {
    title: `${title} | ${BRAND.name}`,
    description,
    url: '/3d-services',
    siteName: BRAND.name,
    type: 'website',
    locale: 'en_US',
    images: [SHARE_IMAGE],
  },
  twitter: { card: 'summary_large_image', title: `${title} | ${BRAND.name}`, description, images: [SHARE_IMAGE] },
};

const img = (name: string) => `/images/services/${name}.jpg`;

const CHARACTERS = [
  { src: img('angel'), alt: 'Angel in a white and gold dress with open wings', text: 'Angel: the dress follows the legs' },
  { src: img('angel-back'), alt: 'Angel from behind, showing the wings', text: 'Wings that fold, flap and glide' },
  { src: img('king'), alt: 'Sheru, a lion king with a crown and long red cape', text: 'Sheru King: a cape that moves like cloth' },
  { src: img('santa'), alt: 'Sheru dressed as Santa in a red suit and boots', text: 'Sheru Santa: a full suit and winter boots' },
];

const POSES = [
  { src: img('rig-stand'), alt: 'Nutcracker soldier standing with a striped staff', text: 'Standing, with the staff fixed to the hand' },
  { src: img('rig-march'), alt: 'Nutcracker marching with one knee raised', text: 'Marching: the coat lifts with the leg' },
  { src: img('rig-wave'), alt: 'Nutcracker waving with a bent elbow', text: 'Waving: the sleeve bends without pinching' },
];

const SERVICES = [
  { name: 'Character rigging', price: 25, text: 'Skeleton, weights and pose tests for a mesh you already have.' },
  { name: 'Model clean-up', price: 20, text: 'Repair and reduce a model you already have, ready to export.' },
  { name: 'Props', price: 20, text: 'Game-ready props with textures, from your sketch or photos.' },
  { name: 'Houses and levels', price: 60, text: 'Exterior, rooms, doors and simple collision.' },
];

const STEPS = [
  { title: 'Send your idea', text: 'Pictures or a model, the engine you use, and your deadline.' },
  { title: 'Approve the preview', text: 'You see renders and ask for changes before the final export.' },
  { title: 'Get your files', text: 'FBX or GLB, textures, and the Blender file if your order includes it.' },
];

function Figures({ items, columns }: { items: typeof CHARACTERS; columns: string }) {
  return (
    <div className={`mt-12 grid gap-x-6 gap-y-10 ${columns}`}>
      {items.map((f) => (
        <figure key={f.src}>
          <div className="photo aspect-[9/11] rounded-xl">
            <img src={f.src} alt={f.alt} loading="lazy" decoding="async" />
          </div>
          <figcaption className="mt-4 text-muted">{f.text}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function ServicesPage() {
  const mail = `mailto:${BRAND.supportEmail}?subject=${encodeURIComponent('3D project')}`;

  return (
    <>
      <section className="wrap grid items-center gap-12 pt-16 pb-24 lg:grid-cols-2 lg:pt-24">
        <div data-enter>
          <h1 className="display t-h1 text-ink">Game-ready 3D characters, props and houses</h1>
          <p className="t-lead mt-6 measure text-muted">Rigged, textured and exported from Blender, ready to import into your engine.</p>
          <div className="btn-row mt-10 flex flex-wrap gap-4">
            <a href="#quote" className="btn btn--primary">Get a quote</a>
            <a href="#services" className="btn btn--secondary">See prices</a>
          </div>
        </div>
        <div className="photo aspect-video rounded-xl">
          <img src={img('house')} alt="Pink cartoon house with a pool, roof terrace and round trees" fetchPriority="high" />
        </div>
      </section>

      <section className="screen--alt border-y border-line py-24">
        <div className="wrap">
          <h2 className="display t-h2 text-ink">Characters set up to move</h2>
          <p className="t-lead mt-4 measure text-muted">Each one has a full skeleton, smooth weights and a clean export. Wings, dresses and capes get their own setup.</p>
          <Figures items={CHARACTERS} columns="grid-cols-2 lg:grid-cols-4" />
        </div>
      </section>

      <section className="wrap py-24">
        <h2 className="display t-h2 text-ink">Tested in real poses</h2>
        <p className="t-lead mt-4 measure text-muted">Every rig is posed before delivery, so bad bends show up in our tests and not in your game.</p>
        <Figures items={POSES} columns="sm:grid-cols-3" />
      </section>

      <section className="screen--alt border-y border-line py-24">
        <div className="wrap grid gap-x-6 gap-y-16 md:grid-cols-2">
          <article>
            <div className="photo aspect-video rounded-xl">
              <img src={img('sleigh')} alt="Red and gold sleigh with string lights, a gift sack and reindeer in front" loading="lazy" decoding="async" />
            </div>
            <h2 className="display t-h3 mt-6 text-ink">A sleigh and five reindeer, down to the harness</h2>
            <p className="mt-2 text-muted">Padded seats, string lights and a full set of reins and bells, plus a lighter version for viewing from far away.</p>
          </article>
          <article>
            <div className="photo aspect-video rounded-xl">
              <img src={img('props')} alt="Christmas tree, snowman, nutcracker, candy cane sign and five presents" loading="lazy" decoding="async" />
            </div>
            <h2 className="display t-h3 mt-6 text-ink">Prop sets with one consistent look</h2>
            <p className="mt-2 text-muted">Nine Christmas props with baked textures, set up to fall and roll when a player hits them.</p>
          </article>
        </div>
      </section>

      <section id="services" className="wrap py-24">
        <h2 className="display t-h2 text-ink">Services and prices</h2>
        <p className="t-lead mt-4 measure text-muted">Starting prices in US dollars. The final price depends on your model and what you need.</p>
        <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <div key={s.name} className="border-t border-line pt-6">
              <h3 className="display t-h3 text-ink">{s.name}</h3>
              <p className="mt-2 text-accent">from ${s.price}</p>
              <p className="mt-2 text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="screen--alt border-y border-line py-24">
        <div className="wrap">
          <h2 className="display t-h2 text-ink">How an order works</h2>
          <ol className="mt-12 grid gap-x-6 gap-y-10 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.title} className="border-t border-line pt-6">
                <h3 className="display t-h3 text-ink">{s.title}</h3>
                <p className="mt-2 text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="quote" className="wrap py-24">
        <h2 className="display t-h2 measure text-ink">Tell us what you need</h2>
        <p className="t-lead mt-4 measure text-muted">
          Found us on Fiverr or Upwork? Please message us there. Otherwise, email <a href={mail} className="link">{BRAND.supportEmail}</a>.
        </p>
        <div className="btn-row mt-10 flex flex-wrap gap-4">
          <a href={mail} className="btn btn--primary">Email us</a>
          <Link href="/contact" className="btn btn--secondary">Contact page</Link>
        </div>
        <p className="t-label mt-10 text-muted">We only work with original designs or models you have the rights to use.</p>
      </section>
    </>
  );
}
