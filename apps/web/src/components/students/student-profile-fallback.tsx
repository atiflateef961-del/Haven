"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SurfaceCard } from "@/components/ui/surface-card";
import { TextField } from "@/components/ui/text-field";
import { apiBaseUrl } from "@/lib/api-url.mjs";

type Account = { email: string; firstName: string; lastName: string };

export function StudentProfileFallback({
  account,
  unavailable = false,
}: {
  account: Account;
  unavailable?: boolean;
}) {
  const router = useRouter();
  const [setupOpen, setSetupOpen] = useState(!unavailable);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function createProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const values = new FormData(event.currentTarget);
    const firstName = String(values.get("firstName") ?? "").trim();
    const lastName = String(values.get("lastName") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const phone = String(values.get("phone") ?? "").trim();
    const hostelPreference = String(values.get("hostelPreference") ?? "").trim();
    const roomPreference = String(values.get("roomPreference") ?? "").trim();
    const educationInstitution = String(values.get("educationInstitution") ?? "").trim();
    const educationProgram = String(values.get("educationProgram") ?? "").trim();
    const educationYear = String(values.get("educationYear") ?? "").trim();
    setPending(true);
    setError("");
    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/students/me`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName, lastName, email,
          ...(phone ? { phone } : {}),
          ...(hostelPreference ? { hostelPreference } : {}),
          ...(roomPreference ? { roomPreference } : {}),
          ...(educationInstitution ? { educationInstitution } : {}),
          ...(educationProgram ? { educationProgram } : {}),
          ...(educationYear ? { educationYear } : {}),
        }),
      });
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (!response.ok) {
        setError(response.status === 403
          ? "Your account needs an active organization workspace before a profile can be created."
          : response.status === 409
            ? "A profile is already linked to this account. Refresh the page to load it."
            : "Your profile could not be created. Check the fields and try again.");
        return;
      }
      router.refresh();
    } catch {
      setError("The profile service is unavailable. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  if (unavailable && !setupOpen) {
    return (
      <SurfaceCard className="dashboard-message student-profile-fallback" padding="md" role="alert">
        <p>Your profile is temporarily unavailable. You can try again or continue to profile setup.</p>
        <div className="student-directory-card__actions">
          <Button onClick={() => setSetupOpen(true)}>Set up my profile</Button>
          <Button variant="secondary" onClick={() => router.refresh()}>Refresh</Button>
        </div>
      </SurfaceCard>
    );
  }

  return (
    <SurfaceCard as="section" className="student-profile-fallback" padding="md" aria-labelledby="student-profile-setup-title">
      <p className="auth-eyebrow">STUDENT PORTAL</p>
      <h2 id="student-profile-setup-title">Set up your profile</h2>
      <p className="student-profile-fallback__intro">Your profile is linked securely to your signed-in account. You can add the remaining details later.</p>
      <form className="student-self-profile__form" onSubmit={createProfile}>
        <TextField label="First name" name="firstName" autoComplete="given-name" defaultValue={account.firstName} maxLength={100} required disabled={pending} />
        <TextField label="Last name" name="lastName" autoComplete="family-name" defaultValue={account.lastName} maxLength={100} required disabled={pending} />
        <TextField label="Email" name="email" type="email" autoComplete="email" defaultValue={account.email} maxLength={320} required disabled={pending} />
        <TextField label="Phone" name="phone" type="tel" autoComplete="tel" maxLength={32} disabled={pending} />
        <TextField label="Hostel preference" name="hostelPreference" maxLength={180} disabled={pending} />
        <TextField label="Room preference" name="roomPreference" maxLength={80} disabled={pending} />
        <TextField label="Institution" name="educationInstitution" autoComplete="organization" maxLength={180} disabled={pending} />
        <TextField label="Course or program" name="educationProgram" maxLength={180} disabled={pending} />
        <TextField label="Year of study" name="educationYear" maxLength={40} disabled={pending} />
        {error ? <p className="student-self-profile__error" role="alert">{error}</p> : null}
        <div className="student-directory-card__actions">
          <Button type="submit" loading={pending} loadingLabel="Creating your profile" disabled={pending}>Create my profile</Button>
          {unavailable ? <Button type="button" variant="secondary" onClick={() => setSetupOpen(false)} disabled={pending}>Back</Button> : null}
        </div>
      </form>
    </SurfaceCard>
  );
}
