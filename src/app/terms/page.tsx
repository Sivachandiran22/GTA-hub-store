import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { LegalPage } from '@/components/legal-page';

export const metadata: Metadata = {
  title: "Terms of service",
  description: `The rules for buying and using mods and 3D assets from ${BRAND.name}.`,
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="17 December 2026">
      <section>
        <p>{BRAND.name} is a brand of {BRAND.operator}, a proprietorship of {BRAND.proprietor}, based in {BRAND.location}. These terms apply when you use {BRAND.name} or buy from it. By creating an account or placing an order, you agree to them.</p>
      </section>
      <section>
        <h2>Your account</h2>
        <p>Keep your sign-in details to yourself; you are responsible for what happens on your account. We may close accounts used for fraud, abuse or sharing paid files.</p>
      </section>
      <section>
        <h2>What you get when you buy</h2>
        <ul>
          <li>A personal licence to use the files in your own game, server or projects.</li>
          <li>You may not resell, re-upload or share the original files, whether free or paid.</li>
          <li>Custom orders: the licence agreed in the quote applies.</li>
        </ul>
      </section>
      <section>
        <h2>Prices and payment</h2>
        <p>Prices are shown in your chosen currency and charged in the currency shown at checkout. Payments are processed by Razorpay or PayPal. An order is complete once the payment is confirmed.</p>
      </section>
      <section>
        <h2>Refunds</h2>
        <p>All sales are final. Once your payment is complete and the files are delivered to your account, there are no refunds or cancellations.</p>
        <p>If you paid but did not receive your files, contact us and we will deliver them or refund the payment. If a file does not work, contact us and we will help you install it or send a fixed version.</p>
      </section>
      <section>
        <h2>Games and trademarks</h2>
        <p>{BRAND.name} is an independent creator and is not connected to or endorsed by Rockstar Games, Take-Two Interactive or any other game publisher. Game names are used only to say which game a file works with. Using mods is at your own risk; follow the rules of the game and any server you play on.</p>
      </section>
      <section>
        <h2>Limits</h2>
        <p>Files are provided as they are. We are not responsible for lost game saves, bans or damage that comes from using a mod. Our total liability for any order is limited to the amount you paid for it.</p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>Questions about these terms: <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>. See also our <Link href="/privacy">privacy policy</Link>.</p>
      </section>
    </LegalPage>
  );
}
