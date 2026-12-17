import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND, MAIN_ACTION } from '@/lib/brand';
import { LegalPage } from '@/components/legal-page';

export const metadata: Metadata = {
  title: 'About us',
  description: `Who makes ${BRAND.name}, what we sell, and how to reach us.`,
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    <LegalPage title={`About ${BRAND.name}`} updated="17 December 2026">
      <section>
        <p>{BRAND.name} is an independent studio that makes game mods and 3D assets. Every file in the shop is our own work, built and tested before it goes on sale.</p>
      </section>
      <section>
        <h2>What we make</h2>
        <ul>
          <li><strong>GTA V and FiveM mods:</strong> vehicles, characters (peds), props and maps, ready to install for single player or a roleplay server.</li>
          <li><strong>3D assets:</strong> models for Blender, Unity and Unreal, for game makers and artists.</li>
          <li><strong>Custom orders:</strong> a mod or model made to your brief, quoted before any work starts.</li>
        </ul>
      </section>
      <section>
        <h2>How buying works</h2>
        <p>You pay once and download straight away from your account, with UPI, cards and netbanking in India and PayPal or cards everywhere else. Some items are free. Our <Link href="/blog">install guides</Link> walk you through setting each mod up.</p>
      </section>
      <section>
        <h2>Independent</h2>
        <p>{BRAND.name} is not affiliated with, endorsed by or connected to Rockstar Games, Take-Two Interactive, Cfx.re or any other game publisher. Game names are used only to say which game a mod works with.</p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>Questions, problems with a download, or an idea for a custom build: email <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a> or use the <Link href="/contact">contact page</Link>. We reply within a day.</p>
        <p><Link href={MAIN_ACTION.href}>{MAIN_ACTION.label}</Link></p>
      </section>
    </LegalPage>
  );
}
