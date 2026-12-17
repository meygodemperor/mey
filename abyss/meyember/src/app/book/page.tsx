import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import BookingBoard from "@/components/BookingBoard";
import { getBays, getBookings, getMembers, workshopToday } from "@/lib/data";

export const metadata: Metadata = { title: "Book a workbench" };

export default async function BookPage() {
  const [bays, members, bookings] = await Promise.all([getBays(), getMembers(), getBookings()]);

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 pb-20">
      <MeyPageHeader
        kicker="Air — the call"
        title="Book a bench"
        description={
          <p>
            Pick a bay, a date and a block of hours. The booking writes to the workshop
            register for real — overlaps are flagged before you commit, and your bench
            is still on the board after a reload.
          </p>
        }
      />
      <BookingBoard bays={bays} members={members} bookings={bookings} today={workshopToday()} />
    </div>
  );
}
