"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SurfaceCard } from "@/components/ui/surface-card";
import { TextAreaField, TextField } from "@/components/ui/text-field";
import { apiBaseUrl } from "@/lib/api-url.mjs";
import type { Hostel } from "@/lib/hostels";

export function HostelDirectoryCard({
  hostel,
  canManage,
}: {
  hostel: Hostel;
  canManage: boolean;
}) {
  const router = useRouter();
  const archiveDialog = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !canManage) return;

    const values = new FormData(event.currentTarget);
    const address = String(values.get("address") ?? "").trim();
    const capacity = {
      floorsCount: Number(values.get("floorsCount")),
      roomsPerFloor: Number(values.get("roomsPerFloor")),
      bedsPerRoom: Number(values.get("bedsPerRoom")),
    };
    const capacityChanged =
      capacity.floorsCount !== (hostel.capacityFloorsCount ?? 0) ||
      capacity.roomsPerFloor !== (hostel.capacityRoomsPerFloor ?? 0) ||
      capacity.bedsPerRoom !== (hostel.capacityBedsPerRoom ?? 0);
    const capacityReduced =
      capacity.floorsCount < (hostel.capacityFloorsCount ?? 0) ||
      capacity.roomsPerFloor < (hostel.capacityRoomsPerFloor ?? 0) ||
      capacity.bedsPerRoom < (hostel.capacityBedsPerRoom ?? 0);
    if (capacityChanged && capacityReduced) {
      try {
        const previewResponse = await fetch(
          `${apiBaseUrl}/api/v1/hostels/${encodeURIComponent(hostel.id)}/capacity-preview`,
          {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(capacity),
          },
        );
        if (!previewResponse.ok) {
          setError(
            "Capacity changes could not be checked safely. Refresh and try again.",
          );
          return;
        }
        const preview = (await previewResponse.json()) as {
          roomsToDelete: number;
          bookingRecordsToDelete: number;
          activeOccupants: string[];
        };
        if (preview.activeOccupants.length) {
          setError(
            `Cannot remove occupied capacity: ${preview.activeOccupants.join(", ")}.`,
          );
          return;
        }
        if (
          (preview.roomsToDelete > 0 || preview.bookingRecordsToDelete > 0) &&
          !window.confirm(
            `This will delete ${preview.roomsToDelete} room${preview.roomsToDelete === 1 ? "" : "s"} and ${preview.bookingRecordsToDelete} past booking record${preview.bookingRecordsToDelete === 1 ? "" : "s"}. Continue?`,
          )
        )
          return;
      } catch {
        setError(
          "Capacity changes could not be checked safely. Refresh and try again.",
        );
        return;
      }
    }
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const apiOrigin = apiBaseUrl;
      const response = await fetch(
        `${apiOrigin}/api/v1/hostels/${encodeURIComponent(hostel.id)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: String(values.get("name") ?? "").trim(),
            code: String(values.get("code") ?? "").trim(),
            address: address || null,
            ...(capacityChanged ? capacity : {}),
          }),
        },
      );
      if (response.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }
      if (response.status === 403 || response.status === 404) {
        setError("You no longer have permission to edit this hostel.");
        return;
      }
      if (response.status === 409) {
        try {
          const body = (await response.json()) as { message?: unknown };
          setError(
            typeof body.message === "string"
              ? body.message
              : "That hostel code is already in use in this workspace.",
          );
        } catch {
          setError("That hostel code is already in use in this workspace.");
        }
        return;
      }
      if (response.status === 400) {
        setError("Check the hostel name and code, then try again.");
        return;
      }
      if (!response.ok) {
        setError("The hostel could not be updated. Please try again.");
        return;
      }
      setEditing(false);
      setMessage(`${hostel.name} was updated.`);
      router.refresh();
    } catch {
      setError("The hostel service is unavailable. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function deleteHostel() {
    if (pending || !canManage) return;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const apiOrigin = apiBaseUrl;
      const response = await fetch(
        `${apiOrigin}/api/v1/hostels/${encodeURIComponent(hostel.id)}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );
      if (response.status === 401) {
        router.replace("/login");
        router.refresh();
        return;
      }
      if (response.status === 403 || response.status === 404) {
        setError("You no longer have permission to delete this hostel.");
        archiveDialog.current?.close();
        return;
      }
      if (!response.ok) {
        if (response.status === 409)
          setError(
            "This hostel has active stays. End or cancel them before deleting it.",
          );
        else setError("The hostel could not be deleted. Please try again.");
        archiveDialog.current?.close();
        return;
      }
      archiveDialog.current?.close();
      setMessage(
        `${hostel.name} was deleted with its floors, rooms, and bookings.`,
      );
      router.refresh();
    } catch {
      setError("The hostel service is unavailable. Please try again.");
      archiveDialog.current?.close();
    } finally {
      setPending(false);
    }
  }

  return (
    <SurfaceCard as="article" className="hostel-directory-card" padding="md">
      <div className="hostel-directory-card__heading">
        <div>
          <h2>{hostel.name}</h2>
        </div>
        <span className="hostel-directory-card__code">{hostel.code}</span>
      </div>
      <address>{hostel.address ?? "No address has been added."}</address>
      <p>
        {hostel.floorsCount ?? 0} floors · {hostel.roomsCount ?? 0} rooms (
        {hostel.occupiedRoomsCount ?? 0} occupied,{" "}
        {hostel.availableRoomsCount ?? 0} available)
      </p>
      <p>
        {hostel.bedsCount ?? 0} beds · {hostel.occupiedBedsCount ?? 0} occupied
        · {hostel.availableBedsCount ?? 0} available
      </p>
      <Link
        className="hostel-directory-card__buildings-link"
        href={`/hostels/${encodeURIComponent(hostel.id)}/buildings`}
      >
        {canManage
          ? "View and manage floors and rooms"
          : "View floors and rooms"}
      </Link>

      {error ? (
        <p
          className="hostel-directory-card__message hostel-directory-card__message--error"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="hostel-directory-card__message" role="status">
          {message}
        </p>
      ) : null}

      {canManage ? (
        <div className="hostel-directory-card__actions">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setError(null);
              setEditing((value) => !value);
            }}
            aria-expanded={editing}
            disabled={pending}
          >
            {editing ? "Cancel edit" : "Edit"}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => archiveDialog.current?.showModal()}
            disabled={pending}
          >
            Delete
          </Button>
        </div>
      ) : null}

      {canManage && editing ? (
        <form className="hostel-directory-card__edit" onSubmit={submitEdit}>
          <TextField
            label="Hostel name"
            name="name"
            defaultValue={hostel.name}
            maxLength={160}
            required
          />
          <TextField
            label="Hostel code"
            name="code"
            defaultValue={hostel.code}
            maxLength={40}
            pattern="[A-Za-z0-9][A-Za-z0-9_-]*"
            required
          />
          <TextAreaField
            label="Address"
            name="address"
            defaultValue={hostel.address ?? ""}
            maxLength={500}
          />
          <TextField
            label="Main building floors"
            name="floorsCount"
            type="number"
            min={1}
            max={20}
            defaultValue={hostel.capacityFloorsCount ?? 1}
            required
          />
          <TextField
            label="Rooms per floor"
            name="roomsPerFloor"
            type="number"
            min={1}
            max={50}
            defaultValue={hostel.capacityRoomsPerFloor ?? 1}
            required
          />
          <TextField
            label="Beds per room"
            name="bedsPerRoom"
            type="number"
            min={1}
            max={8}
            defaultValue={hostel.capacityBedsPerRoom ?? 1}
            required
          />
          <Button type="submit" loading={pending} loadingLabel="Saving changes">
            Save changes
          </Button>
        </form>
      ) : null}

      {canManage ? (
        <dialog
          ref={archiveDialog}
          className="hostel-archive-dialog"
          aria-labelledby={`archive-title-${hostel.id}`}
        >
          <h2 id={`archive-title-${hostel.id}`}>Delete {hostel.name}?</h2>
          <p>
            This permanently deletes its floors, rooms, bed records, and linked
            booking history. Any active stay must be ended first.
          </p>
          <div className="hostel-directory-card__actions">
            <Button
              variant="secondary"
              onClick={() => archiveDialog.current?.close()}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={pending}
              loadingLabel="Deleting hostel"
              onClick={deleteHostel}
            >
              Delete hostel
            </Button>
          </div>
        </dialog>
      ) : null}
    </SurfaceCard>
  );
}
