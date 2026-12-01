"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { StatIcon } from "@/components/ui/stat-icon";
import { apiBaseUrl } from "@/lib/api-url.mjs";
import type { Complaint, ComplaintStaff, ComplaintHostel, ComplaintStudent } from "@/lib/complaints";
import { demoComplaints } from "@/lib/demo-data";

const complaintTransitions: Record<Complaint["status"], Complaint["status"][]> = {
  OPEN: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"],
  IN_PROGRESS: ["IN_PROGRESS", "RESOLVED", "CLOSED"],
  RESOLVED: ["RESOLVED", "CLOSED"],
  CLOSED: ["CLOSED"],
};

const complaintStatusLabels: Record<Complaint["status"], string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

function isCreatedComplaint(value: unknown): value is Pick<Complaint, "id" | "title" | "description" | "status" | "createdAt"> {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.id === "string" && typeof record.title === "string" &&
    typeof record.description === "string" && ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].includes(String(record.status)) &&
    typeof record.createdAt === "string" && Number.isFinite(Date.parse(record.createdAt));
}

function isComplaintUpdate(value: unknown): value is Pick<Complaint, "id" | "title" | "status" | "assignedStaffId" | "updatedAt"> {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.id === "string" && typeof record.title === "string" &&
    ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].includes(String(record.status)) &&
    (record.assignedStaffId === null || typeof record.assignedStaffId === "string") &&
    typeof record.updatedAt === "string" && Number.isFinite(Date.parse(record.updatedAt));
}

export function ComplaintsWorkflow({ initialComplaints, staff, hostels, students, canManage, canSubmit }: {
  initialComplaints: Complaint[]; staff: ComplaintStaff[]; hostels: ComplaintHostel[]; students: ComplaintStudent[]; canManage: boolean; canSubmit: boolean;
}) {
  const router = useRouter();
  const [complaints, setComplaints] = useState(initialComplaints);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [reportedAt, setReportedAt] = useState("");
  const hasDemoComplaints = complaints.some((complaint) => demoComplaints.some((demoComplaint) => demoComplaint.id === complaint.id));
  const filteredComplaints = complaints.filter((item) => (statusFilter === "all" || item.status === statusFilter) &&
    (priorityFilter === "all" || item.priority === priorityFilter) && (categoryFilter === "all" || item.category === categoryFilter));

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setReportedAt(new Date().toISOString().slice(0, 10));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  async function submitComplaint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingAction) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const requestedTitle = String(form.get("title") ?? "").trim();
    const requestedDescription = String(form.get("description") ?? "").trim();
    const studentId = String(form.get("studentId") ?? "") || undefined;
    const hostelId = String(form.get("hostelId") ?? "") || undefined;
    const roomId = String(form.get("roomId") ?? "") || undefined;
    const reportedBy = String(form.get("reportedBy") ?? "").trim() || undefined;
    const category = String(form.get("category") ?? "OTHER");
    const priority = String(form.get("priority") ?? "MEDIUM");
    const reportedAt = String(form.get("reportedAt") ?? "");
    setPendingAction("create"); setError(null); setMessage(null);
    try {
      const apiOrigin = apiBaseUrl;
      const response = await fetch(`${apiOrigin}/api/v1/complaints`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: requestedTitle, description: requestedDescription, studentId, hostelId, roomId, reportedBy, category, priority,
          ...(reportedAt ? { reportedAt: new Date(`${reportedAt}T12:00:00`).toISOString() } : {}) }),
      });
      if (response.status === 401) { router.replace("/login"); router.refresh(); return; }
      if (response.status === 403 || response.status === 404) { setError("Select a student or an accessible hostel for this complaint."); return; }
      if (!response.ok) { setError("The complaint could not be submitted. Check the fields and try again."); return; }
      let created: unknown;
      try {
        created = await response.json();
      } catch {
        setError("The complaint may have been submitted, but its details could not be verified. Refresh the page.");
        router.refresh();
        return;
      }
      if (!isCreatedComplaint(created) || created.title !== requestedTitle || created.description !== requestedDescription) {
        setError("The complaint was submitted, but its details could not be verified. Refresh the page.");
        router.refresh();
        return;
      }
      formElement.reset(); setMessage("Complaint submitted successfully."); router.refresh();
    } catch { setError("The complaints service is unavailable. Try again."); }
    finally { setPendingAction(null); }
  }

  async function updateComplaint(event: FormEvent<HTMLFormElement>, complaint: Complaint) {
    event.preventDefault();
    if (pendingAction) return;
    const form = new FormData(event.currentTarget);
    const status = String(form.get("status") ?? complaint.status);
    const assignedStaffId = String(form.get("assignedStaffId") ?? "") || null;
    setPendingAction(complaint.id); setError(null); setMessage(null);
    try {
      const apiOrigin = apiBaseUrl;
      const response = await fetch(`${apiOrigin}/api/v1/complaints/${encodeURIComponent(complaint.id)}`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, assignedStaffId }),
      });
      if (response.status === 401) { router.replace("/login"); router.refresh(); return; }
      if (response.status === 403 || response.status === 404) { setError("This complaint is outside your assigned organization scope."); return; }
      if (response.status === 409) { setError("That complaint status transition is not allowed. The complaint list has been refreshed."); router.refresh(); return; }
      if (!response.ok) { setError("The complaint could not be updated. Try again."); return; }
      let updated: unknown;
      try {
        updated = await response.json();
      } catch {
        setError("The complaint was updated, but its details could not be verified. Refresh the page.");
        router.refresh();
        return;
      }
      if (!isComplaintUpdate(updated) || updated.id !== complaint.id ||
        updated.status !== status || updated.assignedStaffId !== assignedStaffId) {
        setError("The complaint was updated, but its details could not be verified. Refresh the page.");
        router.refresh();
        return;
      }
      setComplaints((current) => current.map((item) => item.id === complaint.id ? {
        ...item,
        title: updated.title,
        status: updated.status,
        assignedStaffId: updated.assignedStaffId,
        updatedAt: updated.updatedAt,
      } : item));
      setMessage("Complaint updated. The student was notified.");
    } catch { setError("The complaints service is unavailable. Try again."); }
    finally { setPendingAction(null); }
  }

  return <>
    {canSubmit ? <form className="operations-form" onSubmit={submitComplaint}>
      <h2>Add a complaint</h2>
      <label>Title<input className="ui-field__control ui-field__control--md" name="title" maxLength={180} required /></label>
      <label>Category<select className="ui-field__control ui-field__control--md" name="category" defaultValue="OTHER" required>{[["ROOM","Room"],["MESS_FOOD","Mess/Food"],["CLEANLINESS","Cleanliness"],["STAFF_BEHAVIOR","Staff behavior"],["INTERNET","Internet"],["WATER","Water"],["OTHER","Other"]].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>Priority<select className="ui-field__control ui-field__control--md" name="priority" defaultValue="MEDIUM">{["LOW","MEDIUM","HIGH","URGENT"].map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Description<textarea className="ui-field__control ui-field__control--md" name="description" maxLength={4000} required rows={4} /></label>
      {canManage ? <>
        <label>Raised by student<select className="ui-field__control ui-field__control--md" name="studentId" defaultValue=""><option value="">Free text / other reporter</option>{students.map((student) => <option key={student.id} value={student.id}>{student.firstName} {student.lastName} · {student.studentNumber}</option>)}</select></label>
        <label>Reporter name<input className="ui-field__control ui-field__control--md" name="reportedBy" maxLength={180} /></label>
        <label>Hostel<select className="ui-field__control ui-field__control--md" name="hostelId" defaultValue=""><option value="">Select hostel</option>{hostels.map((hostel) => <option key={hostel.id} value={hostel.id}>{hostel.name}</option>)}</select></label>
        <label>Room<select className="ui-field__control ui-field__control--md" name="roomId" defaultValue=""><option value="">No specific room</option>{hostels.flatMap((hostel) => hostel.buildings.flatMap((building) => building.floors.flatMap((floor) => floor.rooms.map((room) => <option key={room.id} value={room.id}>{hostel.name} · Floor {floor.number} · Room {room.number}</option>))))}</select></label>
      </> : null}
      <label>Date reported<input className="ui-field__control ui-field__control--md" name="reportedAt" type="date" value={reportedAt} onChange={(event) => setReportedAt(event.currentTarget.value)} /></label>
      <Button type="submit" loading={pendingAction === "create"} loadingLabel="Submitting complaint" disabled={pendingAction !== null}>Submit complaint</Button>
    </form> : null}
    {error ? <p role="alert">{error}</p> : null}{message ? <p role="status">{message}</p> : null}
    <dl className="demo-operation-kpis" aria-label="Complaint totals"><div><StatIcon name="complaint-total" /><dt>Open</dt><dd>{complaints.filter((item) => item.status === "OPEN").length}</dd></div><div><StatIcon name="complaint-progress" /><dt>In progress</dt><dd>{complaints.filter((item) => item.status === "IN_PROGRESS").length}</dd></div><div><StatIcon name="complaint-resolved" /><dt>Resolved</dt><dd>{complaints.filter((item) => item.status === "RESOLVED").length}</dd></div></dl>
    <form className="operations-filter-form" onSubmit={(event) => event.preventDefault()}><label>Status<select className="ui-field__control ui-field__control--md" value={statusFilter} onChange={(event) => setStatusFilter(event.currentTarget.value)}><option value="all">All statuses</option>{Object.entries(complaintStatusLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>Priority<select className="ui-field__control ui-field__control--md" value={priorityFilter} onChange={(event) => setPriorityFilter(event.currentTarget.value)}><option value="all">All priorities</option>{["LOW","MEDIUM","HIGH","URGENT"].map((value) => <option key={value}>{value}</option>)}</select></label><label>Category<select className="ui-field__control ui-field__control--md" value={categoryFilter} onChange={(event) => setCategoryFilter(event.currentTarget.value)}><option value="all">All categories</option>{["ROOM","MESS_FOOD","CLEANLINESS","STAFF_BEHAVIOR","INTERNET","WATER","OTHER"].map((value) => <option key={value}>{value}</option>)}</select></label></form>
    <h2>{hasDemoComplaints ? "Demo complaints · read only" : canManage ? "Organization complaints" : "Your complaints"}</h2>
    {complaints.length === 0 ? <p>No complaints are recorded. Add a complaint to get started.</p> : filteredComplaints.length === 0 ? <p>No complaints match these filters.</p> : <ul className="operations-record-list">
      {filteredComplaints.map((complaint) => <li key={complaint.id}>
        <div><h3>{complaint.title}</h3><p>{complaint.description}</p><p><span className={`pill ${complaint.status === "OPEN" ? "pill--warn" : complaint.status === "IN_PROGRESS" ? "pill--neutral" : "pill--up"}`}>{complaintStatusLabels[complaint.status]}</span> · {complaint.category.replaceAll("_", " ")} · {complaint.priority}</p>
          {complaint.student ? <p>Student: {complaint.student.firstName} {complaint.student.lastName} ({complaint.student.studentNumber})</p> : null}</div>
          {complaint.reportedBy ? <p>Raised by: {complaint.reportedBy}</p> : null}{complaint.hostel ? <p>{complaint.hostel.name}{complaint.room ? ` · Floor ${complaint.room.floor.number} · Room ${complaint.room.number}` : ""}</p> : null}
        {canManage ? <form className="operations-inline-form" onSubmit={(event) => updateComplaint(event, complaint)}>
          <label>Status<select className="ui-field__control ui-field__control--md" name="status" defaultValue={complaint.status} disabled={pendingAction !== null}>
            {complaintTransitions[complaint.status].map((status) => <option value={status} key={status}>{complaintStatusLabels[status]}</option>)}
          </select></label>
          <label>Assigned staff<select className="ui-field__control ui-field__control--md" name="assignedStaffId" defaultValue={complaint.assignedStaffId ?? ""} disabled={pendingAction !== null}>
            <option value="">Unassigned</option>{staff.filter((member) => member.organizationId === complaint.student?.organizationId).map((member) => <option key={member.id} value={member.id}>{member.user.firstName} {member.user.lastName} Â· {member.employeeNumber}</option>)}
          </select></label>
          <Button type="submit" variant="secondary" size="sm" loading={pendingAction === complaint.id} loadingLabel="Updating" disabled={pendingAction !== null}>Save changes</Button>
        </form> : null}
      </li>)}
    </ul>}
  </>;
}
