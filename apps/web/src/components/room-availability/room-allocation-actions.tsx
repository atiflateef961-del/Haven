"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { apiBaseUrl } from "@/lib/api-url.mjs";
import type { Student } from "@/lib/students";

export function RoomAllocationActions({ beds, students }: {
  beds: NonNullable<import("@/lib/room-availability").AvailableRoom["beds"]>;
  students: Student[];
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const available = beds.find((bed) => !bed.allocationId);
  const occupied = beds.filter((bed) => bed.allocationId);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setStartsAt(new Date().toISOString().slice(0, 10));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function allocate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!available || busy) return;
    const data = new FormData(event.currentTarget);
    const studentId = String(data.get("studentId") ?? "");
    const startsAt = String(data.get("startsAt") ?? "");
    if (!studentId || !startsAt) { setError("Choose a student and move-in date."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/bookings/allocate`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, bedId: available.id, startsAt: `${startsAt}T12:00:00.000Z`, notes: String(data.get("notes") ?? "").trim() || undefined }),
      });
      if (response.status === 401) { router.replace("/login"); router.refresh(); return; }
      if (!response.ok) throw new Error(response.status === 409 ? "This room or student already has an active booking." : "Room allocation failed. Refresh and try again.");
      setMessage("Room allocated and booking created."); setOpen(false); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Room allocation failed."); }
    finally { setBusy(false); }
  }

  async function vacate(allocationId: string) {
    if (busy || !window.confirm("End this stay and make the bed available?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/bookings/allocations/${encodeURIComponent(allocationId)}/check-out`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}),
      });
      if (response.status === 401) { router.replace("/login"); router.refresh(); return; }
      if (!response.ok) throw new Error("The stay could not be ended. Refresh and try again.");
      setMessage("Stay ended. The bed is available again."); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The stay could not be ended."); }
    finally { setBusy(false); }
  }

  return <div className="room-allocation-actions">
    {available && students.length ? <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>Allocate room</Button> : null}
    {students.length === 0 && available ? <Link href="/students">Add a student</Link> : null}
    {occupied.map((bed) => <div key={bed.id} className="room-allocation-actions__occupant">
      <span>{bed.occupantName ?? "Occupied"} · Bed {bed.label}</span>
      <Button variant="secondary" size="sm" onClick={() => bed.allocationId && vacate(bed.allocationId)} disabled={busy}>Vacate room</Button>
    </div>)}
    {message ? <p role="status">{message}</p> : null}{error ? <p role="alert">{error}</p> : null}
    {open ? <dialog ref={dialogRef} className="room-allocation-dialog" aria-labelledby="room-allocation-title" onCancel={(event) => { event.preventDefault(); setOpen(false); }}>
      <form onSubmit={allocate}>
        <h2 id="room-allocation-title">Allocate a room</h2>
        <label className="ui-field"><span className="ui-field__label">Student *</span>
          <select className="ui-field__control ui-field__control--md" name="studentId" required defaultValue="">
            <option value="" disabled>Select a student</option>{students.filter((student) => student.status === "ACTIVE").map((student) => <option key={student.id} value={student.id}>{student.firstName} {student.lastName} · {student.studentNumber}</option>)}
          </select>
        </label>
        <label className="ui-field"><span className="ui-field__label">Move-in date *</span><input className="ui-field__control ui-field__control--md" name="startsAt" type="date" required value={startsAt} onChange={(event) => setStartsAt(event.currentTarget.value)} /></label>
        <label className="ui-field"><span className="ui-field__label">Notes</span><textarea className="ui-field__control ui-field__control--md" name="notes" maxLength={1000} rows={3} /></label>
        <div className="room-allocation-dialog__actions"><Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button><Button type="submit" loading={busy} loadingLabel="Allocating">Confirm allocation</Button></div>
      </form>
    </dialog> : null}
  </div>;
}
