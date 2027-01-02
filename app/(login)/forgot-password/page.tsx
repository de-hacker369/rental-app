import type { Metadata } from "next";
import { getWords } from "@/lib/get-words";
import { ForgotPassword } from "./forgot-password";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.forgot.page };
}

export default function ForgotPasswordPage() {
  return <ForgotPassword />;
}
