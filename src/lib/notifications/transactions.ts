import { sendEmail, renderEmailLayout, renderButton } from "@/lib/auth/mailer"

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? ""

type RecipientRole = "owner" | "borrower" | "discover"

/** Where each notification's CTA should send the recipient. */
function linkFor(role: RecipientRole): string {
  const path = role === "owner" ? "/lending" : role === "borrower" ? "/borrowing" : "/discover"
  return `${APP_URL}${path}`
}

function buttonRow(label: string, role: RecipientRole): string {
  return `<p style="margin:24px 0 0;text-align:center;">${renderButton(label, linkFor(role))}</p>`
}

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
      BookMates to approve or decline.
    </p>${buttonRow("Open Lending Requests", "owner")}`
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
    </p>${buttonRow("Open My Borrowings", "borrower")}`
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
    </p>${buttonRow("Find another book", "discover")}`
  await sendEmail(borrowerEmail, `Your request for ${bookTitle} was declined`, renderEmailLayout(body))
}

/**
 * The owner minted the code but isn't the one who enters it, so this is how
 * they learn the handoff actually went through.
 */
export async function sendPickupConfirmedEmail(
  ownerEmail: string,
  bookTitle: string,
  borrowerName: string,
  dueDate: Date | null
) {
  const due = dueDate
    ? ` It's due back by <strong>${dueDate.toLocaleDateString("en-IN", { dateStyle: "medium" })}</strong>.`
    : ""
  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      Pickup confirmed
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      ${borrowerName} entered your pickup code for <strong>${bookTitle}</strong>, so the loan has
      started.${due}
    </p>${buttonRow("Open Lending Requests", "owner")}`
  await sendEmail(ownerEmail, `${borrowerName} picked up ${bookTitle}`, renderEmailLayout(body))
}

export async function sendReturnConfirmedEmail(
  ownerEmail: string,
  bookTitle: string,
  borrowerName: string,
  settlement: { onTime: boolean; ownerBonus: number; penalty: number } | null
) {
  const earned: string[] = []
  if (settlement && settlement.ownerBonus > 0) {
    earned.push(`${settlement.ownerBonus.toLocaleString("en-IN")} pts for lending it`)
  }
  if (settlement && settlement.penalty > 0) {
    earned.push(`${settlement.penalty.toLocaleString("en-IN")} pts from the late fee`)
  }
  const earnedLine = earned.length
    ? `<p style="margin:12px 0 0;font-size:15px;line-height:1.6;color:#4a4238;">
      You earned <strong>${earned.join("</strong> and <strong>")}</strong>.
    </p>`
    : ""

  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      Return confirmed
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      ${borrowerName} entered your return code for <strong>${bookTitle}</strong>${
        settlement?.onTime ? ", on time" : ", past the due date"
      }. The book is listed as available again and the deposit has been settled.
    </p>${earnedLine}${buttonRow("Open Lending Requests", "owner")}`
  await sendEmail(ownerEmail, `${bookTitle} has been returned`, renderEmailLayout(body))
}

export async function sendMeetupProposedEmail(
  toEmail: string,
  bookTitle: string,
  fromName: string,
  place: string,
  recipientRole: "owner" | "borrower"
) {
  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      New meetup proposal
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      ${fromName} proposed meeting at <strong>${place}</strong> to hand off <strong>${bookTitle}</strong>.
      Open BookMates to accept or counter.
    </p>${buttonRow(recipientRole === "owner" ? "Open Lending Requests" : "Open My Borrowings", recipientRole)}`
  await sendEmail(toEmail, `Meetup proposed for ${bookTitle}`, renderEmailLayout(body))
}

export async function sendMeetupRespondedEmail(
  toEmail: string,
  bookTitle: string,
  fromName: string,
  accepted: boolean,
  recipientRole: "owner" | "borrower"
) {
  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      Meetup ${accepted ? "accepted" : "declined"}
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      ${fromName} ${accepted ? "accepted" : "declined"} the proposed meetup for
      <strong>${bookTitle}</strong>. ${accepted ? "You're all set." : "Open BookMates to propose another spot."}
    </p>${buttonRow(recipientRole === "owner" ? "Open Lending Requests" : "Open My Borrowings", recipientRole)}`
  await sendEmail(
    toEmail,
    `Meetup ${accepted ? "accepted" : "declined"} for ${bookTitle}`,
    renderEmailLayout(body)
  )
}

export async function sendRequestExpiredEmail(borrowerEmail: string, bookTitle: string) {
  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      Request expired
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      The owner of <strong>${bookTitle}</strong> didn't respond to your request in time, so it's been
      cancelled and your deposit points have been refunded in full. Feel free to request it again, or
      find another copy nearby.
    </p>${buttonRow("Find another book", "discover")}`
  await sendEmail(borrowerEmail, `Your request for ${bookTitle} expired`, renderEmailLayout(body))
}

export async function sendRequestSupersededEmail(borrowerEmail: string, bookTitle: string) {
  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      This book went to another reader
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      <strong>${bookTitle}</strong> was just approved for someone else who requested it, so your request
      has been cancelled and your deposit points have been refunded in full. Keep an eye on Discover —
      it'll show up again once it's returned.
    </p>${buttonRow("Browse Discover", "discover")}`
  await sendEmail(borrowerEmail, `${bookTitle} is no longer available`, renderEmailLayout(body))
}

export async function sendLoanCancelledEmail(
  toEmail: string,
  bookTitle: string,
  cancelledByName: string,
  reason: string | null,
  recipientRole: "owner" | "borrower"
) {
  const body = `
    <h1 style="margin:0 0 4px;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;color:#201c16;">
      Loan cancelled
    </h1>
    <p style="margin:0;font-size:15px;line-height:1.6;color:#4a4238;">
      ${cancelledByName} cancelled the loan for <strong>${bookTitle}</strong> before it was handed over.
      ${reason ? `They left this note: “${reason}”.` : ''}
      The borrower's deposit has been returned in full. Open BookMates if you'd like to see the details.
    </p>${buttonRow(recipientRole === "owner" ? "Open Lending Requests" : "Open My Borrowings", recipientRole)}`
  await sendEmail(toEmail, `Loan cancelled: ${bookTitle}`, renderEmailLayout(body))
}
