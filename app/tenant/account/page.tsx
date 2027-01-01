import type { Metadata } from "next";
import { Account } from "@/components/account";
import { getWords } from "@/lib/get-words";
import { homePlace } from "@/lib/payment-words";
import { getPhone, only } from "@/lib/person";
import { supabaseForVisitor } from "@/lib/supabase";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.account.yours };
}

type Home = { home_name: string; unit_name: string };

export default async function TenantAccount() {
  const [person, words] = await Promise.all([only("tenant"), getWords()]);
  const { t } = words;
  const supabase = await supabaseForVisitor();
  const [phone, homes] = await Promise.all([
    getPhone(person.id),
    supabase
      .from("tenancies")
      .select("home_name, unit_name")
      .eq("tenant_id", person.id)
      .is("moved_out_on", null)
      .order("start_on", { ascending: false })
      .limit(1)
      .overrideTypes<Home[], { merge: false }>(),
  ]);
  const home = homes.data?.[0];
  // "Room 3, Sinza Rooms", but just "Kigamboni House" for a whole house.
  const place = home && homePlace({ homeName: home.home_name, unitName: home.unit_name }, words);
  const about = place ? t.account.tenantOf(place) : t.account.tenant;
  return <Account role="tenant" about={about} name={person.name} phone={phone} />;
}
