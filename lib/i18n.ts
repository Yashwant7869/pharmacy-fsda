import type { Language } from '@/types';

const translations = {
  // Common
  'app.title': { en: 'UP FSDA Pharmacy Compliance', hi: 'UP FSDA फार्मेसी अनुपालन' },
  'app.powered_by': { en: 'Powered by Websyntics Solution', hi: 'वेबसिंटिक्स सॉल्यूशन द्वारा संचालित' },
  'common.prev': { en: 'Prev', hi: 'पिछला' },
  'common.next': { en: 'Next', hi: 'अगला' },
  'common.loading': { en: 'Loading…', hi: 'लोड हो रहा है…' },
  'common.retry': { en: 'Try again', hi: 'दोबारा कोशिश करें' },
  'lang.switch': { en: 'हिंदी', hi: 'English' },

  // Public page
  'public.disclosure': {
    en: 'Published under UP FSDA Circular FSDA/OC/2026-27/3208',
    hi: 'UP FSDA परिपत्र FSDA/OC/2026-27/3208 के अंतर्गत प्रकाशित',
  },
  'public.licence_section': { en: 'Drug Licence & Premises', hi: 'ड्रग लाइसेंस व प्रतिष्ठान' },
  'public.drug_license': { en: 'Drug Licence Number(s)', hi: 'ड्रग लाइसेंस नंबर' },
  'public.license_form': { en: 'Licence Form(s)', hi: 'लाइसेंस फॉर्म' },
  'public.license_issue_date': { en: 'Issue Date', hi: 'जारी करने की तिथि' },
  'public.license_expiry_date': { en: 'Expiry Date', hi: 'समाप्ति तिथि' },
  'public.license_holder': { en: 'Licence Holder', hi: 'लाइसेंस धारक' },
  'public.proprietor': { en: 'Proprietor', hi: 'प्रोपराइटर' },
  'public.premises_type': { en: 'Premises Type', hi: 'प्रतिष्ठान प्रकार' },
  'public.licensed_address': { en: 'Licensed Premises Address', hi: 'लाइसेंस प्रतिष्ठान का पता' },
  'public.pharmacist': { en: 'Registered Pharmacist', hi: 'पंजीकृत फार्मासिस्ट' },
  'public.pharmacist_qualification': { en: 'Qualification', hi: 'योग्यता' },
  'public.reg_number': { en: 'Registration No.', hi: 'पंजीकरण संख्या' },
  'public.pharmacist_council': { en: 'Pharmacy Council', hi: 'फार्मेसी परिषद' },
  'public.duty_timings': { en: 'Duty Timings', hi: 'ड्यूटी का समय' },
  'public.duty_days': { en: 'Duty Days', hi: 'ड्यूटी के दिन' },
  'public.stock_section': { en: 'Medicine Stock', hi: 'दवा स्टॉक' },
  'public.last_updated': { en: 'Stock list last updated', hi: 'स्टॉक सूची अंतिम बार अपडेट' },
  'public.stock_overdue': {
    en: 'This list is more than 7 days old. Availability may have changed.',
    hi: 'यह सूची 7 दिन से अधिक पुरानी है। उपलब्धता बदल सकती है।',
  },
  'public.licence_expired': {
    en: 'The licence expiry date shown on this page has passed.',
    hi: 'इस पेज पर दी गई लाइसेंस समाप्ति तिथि निकल चुकी है।',
  },
  'public.brand_name': { en: 'Brand Name', hi: 'ब्रांड नाम' },
  'public.generic_name': { en: 'Generic Name', hi: 'जेनरिक नाम' },
  'public.generic_salt': { en: 'Salt / Molecule', hi: 'सॉल्ट / अणु' },
  'public.manufacturer': { en: 'Manufacturer', hi: 'निर्माता' },
  'public.stock_status': { en: 'Availability', hi: 'उपलब्धता' },
  'public.quantity': { en: 'Qty', hi: 'मात्रा' },
  'public.mrp': { en: 'MRP', hi: 'MRP' },
  'public.ptr': { en: 'PTR', hi: 'PTR' },
  'public.ptc': { en: 'PTC', hi: 'PTC' },
  'public.price_legend': {
    en: 'PTR: price to retailer · PTC: price to consumer',
    hi: 'PTR: रिटेलर को कीमत · PTC: उपभोक्ता को कीमत',
  },
  'public.in_stock': { en: 'In Stock', hi: 'उपलब्ध' },
  'public.out_of_stock': { en: 'Out of Stock', hi: 'उपलब्ध नहीं' },
  'public.search_medicines': { en: 'Search medicine, salt or company…', hi: 'दवा, सॉल्ट या कंपनी खोजें…' },
  'public.medicines': { en: 'medicines', hi: 'दवाइयाँ' },
  'public.no_results': { en: 'No medicines match your search', hi: 'आपकी खोज से कोई दवा नहीं मिली' },
  'public.no_stock': { en: 'The stock list has not been published yet', hi: 'स्टॉक सूची अभी प्रकाशित नहीं हुई है' },
  'public.print_summary': { en: 'Print / save summary', hi: 'सारांश प्रिंट / सेव करें' },
  'public.full_list_online': { en: 'Full stock list online at', hi: 'पूरी स्टॉक सूची ऑनलाइन' },
  'public.scan_to_verify': { en: 'Scan to view pharmacy details', hi: 'फार्मेसी विवरण देखने के लिए स्कैन करें' },
  'public.penalty_notice': {
    en: 'Under the circular, non-compliance may lead to a 7-day show-cause notice and licence suspension.',
    hi: 'परिपत्र के अनुसार, अनुपालन न करने पर 7 दिन का कारण बताओ नोटिस और लाइसेंस निलंबन हो सकता है।',
  },
  'public.paused': {
    en: "This pharmacy's page is temporarily unavailable.",
    hi: 'इस फार्मेसी का पेज अस्थायी रूप से उपलब्ध नहीं है।',
  },
  'public.not_found_title': { en: 'Pharmacy not found', hi: 'फार्मेसी नहीं मिली' },
  'public.not_found_body': { en: 'Check the web address or scan the QR code again.', hi: 'वेब पता जाँचें या QR कोड दोबारा स्कैन करें।' },

  // Admin
  'admin.dashboard': { en: 'Dashboard', hi: 'डैशबोर्ड' },
  'admin.profile': { en: 'Profile', hi: 'प्रोफ़ाइल' },
  'admin.stock_management': { en: 'Stock', hi: 'स्टॉक' },
  'admin.excel_import': { en: 'Excel Import', hi: 'एक्सेल इम्पोर्ट' },
  'admin.qr_poster': { en: 'QR Poster', hi: 'QR पोस्टर' },
  'admin.change_password': { en: 'Change password', hi: 'पासवर्ड बदलें' },
  'admin.logout': { en: 'Logout', hi: 'लॉगआउट' },
  'admin.login': { en: 'Login', hi: 'लॉगिन' },
  'admin.email_or_phone': { en: 'Email or mobile number', hi: 'ईमेल या मोबाइल नंबर' },
  'admin.password': { en: 'Password', hi: 'पासवर्ड' },
  'admin.confirm_no_change': { en: 'No change: confirm current stock', hi: 'कोई बदलाव नहीं: वर्तमान स्टॉक की पुष्टि करें' },
  'admin.save': { en: 'Save', hi: 'सेव करें' },
  'admin.cancel': { en: 'Cancel', hi: 'रद्द करें' },
} satisfies Record<string, Record<Language, string>>;

export type TranslationKey = keyof typeof translations;

export function t(key: TranslationKey, lang: Language = 'en'): string {
  return translations[key][lang];
}
