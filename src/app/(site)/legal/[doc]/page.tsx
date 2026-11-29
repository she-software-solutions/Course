import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/lib/site";

const docs: Record<string, { title: string; sections: { h: string; p: string }[] }> = {
  terms: {
    title: "Terms of use",
    sections: [
      { h: "Using She Learn", p: `By creating an account on She Learn, operated by ${site.name}, you agree to use the platform for lawful, personal learning purposes and to keep your login credentials confidential.` },
      { h: "Course access and validity", p: "Enrolling in a course grants you a personal, non-transferable licence to view its content for 1 (one) year from the date of enrollment. After the validity period ends, access to the course player, quizzes and assignments is closed; your progress and any certificate already earned are retained. You may renew access by enrolling again at the then-current price." },
      { h: "Fair use", p: "Sharing accounts, recording, downloading or redistributing course videos and materials is not permitted and may lead to suspension of your account without refund." },
      { h: "Payments and refunds", p: "Course fees are payable in Indian Rupees through Razorpay. All enrollments are final and non-refundable once confirmed, except as described in our Refund Policy." },
      { h: "Tutors", p: "Tutors are responsible for the originality and accuracy of their content and must hold the rights to all material they publish. Courses are reviewed before publication and may be removed if they violate these terms." },
      { h: "Certificates", p: "Certificates are issued when all lessons are completed and all quizzes are passed within the validity period. Certificates can be verified publicly using their unique ID." },
      { h: "Governing law", p: "These terms are governed by the laws of India, including the Information Technology Act, 2000 and the Consumer Protection Act, 2019." },
      { h: "Changes", p: "We may update these terms from time to time. Continued use of the platform means you accept the updated terms." },
    ],
  },
  privacy: {
    title: "Privacy policy",
    sections: [
      { h: "What we collect", p: "We collect your name, email, optional phone number, learning progress, quiz results, submissions and payment references needed to provide the service." },
      { h: "How we use it", p: "Your data is used to deliver courses, track progress, issue certificates, process payments, respond to enquiries and improve the platform. We never sell your personal data." },
      { h: "Payments", p: "Payments are processed securely by Razorpay. We do not store your card, UPI or bank details." },
      { h: "Your choices", p: `You can update your profile at any time. To request deletion of your account or a copy of your data, email ${site.emails[0]}.` },
    ],
  },
  refunds: {
    title: "Refund & cancellation policy",
    sections: [
      {
        h: "No refunds after enrollment",
        p: "Our courses are digital content that is made available to you immediately after payment. Therefore, once an enrollment is confirmed, it cannot be cancelled and the course fee is non-refundable — including if you do not start, do not complete, or change your mind about the course. This policy is shown to you before every purchase.",
      },
      {
        h: "Enrollment validity",
        p: "Each enrollment gives access for 1 (one) year from the date of enrollment. Expiry of the validity period is not a ground for refund. You can renew access by enrolling again.",
      },
      {
        h: "When we will refund",
        p: "In line with RBI and consumer-protection requirements, we refund the amount to your original payment method if: (a) you were charged more than once for the same course (duplicate payment); (b) money was debited but your enrollment was not activated (failed transaction); or (c) we are unable to provide the course you paid for. Failed-transaction amounts are usually reversed automatically by your bank or Razorpay; otherwise approved refunds are processed within 5–7 working days.",
      },
      {
        h: "How to raise a payment issue",
        p: `Email ${site.emails[0]} or call ${site.phones[0]} with your registered email and the Razorpay payment ID shown under Dashboard → Purchases.`,
      },
      {
        h: "Grievance officer",
        p: `As required by the Consumer Protection (E-Commerce) Rules, 2020: Grievance Officer, ${site.name} — ${site.emails[0]}, ${site.phones[0]}, ${site.locations[0]}. We acknowledge complaints within 48 hours and resolve them within one month of receipt.`,
      },
    ],
  },
};

type Params = Promise<{ doc: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { doc } = await params;
  return { title: docs[doc]?.title ?? "Policy" };
}

export function generateStaticParams() {
  return Object.keys(docs).map((doc) => ({ doc }));
}

export default async function LegalPage({ params }: { params: Params }) {
  const { doc } = await params;
  const d = docs[doc];
  if (!d) notFound();
  return (
    <article className="container-page py-14 [&>*]:max-w-3xl">
      <h1 className="text-3xl font-bold">{d.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{site.name}</p>
      <div className="mt-8 space-y-6">
        {d.sections.map((s) => (
          <section key={s.h}>
            <h2 className="text-lg font-semibold">{s.h}</h2>
            <p className="mt-1.5 leading-relaxed text-muted-foreground">{s.p}</p>
          </section>
        ))}
      </div>
      <p className="mt-10 text-xs text-muted-foreground">Last updated: November 2026</p>
    </article>
  );
}
