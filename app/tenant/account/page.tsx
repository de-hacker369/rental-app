import type { Metadata } from "next";
import { Account } from "@/components/account";
import { getPhone, only } from "@/lib/person";
import { sentences } from "@/lib/sentences";
import { supabaseForVisitor } from "@/lib/supabase";

export const metadata: Metadata = { title: sentences.account.yours };

type Home = { home_name: string; unit_name: string };

export default async function TenantAccount() {
  const person = await only("tenant");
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
  const place = home?.unit_name.startsWith("Whole ") ? home.home_name : home && `${home.unit_name}, ${home.home_name}`;
  const about = place ? sentences.account.tenantOf(place) : sentences.account.tenant;
  return <Account role="tenant" about={about} name={person.name} phone={phone} />;
}
