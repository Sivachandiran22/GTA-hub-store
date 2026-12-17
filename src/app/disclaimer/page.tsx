import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { LegalPage } from '@/components/legal-page';

export const metadata: Metadata = {
  title: 'Disclaimer',
  description: `What to know before installing a mod from ${BRAND.name}.`,
  alternates: { canonical: '/disclaimer' },
};

export default function DisclaimerPage() {
  return (
    <LegalPage title="Disclaimer" updated="17 December 2026">
      <section>
        <h2>Not affiliated with game publishers</h2>
        <p>{BRAND.name} is an independent creator. We are not affiliated with, endorsed by or sponsored by Rockstar Games, Take-Two Interactive, Cfx.re or any other company whose games our mods work with. All game names and trademarks belong to their owners.</p>
      </section>
      <section>
        <h2>Installing mods</h2>
        <p>Mods change game files. Back up your game before installing anything, and follow the install guide for each item. Use mods in single player, or on servers whose rules allow them. Using mods in online modes where they are not allowed can get an account banned, and that risk is yours.</p>
      </section>
      <section>
        <h2>Game updates</h2>
        <p>A game update can stop a mod from working until the mod is updated. We fix our own files when we can, but we cannot promise that every mod works with every future game version.</p>
      </section>
      <section>
        <h2>Information on this site</h2>
        <p>Guides and descriptions are written in good faith and checked when published. They can go out of date. If you spot a mistake, email <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>.</p>
      </section>
      <section>
        <h2>Advertising and links</h2>
        <p>Some pages may show adverts from Google and its partners. Adverts are chosen by the ad network, not by us, and showing one is not an endorsement. Links to other websites are given for convenience; we are not responsible for their content.</p>
      </section>
      <section>
        <h2>More</h2>
        <p>See our <Link href="/terms">terms</Link> for purchases and refunds, and our <Link href="/privacy">privacy policy</Link> for how we handle your data.</p>
      </section>
    </LegalPage>
  );
}
