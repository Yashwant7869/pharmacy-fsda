import type { Metadata } from 'next';
import LegalPage from '@/components/ui/LegalPage';

export const metadata: Metadata = { title: 'Privacy policy' };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="22 December 2026">
      <p>
        This service is operated by Websyntics Solution. Pharmacies use it to publish the information required by the
        UP FSDA circular FSDA/OC/2026-27/3208.
      </p>
      <h2>Information shown publicly</h2>
      <p>
        On a pharmacy&apos;s page: the pharmacy name and premises address, drug licence numbers, forms and dates, the licence
        holder and proprietor, the registered pharmacist&apos;s name, qualification, registration number, council, duty hours
        and photograph, and the medicine stock list (hospital pharmacies also show generic names and prices). The
        pharmacy is responsible for having its pharmacist&apos;s consent to publish these details.
      </p>
      <h2>Information kept private</h2>
      <ul>
        <li>The owner&apos;s login email address or mobile number.</li>
        <li>The password, stored only as a salted hash.</li>
        <li>Sign-in session records.</li>
      </ul>
      <h2>Cookies and tracking</h2>
      <p>
        We use one essential cookie to keep owners and staff signed in, and your browser stores your language choice.
        There are no advertising or analytics trackers.
      </p>
      <h2>Storage and retention</h2>
      <p>
        Data is stored on Cloudflare&apos;s infrastructure. It is kept while the pharmacy has an account and deleted when
        the account is deleted.
      </p>
      <h2>Your requests and complaints</h2>
      <p>
        To correct or delete information, withdraw consent, or raise a complaint, email{' '}
        <a href="mailto:websyntics@gmail.com" className="underline">websyntics@gmail.com</a>.
      </p>
    </LegalPage>
  );
}
