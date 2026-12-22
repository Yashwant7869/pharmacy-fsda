'use client';

import { Field } from '@/components/ui/basics';
import { LICENSE_FORMS, PREMISES_TYPES, QUALIFICATIONS, suggestSubdomain } from '@/lib/validation';
import type { Language, Pharmacy } from '@/types';

export interface PharmacyForm {
  name: string;
  subdomain: string;
  drug_license_no: string;
  license_forms: string[];
  license_issue_date: string;
  license_expiry_date: string;
  license_holder_name: string;
  proprietor_name: string;
  proprietor_designation: string;
  address: string;
  licensed_premises_type: string;
  pharmacist_name: string;
  pharmacist_qualification: string;
  pharmacist_reg_no: string;
  pharmacist_council: string;
  pharmacist_duty_start: string;
  pharmacist_duty_end: string;
  pharmacist_duty_days: string;
  is_hospital: boolean;
  plan: string;
}

export function toPharmacyForm(p?: Partial<Pharmacy>): PharmacyForm {
  return {
    name: p?.name ?? '',
    subdomain: p?.subdomain ?? '',
    drug_license_no: p?.drug_license_no ?? '',
    license_forms: (p?.license_forms ?? '21').split(',').filter(Boolean),
    license_issue_date: p?.license_issue_date ?? '',
    license_expiry_date: p?.license_expiry_date ?? '',
    license_holder_name: p?.license_holder_name ?? '',
    proprietor_name: p?.proprietor_name ?? '',
    proprietor_designation: p?.proprietor_designation ?? 'Proprietor',
    address: p?.address ?? '',
    licensed_premises_type: p?.licensed_premises_type ?? 'Retail',
    pharmacist_name: p?.pharmacist_name ?? '',
    pharmacist_qualification: p?.pharmacist_qualification ?? '',
    pharmacist_reg_no: p?.pharmacist_reg_no ?? '',
    pharmacist_council: p?.pharmacist_council ?? 'UPPC',
    pharmacist_duty_start: p?.pharmacist_duty_start ?? '09:00',
    pharmacist_duty_end: p?.pharmacist_duty_end ?? '21:00',
    pharmacist_duty_days: p?.pharmacist_duty_days ?? 'Mon-Sat',
    is_hospital: p?.is_hospital === 1,
    plan: p?.plan ?? 'subdomain',
  };
}

type TextKey = Exclude<keyof PharmacyForm, 'license_forms' | 'is_hospital'>;

export default function PharmacyFields({
  form,
  onChange,
  errors,
  lang,
  admin,
  isNew = false,
}: {
  form: PharmacyForm;
  onChange: (form: PharmacyForm) => void;
  errors: Record<string, string>;
  lang: Language;
  /** Show the fields only Websyntics staff may set. */
  admin?: boolean;
  isNew?: boolean;
}) {
  const L = (en: string, hi: string) => (lang === 'hi' ? hi : en);
  const set = <K extends keyof PharmacyForm>(key: K, value: PharmacyForm[K]) => onChange({ ...form, [key]: value });

  const text = (
    key: TextKey,
    label: string,
    { required = false, type = 'text', placeholder, hint }: { required?: boolean; type?: string; placeholder?: string; hint?: string } = {},
  ) => (
    <Field label={label} error={errors[key]} required={required} hint={hint}>
      {(id) => (
        <input
          id={id}
          type={type}
          className="input-field"
          value={form[key]}
          onChange={(e) => set(key, e.target.value)}
          placeholder={placeholder}
          required={required}
        />
      )}
    </Field>
  );

  const select = (key: TextKey, label: string, options: (readonly [string, string])[], required = false) => (
    <Field label={label} error={errors[key]} required={required}>
      {(id) => (
        <select id={id} className="input-field" value={form[key]} onChange={(e) => set(key, e.target.value)} required={required}>
          {options.map(([value, name]) => (
            <option key={value} value={value}>{name}</option>
          ))}
        </select>
      )}
    </Field>
  );

  return (
    <div className="space-y-6">
      <fieldset className="space-y-4">
        <legend className="mb-2 text-base font-semibold">{L('Drug licence & premises', 'ड्रग लाइसेंस व प्रतिष्ठान')}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={L('Pharmacy name', 'फार्मेसी का नाम')} error={errors.name} required>
            {(id) => (
              <input
                id={id}
                className="input-field"
                value={form.name}
                required
                onChange={(e) => {
                  const name = e.target.value;
                  // Keep suggesting a subdomain until the admin edits it by hand.
                  const follow = isNew && (form.subdomain === '' || form.subdomain === suggestSubdomain(form.name));
                  onChange({ ...form, name, subdomain: follow ? suggestSubdomain(name) : form.subdomain });
                }}
              />
            )}
          </Field>
          {admin &&
            text('subdomain', 'Subdomain', {
              required: true,
              hint: '3-30 letters, numbers or hyphens. Changing it breaks printed QR codes.',
            })}
          {text('drug_license_no', L('Drug licence number(s)', 'ड्रग लाइसेंस नंबर'), {
            required: true,
            placeholder: 'e.g. UP8120B000123, UP8121B000124',
          })}
          {text('license_holder_name', L('Licence holder', 'लाइसेंस धारक'), { required: true })}
        </div>
        <div>
          <p className="mb-1 text-sm font-medium text-gray-700">{L('Licence forms held', 'लाइसेंस फॉर्म')} <span className="text-red-600">*</span></p>
          <div className="flex flex-wrap gap-2">
            {LICENSE_FORMS.map((f) => (
              <label key={f} className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm has-[:checked]:border-primary-500 has-[:checked]:bg-primary-50">
                <input
                  type="checkbox"
                  checked={form.license_forms.includes(f)}
                  onChange={(e) =>
                    set('license_forms', e.target.checked ? [...form.license_forms, f] : form.license_forms.filter((x) => x !== f))
                  }
                />
                Form {f}
              </label>
            ))}
          </div>
          {errors.license_forms && <p className="mt-1 text-xs text-red-600">{errors.license_forms}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {text('license_issue_date', L('Issue date', 'जारी करने की तिथि'), { type: 'date' })}
          {text('license_expiry_date', L('Expiry date', 'समाप्ति तिथि'), { type: 'date' })}
          {text('proprietor_name', L('Proprietor name', 'प्रोपराइटर का नाम'))}
          {text('proprietor_designation', L('Designation', 'पद'))}
          {select('licensed_premises_type', L('Premises type', 'प्रतिष्ठान प्रकार'), PREMISES_TYPES.map((p) => [p, p] as const))}
        </div>
        <Field label={L('Licensed premises address', 'लाइसेंस प्रतिष्ठान का पता')} error={errors.address} required>
          {(id) => (
            <textarea id={id} rows={2} className="input-field" value={form.address} required onChange={(e) => set('address', e.target.value)} />
          )}
        </Field>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-base font-semibold">{L('Registered pharmacist', 'पंजीकृत फार्मासिस्ट')}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {text('pharmacist_name', L('Pharmacist name', 'फार्मासिस्ट का नाम'), { required: true })}
          {text('pharmacist_reg_no', L('Registration number', 'पंजीकरण संख्या'), { required: true })}
          {select('pharmacist_qualification', L('Qualification', 'योग्यता'), [
            ['', L('Select…', 'चुनें…')],
            ...QUALIFICATIONS.map((q) => [q, q] as const),
          ])}
          {text('pharmacist_council', L('Registering council', 'पंजीकरण परिषद'), { placeholder: 'UPPC' })}
          {text('pharmacist_duty_start', L('Duty from', 'ड्यूटी आरंभ'), { type: 'time' })}
          {text('pharmacist_duty_end', L('Duty until', 'ड्यूटी समाप्त'), { type: 'time' })}
          {text('pharmacist_duty_days', L('Duty days', 'ड्यूटी के दिन'), { placeholder: 'Mon-Sat' })}
        </div>
      </fieldset>

      {admin && (
        <fieldset className="space-y-3">
          <legend className="mb-2 text-base font-semibold">Account</legend>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_hospital}
              onChange={(e) =>
                onChange({
                  ...form,
                  is_hospital: e.target.checked,
                  licensed_premises_type: e.target.checked ? 'Hospital' : 'Retail',
                })
              }
            />
            Hospital pharmacy (public page also shows generic names, PTR and PTC)
          </label>
          {select('plan', 'Plan', [['subdomain', 'Subdomain'], ['dedicated', 'Dedicated domain']])}
        </fieldset>
      )}
    </div>
  );
}
