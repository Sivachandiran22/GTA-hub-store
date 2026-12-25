import type { Metadata } from 'next';
import { BRAND } from '@/lib/brand';
import ReserveForm from './reserve-form';

const title = 'Tamil Nadu map and buses for GTA V';
const description = 'Cuddalore at real size and 11 Tamil Nadu buses for GTA V. Reserve a copy now and pay nothing until release.';

const SHARE_IMAGE = { url: '/images/tamil-nadu/street.jpg', width: 960, height: 540, alt: 'Street in Cuddalore with painted houses and a Tamil shop board' };

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/tamil-nadu' },
  // openGraph and twitter replace the site-wide ones instead of merging, so every field is set here
  openGraph: {
    title: `${title} | ${BRAND.name}`,
    description,
    url: '/tamil-nadu',
    siteName: BRAND.name,
    type: 'website',
    locale: 'en_US',
    images: [SHARE_IMAGE],
  },
  twitter: { card: 'summary_large_image', title: `${title} | ${BRAND.name}`, description, images: [SHARE_IMAGE] },
};

const img = (name: string) => `/images/tamil-nadu/${name}.jpg`;

const PLACES = [
  { src: img('temple'), alt: 'Temple with a painted gopuram tower, a striped wall and the town behind it', text: 'Temple and gopuram' },
  { src: img('bus-stand'), alt: 'Bus stand with numbered bays, shops and benches', text: 'Bus stand' },
  { src: img('masjid'), alt: 'Masjid with a green dome and two minarets', text: 'Masjid' },
  { src: img('station'), alt: 'Railway station with a red roof beside the tracks', text: 'Railway station' },
  { src: img('trees'), alt: 'Road lined with palms and a red flowering tree', text: 'Palms and flowering trees' },
  { src: img('double-decker'), alt: 'Red electric double decker bus', text: 'Electric double decker' },
];

const FACTS = [
  { value: '7.5 × 10.5 km', text: 'of the town at real size' },
  { value: '789 km', text: 'of road on the real layout' },
  { value: '57,446', text: 'buildings in the town' },
  { value: '11', text: 'buses, right-hand drive' },
];

const QUESTIONS = [
  { q: 'Do I pay now?', a: 'No. A reservation is free and you can drop it at any time. We contact you when the packs are ready, and you decide then.' },
  { q: 'When is it out?', a: 'There is no date yet. The packs are built and still being tested in the game.' },
  { q: 'What does it run on?', a: 'It is being made for FiveM servers on GTA V Legacy.' },
  { q: 'Is it an exact copy of the town?', a: 'Roads, street names and building outlines follow open map data. Building heights and fronts are our own design, and shop names are invented.' },
];

export default function TamilNaduPage() {
  return (
    <>
      <section className="wrap grid items-center gap-12 pt-16 pb-24 lg:grid-cols-2 lg:pt-24">
        <div data-enter>
          <h1 className="display t-h1 text-ink">Drive through Tamil Nadu in GTA V</h1>
          <p className="t-lead mt-6 measure text-muted">Cuddalore at real size, and 11 buses to drive around it. Reserve a copy now and pay nothing until release.</p>
          <div className="btn-row mt-10 flex flex-wrap gap-4">
            <a href="#reserve" className="btn btn--primary">Reserve a copy</a>
            <a href="#look" className="btn btn--secondary">See the town</a>
          </div>
        </div>
        <div className="photo aspect-video rounded-xl">
          <img src={img('street')} alt="Street in Cuddalore with painted houses and a Tamil shop board" fetchPriority="high" />
        </div>
      </section>

      <section className="screen--alt border-y border-line py-16">
        <dl className="wrap grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {FACTS.map((f) => (
            <div key={f.value} className="flex flex-col-reverse justify-end">
              <dt className="mt-2 text-muted">{f.text}</dt>
              <dd className="display t-h3 text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="look" className="wrap py-24">
        <h2 className="display t-h2 text-ink">Places you will know</h2>
        <p className="t-lead mt-4 measure text-muted">These are preview renders of the models, not screenshots from the game.</p>
        <div className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {PLACES.map((p) => (
            <figure key={p.src}>
              <div className="photo aspect-video rounded-xl">
                <img src={p.src} alt={p.alt} loading="lazy" decoding="async" />
              </div>
              <figcaption className="mt-4 text-muted">{p.text}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="reserve" className="screen--alt border-y border-line py-24">
        <div className="wrap">
          <h2 className="display t-h2 text-ink">Reserve a copy</h2>
          <p className="t-lead mt-4 measure text-muted">Prices are planned and may change before release. Reserving is free.</p>
          <ReserveForm />
        </div>
      </section>

      <section className="wrap py-24">
        <h2 className="display t-h2 text-ink">Before you reserve</h2>
        <dl className="mt-12 grid gap-x-6 gap-y-10 md:grid-cols-2">
          {QUESTIONS.map((x) => (
            <div key={x.q} className="border-t border-line pt-6">
              <dt className="text-[19px] text-ink">{x.q}</dt>
              <dd className="mt-2 measure text-muted">{x.a}</dd>
            </div>
          ))}
        </dl>
        <p className="t-label mt-16 measure text-muted">
          Map data © <a className="link" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> and{' '}
          <a className="link" href="https://docs.overturemaps.org/attribution/">Overture Maps Foundation</a>. {BRAND.name} is not approved, sponsored or endorsed by Rockstar Games, or by any bus operator.
        </p>
      </section>
    </>
  );
}
