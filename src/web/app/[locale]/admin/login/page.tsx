import { setRequestLocale } from "next-intl/server";
import LoginForm from "@/components/LoginForm";

export const metadata = { robots: { index: false } };

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <LoginForm />;
}
