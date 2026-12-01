"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { apiBaseUrl } from "@/lib/api-url.mjs";

type OrganizationOption = { id: string; name: string };
type HostelOption = { id: string; organizationId: string; name: string };
type BedOption = { id: string; label: string; room: string; floor: number; monthlyPrice: string | null };

function isValidDateOfBirth(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value &&
    value <= new Date().toISOString().slice(0, 10);
}

export function StudentCreateForm({ organizations, hostels }: { organizations: OrganizationOption[]; hostels: HostelOption[] }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [allocateRoom, setAllocateRoom] = useState(false);
  const [hostelId, setHostelId] = useState("");
  const [bedId, setBedId] = useState("");
  const [beds, setBeds] = useState<BedOption[]>([]);
  const [loadingBeds, setLoadingBeds] = useState(false);
  const [today, setToday] = useState("");
  const selectedBed = beds.find((bed) => bed.id === bedId);

  function closeForm() {
    if (pending) return;
    setIsOpen(false);
    setError(null);
    setAllocateRoom(false);
    setHostelId("");
    setBedId("");
    setBeds([]);
  }

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setToday(new Date().toISOString().slice(0, 10));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  async function loadAvailableBeds(nextHostelId: string) {
    setHostelId(nextHostelId); setBedId(""); setBeds([]);
    if (!nextHostelId) return;
    setLoadingBeds(true);
    try {
      const response = await fetch(`/api/v1/hostels/${encodeURIComponent(nextHostelId)}/rooms/availability`, { credentials: "include", cache: "no-store" });
      const payload: unknown = response.ok ? await response.json() : null;
      if (!Array.isArray(payload)) throw new Error("Available rooms could not be loaded.");
      const options: BedOption[] = [];
      for (const rawRoom of payload) {
        if (typeof rawRoom !== "object" || rawRoom === null) continue;
        const room = rawRoom as Record<string, unknown>;
        const floor = room.floor as Record<string, unknown> | null;
        if (!floor || typeof floor.number !== "number" || !Array.isArray(room.beds)) continue;
        const sharedRoom = typeof room.capacity === "number" && room.capacity > 1;
        const rawPrice = sharedRoom ? room.monthlyBedPrice : room.monthlyRoomPrice;
        const monthlyPrice = typeof rawPrice === "string" && Number.isFinite(Number(rawPrice)) ? rawPrice : null;
        for (const rawBed of room.beds) {
          if (typeof rawBed !== "object" || rawBed === null) continue;
          const bed = rawBed as Record<string, unknown>;
          if (typeof bed.id === "string" && typeof bed.label === "string" && bed.allocationId === null && typeof room.number === "string") options.push({ id: bed.id, label: bed.label, room: room.number, floor: floor.number, monthlyPrice });
        }
      }
      setBeds(options);
    } catch {
      setError("Available rooms could not be loaded. The student can still be added without a room.");
    } finally { setLoadingBeds(false); }
  }

  async function createStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || organizations.length === 0) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const optional = (key: string) => String(values.get(key) ?? "").trim();
    if (Boolean(optional("guardianName")) !== Boolean(optional("guardianPhone"))) {
      setError("Enter both the guardian name and phone, or leave both blank.");
      return;
    }
    const dateOfBirth = optional("dateOfBirth");
    if (dateOfBirth && !isValidDateOfBirth(dateOfBirth)) {
      setError("Enter a valid date of birth with a four-digit year. The date cannot be in the future.");
      return;
    }
    const payload = {
      organizationId: String(values.get("organizationId") ?? "") || undefined,
      studentNumber: optional("studentNumber"),
      firstName: optional("firstName"),
      lastName: optional("lastName"),
      ...(optional("email") ? { email: optional("email") } : {}),
      ...(optional("phone") ? { phone: optional("phone") } : {}),
      ...(dateOfBirth ? { dateOfBirth } : {}),
      ...(optional("gender") ? { gender: optional("gender") } : {}),
      ...(optional("guardianName") ? { guardianName: optional("guardianName"), guardianPhone: optional("guardianPhone") } : {}),
      ...(optional("nationalId") ? { nationalId: optional("nationalId") } : {}),
      ...(optional("homeAddress") ? { homeAddress: optional("homeAddress") } : {}),
      ...(optional("notes") ? { bio: optional("notes") } : {}),
      ...(optional("educationInstitution") ? { educationInstitution: optional("educationInstitution") } : {}),
      ...(optional("educationProgram") ? { educationProgram: optional("educationProgram") } : {}),
      ...(optional("educationYear") ? { educationYear: optional("educationYear") } : {}),
      status: String(values.get("status") ?? "ACTIVE"),
    };

    setPending(true);
    setError(null);
    setSuccess(null);
    try {
      const apiOrigin = apiBaseUrl;
      const response = await fetch(`${apiOrigin}/api/v1/students`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (response.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }
      if (response.status === 403 || response.status === 404) {
        setError("Your account can no longer add students in that organization.");
        return;
      }
      if (response.status === 409) {
        setError("That student number is already in use in this organization.");
        return;
      }
      if (response.status === 400) {
        let message = "";
        try {
          const body: unknown = await response.json();
          if (typeof body === "object" && body !== null && "message" in body) {
            const detail = (body as { message?: unknown }).message;
            message = Array.isArray(detail) ? detail.filter((item): item is string => typeof item === "string").join(" ") : typeof detail === "string" ? detail : "";
          }
        } catch {
          // Keep the form usable if the API did not return a JSON error body.
        }
        setError(/dateOfBirth/i.test(message)
          ? "Enter a valid date of birth with a four-digit year. The date cannot be in the future."
          : /organizationId|required.*organization/i.test(message)
            ? "Select an organization you can manage, then try again."
            : "Check the student number, name, and contact details, then try again.");
        return;
      }
      if (!response.ok) {
        setError("The student could not be created. Please try again.");
        return;
      }
      const created: unknown = await response.json();
      if (allocateRoom && typeof created === "object" && created !== null && "id" in created && typeof created.id === "string") {
        const allocation = await fetch(`${apiOrigin}/api/v1/bookings/allocate`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentId: created.id, bedId, startsAt: new Date().toISOString().slice(0, 10) }) });
        if (!allocation.ok) {
          const fullName = `${payload.firstName} ${payload.lastName}`;
          setError(`${fullName} was added, but the room could not be allocated. Assign a room from Bookings.`);
          router.refresh();
          return;
        }
      }
      const fullName = `${payload.firstName} ${payload.lastName}`;
      const allocatedBed = beds.find((bed) => bed.id === bedId);
      form.reset();
      setAllocateRoom(false);
      setHostelId(""); setBedId(""); setBeds([]);
      setSuccess(`${fullName} was added to the student directory.${allocateRoom && allocatedBed ? ` Floor ${allocatedBed.floor} — Room ${allocatedBed.room} · Bed ${allocatedBed.label} was allocated.` : ""}`);
      setIsOpen(false);
      router.refresh();
    } catch {
      setError("The student service is unavailable. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="student-create">
      {success ? <p className="student-create-form__message" role="status">{success}</p> : null}
      <div className="student-create__actions">
        <Button
          className="student-create__toggle"
          type="button"
          variant={isOpen ? "secondary" : "primary"}
          size="md"
          aria-expanded={isOpen}
          aria-controls={isOpen ? "student-create-form-panel" : undefined}
          onClick={() => {
            if (isOpen) closeForm();
            else { setError(null); setSuccess(null); setIsOpen(true); }
          }}
        >
          {isOpen ? "Cancel" : "Add student"}
        </Button>
      </div>
      {isOpen ? (
        <section id="student-create-form-panel" className="student-create-form-panel" aria-labelledby="student-create-form-title">
          <header className="student-create-form__header">
            <div>
              <h2 id="student-create-form-title">New student profile</h2>
              <p>Enter the student’s details below. Required fields are marked.</p>
            </div>
          </header>
          <form className="student-create-form" onSubmit={createStudent}>
            <input type="hidden" name="organizationId" value={organizations[0]?.id ?? ""} />
            <div className="form-grid student-create-form__fields">
              <TextField label="Student number" name="studentNumber" maxLength={60} required autoFocus />
              <TextField label="First name" name="firstName" autoComplete="given-name" maxLength={100} required />
              <TextField label="Last name" name="lastName" autoComplete="family-name" maxLength={100} required />
              <TextField label="Email" name="email" type="email" autoComplete="email" maxLength={320} />
              <TextField label="Phone" name="phone" type="tel" autoComplete="tel" maxLength={32} />
              <label className="student-status-field" htmlFor="student-gender-new">
                Gender
                <select id="student-gender-new" className="ui-field__control ui-field__control--md" name="gender" defaultValue="">
                  <option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option>
                </select>
              </label>
              <TextField label="Date of birth" name="dateOfBirth" type="date" max={today} />
              <TextField label="Guardian name" name="guardianName" maxLength={160} />
              <TextField label="Guardian phone" name="guardianPhone" type="tel" maxLength={32} />
              <TextField label="ID / registration number" name="nationalId" maxLength={15} />
              <TextField label="Address" name="homeAddress" maxLength={500} />
              <TextField label="Notes" name="notes" maxLength={5000} />
              <TextField label="Educational institution" name="educationInstitution" maxLength={180} />
              <TextField label="Program or course" name="educationProgram" maxLength={180} />
              <TextField label="Year of study" name="educationYear" maxLength={40} hint="For example, Year 2 or Grade 11." />
              <label className="student-status-field" htmlFor="student-status-new">
                Student status
                <select id="student-status-new" className="ui-field__control ui-field__control--md" name="status" defaultValue="ACTIVE">
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="SUSPENDED">Suspended</option>
                  <option value="GRADUATED">Graduated</option>
                </select>
                <span className="student-status-field__hint">Status is informational. Archiving is a separate action.</span>
              </label>
            </div>
            {error ? <p className="student-create-form__message student-create-form__message--error" role="alert">{error}</p> : null}
            <label className="student-status-field"><span>Optional room allocation</span><span><input type="checkbox" checked={allocateRoom} onChange={(event) => { setAllocateRoom(event.currentTarget.checked); setHostelId(""); setBedId(""); setBeds([]); }} /> Allocate a bed when the student is created</span></label>
            {allocateRoom ? <div className="form-grid student-create-form__fields">
              <label className="student-status-field">
                Hostel
                <select className="ui-field__control ui-field__control--md" value={hostelId} onChange={(event) => void loadAvailableBeds(event.currentTarget.value)} required>
                  <option value="">Select a hostel</option>
                  {hostels.filter((hostel) => !organizations[0] || hostel.organizationId === organizations[0].id).map((hostel) => <option key={hostel.id} value={hostel.id}>{hostel.name}</option>)}
                </select>
              </label>
              <label className="student-status-field">
                Available room and bed
                <select className="ui-field__control ui-field__control--md" value={bedId} onChange={(event) => setBedId(event.currentTarget.value)} disabled={!hostelId || loadingBeds} required>
                  <option value="">{loadingBeds ? "Loading available beds" : "Select a room"}</option>
                  {beds.map((bed) => <option key={bed.id} value={bed.id}>Floor {bed.floor} — Room {bed.room} · Bed {bed.label}{bed.monthlyPrice !== null ? ` · ${bed.monthlyPrice} / month` : ""}</option>)}
                </select>
                {selectedBed?.monthlyPrice !== null && selectedBed ? <span className="student-status-field__hint">Monthly rent: {selectedBed.monthlyPrice}</span> : null}
              </label>
            </div> : null}
            <div className="student-create-form__footer">
              <Button type="submit" loading={pending} loadingLabel="Adding student">Add student</Button>
            </div>
          </form>
        </section>
      ) : null}
    </div>
  );
}
