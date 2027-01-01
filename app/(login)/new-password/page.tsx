import type { Metadata } from "next";
import { getWords } from "@/lib/get-words";
import { NewPassword } from "./new-password";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.newPassword.page };
}

export default function NewPasswordPage() {
  return <NewPassword />;
}
