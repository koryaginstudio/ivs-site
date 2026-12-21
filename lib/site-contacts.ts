import "server-only";
import { contacts as baseContacts, phone as basePhone } from "@/components/ivs-content";
import { offices as baseOffices, type Office } from "@/components/contacts-data";
import { readStore } from "@/lib/admin/store";

export type SiteContacts = {
  phone: string;
  phoneHref: string;
  email: string;
  address: string;
  offices: Office[];
};

export function phoneHref(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  return `tel:${digits.startsWith("+") ? digits : `+${digits}`}`;
}

export const defaultContacts = (): SiteContacts => ({
  phone: basePhone.label,
  phoneHref: basePhone.href,
  email: baseContacts.email,
  address: baseContacts.address,
  offices: baseOffices,
});

function normalizeOffice(office: Partial<Office>, fallback?: Office): Office {
  const phone = String(office.phone ?? fallback?.phone ?? "");
  const servicePhone = office.service?.phone ?? fallback?.service?.phone;
  return {
    city: String(office.city ?? fallback?.city ?? ""),
    address: String(office.address ?? fallback?.address ?? ""),
    phone,
    phoneHref: phoneHref(phone),
    emails: (office.emails ?? fallback?.emails ?? []).map(String).filter(Boolean),
    coordinates: office.coordinates ?? fallback?.coordinates ?? [0, 0],
    service: servicePhone
      ? {
          label: String(office.service?.label ?? fallback?.service?.label ?? "Сервисный центр"),
          email: String(office.service?.email ?? fallback?.service?.email ?? ""),
          phone: String(servicePhone),
          phoneHref: phoneHref(String(servicePhone)),
        }
      : undefined,
  };
}

export async function getSiteContacts(): Promise<SiteContacts> {
  const saved = await readStore<Partial<SiteContacts> | null>("contacts", null);
  const base = defaultContacts();
  if (!saved) return base;
  const phone = String(saved.phone ?? base.phone);
  return {
    phone,
    phoneHref: phoneHref(phone),
    email: String(saved.email ?? base.email),
    address: String(saved.address ?? base.address),
    offices: (saved.offices?.length ? saved.offices : base.offices).map((office, index) =>
      normalizeOffice(office, base.offices[index]),
    ),
  };
}
