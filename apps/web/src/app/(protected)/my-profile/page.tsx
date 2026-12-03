import { PageHeading } from "@/components/ui/page-heading";
import { getMyStudentProfile } from "@/lib/students";
import { requireAuthenticatedUser } from "@/lib/authenticated-user";
import { StudentSelfProfileCard } from "@/components/students/student-self-profile-card";
import { StudentProfileFallback } from "@/components/students/student-profile-fallback";

export default async function MyProfilePage() {
  const [result, account] = await Promise.all([getMyStudentProfile(), requireAuthenticatedUser()]);

  return (
    <main className="page-content student-profile-page">
      <PageHeading eyebrow="STUDENT PORTAL" title="My student profile" />
      {result.status === "no-profile" ? (
        <StudentProfileFallback account={account} />
      ) : null}
      {result.status === "unavailable" ? (
        <StudentProfileFallback account={account} unavailable />
      ) : null}
      {result.status === "ok" ? (
        <StudentSelfProfileCard profile={result.profile} />
      ) : null}
    </main>
  );
}
