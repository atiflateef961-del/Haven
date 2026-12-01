"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type StudentOption = { id: string; studentNumber: string; firstName: string; lastName: string };
type HostelOption = { id: string; name: string };
type BedOption = { id: string; label: string; room: string; floor: number };

export function NewBookingForm({ students, hostels }: { students: StudentOption[]; hostels: HostelOption[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [hostelId, setHostelId] = useState("");
  const [beds, setBeds] = useState<BedOption[]>([]);
  const [bedId, setBedId] = useState("");
  const [loadingBeds, setLoadingBeds] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [startsAt, setStartsAt] = useState("");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setStartsAt(new Date().toISOString().slice(0, 10));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  async function loadBeds(nextHostelId: string) {
    setHostelId(nextHostelId); setBedId(""); setBeds([]); setError("");
    if (!nextHostelId) return;
    setLoadingBeds(true);
    try {
      const response = await fetch(`/api/v1/hostels/${encodeURIComponent(nextHostelId)}/rooms/availability`, { credentials: "include", cache: "no-store" });
      if (!response.ok) throw new Error("Available rooms could not be loaded.");
      const payload: unknown = await response.json();
      if (!Array.isArray(payload)) throw new Error("Available room data could not be read.");
      const options: BedOption[] = [];
      for (const value of payload) {
        if (typeof value !== "object" || value === null) continue;
        const room = value as Record<string, unknown>;
        const floor = room.floor as Record<string, unknown> | null;
        if (!floor || typeof floor.number !== "number" || !Array.isArray(room.beds)) continue;
        for (const rawBed of room.beds) {
          if (typeof rawBed !== "object" || rawBed === null) continue;
          const bed = rawBed as Record<string, unknown>;
          if (typeof bed.id === "string" && typeof bed.label === "string" && bed.allocationId === null && typeof room.number === "string") {
            options.push({ id: bed.id, label: bed.label, room: room.number, floor: floor.number });
          }
        }
      }
      setBeds(options);
      if (!options.length) setError("This hostel has no available beds.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Available rooms could not be loaded."); }
    finally { setLoadingBeds(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (pending) return;
    setError(""); setMessage(""); setPending(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/v1/bookings/allocate", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: String(form.get("studentId") ?? ""), bedId, startsAt: String(form.get("startsAt") ?? ""), notes: String(form.get("notes") ?? "").trim() || undefined }) });
      if (!response.ok) { setError(response.status === 409 ? "That student or bed already has an active stay." : "Booking could not be saved. Check the required fields and try again."); return; }
      setMessage("Booking created successfully."); setOpen(false); router.refresh();
    } catch { setError("Booking service is unavailable. Try again."); }
    finally { setPending(false); }
  }

  return <div className="new-booking-control">
    <Button type="button" onClick={() => { setOpen((value) => !value); setError(""); }}>New booking</Button>
    {open ? <form className="booking-create-form" onSubmit={submit}>
      <label>Student *<select name="studentId" required defaultValue=""><option value="" disabled>Select a student</option>{students.map((student) => <option key={student.id} value={student.id}>{student.firstName} {student.lastName} · {student.studentNumber}</option>)}</select></label>
      <label>Hostel *<select required value={hostelId} onChange={(event) => void loadBeds(event.target.value)}><option value="">Select a hostel</option>{hostels.map((hostel) => <option key={hostel.id} value={hostel.id}>{hostel.name}</option>)}</select></label>
      <label>Available room and bed *<select required value={bedId} onChange={(event) => setBedId(event.target.value)} disabled={!hostelId || loadingBeds}><option value="">{loadingBeds ? "Loading beds…" : "Select an available room"}</option>{beds.map((bed) => <option key={bed.id} value={bed.id}>Floor {bed.floor} — Room {bed.room} · Bed {bed.label}</option>)}</select></label>
      <label>Start date *<input type="date" name="startsAt" required value={startsAt} onChange={(event) => setStartsAt(event.currentTarget.value)} /></label>
      <label>Notes<textarea name="notes" rows={2} /></label>
      {error ? <p role="alert">{error}</p> : null}
      <div><Button type="submit" disabled={pending || loadingBeds || !students.length || !hostels.length}>{pending ? "Saving…" : "Create booking"}</Button><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button></div>
    </form> : null}
    {message ? <p role="status">{message}</p> : null}
  </div>;
}
