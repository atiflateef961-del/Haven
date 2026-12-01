import Link from "next/link";
import { SurfaceCard } from "@/components/ui/surface-card";
import { PageHeading } from "@/components/ui/page-heading";
import { getHostelDirectory } from "@/lib/hostels";
import { getRoomAvailability } from "@/lib/room-availability";
import { DEMO_MODE, demoAvailableRooms, demoBeds, demoHostels } from "@/lib/demo-data";
import { getStudents } from "@/lib/students";
import { RoomAllocationActions } from "@/components/room-availability/room-allocation-actions";

function floorName(number: number) {
  return number === 0 ? "Ground floor" : number < 0 ? `Basement ${Math.abs(number)}` : `Floor ${number}`;
}

export default async function RoomAvailabilityPage({ searchParams }: {
  searchParams: Promise<{ hostelId?: string; building?: string; floor?: string; freeOnly?: string }>;
}) {
  const query = await searchParams;
  const apiDirectory = await getHostelDirectory();
  const usingDemoHostels = DEMO_MODE && apiDirectory.status === "ok" && apiDirectory.hostels.length === 0;
  const directory = usingDemoHostels
    ? { ...apiDirectory, hostels: demoHostels }
    : apiDirectory;
  const requested = directory.status === "ok" ? directory.hostels.find((hostel) => hostel.id === query.hostelId) : undefined;
  const hostel = directory.status === "ok"
    ? query.hostelId === undefined ? directory.hostels[0] : requested
    : undefined;
  const invalidHostelSelection = directory.status === "ok" && query.hostelId !== undefined && !requested;
  const demoHostelIndex = usingDemoHostels && hostel ? demoHostels.findIndex((item) => item.id === hostel.id) : -1;
  const demoRoomView = DEMO_MODE && demoHostelIndex >= 0;
  const apiRooms = hostel && !demoRoomView ? await getRoomAvailability(hostel.id) : null;
  const result = demoRoomView
    ? { status: "ok" as const, rooms: demoAvailableRooms.slice(demoHostelIndex * 15, (demoHostelIndex + 1) * 15) }
    : apiRooms;
  const studentResult = hostel && !demoRoomView ? await getStudents(1) : null;
  const students = studentResult?.status === "ok" ? studentResult.students : [];
  const demoBedCells = demoRoomView ? demoBeds.slice(demoHostelIndex * 60, (demoHostelIndex + 1) * 60) : [];
  const rooms = result?.status === "ok" ? result.rooms.filter((room) =>
    (!query.building || room.floor.building.id === query.building) &&
    (query.floor === undefined || query.floor === "" || room.floor.number === Number(query.floor)) &&
    (query.freeOnly !== "true" || room.status === "Free"),
  ) : [];
  const buildings = result?.status === "ok" ? [...new Map(result.rooms.map((room) => [room.floor.building.id, room.floor.building])).values()] : [];
  const floors = result?.status === "ok" ? [...new Set(result.rooms.filter((room) => !query.building || room.floor.building.id === query.building).map((room) => room.floor.number))].sort((a, b) => a - b) : [];
  const roomTotals = rooms.reduce((totals, room) => ({
    beds: totals.beds + room.capacity,
    available: totals.available + room.freeBeds,
    occupied: totals.occupied + room.occupiedBeds,
  }), { beds: 0, available: 0, occupied: 0 });

  return (
    <main className="page-content hostel-directory-page" data-demo-data={demoRoomView ? "true" : undefined}>
      <PageHeading
        eyebrow="ROOMS AND BEDS"
        title="Room availability"
        subtitle={hostel && result?.status === "ok"
          ? `${hostel.name}: ${result.rooms.reduce((n, room) => n + room.capacity, 0)} active beds, ${result.rooms.reduce((n, room) => n + room.occupiedBeds, 0)} occupied, ${result.rooms.reduce((n, room) => n + room.freeBeds, 0)} available.`
          : undefined}
      />
      {directory.status !== "ok" ? <SurfaceCard className="dashboard-message" padding="md" role="alert">Room availability is temporarily unavailable. Refresh to try again.</SurfaceCard> : null}
      {directory.status === "ok" && directory.hostels.length === 0 ? <SurfaceCard className="dashboard-message" padding="md" role="status">Set up your hostel to see room and bed availability. <Link href="/hostels">Set up your hostel</Link></SurfaceCard> : null}
      {invalidHostelSelection ? (
        <SurfaceCard className="dashboard-message" padding="md" role="alert">
          That hostel is not available in your assigned workspace. Choose an accessible hostel below or <Link href="/room-availability">reset the selection</Link>.
        </SurfaceCard>
      ) : null}
      {directory.status === "ok" && directory.hostels.length > 1 ? (
        <form className="building-create-form" action="/room-availability">
          <label className="ui-field">
            <span className="ui-field__label">Hostel</span>
            <select className="ui-field__control ui-field__control--md" name="hostelId" defaultValue={hostel?.id ?? ""} required>
              <option value="" disabled>Select a hostel</option>
              {directory.hostels.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
            </select>
          </label>
          <button className="ui-button" type="submit">View hostel</button>
        </form>
      ) : null}
      {hostel && result?.status === "not-found" ? <SurfaceCard className="dashboard-message" padding="md" role="status">This hostel is not available in your assigned workspace.</SurfaceCard> : null}
      {hostel && result?.status === "unavailable" ? <SurfaceCard className="dashboard-message" padding="md" role="alert">Room availability could not be loaded. Refresh to try again.</SurfaceCard> : null}
      {hostel && result?.status === "ok" ? (
        <>
          <dl className="room-availability-summary" aria-label="Room and bed totals">
            <div><dt>Rooms</dt><dd>{rooms.length}</dd></div>
            <div><dt>Beds</dt><dd>{roomTotals.beds}</dd></div>
            <div data-status="available"><dt>Available</dt><dd>{roomTotals.available}</dd></div>
            <div data-status="occupied"><dt>Occupied</dt><dd>{roomTotals.occupied}</dd></div>
          </dl>
          <form className="building-create-form room-availability-filters" action="/room-availability">
            <input type="hidden" name="hostelId" value={hostel.id} />
            <label className="ui-field"><span className="ui-field__label">Building</span><select className="ui-field__control ui-field__control--md" name="building" defaultValue={query.building ?? ""}><option value="">All buildings</option>{buildings.map((building) => <option value={building.id} key={building.id}>{building.name}</option>)}</select></label>
            <label className="ui-field"><span className="ui-field__label">Floor</span><select className="ui-field__control ui-field__control--md" name="floor" defaultValue={query.floor ?? ""}><option value="">All floors</option>{floors.map((floor) => <option value={floor} key={floor}>{floorName(floor)}</option>)}</select></label>
            <label className="room-availability-filters__checkbox"><input type="checkbox" name="freeOnly" value="true" defaultChecked={query.freeOnly === "true"} /> Unoccupied rooms only</label>
            <button className="ui-button ui-button--primary" type="submit">Apply filters</button>
          </form>
          {rooms.length === 0 ? <SurfaceCard className="dashboard-message" padding="md" role="status">No rooms match these filters yet.</SurfaceCard> : (
            <ul className="hostel-directory-grid" aria-label="Room availability">
              {rooms.map((room) => {
                const beds = demoRoomView
                  ? demoBedCells.filter((bed) => bed.roomId === room.id).map((bed) => ({ id: bed.id, label: bed.label, occupied: bed.isOccupied, occupantName: null as string | null }))
                  : (room.beds ?? []).map((bed) => ({ id: bed.id, label: bed.label, occupied: bed.allocationId !== null, occupantName: bed.occupantName }));
                return <li key={room.id}><SurfaceCard className="room-directory-card" padding="md">
                <div className="room-directory-card__heading">
                  <h2><Link href={`/hostels/${encodeURIComponent(hostel.id)}/buildings/${encodeURIComponent(room.floor.building.id)}/floors/${encodeURIComponent(room.floor.id)}/rooms`}>Room {room.number}</Link></h2>
                  <span className="room-availability-status" data-status={room.status === "Free" ? "available" : room.status === "Full" ? "occupied" : "neutral"}>{room.status}</span>
                </div>
                <p className="room-directory-card__meta">{room.floor.building.name} · {floorName(room.floor.number)}{room.roomType ? ` · ${room.roomType}` : ""}</p>
                <p className="room-directory-card__description">{room.freeBeds} of {room.capacity} beds available</p>
                <ul className="room-bed-map" aria-label={`Beds in room ${room.number}`}>
                  {beds.map((bed) => <li key={bed.id} data-status={bed.occupied ? "occupied" : "available"} title={bed.occupantName ? `Bed ${bed.label}: ${bed.occupantName}` : `Bed ${bed.label}: ${bed.occupied ? "Occupied" : "Available"}`} aria-label={`Bed ${bed.label}: ${bed.occupied ? "Occupied" : "Available"}`}>{bed.label}</li>)}
                </ul>
                {!demoRoomView ? <RoomAllocationActions beds={room.beds ?? []} students={students} /> : null}
              </SurfaceCard></li>;
              })}
            </ul>
          )}
          <SurfaceCard as="section" className="room-availability-legend" padding="md" aria-label="Bed status legend">
            <h2>Legend</h2>
            <ul><li data-status="available">Available</li><li data-status="occupied">Occupied</li></ul>
          </SurfaceCard>
        </>
      ) : null}
    </main>
  );
}
