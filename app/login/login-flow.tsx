"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, CardBody, Input, Label } from "@/components/ui";
import { ShieldCheck, KeyRound } from "lucide-react";

type Step = "password" | "signup" | "enroll" | "mfa";

export function LoginFlow() {
  const supabase = createClient();
  const router = useRouter();
  const params = useSearchParams();

  const [step, setStep] = useState<Step>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [code, setCode] = useState("");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // If proxy bounced us here mid-session, resume at the right step
  useEffect(() => {
    const s = params.get("step");
    if (s === "enroll") beginEnroll();
    if (s === "mfa") beginChallenge();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function afterAal2() {
    await supabase.rpc("log_login", { mfa_verified: true });
    router.replace("/dashboard");
    router.refresh();
  }

  async function beginEnroll() {
    setError(null);
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Authenticator app",
    });
    if (error) {
      // an unverified factor may linger from an abandoned attempt — clean and retry once
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const stale = factors?.all?.find((f) => f.status === "unverified");
      if (stale) {
        await supabase.auth.mfa.unenroll({ factorId: stale.id });
        const retry = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator app" });
        if (retry.error) return setError(retry.error.message);
        setFactorId(retry.data.id);
        setQrCode(retry.data.totp.qr_code);
        setSecret(retry.data.totp.secret);
        setStep("enroll");
        return;
      }
      return setError(error.message);
    }
    setFactorId(data.id);
    setQrCode(data.totp.qr_code);
    setSecret(data.totp.secret);
    setStep("enroll");
  }

  async function beginChallenge() {
    setError(null);
    const { data: factors, error } = await supabase.auth.mfa.listFactors();
    if (error) return setError(error.message);
    const totp = factors?.totp?.[0];
    if (!totp) return beginEnroll();
    const { data: ch, error: chErr } = await supabase.auth.mfa.challenge({ factorId: totp.id });
    if (chErr) return setError(chErr.message);
    setFactorId(totp.id);
    setChallengeId(ch.id);
    setStep("mfa");
  }

  async function handlePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) return setError(error.message);
    const factors = (data.user?.factors ?? []).filter((f) => f.status === "verified");
    if (factors.length === 0) return beginEnroll();
    return beginChallenge();
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    setBusy(false);
    if (error) {
      if (/database error/i.test(error.message)) {
        return setError("Sign-up is restricted to invited board members. Ask an administrator for an invite.");
      }
      return setError(error.message);
    }
    setNotice(null);
    return beginEnroll();
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!factorId) return;
    setBusy(true);
    setError(null);
    let chId = challengeId;
    if (!chId) {
      const { data: ch, error: chErr } = await supabase.auth.mfa.challenge({ factorId });
      if (chErr) {
        setBusy(false);
        return setError(chErr.message);
      }
      chId = ch.id;
    }
    const { error } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: chId!,
      code: code.trim(),
    });
    setBusy(false);
    if (error) {
      setChallengeId(null);
      return setError("Invalid code — try again with the current 6-digit code.");
    }
    await afterAal2();
  }

  return (
    <main className="min-h-[calc(100dvh-24px)] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/mba-seal.png" alt="MacArthur Business Alliance" className="inline-block w-24 h-24 object-contain mb-3 drop-shadow-sm" />
          <p className="font-display text-[11px] font-bold tracking-[0.16em] text-gold-600 mb-1">MACARTHUR BUSINESS ALLIANCE</p>
          <h1 className="font-display text-2xl font-bold text-navy-800">Board Portal</h1>
        </div>

        <Card>
          <CardBody className="pt-5">
            {step === "password" && (
              <form onSubmit={handlePassword} className="space-y-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" autoComplete="email" required value={email}
                    onChange={(e) => setEmail(e.target.value)} placeholder="you@fullerhorizons.net" />
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" autoComplete="current-password" required
                    value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                </div>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Signing in…" : "Sign in"}
                </Button>
                <button type="button" className="w-full text-center text-xs text-navy-400 hover:text-navy-600"
                  onClick={() => { setStep("signup"); setError(null); }}>
                  First time here? Activate your invited account
                </button>
              </form>
            )}

            {step === "signup" && (
              <form onSubmit={handleSignup} className="space-y-4">
                <p className="text-xs text-navy-500 bg-navy-50 rounded-lg p-3">
                  Account activation is restricted to invited board members and the founding administrator.
                </p>
                <div>
                  <Label htmlFor="name">Full name</Label>
                  <Input id="name" required value={fullName} onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jane Doe" />
                </div>
                <div>
                  <Label htmlFor="s-email">Email</Label>
                  <Input id="s-email" type="email" autoComplete="email" required value={email}
                    onChange={(e) => setEmail(e.target.value)} placeholder="you@fullerhorizons.net" />
                </div>
                <div>
                  <Label htmlFor="s-password">Password (12+ characters)</Label>
                  <Input id="s-password" type="password" autoComplete="new-password" required minLength={12}
                    value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••••••" />
                </div>
                {error && <p className="text-sm text-red-600">{error}</p>}
                {notice && <p className="text-sm text-bloom-700">{notice}</p>}
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? "Creating…" : "Activate account"}
                </Button>
                <button type="button" className="w-full text-center text-xs text-navy-400 hover:text-navy-600"
                  onClick={() => { setStep("password"); setError(null); }}>
                  Back to sign in
                </button>
              </form>
            )}

            {step === "enroll" && (
              <form onSubmit={handleVerify} className="space-y-4">
                <div className="flex items-center gap-2 text-navy-800 font-semibold text-sm">
                  <KeyRound size={16} className="text-bloom-500" /> Set up two-factor authentication
                </div>
                <p className="text-xs text-navy-500">
                  MFA is required for all board accounts. Scan with any authenticator app (1Password, Google
                  Authenticator, Authy), then enter the 6-digit code.
                </p>
                {qrCode && (
                  <div className="flex justify-center bg-white rounded-xl border border-navy-100 p-3"
                    dangerouslySetInnerHTML={{ __html: qrCode.startsWith("<svg") ? qrCode : "" }} />
                )}
                {qrCode && !qrCode.startsWith("<svg") && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qrCode} alt="TOTP QR code" className="mx-auto rounded-xl border border-navy-100 p-2 bg-white" />
                )}
                {secret && (
                  <p className="text-[11px] text-navy-400 break-all text-center">
                    Manual key: <span className="font-mono text-navy-600">{secret}</span>
                  </p>
                )}
                <Input inputMode="numeric" pattern="[0-9]*" maxLength={6} required value={code}
                  onChange={(e) => setCode(e.target.value)} placeholder="123456" className="text-center text-lg tracking-[0.4em]" />
                {error && <p className="text-sm text-red-600">{error}</p>}
                <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>
                  {busy ? "Verifying…" : "Verify & continue"}
                </Button>
              </form>
            )}

            {step === "mfa" && (
              <form onSubmit={handleVerify} className="space-y-4">
                <div className="flex items-center gap-2 text-navy-800 font-semibold text-sm">
                  <ShieldCheck size={16} className="text-bloom-500" /> Two-factor verification
                </div>
                <p className="text-xs text-navy-500">Enter the 6-digit code from your authenticator app.</p>
                <Input inputMode="numeric" pattern="[0-9]*" maxLength={6} required autoFocus value={code}
                  onChange={(e) => setCode(e.target.value)} placeholder="123456" className="text-center text-lg tracking-[0.4em]" />
                {error && <p className="text-sm text-red-600">{error}</p>}
                <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>
                  {busy ? "Verifying…" : "Verify"}
                </Button>
              </form>
            )}
          </CardBody>
        </Card>

      </div>
    </main>
  );
}
