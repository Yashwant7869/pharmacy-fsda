import type { Metadata } from 'next';
import LegalPage from '@/components/ui/LegalPage';

export const metadata: Metadata = { title: 'Terms of use' };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="22 December 2026">
      <p>
        These terms apply to pharmacies using the service operated by Websyntics Solution, and to visitors of pharmacy
        pages hosted on it.
      </p>
      <h2>The service</h2>
      <p>
        The service hosts information that a pharmacy publishes about its licence, pharmacist and medicine stock. It is
        not a government website, is not affiliated with UP FSDA, and does not certify that any pharmacy complies with
        the law.
      </p>
      <h2>Pharmacy responsibilities</h2>
      <ul>
        <li>Publish accurate, current information and update the stock list at least weekly.</li>
        <li>Obtain your pharmacist&apos;s consent before publishing their name and photograph.</li>
        <li>Keep your password private and tell us if you suspect misuse.</li>
      </ul>
      <h2>No sales</h2>
      <p>No medicines are sold, ordered or prescribed through this service. Stock shown may change at any time.</p>
      <h2>Suspension</h2>
      <p>We may pause a page that contains false or unlawful information, or whose subscription has ended.</p>
      <h2>Contact</h2>
      <p>
        <a href="mailto:websyntics@gmail.com" className="underline">websyntics@gmail.com</a>
      </p>
    </LegalPage>
  );
}
