"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SurfaceCard } from "@/components/ui/surface-card";
import { TextField } from "@/components/ui/text-field";
import type { Student } from "@/lib/students";
import { GuardianPanel } from "@/components/students/guardian-panel";
import { DocumentPanel } from "@/components/students/document-panel";
import { RoomHistoryPanel } from "@/components/students/room-history-panel";
import { apiBaseUrl } from "@/lib/api-url.mjs";
import { demoStudents } from "@/lib/demo-data";

export function StudentDirectoryCard({ student }: { student: Student }) {
  const isDemoStudent = demoStudents.some((demoStudent) => demoStudent.id === student.id);
  const router = useRouter();
  const archiveDialog = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<"attendance" | "edit" | "archive" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submitAttendance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingAction) return;
    const values = new FormData(event.currentTarget);
    setPendingAction("attendance");
    setError(null);
    setMessage(null);
    try {
      const apiOrigin = apiBaseUrl;
      const response = await fetch(`${apiOrigin}/api/v1/students/${encodeURIComponent(student.id)}/attendance`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attendanceDate: String(values.get("attendanceDate") ?? ""),
          status: String(values.get("attendanceStatus") ?? ""),
          note: String(values.get("attendanceNote") ?? "").trim() || null,
        }),
      });
      if (response.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }
      if (response.status === 403 || response.status === 404) {
        setError("You no longer have permission to mark attendance for this student.");
        return;
      }
      if (response.status === 400) {
        setError("Choose a valid date and attendance status.");
        return;
      }
      if (!response.ok) {
        setError("Attendance could not be saved. Please try again.");
        return;
      }
      setMessage("Attendance saved.");
    } catch {
      setError("The attendance service is unavailable. Please try again.");
    } finally {
      setPendingAction(null);
    }
  }

  async function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingAction) return;
    const values = new FormData(event.currentTarget);
    const optional = (key: string) => String(values.get(key) ?? "").trim();
    const payload = {
      studentNumber: optional("studentNumber"),
      firstName: optional("firstName"),
      lastName: optional("lastName"),
      email: optional("email") || null,
      phone: optional("phone") || null,
      dateOfBirth: optional("dateOfBirth") || null,
      gender: optional("gender") || null,
      fatherName: optional("fatherName") || null,
      nationalId: optional("nationalId") || null,
      homeAddress: optional("homeAddress") || null,
      bio: optional("bio") || null,
      educationInstitution: optional("educationInstitution") || null,
      educationProgram: optional("educationProgram") || null,
      educationYear: optional("educationYear") || null,
      status: String(values.get("status") ?? student.status),
    };

    setPendingAction("edit");
    setError(null);
    setMessage(null);
    try {
      const apiOrigin = apiBaseUrl;
      const response = await fetch(`${apiOrigin}/api/v1/students/${encodeURIComponent(student.id)}`, {
        method: "PATCH",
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
        setError("You no longer have permission to edit this student.");
        return;
      }
      if (response.status === 409) {
        setError("That student number is already in use in this organization.");
        return;
      }
      if (response.status === 400) {
        setError("Check the student number, name, contact details, and birth date, then try again.");
        return;
      }
      if (!response.ok) {
        setError("The student could not be updated. Please try again.");
        return;
      }
      setEditing(false);
      setMessage(`${payload.firstName} ${payload.lastName} was updated.`);
      router.refresh();
    } catch {
      setError("The student service is unavailable. Please try again.");
    } finally {
      setPendingAction(null);
    }
  }

  async function archiveStudent() {
    if (pendingAction) return;
    setPendingAction("archive");
    setError(null);
    setMessage(null);
    try {
      const apiOrigin = apiBaseUrl;
      const response = await fetch(`${apiOrigin}/api/v1/students/${encodeURIComponent(student.id)}/archive`, {
        method: "POST",
        credentials: "include",
      });
      if (response.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }
      if (response.status === 403 || response.status === 404) {
        setError("You no longer have permission to archive this student.");
        archiveDialog.current?.close();
        return;
      }
      if (response.status === 409) {
        setError("The student record changed before it could be archived. Refresh and try again.");
        archiveDialog.current?.close();
        return;
      }
      if (!response.ok) {
        setError("The student could not be archived. Please try again.");
        archiveDialog.current?.close();
        return;
      }
      const result: unknown = await response.json().catch(() => null);
      const released = typeof result === "object" && result !== null && "releasedAllocations" in result && typeof result.releasedAllocations === "number"
        ? result.releasedAllocations
        : 0;
      archiveDialog.current?.close();
      setMessage(`${student.firstName} ${student.lastName} was archived.${released ? ` Their active stay ended and ${released} room allocation${released === 1 ? " was" : "s were"} released.` : ""}`);
      router.refresh();
    } catch {
      setError("The student service is unavailable. Please try again.");
      archiveDialog.current?.close();
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <SurfaceCard as="article" className="student-directory-card" padding="md">
      <div className="student-directory-card__heading">
        <div>
          <p>{student.studentNumber}</p>
          <h2><button className="student-directory-card__name" type="button" aria-expanded={detailsOpen} onClick={() => setDetailsOpen((value) => !value)}>{student.firstName} {student.lastName}</button></h2>
        </div>
      </div>
      {detailsOpen ? <dl>
        <div><dt>Email</dt><dd>{student.email ?? "Not provided"}</dd></div>
        <div><dt>Phone</dt><dd>{student.phone ?? "Not provided"}</dd></div>
        <div><dt>Date of birth</dt><dd>{student.dateOfBirth ? new Date(student.dateOfBirth).toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" }) : "Not provided"}</dd></div>
        {student.gender ? <div><dt>Gender</dt><dd>{student.gender}</dd></div> : null}
        {student.fatherName ? <div><dt>Guardian</dt><dd>{student.fatherName}</dd></div> : null}
        {student.nationalId ? <div><dt>ID / registration no.</dt><dd>{student.nationalId}</dd></div> : null}
        {student.homeAddress ? <div><dt>Address</dt><dd>{student.homeAddress}</dd></div> : null}
        {student.bio ? <div><dt>Notes</dt><dd>{student.bio}</dd></div> : null}
        <div><dt>Institution</dt><dd>{student.educationInstitution ?? "Not provided"}</dd></div>
        <div><dt>Program</dt><dd>{student.educationProgram ?? "Not provided"}</dd></div>
        <div><dt>Year of study</dt><dd>{student.educationYear ?? "Not provided"}</dd></div>
        <div><dt>Status</dt><dd>{student.status[0] + student.status.slice(1).toLowerCase()}</dd></div>
      </dl> : <p className="student-directory-card__summary">{student.email ?? "No email"} · {student.phone ?? "No phone"} · {student.status[0] + student.status.slice(1).toLowerCase()}<br /><span>Click the student name to view the full profile.</span></p>}
      {error ? <p className="student-directory-card__message student-directory-card__message--error" role="alert">{error}</p> : null}
      {message ? <p className="student-directory-card__message" role="status">{message}</p> : null}
      {isDemoStudent ? <p className="demo-record-note">Demo profile · read only</p> : <div className="student-directory-card__actions">
        <Button variant="secondary" size="sm" onClick={() => { setError(null); setEditing((value) => !value); }} aria-expanded={editing} disabled={pendingAction !== null}>
          {editing ? "Cancel edit" : "Edit"}
        </Button>
        <Button variant="destructive" size="sm" onClick={() => archiveDialog.current?.showModal()} disabled={pendingAction !== null}>
          Archive
        </Button>
      </div>}
      {!isDemoStudent && detailsOpen ? <GuardianPanel studentId={student.id} studentName={`${student.firstName} ${student.lastName}`} /> : null}
      {!isDemoStudent && detailsOpen ? <DocumentPanel studentId={student.id} studentName={`${student.firstName} ${student.lastName}`} /> : null}
      {!isDemoStudent && detailsOpen ? <RoomHistoryPanel studentId={student.id} studentName={`${student.firstName} ${student.lastName}`} /> : null}
      {!isDemoStudent && detailsOpen ? <form className="student-directory-card__edit" onSubmit={submitAttendance}>
        <h3>Mark attendance</h3>
        <TextField label="Attendance date" name="attendanceDate" type="date" required />
        <label className="student-status-field" htmlFor={`attendance-status-${student.id}`}>
          Attendance status
          <select id={`attendance-status-${student.id}`} className="ui-field__control ui-field__control--md" name="attendanceStatus" defaultValue="PRESENT" required>
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
            <option value="LATE">Late</option>
            <option value="EXCUSED">Excused</option>
          </select>
        </label>
        <TextField label="Note (optional)" name="attendanceNote" maxLength={500} />
        <Button type="submit" loading={pendingAction === "attendance"} loadingLabel="Saving attendance" disabled={pendingAction !== null}>Save attendance</Button>
      </form> : null}
      {!isDemoStudent && editing ? (
        <form className="student-directory-card__edit" onSubmit={submitEdit}>
          <TextField label="Student number" name="studentNumber" defaultValue={student.studentNumber} maxLength={60} required />
          <TextField label="First name" name="firstName" defaultValue={student.firstName} maxLength={100} required />
          <TextField label="Last name" name="lastName" defaultValue={student.lastName} maxLength={100} required />
          <TextField label="Email" name="email" type="email" defaultValue={student.email ?? ""} maxLength={320} />
          <TextField label="Phone" name="phone" type="tel" defaultValue={student.phone ?? ""} maxLength={32} />
          <label className="student-status-field" htmlFor={`gender-${student.id}`}>Gender<select id={`gender-${student.id}`} className="ui-field__control ui-field__control--md" name="gender" defaultValue={student.gender ?? ""}><option value="">Not provided</option><option>Male</option><option>Female</option><option>Other</option></select></label>
          <TextField label="Date of birth" name="dateOfBirth" type="date" defaultValue={student.dateOfBirth?.slice(0, 10) ?? ""} />
          <TextField label="Guardian name" name="fatherName" defaultValue={student.fatherName ?? ""} maxLength={160} />
          <TextField label="ID / registration number" name="nationalId" defaultValue={student.nationalId ?? ""} maxLength={15} />
          <TextField label="Address" name="homeAddress" defaultValue={student.homeAddress ?? ""} maxLength={500} />
          <TextField label="Notes" name="bio" defaultValue={student.bio ?? ""} maxLength={5000} />
          <TextField label="Educational institution" name="educationInstitution" defaultValue={student.educationInstitution ?? ""} maxLength={180} />
          <TextField label="Program or course" name="educationProgram" defaultValue={student.educationProgram ?? ""} maxLength={180} />
          <TextField label="Year of study" name="educationYear" defaultValue={student.educationYear ?? ""} maxLength={40} />
          <label className="student-status-field" htmlFor={`student-status-${student.id}`}>
            Student status
            <select id={`student-status-${student.id}`} className="ui-field__control ui-field__control--md" name="status" defaultValue={student.status}>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="GRADUATED">Graduated</option>
            </select>
            <span className="student-status-field__hint">Status is informational. Archiving is a separate action.</span>
          </label>
          <Button type="submit" loading={pendingAction === "edit"} loadingLabel="Saving profile" disabled={pendingAction !== null}>Save changes</Button>
        </form>
      ) : null}
      {!isDemoStudent ? <dialog ref={archiveDialog} className="hostel-archive-dialog" aria-labelledby={`archive-student-title-${student.id}`}>
        <h2 id={`archive-student-title-${student.id}`}>Archive {student.firstName} {student.lastName}?</h2>
        <p>The profile will leave the active directory and its records will be retained. Any current stay will be ended, a checkout recorded, and the room released. Future allocations will be cancelled.</p>
        <div className="student-directory-card__actions">
          <Button variant="secondary" onClick={() => archiveDialog.current?.close()} disabled={pendingAction !== null}>Cancel</Button>
          <Button variant="destructive" loading={pendingAction === "archive"} loadingLabel="Archiving student" onClick={archiveStudent} disabled={pendingAction !== null}>Archive student</Button>
        </div>
      </dialog> : null}
    </SurfaceCard>
  );
}
