import { Suspense } from "react";
import { ResetForm } from "@/components/AuthForm";

export const metadata = { title: "Reset password" };

export default function Page() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
