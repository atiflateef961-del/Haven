"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TextAreaField, TextField } from "@/components/ui/text-field";
import { apiBaseUrl } from "@/lib/api-url.mjs";

type OrganizationOption = { id: string; name: string };
type RoomDraft = {
  id: number;
  number: string;
  roomType: string;
  monthlyRoomPrice: string;
  monthlyBedPrice: string;
  bedsCount: string;
};
type FloorDraft = { id: number; number: string; rooms: RoomDraft[] };

const initialFloors: FloorDraft[] = [
  {
    id: 1,
    number: "1",
    rooms: [{ id: 1, number: "101", roomType: "", monthlyRoomPrice: "", monthlyBedPrice: "", bedsCount: "1" }],
  },
];

export function HostelCreateForm({
  organizations,
}: {
  organizations: OrganizationOption[];
}) {
  const router = useRouter();
  const nextId = useRef(2);
  const [floors, setFloors] = useState<FloorDraft[]>(initialFloors);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function updateFloor(
    floorId: number,
    update: (floor: FloorDraft) => FloorDraft,
  ) {
    setFloors((current) =>
      current.map((floor) => (floor.id === floorId ? update(floor) : floor)),
    );
  }

  function addFloor() {
    if (floors.length >= 20) return;
    const usedNumbers = new Set(floors.map((floor) => Number(floor.number)));
    const floorNumber = Array.from(
      { length: 20 },
      (_, index) => index + 1,
    ).find((number) => !usedNumbers.has(number));
    if (!floorNumber) return;
    const id = nextId.current++;
    setFloors((current) => [
      ...current,
      {
        id,
        number: String(floorNumber),
        rooms: [
          {
            id: nextId.current++,
            number: String(floorNumber * 100 + 1),
            roomType: "",
            monthlyRoomPrice: "",
            monthlyBedPrice: "",
            bedsCount: "1",
          },
        ],
      },
    ]);
  }

  function addRoom(floor: FloorDraft) {
    if (floor.rooms.length >= 50) return;
    const usedNumbers = new Set(
      floor.rooms.map((room) => room.number.trim().toLowerCase()),
    );
    let roomNumber = Number(floor.number) * 100 + 1;
    while (usedNumbers.has(String(roomNumber).toLowerCase())) roomNumber += 1;
    updateFloor(floor.id, (current) => ({
      ...current,
      rooms: [
        ...current.rooms,
        {
          id: nextId.current++,
          number: String(roomNumber),
          roomType: "",
          monthlyRoomPrice: "",
          monthlyBedPrice: "",
          bedsCount: "1",
        },
      ],
    }));
  }

  async function createHostel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const floorNumbers = floors.map((floor) => Number(floor.number));
    if (new Set(floorNumbers).size !== floorNumbers.length) {
      setError("Each floor must have a unique floor number.");
      return;
    }
    for (const floor of floors) {
      const roomNumbers = floor.rooms.map((room) =>
        room.number.trim().toLowerCase(),
      );
      if (new Set(roomNumbers).size !== roomNumbers.length) {
        setError(`Room numbers must be unique on Floor ${floor.number}.`);
        return;
      }
    }

    const form = event.currentTarget;
    const values = new FormData(form);
    const address = String(values.get("address") ?? "").trim();
    const payload = {
      organizationId: String(values.get("organizationId") ?? "") || undefined,
      name: String(values.get("name") ?? "").trim(),
      code: String(values.get("code") ?? "").trim(),
      ...(address ? { address } : {}),
      floors: floors.map((floor) => ({
        number: Number(floor.number),
        rooms: floor.rooms.map((room) => ({
          number: room.number.trim(),
          ...(room.roomType.trim() ? { roomType: room.roomType.trim() } : {}),
          ...(room.monthlyRoomPrice.trim() ? { monthlyRoomPrice: Number(room.monthlyRoomPrice) } : {}),
          ...(Number(room.bedsCount) > 1 && room.monthlyBedPrice.trim() ? { monthlyBedPrice: Number(room.monthlyBedPrice) } : {}),
          bedsCount: Number(room.bedsCount),
        })),
      })),
    };

    setPending(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/hostels`, {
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
      if (response.status === 403) {
        setError(
          "Your account can no longer create a hostel in that organization.",
        );
        return;
      }
      if (response.status === 409) {
        setError(
          "A hostel, floor, or room already uses one of these numbers in this location.",
        );
        return;
      }
      if (response.status === 400) {
        setError(
          "Check the hostel details, floor numbers, room numbers, and bed capacities.",
        );
        return;
      }
      if (!response.ok) {
        setError("The hostel could not be created. Please try again.");
        return;
      }

      const roomsCount = floors.reduce(
        (count, floor) => count + floor.rooms.length,
        0,
      );
      const bedsCount = floors.reduce(
        (count, floor) =>
          count +
          floor.rooms.reduce(
            (roomCount, room) => roomCount + Number(room.bedsCount),
            0,
          ),
        0,
      );
      form.reset();
      setFloors(initialFloors);
      nextId.current += 1;
      setSuccess(
        `Hostel added with ${floors.length} floors, ${roomsCount} rooms, and ${bedsCount} beds.`,
      );
      router.refresh();
    } catch {
      setError("The hostel service is unavailable. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="hostel-create-form" onSubmit={createHostel}>
      <input
        type="hidden"
        name="organizationId"
        value={organizations[0]?.id ?? ""}
      />
      <div className="form-grid hostel-create-form__fields">
        <TextField
          label="Hostel name"
          name="name"
          autoComplete="organization"
          maxLength={160}
          required
        />
        <TextField
          label="Hostel code"
          name="code"
          maxLength={40}
          pattern="[A-Za-z0-9][A-Za-z0-9_-]*"
          hint="Letters, numbers, hyphens, and underscores."
          required
        />
        <TextAreaField
          label="Address"
          name="address"
          maxLength={500}
          fieldClassName="full"
        />
      </div>

      <section
        className="hostel-create-form__configuration"
        aria-labelledby="hostel-capacity-heading"
      >
        <div className="hostel-create-form__configuration-heading">
          <div>
            <h3 id="hostel-capacity-heading">Floors and rooms</h3>
            <p>
              Add the real floor, room, and bed records that make up this
              hostel.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={pending || floors.length >= 20}
            onClick={addFloor}
          >
            Add floor
          </Button>
        </div>

        <div className="hostel-create-form__floors">
          {floors.map((floor, floorIndex) => (
            <fieldset className="hostel-create-form__floor" key={floor.id}>
              <legend>Floor {floorIndex + 1}</legend>
              <div className="hostel-create-form__floor-heading">
                <TextField
                  label="Floor number"
                  type="number"
                  min={1}
                  max={20}
                  required
                  value={floor.number}
                  onChange={(event) => {
                    const number = event.currentTarget.value;
                    updateFloor(floor.id, (current) => ({
                      ...current,
                      number,
                    }));
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={pending || floors.length <= 1}
                  onClick={() =>
                    setFloors((current) =>
                      current.filter((item) => item.id !== floor.id),
                    )
                  }
                >
                  Remove floor
                </Button>
              </div>

              <div className="hostel-create-form__rooms">
                {floor.rooms.map((room, roomIndex) => (
                  <fieldset className="hostel-create-form__room" key={room.id}>
                    <legend>Room {roomIndex + 1}</legend>
                    <TextField
                      label="Room number"
                      value={room.number}
                      maxLength={40}
                      required
                      onChange={(event) => {
                        const number = event.currentTarget.value;
                        updateFloor(floor.id, (current) => ({
                          ...current,
                          rooms: current.rooms.map((item) =>
                            item.id === room.id ? { ...item, number } : item,
                          ),
                        }));
                      }}
                    />
                    <TextField
                      label="Room type"
                      value={room.roomType}
                      maxLength={60}
                      placeholder="Optional"
                      onChange={(event) => {
                        const roomType = event.currentTarget.value;
                        updateFloor(floor.id, (current) => ({
                          ...current,
                          rooms: current.rooms.map((item) =>
                            item.id === room.id ? { ...item, roomType } : item,
                          ),
                        }));
                      }}
                    />
                    <TextField
                      label="Room capacity (beds)"
                      type="number"
                      min={1}
                      max={8}
                      required
                      value={room.bedsCount}
                      onChange={(event) => {
                        const bedsCount = event.currentTarget.value;
                        updateFloor(floor.id, (current) => ({
                          ...current,
                          rooms: current.rooms.map((item) =>
                            item.id === room.id ? { ...item, bedsCount } : item,
                          ),
                        }));
                      }}
                    />
                    <TextField
                      label="Monthly room rent (optional)"
                      type="number"
                      min={0}
                      step="0.01"
                      value={room.monthlyRoomPrice}
                      onChange={(event) => {
                        const monthlyRoomPrice = event.currentTarget.value;
                        updateFloor(floor.id, (current) => ({
                          ...current,
                          rooms: current.rooms.map((item) => item.id === room.id ? { ...item, monthlyRoomPrice } : item),
                        }));
                      }}
                    />
                    {Number(room.bedsCount) > 1 ? <TextField
                      label="Monthly price per bed (optional)"
                      type="number"
                      min={0}
                      step="0.01"
                      value={room.monthlyBedPrice}
                      onChange={(event) => {
                        const monthlyBedPrice = event.currentTarget.value;
                        updateFloor(floor.id, (current) => ({
                          ...current,
                          rooms: current.rooms.map((item) => item.id === room.id ? { ...item, monthlyBedPrice } : item),
                        }));
                      }}
                    /> : null}
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={pending || floor.rooms.length <= 1}
                      onClick={() =>
                        updateFloor(floor.id, (current) => ({
                          ...current,
                          rooms: current.rooms.filter(
                            (item) => item.id !== room.id,
                          ),
                        }))
                      }
                    >
                      Remove room
                    </Button>
                  </fieldset>
                ))}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={pending || floor.rooms.length >= 50}
                onClick={() => addRoom(floor)}
              >
                Add room to floor
              </Button>
            </fieldset>
          ))}
        </div>

        <p aria-live="polite">
          {floors.length} floors ·{" "}
          {floors.reduce((count, floor) => count + floor.rooms.length, 0)} rooms
          ·{" "}
          {floors.reduce(
            (count, floor) =>
              count +
              floor.rooms.reduce(
                (roomCount, room) => roomCount + (Number(room.bedsCount) || 0),
                0,
              ),
            0,
          )}{" "}
          beds
        </p>
      </section>

      {error ? (
        <p
          className="hostel-create-form__message hostel-create-form__message--error"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="hostel-create-form__message" role="status">
          {success}
        </p>
      ) : null}
      <Button type="submit" loading={pending} loadingLabel="Creating hostel">
        Add hostel
      </Button>
    </form>
  );
}
