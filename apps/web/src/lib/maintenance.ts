import { getApiBaseUrl } from "./api-base-url";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type MaintenanceRequest = { id: string; hostelId: string; roomId: string | null; title: string; description: string; category: "ELECTRICAL" | "PLUMBING" | "FURNITURE" | "INTERNET" | "CLEANING" | "OTHER"; location: string | null; reportedBy: string | null; priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT"; scheduledAt: string | null; completedAt: string | null; cost: number | null; status: "OPEN" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"; complaintId: string | null; assigneeId: string | null; createdAt: string; complaint: { title: string; student: { userId: string | null; firstName: string; lastName: string; studentNumber: string } | null } | null; assignee: { employeeNumber: string; user: { firstName: string; lastName: string } } | null; hostel: { name: string } };
export type MaintenanceOption = { id: string; organizationId: string; name: string; buildings: { id: string; floors: { id: string; number: number; rooms: { id: string; number: string }[] }[] }[] };
export type MaintenanceStaff = { id: string; employeeNumber: string; user: { firstName: string; lastName: string }; hostelAssignments: { hostelId: string }[] };
export type MaintenanceComplaint = { id: string; title: string; organizationId: string | null; hostelId: string | null };
export type MaintenanceResult = { status: "ok"; requests: MaintenanceRequest[]; hostels: MaintenanceOption[]; staff: MaintenanceStaff[]; complaints: MaintenanceComplaint[] } | { status: "forbidden" | "unavailable" };

function isMaintenanceRequest(value: unknown): value is MaintenanceRequest {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const hostel = record.hostel as Record<string, unknown> | null;
  const complaint = record.complaint as Record<string, unknown> | null;
  const assignee = record.assignee as Record<string, unknown> | null;
  const complaintStudent = complaint?.student as Record<string, unknown> | null;
  const assigneeUser = assignee?.user as Record<string, unknown> | null;
  return typeof record.id === "string" && typeof record.hostelId === "string" &&
    typeof record.title === "string" && typeof record.description === "string" &&
    ["OPEN", "ASSIGNED", "IN_PROGRESS", "COMPLETED", "CANCELLED"].includes(String(record.status)) &&
    (record.complaintId === null || typeof record.complaintId === "string") &&
    (record.assigneeId === null || typeof record.assigneeId === "string") &&
    (record.roomId === null || typeof record.roomId === "string") &&
    ["ELECTRICAL", "PLUMBING", "FURNITURE", "INTERNET", "CLEANING", "OTHER"].includes(String(record.category)) &&
    (record.location === null || typeof record.location === "string") && (record.reportedBy === null || typeof record.reportedBy === "string") &&
    ["LOW", "MEDIUM", "HIGH", "URGENT"].includes(String(record.priority)) &&
    (record.scheduledAt === null || (typeof record.scheduledAt === "string" && Number.isFinite(Date.parse(record.scheduledAt)))) &&
    (record.completedAt === null || (typeof record.completedAt === "string" && Number.isFinite(Date.parse(record.completedAt)))) &&
    (record.cost === null || (typeof record.cost === "number" && Number.isFinite(record.cost))) &&
    typeof record.createdAt === "string" && Number.isFinite(Date.parse(record.createdAt)) &&
    typeof hostel?.name === "string" &&
    (complaint === null || (typeof complaint.title === "string" && (complaintStudent === null || (typeof complaintStudent.firstName === "string" &&
      typeof complaintStudent.lastName === "string" && typeof complaintStudent.studentNumber === "string" &&
      (complaintStudent.userId === null || typeof complaintStudent.userId === "string"))))) &&
    (assignee === null || (typeof assignee.employeeNumber === "string" &&
      typeof assigneeUser?.firstName === "string" && typeof assigneeUser.lastName === "string"));
}

function isMaintenanceOption(value: unknown): value is MaintenanceOption {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const buildings = record.buildings;
  return typeof record.id === "string" && typeof record.organizationId === "string" && typeof record.name === "string" &&
    Array.isArray(buildings) && buildings.every((building: unknown) => typeof building === "object" && building !== null &&
      typeof (building as Record<string, unknown>).id === "string" && Array.isArray((building as Record<string, unknown>).floors) &&
      ((building as Record<string, unknown>).floors as unknown[]).every((floor) => typeof floor === "object" && floor !== null &&
        typeof (floor as Record<string, unknown>).id === "string" && typeof (floor as Record<string, unknown>).number === "number" &&
        Array.isArray((floor as Record<string, unknown>).rooms) && ((floor as Record<string, unknown>).rooms as unknown[]).every((room) => typeof room === "object" && room !== null && typeof (room as Record<string, unknown>).id === "string" && typeof (room as Record<string, unknown>).number === "string")));
}

function isMaintenanceStaff(value: unknown): value is MaintenanceStaff {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const user = record.user as Record<string, unknown> | null;
  return typeof record.id === "string" && typeof record.employeeNumber === "string" &&
    typeof user?.firstName === "string" && typeof user.lastName === "string" &&
    Array.isArray(record.hostelAssignments) && record.hostelAssignments.every((assignment: unknown) =>
      typeof assignment === "object" && assignment !== null &&
      typeof (assignment as Record<string, unknown>).hostelId === "string");
}

function isMaintenanceComplaint(value: unknown): value is MaintenanceComplaint {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const student = record.student as Record<string, unknown> | null;
  return typeof record.id === "string" && typeof record.title === "string" &&
    (student === null || typeof student?.organizationId === "string") && (record.hostelId === null || typeof record.hostelId === "string");
}

export async function getMaintenance(): Promise<MaintenanceResult> {
  const session = (await cookies()).get("hms_session")?.value;
  if (!session) redirect("/login");
  const apiUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${apiUrl}/api/v1/maintenance`, { headers: { Cookie: `hms_session=${encodeURIComponent(session)}` }, cache: "no-store" });
    if (response.status === 401) redirect("/login");
    if (response.status === 403) return { status: "forbidden" };
    if (!response.ok) return { status: "unavailable" };
    const value: unknown = await response.json();
    if (typeof value !== "object" || value === null) return { status: "unavailable" };
    const record = value as Record<string, unknown>;
    if (
      !Array.isArray(record.requests) || !record.requests.every(isMaintenanceRequest) ||
      !Array.isArray(record.hostels) || !record.hostels.every(isMaintenanceOption) ||
      !Array.isArray(record.staff) || !record.staff.every(isMaintenanceStaff) ||
      !Array.isArray(record.complaints) || !record.complaints.every(isMaintenanceComplaint)
    ) return { status: "unavailable" };
    return {
      status: "ok",
      requests: record.requests,
      hostels: record.hostels,
      staff: record.staff,
      complaints: record.complaints.map((item) => {
        const record = item as Record<string, unknown>;
        const student = record.student as Record<string, unknown> | null;
        return { id: record.id as string, title: record.title as string, organizationId: typeof student?.organizationId === "string" ? student.organizationId : null, hostelId: typeof record.hostelId === "string" ? record.hostelId : null };
      }),
    };
  } catch { return { status: "unavailable" }; }
}

