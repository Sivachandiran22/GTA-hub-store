import type { Metadata } from 'next';
import { BRAND } from '@/lib/brand';
import { LegalPage } from '@/components/legal-page';

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `What ${BRAND.name} collects, why, and how to have it removed.`,
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="17 December 2026">
      <section>
        <p>{BRAND.name} sells game mods and 3D assets. This page explains what we keep about you, why we keep it, and how to get it removed. We do not sell your data to anyone.</p>
      </section>
      <section>
        <h2>What we collect</h2>
        <ul>
          <li><strong>Your account:</strong> name, email address and a scrambled (hashed) copy of your password. If you sign in with Google, we receive your name, email address and Google account ID from Google. We do not get your Google password or access to anything else in your Google account.</li>
          <li><strong>Your orders:</strong> what you bought, the price, the payment method and the payment reference. Card, UPI and PayPal details are handled by Razorpay and PayPal; we never see or store them.</li>
          <li><strong>What you send us:</strong> reviews, support tickets and custom order requests, including any links you add.</li>
          <li><strong>Basic visit logs:</strong> the page visited, your browser type and a one-way hash of your IP address, so we can count visitors and stop abuse. We cannot turn the hash back into your IP address.</li>
          <li><strong>On your device:</strong> your sign-in token, cart and currency choice are kept in your browser's local storage.</li>
        </ul>
      </section>
      <section>
        <h2>Cookies and advertising</h2>
        <p>Our own pages do not set advertising cookies. Some pages may show adverts served by Google. Google and its partners use cookies to show adverts based on your visits to this and other websites.</p>
        <ul>
          <li>Google&apos;s use of advertising cookies lets it and its partners show you adverts based on your visits to our site and other sites on the internet.</li>
          <li>You can turn off personalised advertising in <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>, or turn off cookies from many ad networks at <a href="https://www.aboutads.info/choices" target="_blank" rel="noopener noreferrer">aboutads.info</a>.</li>
          <li>Read <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">how Google uses information from sites that use its services</a>.</li>
          <li>Visitors from the European Economic Area, the United Kingdom and Switzerland are asked for consent before any personalised advert is shown.</li>
        </ul>
        <p>We also use Vercel Web Analytics to count page views. It does not use cookies and does not identify you.</p>
      </section>
      <section>
        <h2>Why we use it</h2>
        <ul>
          <li>To run your account, deliver your downloads and keep your order history.</li>
          <li>To take payment and prevent fraud.</li>
          <li>To answer support requests and quote custom orders.</li>
          <li>To keep the shop secure and working.</li>
          <li>To email you now and then about new mods and deals. Every such email has an unsubscribe link; order receipts and password emails still arrive after you unsubscribe.</li>
        </ul>
      </section>
      <section>
        <h2>Who else sees it</h2>
        <p>Only the services that run the shop for us: Vercel (hosting and page counts), our database host, Cloudflare (file storage), Resend (order and news emails), Razorpay and PayPal (payments), and Google (Google sign-in if you choose it, and adverts). Each only gets what it needs for its part. We will share data with authorities only if the law requires it.</p>
      </section>
      <section>
        <h2>How long we keep it</h2>
        <p>We keep your account and orders while your account is open, and order records for as long as tax and accounting law requires. Visit logs are kept for a short time only.</p>
      </section>
      <section>
        <h2>Your choices</h2>
        <p>You can ask us for a copy of your data, to correct it, or to delete your account. Email <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a> from the address on your account and we will reply within 30 days. If you signed in with Google, you can also remove our access at any time from your Google account's security settings.</p>
      </section>
      <section>
        <h2>Changes</h2>
        <p>If we change this policy, we will update the date at the top of this page.</p>
      </section>
    </LegalPage>
  );
}
