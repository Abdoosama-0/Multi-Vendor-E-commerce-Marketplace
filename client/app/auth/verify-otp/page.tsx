// Email verification page using an OTP code
import { Suspense } from "react";
import VerifyOtpClient from "../../../components/VerifyOtpClient";

// Renders the code form
export default function Page() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <VerifyOtpClient />
    </Suspense>
  );
}