import { Suspense } from "react";
import { LoginFlow } from "./login-flow";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginFlow />
    </Suspense>
  );
}
