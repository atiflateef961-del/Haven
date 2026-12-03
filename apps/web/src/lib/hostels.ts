import { getApiBaseUrl } from "./api-base-url";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type Hostel = {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  address: string | null;
  createdAt: string;
  organization: { name: string };
  buildingCount?: number;
  floorsCount?: number;
  roomsCount?: number;
  bedsCount?: number;
  occupiedRoomsCount?: number;
  availableRoomsCount?: number;
  occupiedBedsCount?: number;
  availableBedsCount?: number;
  capacityFloorsCount?: number;
  capacityRoomsPerFloor?: number;
  capacityBedsPerRoom?: number;
};

export type HostelDirectoryResult =
  | {
      status: "ok";
      hostels: Hostel[];
      creatableOrganizations: { id: string; name: string }[];
      manageableHostelIds: string[];
    }
  | { status: "forbidden" | "unavailable" };

const apiUrl = getApiBaseUrl();

function isHostel(value: unknown): value is Hostel {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  if (typeof record.organization !== "object" || record.organization === null)
    return false;
  const organization = record.organization as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.organizationId === "string" &&
    typeof record.name === "string" &&
    typeof record.code === "string" &&
    (record.address === null || typeof record.address === "string") &&
    typeof record.createdAt === "string" &&
    Number.isFinite(Date.parse(record.createdAt)) &&
    (record.buildingCount === undefined ||
      (typeof record.buildingCount === "number" &&
        Number.isInteger(record.buildingCount))) &&
    (record.floorsCount === undefined ||
      (typeof record.floorsCount === "number" &&
        Number.isInteger(record.floorsCount))) &&
    (record.roomsCount === undefined ||
      (typeof record.roomsCount === "number" &&
        Number.isInteger(record.roomsCount))) &&
    (record.bedsCount === undefined ||
      (typeof record.bedsCount === "number" &&
        Number.isInteger(record.bedsCount))) &&
    (record.occupiedRoomsCount === undefined ||
      (typeof record.occupiedRoomsCount === "number" &&
        Number.isInteger(record.occupiedRoomsCount))) &&
    (record.availableRoomsCount === undefined ||
      (typeof record.availableRoomsCount === "number" &&
        Number.isInteger(record.availableRoomsCount))) &&
    (record.occupiedBedsCount === undefined ||
      (typeof record.occupiedBedsCount === "number" &&
        Number.isInteger(record.occupiedBedsCount))) &&
    (record.availableBedsCount === undefined ||
      (typeof record.availableBedsCount === "number" &&
        Number.isInteger(record.availableBedsCount))) &&
    (record.capacityFloorsCount === undefined ||
      (typeof record.capacityFloorsCount === "number" &&
        Number.isInteger(record.capacityFloorsCount))) &&
    (record.capacityRoomsPerFloor === undefined ||
      (typeof record.capacityRoomsPerFloor === "number" &&
        Number.isInteger(record.capacityRoomsPerFloor))) &&
    (record.capacityBedsPerRoom === undefined ||
      (typeof record.capacityBedsPerRoom === "number" &&
        Number.isInteger(record.capacityBedsPerRoom))) &&
    typeof organization.name === "string"
  );
}

export async function getHostelDirectory(): Promise<HostelDirectoryResult> {
  const session = (await cookies()).get("hms_session")?.value;
  if (!session) redirect("/login");

  let response: Response;
  try {
    response = await fetch(`${apiUrl}/api/v1/hostels`, {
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
    if (typeof payload !== "object" || payload === null)
      return { status: "unavailable" };
    const record = payload as Record<string, unknown>;
    if (
      !Array.isArray(record.hostels) ||
      !record.hostels.every(isHostel) ||
      !Array.isArray(record.creatableOrganizations) ||
      !record.creatableOrganizations.every((organization: unknown) => {
        if (typeof organization !== "object" || organization === null)
          return false;
        const item = organization as Record<string, unknown>;
        return typeof item.id === "string" && typeof item.name === "string";
      }) ||
      !Array.isArray(record.manageableHostelIds) ||
      !record.manageableHostelIds.every((id: unknown) => typeof id === "string")
    )
      return { status: "unavailable" };

    return {
      status: "ok",
      hostels: record.hostels,
      creatableOrganizations: record.creatableOrganizations as {
        id: string;
        name: string;
      }[],
      manageableHostelIds: record.manageableHostelIds as string[],
    };
  } catch {
    return { status: "unavailable" };
  }
}

