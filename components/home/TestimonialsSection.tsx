import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Phone, Quote, Star } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonClass } from "@/components/ui/Button";
import { initials } from "@/lib/utils";
import { formatMobile } from "@/lib/phone";
import type { PublicReviewDTO } from "@/types";
import { Carousel } from "./Carousel";
import { SectionHeading } from "./SectionHeading";
import { VideoPlayer } from "./VideoPlayer";
import { ReviewText } from "./ReviewText";

function SkillJourney({ from, to }: { from: string; to: string }) {
  return (
    <div className="flex items-center gap-2 text-[11.5px]">
      <span className="rounded-full border border-line px-2.5 py-1 text-mist">{from}</span>
      <span className="relative h-px w-6 bg-gradient-to-r from-line-strong to-gold">
        <ArrowRight className="absolute -right-1.5 -top-[7px] h-3.5 w-3.5 text-gold" />
      </span>
      <span className="rounded-full border border-gold/35 bg-gold/10 px-2.5 py-1 text-gold-soft">{to}</span>
    </div>
  );
}

function Avatar({ name, url }: { name: string; url: string }) {
  return url ? (
    <Image src={url} alt={name} width={44} height={44} className="h-11 w-11 rounded-full border border-line-strong object-cover" />
  ) : (
    <span className="grid h-11 w-11 place-items-center rounded-full border border-line-strong bg-raised font-display text-lg text-gold-soft">
      {initials(name)}
    </span>
  );
}

function ReviewCard({ review }: { review: PublicReviewDTO }) {
  return (
    <article className="card flex w-[82vw] max-w-[340px] shrink-0 snap-start flex-col overflow-hidden sm:w-[340px]">
      {review.video ? (
        <VideoPlayer
          src={review.video.url}
          poster={review.video.posterUrl}
          title={review.name}
          duration={review.video.duration}
          width={review.video.width}
          height={review.video.height}
          className="aspect-square"
          fit="contain"
        />
      ) : !review.feedback.trim() ? (
        <div className="relative flex aspect-square flex-col items-center justify-center gap-4 bg-[radial-gradient(80%_60%_at_50%_35%,rgb(201_169_110/0.14),transparent_70%)] p-8 text-center">
          <Quote className="absolute left-6 top-6 h-8 w-8 text-gold/25" />
          {review.photoUrl ? (
            <Image src={review.photoUrl} alt={review.name} width={112} height={112} className="h-28 w-28 rounded-full border border-gold/30 object-cover" />
          ) : (
            <span className="grid h-28 w-28 place-items-center rounded-full border border-gold/30 bg-raised font-display text-4xl text-gold-soft">
              {initials(review.name)}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-ok/25 bg-ok/[0.07] px-3 py-1 text-[11.5px] text-ok">
            <BadgeCheck className="h-3.5 w-3.5" /> Verified student
          </span>
        </div>
      ) : (
        <div className="relative flex aspect-square flex-col items-center justify-center bg-[radial-gradient(80%_60%_at_50%_30%,rgb(201_169_110/0.14),transparent_70%)] p-8">
          <Quote className="absolute left-6 top-6 h-8 w-8 text-gold/40" />
          <ReviewText
            text={review.feedback}
            name={review.name}
            courseTitle={review.courseTitle}
            className="display line-clamp-[7] text-center text-2xl leading-snug text-paper/90"
            buttonClassName="self-center"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3">
          <Avatar name={review.name} url={review.photoUrl} />
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-paper">{review.name}</h3>
            <p className="truncate text-[12.5px] text-mist">{review.courseTitle}</p>
            {review.publicMobile && (
              <a
                href={`tel:${review.publicMobile}`}
                className="mt-0.5 inline-flex items-center gap-1.5 text-[12.5px] text-gold-soft transition-colors hover:text-gold"
                aria-label={`Call ${review.name}`}
              >
                <Phone className="h-3 w-3" /> {formatMobile(review.publicMobile)}
              </a>
            )}
          </div>
          {review.featured && (
            <Star className="ml-auto h-4 w-4 shrink-0 fill-gold text-gold" aria-label="Featured story" />
          )}
        </div>
        <div className="mt-4">
          <p className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.25em] text-smoke">Skill journey</p>
          <SkillJourney from={review.previousSkillLevel} to={review.currentSkillLevel} />
        </div>
        {review.video && review.feedback && (
          <div className="mt-4 flex flex-col">
            <ReviewText
              text={review.feedback}
              name={review.name}
              courseTitle={review.courseTitle}
              className="line-clamp-4 text-[13.5px] leading-relaxed text-mist"
            />
          </div>
        )}
      </div>
    </article>
  );
}

export function TestimonialsSection({ reviews }: { reviews: PublicReviewDTO[] }) {
  return (
    <section id="stories" aria-labelledby="stories-title" className="relative overflow-hidden py-16 sm:py-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[600px] bg-[radial-gradient(50%_60%_at_50%_0%,rgb(201_169_110/0.07),transparent)]" />
      <div className="container-x">
        <SectionHeading
          index="03"
          eyebrow="Student Success Stories"
          title={
            <span id="stories-title">
              Real students. <em className="text-gold-soft">Real progress.</em>
            </span>
          }
          description="Hear directly from students who trained with us — where they started, and the editors they have become."
        />
      </div>
      <div className="mt-9 sm:mt-12">
        {reviews.length === 0 ? (
          <div className="container-x">
            <EmptyState
              icon={<Quote className="h-5 w-5" />}
              title="Student stories are coming soon"
              description="We publish only genuine, approved reviews from our students. Trained with us? We’d love to hear your story."
              action={
                <Link href="/submit-review" className={buttonClass("outline", "sm")}>
                  Share your story
                </Link>
              }
            />
          </div>
        ) : (
          <Carousel label="Student testimonials">
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </Carousel>
        )}
      </div>
    </section>
  );
}
