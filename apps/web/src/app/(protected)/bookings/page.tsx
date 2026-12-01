import Link from "next/link";
import { SurfaceCard } from "@/components/ui/surface-card";
import { PageHeading } from "@/components/ui/page-heading";
import { getBookingRequests } from "@/lib/bookings";
import { BookingReviewCard } from "@/components/bookings/booking-review-card";
import { NewBookingForm } from "@/components/bookings/new-booking-form";
import { getStudents } from "@/lib/students";
import { DEMO_MODE, demoBookings } from "@/lib/demo-data";

type BookingsPageProps = { searchParams: Promise<{ page?: string; status?: string; hostelId?: string; search?: string; dateFrom?: string; dateTo?: string }> };

export default async function BookingsPage({ searchParams }: BookingsPageProps) {
  const query = await searchParams;
  const requestedPage = Number(query.page ?? "1");
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 1_000_000 ? requestedPage : 1;
  const status = ["all", "active", "upcoming", "completed", "cancelled"].includes(query.status ?? "") ? query.status! : "all";
  const search = (query.search ?? "").trim().slice(0, 120);
  const dateFrom = /^\d{4}-\d{2}-\d{2}$/.test(query.dateFrom ?? "") ? query.dateFrom : undefined;
  const dateTo = /^\d{4}-\d{2}-\d{2}$/.test(query.dateTo ?? "") ? query.dateTo : undefined;
  const apiResult = await getBookingRequests(page, { status, hostelId: query.hostelId, search, dateFrom, dateTo });
  const result = DEMO_MODE && page === 1 && apiResult.status === "ok" && apiResult.bookings.length === 0
    ? { ...apiResult, bookings: demoBookings, hasMore: false,
      stats: { total: demoBookings.length, active: demoBookings.filter((item) => item.status === "APPROVED").length, upcoming: 0, completed: demoBookings.filter((item) => item.status === "FULFILLED").length } }
    : apiResult;
  const isDemoPage = result.status === "ok" && result.bookings.some((item) => demoBookings.some((demo) => demo.id === item.id));
  const studentResult = result.status === "ok" ? await getStudents(1) : null;
  const students = studentResult?.status === "ok" ? studentResult.students.filter((student) => student.status === "ACTIVE") : [];
  const queryString = new URLSearchParams();
  if (status !== "all") queryString.set("status", status);
  if (query.hostelId) queryString.set("hostelId", query.hostelId);
  if (search) queryString.set("search", search);
  if (dateFrom) queryString.set("dateFrom", dateFrom);
  if (dateTo) queryString.set("dateTo", dateTo);
  const suffix = queryString.toString() ? `&${queryString}` : "";

  return (
    <main className="page-content booking-review-page" data-demo-data={isDemoPage ? "true" : undefined}>
      <PageHeading eyebrow="STUDENT SERVICES" title="Bookings" subtitle="Review stays, find rooms, and manage student allocations." />
      {result.status === "forbidden" ? <SurfaceCard className="dashboard-message" padding="md" role="status">Your account does not have organization-level access to review bookings.</SurfaceCard> : null}
      {result.status === "unavailable" ? <SurfaceCard className="dashboard-message" padding="md" role="alert">Bookings are temporarily unavailable. Please refresh to try again.</SurfaceCard> : null}
      {result.status === "ok" ? <>
        <div className="booking-dashboard-toolbar">
          <div className="booking-stat-chips" aria-label="Booking summary">
            <Link href="/bookings" aria-current={status === "all" ? "page" : undefined}><span>Total</span><strong>{result.stats.total}</strong></Link>
            <Link href="/bookings?status=active" aria-current={status === "active" ? "page" : undefined}><span>Active</span><strong>{result.stats.active}</strong></Link>
            <Link href="/bookings?status=upcoming" aria-current={status === "upcoming" ? "page" : undefined}><span>Upcoming</span><strong>{result.stats.upcoming}</strong></Link>
            <Link href="/bookings?status=completed" aria-current={status === "completed" ? "page" : undefined}><span>Completed</span><strong>{result.stats.completed}</strong></Link>
          </div>
          <NewBookingForm students={students} hostels={result.hostels} />
        </div>
        <form className="booking-filter-form" action="/bookings" method="get">
          <label>Status<select name="status" defaultValue={status}><option value="all">All</option><option value="active">Active</option><option value="upcoming">Upcoming</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label>
          <label>Hostel<select name="hostelId" defaultValue={query.hostelId ?? ""}><option value="">All hostels</option>{result.hostels.map((hostel) => <option key={hostel.id} value={hostel.id}>{hostel.name}</option>)}</select></label>
          <label>Search student or room<input name="search" type="search" maxLength={120} defaultValue={search} placeholder="Name or room number" /></label>
          <label>From<input name="dateFrom" type="date" defaultValue={dateFrom} /></label>
          <label>To<input name="dateTo" type="date" defaultValue={dateTo} /></label>
          <button type="submit" className="ui-button ui-button--secondary ui-button--md"><span>Apply filters</span></button>
        </form>
        {result.bookings.length === 0 ? <SurfaceCard className="dashboard-message" padding="md" role="status">No bookings match these filters. Use New booking to create a stay.</SurfaceCard> : <>
          <ul className="booking-review-list" aria-label="Bookings">{result.bookings.map((booking) => <li key={booking.id}><BookingReviewCard booking={booking} /></li>)}</ul>
          <nav className="student-directory-pagination" aria-label="Booking pages">
            {page > 1 ? <Link href={`/bookings?page=${page - 1}${suffix}`}>Previous page</Link> : <span />}
            <span>Page {page}</span>
            {result.hasMore ? <Link href={`/bookings?page=${page + 1}${suffix}`}>Next page</Link> : <span />}
          </nav>
        </>}
      </> : null}
    </main>
  );
}
