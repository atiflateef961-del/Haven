import { getApiBaseUrl } from "./api-base-url";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type BookingReview = {
  id: string;
  requestedFrom: string;
  requestedUntil: string | null;
  status: "REQUESTED" | "APPROVED" | "REJECTED" | "CANCELLED" | "FULFILLED";
  notes: string | null;
  createdAt: string;
  student: {
    id: string;
    studentNumber: string;
    firstName: string;
    lastName: string;
    organization: { id: string; name: string };
  };
  allocations: {
    id: string;
    startsAt: string;
    endsAt: string | null;
    endedAt: string | null;
    status: "ACTIVE" | "COMPLETED" | "CANCELLED";
    bed: { room: { number: string; floor: { number: number; building: { hostel: { id: string; name: string } } } } };
  }[];
};

export type BookingReviewResult =
  | { status: "ok"; bookings: BookingReview[]; page: number; hasMore: boolean; stats: { total: number; active: number; upcoming: number; completed: number }; hostels: { id: string; name: string }[] }
  | { status: "forbidden" | "unavailable" };

const apiUrl = getApiBaseUrl();

function isDate(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isBookingReview(value: unknown): value is BookingReview {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const student = record.student as Record<string, unknown> | null;
  const organization = student?.organization as Record<string, unknown> | null;
  const allocations = record.allocations;
  const validAllocations = Array.isArray(allocations) && allocations.every((value) => {
    if (typeof value !== "object" || value === null) return false;
    const allocation = value as Record<string, unknown>;
    const bed = allocation.bed as Record<string, unknown> | null;
    const room = bed?.room as Record<string, unknown> | null;
    const floor = room?.floor as Record<string, unknown> | null;
    const building = floor?.building as Record<string, unknown> | null;
    const hostel = building?.hostel as Record<string, unknown> | null;
    return typeof allocation.id === "string" && isDate(allocation.startsAt) &&
      (allocation.endsAt === null || isDate(allocation.endsAt)) &&
      (allocation.endedAt === null || isDate(allocation.endedAt)) &&
      ["ACTIVE", "COMPLETED", "CANCELLED"].includes(String(allocation.status)) &&
      typeof room?.number === "string" && typeof floor?.number === "number" &&
      typeof hostel?.id === "string" && typeof hostel.name === "string";
  });
  return typeof record.id === "string" && isDate(record.requestedFrom) &&
    (record.requestedUntil === null || isDate(record.requestedUntil)) &&
    ["REQUESTED", "APPROVED", "REJECTED", "CANCELLED", "FULFILLED"].includes(String(record.status)) &&
    (record.notes === null || typeof record.notes === "string") && isDate(record.createdAt) &&
    typeof student?.id === "string" && typeof student.studentNumber === "string" &&
    typeof student.firstName === "string" && typeof student.lastName === "string" &&
    typeof organization?.id === "string" && typeof organization.name === "string" && validAllocations;
}

export async function getBookingRequests(page: number, filters: { status?: string; hostelId?: string; search?: string; dateFrom?: string; dateTo?: string } = {}): Promise<BookingReviewResult> {
  const session = (await cookies()).get("hms_session")?.value;
  if (!session) redirect("/login");

  let response: Response;
  try {
    const query = new URLSearchParams({ page: String(page), pageSize: "25", status: filters.status ?? "all" });
    if (filters.hostelId) query.set("hostelId", filters.hostelId);
    if (filters.search) query.set("search", filters.search);
    if (filters.dateFrom) query.set("dateFrom", filters.dateFrom);
    if (filters.dateTo) query.set("dateTo", filters.dateTo);
    response = await fetch(`${apiUrl}/api/v1/bookings?${query}`, {
      headers: { Cookie: `hms_session=${encodeURIComponent(session)}` },
      cache: "no-store",
    });
  } catch {
    return { status: "unavailable" };
  }
  if (response.status === 401) redirect("/login");
  if (response.status === 403) return { status: "forbidden" };
  if (!response.ok) return { status: "unavailable" };

  try {
    const payload: unknown = await response.json();
    if (typeof payload !== "object" || payload === null) return { status: "unavailable" };
    const record = payload as Record<string, unknown>;
    const stats = record.stats as Record<string, unknown> | null;
    const validHostels = Array.isArray(record.hostels) && record.hostels.every((item) => typeof item === "object" && item !== null && typeof (item as Record<string, unknown>).id === "string" && typeof (item as Record<string, unknown>).name === "string");
    if (!Array.isArray(record.bookings) || !record.bookings.every(isBookingReview) || record.bookings.length > 25 ||
      record.page !== page || record.pageSize !== 25 || typeof record.hasMore !== "boolean" || !stats ||
      ![stats.total, stats.active, stats.upcoming, stats.completed].every((value) => typeof value === "number" && Number.isInteger(value) && value >= 0) || !validHostels) return { status: "unavailable" };
    return { status: "ok", bookings: record.bookings, page, hasMore: record.hasMore,
      stats: { total: stats.total as number, active: stats.active as number, upcoming: stats.upcoming as number, completed: stats.completed as number },
      hostels: record.hostels as { id: string; name: string }[] };
  } catch {
    return { status: "unavailable" };
  }
}

