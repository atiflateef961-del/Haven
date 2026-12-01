"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { demoVisitors } from "@/lib/demo-data";
import type { VisitorStudent, VisitorVisit } from "@/lib/visitors";

function isVisitorVisit(value: unknown): value is VisitorVisit {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const visitor = record.visitor as Record<string, unknown> | null;
  const student = record.student as Record<string, unknown> | null;
  return typeof record.id === "string" && typeof record.visitAt === "string" && Number.isFinite(Date.parse(record.visitAt)) &&
    (record.expectedCheckoutAt === null || (typeof record.expectedCheckoutAt === "string" && Number.isFinite(Date.parse(record.expectedCheckoutAt)))) &&
    (record.checkedOutAt === null || (typeof record.checkedOutAt === "string" && Number.isFinite(Date.parse(record.checkedOutAt)))) &&
    ["PENDING", "APPROVED", "REJECTED", "CANCELLED", "COMPLETED"].includes(String(record.status)) &&
    (record.purpose === null || typeof record.purpose === "string") && typeof visitor?.name === "string" &&
    (visitor.phone === null || typeof visitor.phone === "string") && (visitor.idProofNumber === null || typeof visitor.idProofNumber === "string") &&
    typeof student?.id === "string" && typeof student.studentNumber === "string" && typeof student.firstName === "string" &&
    typeof student.lastName === "string" && (student.currentRoom === null || typeof student.currentRoom === "string");
}

function localDateTimeNow() {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function formattedDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(value));
}

export function VisitorLog({ initialVisits, students }: { initialVisits: VisitorVisit[]; students: VisitorStudent[] }) {
  const router = useRouter();
  const [visits, setVisits] = useState(initialVisits);
  const [studentId, setStudentId] = useState("");
  const [pending, setPending] = useState(false);
  const [pendingCheckout, setPendingCheckout] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [visitAt, setVisitAt] = useState("");
  const [searchFilter, setSearchFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setVisitAt(localDateTimeNow()));
    return () => window.cancelAnimationFrame(frame);
  }, []);
  const hasDemoVisits = visits.some((visit) => demoVisitors.some((demo) => demo.id === visit.id));
  const visibleVisits = visits.filter((visit) => {
    const statusMatches = statusFilter === "all" || (statusFilter === "inside" ? visit.status === "APPROVED" : visit.status === "COMPLETED");
    const dateMatches = !dateFilter || visit.visitAt.slice(0, 10) === dateFilter;
    const search = searchFilter.trim().toLocaleLowerCase();
    const searchMatches = !search || [visit.visitor.name, visit.visitor.phone ?? "", visit.student.firstName, visit.student.lastName, visit.student.studentNumber, visit.student.currentRoom ?? ""].some((value) => value.toLocaleLowerCase().includes(search));
    return statusMatches && dateMatches && searchMatches;
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null); setMessage(null);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const name = String(form.get("name") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim() || null;
    const idProofNumber = String(form.get("idProofNumber") ?? "").trim() || null;
    const category = String(form.get("purposeCategory") ?? "");
    const other = String(form.get("purposeOther") ?? "").trim();
    const purpose = category === "Other" ? other : category;
    const visitAtMs = new Date(String(form.get("visitAt") ?? "")).getTime();
    const expectedRaw = String(form.get("expectedCheckoutAt") ?? "");
    const expectedMs = expectedRaw ? new Date(expectedRaw).getTime() : null;
    const student = students.find((item) => item.id === studentId);
    if (!student || !name || name.length > 160 || (phone !== null && phone.length > 32) ||
      (idProofNumber !== null && idProofNumber.length > 80) || !purpose || purpose.length > 500 ||
      !Number.isFinite(visitAtMs) || (expectedMs !== null && (!Number.isFinite(expectedMs) || expectedMs <= visitAtMs))) {
      setError("Complete the required visitor details and choose a check-out time after check-in."); return;
    }
    const visitAt = new Date(visitAtMs).toISOString();
    const expectedCheckoutAt = expectedMs === null ? null : new Date(expectedMs).toISOString();
    setPending(true);
    try {
      const response = await fetch("/api/v1/visitors", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, name, phone, idProofNumber, purpose, visitAt, expectedCheckoutAt }) });
      if (response.status === 401) { router.replace("/login"); router.refresh(); return; }
      if (!response.ok) { setError("The visitor entry could not be recorded. Check the student and visit details."); return; }
      const created: unknown = await response.json();
      if (!isVisitorVisit(created) || created.student.id !== student.id || created.visitor.name !== name || created.visitor.phone !== phone ||
        created.visitor.idProofNumber !== idProofNumber || created.purpose !== purpose || created.status !== "APPROVED" ||
        Date.parse(created.visitAt) !== visitAtMs || (created.expectedCheckoutAt ? Date.parse(created.expectedCheckoutAt) : null) !== expectedMs) {
        setError("The visit was saved, but its details could not be verified. Refresh the page."); router.refresh(); return;
      }
      setVisits((current) => [created, ...current].sort((a, b) => Date.parse(b.visitAt) - Date.parse(a.visitAt)).slice(0, 100));
      setMessage(`${name} checked in. ${student.currentRoom ? `Assigned room: ${student.currentRoom}.` : "No active room allocation."}`);
      formElement.reset(); setStudentId("");
    } catch { setError("The visitor service is unavailable. Try again."); }
    finally { setPending(false); }
  }

  async function checkOut(visit: VisitorVisit) {
    if (pendingCheckout || visit.status !== "APPROVED") return;
    setPendingCheckout(visit.id); setError(null); setMessage(null);
    try {
      const response = await fetch(`/api/v1/visitors/${encodeURIComponent(visit.id)}/check-out`, { method: "PATCH", credentials: "include" });
      if (response.status === 401) { router.replace("/login"); router.refresh(); return; }
      if (!response.ok) { setError("Check-out could not be saved. Refresh and try again."); return; }
      const result = await response.json() as { id?: unknown; status?: unknown; checkedOutAt?: unknown };
      if (result.id !== visit.id || result.status !== "COMPLETED" || typeof result.checkedOutAt !== "string" || !Number.isFinite(Date.parse(result.checkedOutAt))) {
        setError("Check-out was saved, but the result could not be verified. Refresh the page."); router.refresh(); return;
      }
      setVisits((current) => current.map((item) => item.id === visit.id ? { ...item, status: "COMPLETED", checkedOutAt: result.checkedOutAt as string } : item));
      setMessage(`${visit.visitor.name} checked out.`);
    } catch { setError("The visitor service is unavailable. Try again."); }
    finally { setPendingCheckout(null); }
  }

  return <>
    {hasDemoVisits ? <p className="demo-record-note">Demo records · read only</p> : students.length === 0 ? <p role="status">No active students are available in your assigned scope for visitor entries.</p> : <details className="visitor-checkin-disclosure">
      <summary>Check in a visitor</summary>
      <form className="visitor-log-form operations-form" onSubmit={submit}>
      <label>Person to visit *<select className="ui-field__control ui-field__control--md" name="studentId" required value={studentId} onChange={(event) => setStudentId(event.currentTarget.value)} disabled={pending}><option value="">Select a student</option>{students.map((student) => <option key={student.id} value={student.id}>{student.studentNumber} — {student.firstName} {student.lastName}</option>)}</select></label>
      <p className="visitor-room-hint" aria-live="polite">{students.find((student) => student.id === studentId)?.currentRoom ?? "Select a student to see their active room."}</p>
      <label>Visitor name *<input className="ui-field__control ui-field__control--md" name="name" maxLength={160} required disabled={pending} /></label>
      <label>Phone<input className="ui-field__control ui-field__control--md" name="phone" maxLength={32} disabled={pending} /></label>
      <label>ID proof number<input className="ui-field__control ui-field__control--md" name="idProofNumber" maxLength={80} disabled={pending} /></label>
      <label>Purpose *<select className="ui-field__control ui-field__control--md" name="purposeCategory" required disabled={pending}><option value="">Select purpose</option>{["Parent/Guardian", "Friend", "Delivery", "Vendor", "Official", "Other"].map((purpose) => <option key={purpose}>{purpose}</option>)}</select></label>
      <label>Other purpose<input className="ui-field__control ui-field__control--md" name="purposeOther" maxLength={450} disabled={pending} /></label>
      <label>Check-in date &amp; time *<input className="ui-field__control ui-field__control--md" name="visitAt" type="datetime-local" value={visitAt} onChange={(event) => setVisitAt(event.currentTarget.value)} required disabled={pending} /></label>
      <label>Expected check-out<input className="ui-field__control ui-field__control--md" name="expectedCheckoutAt" type="datetime-local" disabled={pending} /></label>
      <Button type="submit" loading={pending} loadingLabel="Checking in visitor" disabled={pending}>Check in</Button>
      </form>
    </details>}
    {error ? <p role="alert">{error}</p> : null}{message ? <p role="status">{message}</p> : null}
    <h2>Recent visitor log</h2>
    <form className="operations-filter-form" onSubmit={(event) => event.preventDefault()}>
      <label>Search<input className="ui-field__control ui-field__control--md" type="search" value={searchFilter} onChange={(event) => setSearchFilter(event.currentTarget.value)} placeholder="Visitor, student, or room" /></label>
      <label>Date<input className="ui-field__control ui-field__control--md" type="date" value={dateFilter} onChange={(event) => setDateFilter(event.currentTarget.value)} /></label>
      <label>Status<select className="ui-field__control ui-field__control--md" value={statusFilter} onChange={(event) => setStatusFilter(event.currentTarget.value)}><option value="all">All</option><option value="inside">Inside</option><option value="checked-out">Checked out</option></select></label>
    </form>
    {visits.length === 0 ? <p>No visitor entries yet.</p> : visibleVisits.length === 0 ? <p>No visitors match these filters.</p> : <div className="visitor-log-table-wrap"><table className="visitor-log-table">
      <thead><tr><th scope="col">Visitor</th><th scope="col">Student and room</th><th scope="col">Purpose</th><th scope="col">Check-in / check-out</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead>
      <tbody>{visibleVisits.map((visit) => <tr key={visit.id}><td>{visit.visitor.name}<br />{visit.visitor.phone ?? "No phone"}{visit.visitor.idProofNumber ? <><br />ID: {visit.visitor.idProofNumber}</> : null}</td>
        <td>{visit.student.firstName} {visit.student.lastName} ({visit.student.studentNumber})<br />{visit.student.currentRoom ?? "No active room"}</td><td>{visit.purpose ?? "—"}</td>
        <td><time dateTime={visit.visitAt}>{formattedDate(visit.visitAt)}</time>{visit.expectedCheckoutAt ? <><br />Expected: {formattedDate(visit.expectedCheckoutAt)}</> : null}{visit.checkedOutAt ? <><br />Actual: {formattedDate(visit.checkedOutAt)}</> : null}</td>
        <td><span className={`pill ${visit.status === "COMPLETED" || visit.status === "APPROVED" ? "pill--up" : visit.status === "REJECTED" ? "pill--down" : visit.status === "PENDING" ? "pill--warn" : "pill--neutral"}`}>{visit.status === "APPROVED" ? "Inside" : visit.status === "COMPLETED" ? "Checked out" : visit.status.toLowerCase()}</span></td>
        <td>{visit.status === "APPROVED" ? <Button size="sm" variant="secondary" loading={pendingCheckout === visit.id} disabled={pendingCheckout !== null} onClick={() => void checkOut(visit)}>Check out</Button> : "—"}</td></tr>)}</tbody>
    </table></div>}
  </>;
}
