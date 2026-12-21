import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight, ClipboardList, Clock, Inbox, MessageSquareQuote, Star, Users } from "lucide-react";
import { PageHeader, PageSkeleton } from "@/components/admin/PageHeader";
import { InquiryChart } from "@/components/admin/InquiryChart";
import { CopyButton } from "@/components/admin/CopyButton";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { getDashboardData } from "@/lib/data/admin";
import { INQUIRY_STATUS_LABEL } from "@/lib/constants";
import { inquiryTone } from "@/lib/admin-ui";
import { formatMobile } from "@/lib/phone";
import { formatDate, siteUrl } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

function Stat({ label, value, icon: Icon, href, accent }: { label: string; value: number; icon: typeof Users; href: string; accent?: boolean }) {
  return (
    <Link href={href} className="card group relative flex flex-col justify-between gap-6 p-5 transition hover:border-line-strong">
      <div className="flex items-start justify-between">
        <span className={accent ? "grid h-10 w-10 place-items-center rounded-xl bg-gold/15 text-gold" : "grid h-10 w-10 place-items-center rounded-xl bg-white/[0.05] text-mist"}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
        </span>
        <ArrowUpRight className="h-4 w-4 text-smoke transition group-hover:text-paper" />
      </div>
      <div>
        <p className="font-display text-4xl leading-none text-paper">{value.toLocaleString("en-IN")}</p>
        <p className="mt-2 text-[12.5px] text-mist">{label}</p>
      </div>
    </Link>
  );
}

async function Dashboard() {
  const d = await getDashboardData();
  const reviewLink = `${siteUrl()}/submit-review`;
  const registerLink = `${siteUrl()}/register`;
  const maxCourse = Math.max(1, ...d.byCourse.map((c) => c.count));

  return (
    <>
      <PageHeader title="Dashboard" description="An overview of your academy’s inquiries, reviews and content." />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Total students" value={d.stats.totalStudents} icon={Users} href="/admin/students" />
        <Stat label="Course inquiries" value={d.stats.totalInquiries} icon={Inbox} href="/admin/inquiries" />
        <Stat label="New inquiries" value={d.stats.newInquiries} icon={Clock} href="/admin/inquiries?status=new" accent={d.stats.newInquiries > 0} />
        <Stat label="Approved reviews" value={d.stats.approvedReviews} icon={Star} href="/admin/reviews?status=approved" />
        <Stat label="Pending reviews" value={d.stats.pendingReviews} icon={MessageSquareQuote} href="/admin/reviews?status=pending" accent={d.stats.pendingReviews > 0} />
        <Stat label="New registrations" value={d.stats.newRegistrations} icon={ClipboardList} href="/admin/registrations?status=new" accent={d.stats.newRegistrations > 0} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="card p-6">
          <InquiryChart series={d.series} />
        </div>
        <div className="card p-6">
          <p className="mb-5 text-sm font-semibold text-paper">Inquiries by course</p>
          {d.byCourse.length === 0 ? (
            <p className="text-sm text-mist">No inquiries yet.</p>
          ) : (
            <ul className="space-y-4">
              {d.byCourse.map((c) => (
                <li key={c.slug}>
                  <div className="mb-1.5 flex justify-between text-[13px]">
                    <span className="text-paper">{c.title}</span>
                    <span className="font-mono text-mist">{c.count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-[#b8904a]" style={{ width: `${(c.count / maxCourse) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mb-3 mt-8 text-sm font-semibold text-paper">Pipeline</p>
          <div className="grid grid-cols-2 gap-2">
            {d.byStatus.map((s) => (
              <Link key={s.status} href={`/admin/inquiries?status=${s.status}`} className="flex items-center justify-between rounded-xl border border-line px-3 py-2.5 hover:border-line-strong">
                <Badge tone={inquiryTone[s.status]}>{INQUIRY_STATUS_LABEL[s.status]}</Badge>
                <span className="font-mono text-[13px] text-paper">{s.count}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm font-semibold text-paper">Latest inquiries</p>
            <Link href="/admin/inquiries" className="text-[12.5px] text-gold hover:underline">
              View all
            </Link>
          </div>
          {d.recentInquiries.length === 0 ? (
            <EmptyState title="No inquiries yet" description="New inquiries from the website will appear here." className="py-8" />
          ) : (
            <ul className="divide-y divide-line">
              {d.recentInquiries.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[14px] text-paper">{i.name}</p>
                    <p className="truncate text-[12px] text-mist">
                      {formatMobile(i.mobile)} · {i.courseTitle}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge tone={inquiryTone[i.status]}>{INQUIRY_STATUS_LABEL[i.status]}</Badge>
                    <p className="mt-1 text-[11px] text-smoke">{formatDate(i.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <div className="card p-6">
            <p className="text-sm font-semibold text-paper">Student review link</p>
            <p className="mt-1 text-[13px] text-mist">Share this one link with every student who completes a course.</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="flex-1 truncate rounded-xl border border-line bg-coal px-3.5 py-2.5 font-mono text-[12.5px] text-gold-soft">
                {reviewLink}
              </code>
              <CopyButton text={reviewLink} />
            </div>
          </div>
          <div className="card p-6">
            <p className="text-sm font-semibold text-paper">Student registration link</p>
            <p className="mt-1 text-[13px] text-mist">Send this to new students to fill in the admission form with their Aadhaar.</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="flex-1 truncate rounded-xl border border-line bg-coal px-3.5 py-2.5 font-mono text-[12.5px] text-gold-soft">
                {registerLink}
              </code>
              <CopyButton text={registerLink} />
            </div>
          </div>
          <div className="card flex-1 p-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-paper">Reviews awaiting approval</p>
              <Link href="/admin/reviews?status=pending" className="text-[12.5px] text-gold hover:underline">
                Review now
              </Link>
            </div>
            {d.recentReviews.length === 0 ? (
              <p className="text-sm text-mist">You’re all caught up.</p>
            ) : (
              <ul className="divide-y divide-line">
                {d.recentReviews.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] text-paper">{r.name}</p>
                      <p className="truncate text-[12px] text-mist">{r.courseTitle}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-smoke">{formatDate(r.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={4} />}>
      <Dashboard />
    </Suspense>
  );
}
