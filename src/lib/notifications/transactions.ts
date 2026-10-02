import { sendEmail, renderEmailLayout } from "@/lib/auth/mailer"

export async function sendBorrowRequestedEmail(
  ownerEmail: string,
  bookTitle: string,
  borrowerName: string
) {
  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      New borrow request
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      ${borrowerName} would like to borrow <strong>${bookTitle}</strong>. Open Lending Requests in
      ShelfShare to approve or decline.
    </p>`
  await sendEmail(ownerEmail, `${borrowerName} wants to borrow ${bookTitle}`, renderEmailLayout(body))
}

export async function sendBorrowApprovedEmail(borrowerEmail: string, bookTitle: string) {
  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      Request approved
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      Your request to borrow <strong>${bookTitle}</strong> was approved. Head to My Borrowings to agree
      on a pickup spot with the owner.
    </p>`
  await sendEmail(borrowerEmail, `Your request for ${bookTitle} was approved`, renderEmailLayout(body))
}

export async function sendBorrowDeclinedEmail(borrowerEmail: string, bookTitle: string) {
  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      Request declined
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      Your request to borrow <strong>${bookTitle}</strong> was declined. Your deposit points have been
      refunded.
    </p>`
  await sendEmail(borrowerEmail, `Your request for ${bookTitle} was declined`, renderEmailLayout(body))
}

export async function sendMeetupProposedEmail(
  toEmail: string,
  bookTitle: string,
  fromName: string,
  place: string
) {
  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      New meetup proposal
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      ${fromName} proposed meeting at <strong>${place}</strong> to hand off <strong>${bookTitle}</strong>.
      Open ShelfShare to accept or counter.
    </p>`
  await sendEmail(toEmail, `Meetup proposed for ${bookTitle}`, renderEmailLayout(body))
}

export async function sendMeetupRespondedEmail(
  toEmail: string,
  bookTitle: string,
  fromName: string,
  accepted: boolean
) {
  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      Meetup ${accepted ? "accepted" : "declined"}
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      ${fromName} ${accepted ? "accepted" : "declined"} the proposed meetup for
      <strong>${bookTitle}</strong>. ${accepted ? "You're all set." : "Open ShelfShare to propose another spot."}
    </p>`
  await sendEmail(
    toEmail,
    `Meetup ${accepted ? "accepted" : "declined"} for ${bookTitle}`,
    renderEmailLayout(body)
  )
}
