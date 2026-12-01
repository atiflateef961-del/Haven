"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SurfaceCard } from "@/components/ui/surface-card";
import { apiBaseUrl } from "@/lib/api-url.mjs";
import type { BookingReview } from "@/lib/bookings";

type AvailableBed = {
  id: string;
  label: string;
  room: {
    number: string;
    floor: {
      number: number;
      building: { name: string; hostel: { name: string; code: string } };
    };
  };
};

function isAvailableBed(value: unknown): value is AvailableBed {
  if (typeof value !== "object" || value === null) return false;
  const bed = value as Record<string, unknown>;
  const room = bed.room as Record<string, unknown> | null;
  const floor = room?.floor as Record<string, unknown> | null;
  const building = floor?.building as Record<string, unknown> | null;
  const hostel = building?.hostel as Record<string, unknown> | null;
  return typeof bed.id === "string" && typeof bed.label === "string" &&
    typeof room?.number === "string" && typeof floor?.number === "number" &&
    typeof building?.name === "string" && typeof hostel?.name === "string" && typeof hostel?.code === "string";
}

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString("en", { dateStyle: "medium", timeZone: "UTC" }) : "No planned end";
}

export function BookingReviewCard({ booking }: { booking: BookingReview }) {
  const router = useRouter();
  const rejectDialog = useRef<HTMLDialogElement>(null);
  const managementDialog = useRef<HTMLDialogElement>(null);
  const [availableBeds, setAvailableBeds] = useState<AvailableBed[]>([]);
  const [loadedBeds, setLoadedBeds] = useState(false);
  const [hasMoreBeds, setHasMoreBeds] = useState(false);
  const [nextBedPage, setNextBedPage] = useState(1);
  const [loadingBeds, setLoadingBeds] = useState(false);
  const [pending, setPending] = useState(false);
  const [selectedBedId, setSelectedBedId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [managementAction, setManagementAction] = useState<"cancel" | "delete" | null>(null);
  const allocation = booking.allocations[0];
  const bookingStatusLabel = booking.status === "APPROVED" ? "Active" : booking.status === "FULFILLED" ? "Completed" : booking.status === "CANCELLED" || booking.status === "REJECTED" ? "Cancelled" : "Requested";

  async function loadBeds(page = 1) {
    setLoadingBeds(true);
    setError(null);
    try {
      const apiOrigin = apiBaseUrl;
      const response = await fetch(`${apiOrigin}/api/v1/bookings/${encodeURIComponent(booking.id)}/available-beds?page=${page}&pageSize=100`, {
        credentials: "include",
        cache: "no-store",
      });
      if (response.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }
      if (response.status === 403 || response.status === 404) {
        setError("Available beds are no longer accessible for this request.");
        return;
      }
      if (!response.ok) {
        setError("Available beds could not be loaded. Please try again.");
        return;
      }
      const payload: unknown = await response.json();
      if (typeof payload !== "object" || payload === null || !Array.isArray((payload as { beds?: unknown }).beds) ||
        !(payload as { beds: unknown[] }).beds.every(isAvailableBed) || typeof (payload as { hasMore?: unknown }).hasMore !== "boolean") {
        setError("The available bed response could not be read safely.");
        return;
      }
      const result = payload as { beds: AvailableBed[]; hasMore: boolean };
      setAvailableBeds((current) => page === 1 ? result.beds : [...current, ...result.beds]);
      setLoadedBeds(true);
      setHasMoreBeds(result.hasMore);
      setNextBedPage(page + 1);
    } catch {
      setError("The booking service is unavailable. Please try again.");
    } finally {
      setLoadingBeds(false);
    }
  }

  async function approve() {
    if (pending || !selectedBedId) return;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const apiOrigin = apiBaseUrl;
      const response = await fetch(`${apiOrigin}/api/v1/bookings/${encodeURIComponent(booking.id)}/approve`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bedId: selectedBedId }),
      });
      if (response.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }
      if (response.status === 403 || response.status === 404) {
        setError("This booking request or bed is no longer available to approve.");
        return;
      }
      if (response.status === 409) {
        setError("The bed or student now has an overlapping allocation. Refresh available beds and try again.");
        setLoadedBeds(false);
        setAvailableBeds([]);
        setSelectedBedId("");
        router.refresh();
        return;
      }
      if (!response.ok) {
        setError("The booking request could not be approved. Please try again.");
        return;
      }
      setMessage("The booking request was approved.");
      router.refresh();
    } catch {
      setError("The booking service is unavailable. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function reject() {
    if (pending) return;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const apiOrigin = apiBaseUrl;
      const response = await fetch(`${apiOrigin}/api/v1/bookings/${encodeURIComponent(booking.id)}/reject`, {
        method: "PATCH",
        credentials: "include",
      });
      if (response.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }
      if (response.status === 403 || response.status === 404) {
        setError("This booking request is no longer available to reject.");
        rejectDialog.current?.close();
        return;
      }
      if (response.status === 409) {
        setError("This booking request has already been reviewed.");
        rejectDialog.current?.close();
        router.refresh();
        return;
      }
      if (!response.ok) {
        setError("The booking request could not be rejected. Please try again.");
        rejectDialog.current?.close();
        return;
      }
      rejectDialog.current?.close();
      setMessage("The booking request was rejected.");
      router.refresh();
    } catch {
      setError("The booking service is unavailable. Please try again.");
      rejectDialog.current?.close();
    } finally {
      setPending(false);
    }
  }

  async function manageBooking(action: "end" | "cancel" | "delete") {
    if (pending) return;
    setPending(true); setError(null); setMessage(null);
    const path = action === "end"
      ? `/api/v1/bookings/allocations/${encodeURIComponent(allocation?.id ?? "")}/check-out`
      : action === "cancel"
        ? `/api/v1/bookings/${encodeURIComponent(booking.id)}/cancel`
        : `/api/v1/bookings/${encodeURIComponent(booking.id)}`;
    try {
      const response = await fetch(`${apiBaseUrl}${path}`, {
        method: action === "delete" ? "DELETE" : "PATCH", credentials: "include",
        ...(action === "end" ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) } : {}),
      });
      if (response.status === 401) { router.replace("/login"); router.refresh(); return; }
      if (response.status === 404) { setError("This booking is no longer available."); router.refresh(); return; }
      if (response.status === 409) { setError("This booking has already changed. The list has been refreshed."); router.refresh(); return; }
      if (!response.ok) { setError("The booking could not be updated. Try again."); return; }
      managementDialog.current?.close();
      setMessage(action === "end" ? "Stay ended. The room is available again." : action === "cancel" ? "Stay cancelled." : "Booking deleted.");
      router.refresh();
    } catch { setError("The booking service is unavailable. Try again."); }
    finally { setPending(false); }
  }

  return (
    <SurfaceCard as="article" padding="md">
      <details className="booking-review-details">
      <summary className="booking-review-list__heading">
        <div>
          <p>{booking.student.organization.name}</p>
          <h2>{booking.student.firstName} {booking.student.lastName}</h2>
        </div>
        <span className={`booking-review-status pill ${booking.status === "APPROVED" || booking.status === "FULFILLED" ? "pill--up" : booking.status === "REJECTED" || booking.status === "CANCELLED" ? "pill--down" : "pill--warn"} booking-review-status--${booking.status.toLowerCase()}`}>
          {bookingStatusLabel}
        </span>
      </summary>
      <div className="booking-review-details__body">
      <p className="booking-review-student-number">Student number: {booking.student.studentNumber}</p>
      <dl>
        <div><dt>Requested stay</dt><dd>{formatDate(booking.requestedFrom)} â€“ {formatDate(booking.requestedUntil)}</dd></div>
        <div><dt>Submitted</dt><dd>{formatDate(booking.createdAt)}</dd></div>
        {booking.notes ? <div><dt>Notes</dt><dd>{booking.notes}</dd></div> : null}
      </dl>
      {allocation ? <dl>
        <div><dt>Room</dt><dd><Link href={`/room-availability?roomId=${encodeURIComponent(allocation.bed.room.number)}`}>{allocation.bed.room.floor.building.hostel.name} · Floor {allocation.bed.room.floor.number} · Room {allocation.bed.room.number}</Link></dd></div>
        <div><dt>Stay</dt><dd>{allocation.status.toLowerCase()} · Started {formatDate(allocation.startsAt)}{allocation.endedAt ? ` · Ended ${formatDate(allocation.endedAt)}` : ""}</dd></div>
      </dl> : null}
      <p><Link href={`/students?search=${encodeURIComponent(booking.student.studentNumber)}`}>View student record</Link></p>
      <div className="student-directory-card__actions">
        {booking.status === "APPROVED" && allocation?.status === "ACTIVE" ? <>
          <Button size="sm" onClick={() => manageBooking("end")} loading={pending} loadingLabel="Ending stay">End stay</Button>
          <Button size="sm" variant="destructive" onClick={() => { setManagementAction("cancel"); managementDialog.current?.showModal(); }} disabled={pending}>Cancel stay</Button>
        </> : null}
        {booking.status === "FULFILLED" || booking.status === "CANCELLED" ? <Button size="sm" variant="destructive" onClick={() => { setManagementAction("delete"); managementDialog.current?.showModal(); }} disabled={pending}>Delete booking</Button> : null}
      </div>
      {booking.status === "REQUESTED" ? (
        <div className="booking-review-actions">
          {!loadedBeds ? (
            <Button variant="secondary" size="sm" onClick={() => loadBeds()} loading={loadingBeds} loadingLabel="Loading available beds">
              Find an available bed
            </Button>
          ) : (
            <>
              {availableBeds.length === 0 ? <p>No available beds match this stay interval.</p> : null}
              {availableBeds.length > 0 ? (
                <label className="ui-field">
                  <span className="ui-field__label">Assign a bed</span>
                  <select className="ui-field__control ui-field__control--md" value={selectedBedId} onChange={(event) => setSelectedBedId(event.currentTarget.value)} disabled={pending}>
                    <option value="">Choose a bed</option>
                    {availableBeds.map((bed) => (
                      <option key={bed.id} value={bed.id}>
                        {bed.room.floor.building.hostel.name} ({bed.room.floor.building.hostel.code}) Â· {bed.room.floor.building.name} Â· Floor {bed.room.floor.number} Â· Room {bed.room.number} Â· Bed {bed.label}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {hasMoreBeds ? <Button size="sm" variant="ghost" onClick={() => loadBeds(nextBedPage)} loading={loadingBeds} loadingLabel="Loading more beds" disabled={pending}>Load more beds</Button> : null}
            </>
          )}
          <div className="student-directory-card__actions">
            {loadedBeds && availableBeds.length > 0 ? (
              <Button size="sm" onClick={approve} disabled={!selectedBedId || pending} loading={pending} loadingLabel="Approving request">Approve</Button>
            ) : null}
            <Button size="sm" variant="destructive" onClick={() => rejectDialog.current?.showModal()} disabled={pending}>Reject</Button>
          </div>
        </div>
      ) : null}
      {error ? <p className="student-self-profile__error" role="alert">{error}</p> : null}
      {message ? <p className="student-self-profile__note" role="status">{message}</p> : null}
      <dialog ref={rejectDialog} className="hostel-archive-dialog" aria-labelledby={`reject-booking-title-${booking.id}`}>
        <h2 id={`reject-booking-title-${booking.id}`}>Reject this booking request?</h2>
        <p>{booking.student.firstName} {booking.student.lastName} will see that the request was rejected.</p>
        <div className="student-directory-card__actions">
          <Button variant="secondary" onClick={() => rejectDialog.current?.close()} disabled={pending}>Cancel</Button>
          <Button variant="destructive" onClick={reject} loading={pending} loadingLabel="Rejecting request">Reject request</Button>
        </div>
      </dialog>
      <dialog ref={managementDialog} className="hostel-archive-dialog" aria-labelledby={`manage-booking-title-${booking.id}`}>
        <h2 id={`manage-booking-title-${booking.id}`}>{managementAction === "delete" ? "Delete this booking?" : "Cancel this active stay?"}</h2>
        <p>{managementAction === "delete" ? "This removes the booking and its stay event history." : "This frees the allocated room and marks the booking cancelled."}</p>
        <div className="student-directory-card__actions">
          <Button variant="secondary" onClick={() => managementDialog.current?.close()} disabled={pending}>Keep booking</Button>
          <Button variant="destructive" onClick={() => managementAction && manageBooking(managementAction)} loading={pending} loadingLabel="Updating booking">Confirm</Button>
        </div>
      </dialog>
      </div>
      </details>
    </SurfaceCard>
  );
}
