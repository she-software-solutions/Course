/**
 * Seed script.
 *   npm run db:seed                 → admin + categories + one demo course, demo tutor/learner, internships
 *   SEED_DEMO=false npm run db:seed → admin + categories only (use for production)
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const demo = process.env.SEED_DEMO !== "false";

const yt = (id: string) => `https://www.youtube.com/watch?v=${id}`;
// Placeholder lesson videos (public freeCodeCamp tutorials). Tutors replace these with their own links.
const V = {
  js: yt("PkZNo7MFNFg"),
  python: yt("rfscVS0vtbw"),
  react: yt("bMknfKXIFA8"),
  html: yt("pQN-pnXPaVg"),
  ml: yt("i_LwzRVP7bg"),
  sql: yt("HXV3zeQKqGY"),
  git: yt("RGOj5yH7evk"),
  flutter: yt("VPvVD8t02U8"),
};

const categories = [
  { name: "Web Development", slug: "web-development", icon: "code", description: "Front-end, back-end and full-stack engineering." },
  { name: "Programming", slug: "programming", icon: "terminal", description: "Core programming languages and problem solving." },
  { name: "Data Science & AI", slug: "data-science-ai", icon: "brain", description: "Machine learning, analytics and artificial intelligence." },
  { name: "Mobile Development", slug: "mobile-development", icon: "smartphone", description: "Android, iOS and cross-platform apps." },
  { name: "UI/UX Design", slug: "ui-ux-design", icon: "palette", description: "Design thinking, prototyping and interfaces." },
  { name: "Databases", slug: "databases", icon: "database", description: "SQL, data modelling and database design." },
  { name: "Career & Interview Prep", slug: "career", icon: "briefcase", description: "Portfolios, resumes and interview readiness." },
  { name: "Tools & DevOps", slug: "tools-devops", icon: "git", description: "Git, CI/CD and modern developer workflows." },
];

type L = { t: string; v: string; d: number; p?: boolean; desc?: string };
type Q = { prompt: string; options: string[]; correct: number; explanation?: string };
type S = { title: string; lessons: L[]; quiz?: { title: string; questions: Q[] }; assignment?: { title: string; instructions: string } };
type C = {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  tutor: "demo";
  price: number;
  mrp?: number;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ALL_LEVELS";
  featured?: boolean;
  outcomes: string[];
  requirements: string[];
  sections: S[];
};

// Demo course shown until real tutors publish their own.
const courses: C[] = [
  {
    slug: "full-stack-web-development-react-nextjs",
    title: "Full-Stack Web Development with React & Next.js",
    subtitle: "Build and deploy production-grade web apps from scratch — the way real teams do it.",
    description:
      "A complete, project-driven path from HTML and CSS fundamentals to building full-stack applications with React and Next.js. You will learn component design, state management, routing, APIs, authentication and deployment while building a portfolio-ready capstone project reviewed by mentors.",
    category: "web-development",
    tutor: "demo",
    price: 299900,
    mrp: 799900,
    level: "BEGINNER",
    featured: true,
    outcomes: [
      "Build responsive layouts with semantic HTML and modern CSS",
      "Write clean, modern JavaScript (ES2023+)",
      "Create reusable React components with hooks",
      "Build full-stack apps with Next.js App Router and server actions",
      "Connect to databases and implement authentication",
      "Deploy your app and present it in your portfolio",
    ],
    requirements: ["A laptop with internet access", "No prior coding experience needed", "Curiosity and consistency"],
    sections: [
      {
        title: "Getting Started with the Web",
        lessons: [
          { t: "Welcome & how this course works", v: V.html, d: 6, p: true, desc: "Course roadmap, mentorship and how to get your certificate." },
          { t: "How the web works", v: V.html, d: 14, p: true },
          { t: "HTML essentials", v: V.html, d: 28 },
          { t: "Modern CSS & Flexbox", v: V.html, d: 32 },
        ],
        quiz: {
          title: "Web fundamentals check",
          questions: [
            { prompt: "Which HTML element is most appropriate for the main navigation?", options: ["<div>", "<nav>", "<section>", "<header>"], correct: 1 },
            { prompt: "Which CSS property makes a container a flexbox?", options: ["display: block", "position: flex", "display: flex", "flex: 1"], correct: 2 },
            { prompt: "What does HTTP stand for?", options: ["HyperText Transfer Protocol", "High Transfer Text Process", "Hyperlink Text Transport Protocol", "Host Transfer Type Protocol"], correct: 0 },
          ],
        },
      },
      {
        title: "JavaScript for Developers",
        lessons: [
          { t: "Variables, types and functions", v: V.js, d: 25 },
          { t: "Arrays, objects and iteration", v: V.js, d: 30 },
          { t: "Async JavaScript & fetch", v: V.js, d: 27 },
        ],
      },
      {
        title: "React Fundamentals",
        lessons: [
          { t: "Thinking in components", v: V.react, d: 22 },
          { t: "State & events with hooks", v: V.react, d: 31 },
          { t: "Lists, forms and effects", v: V.react, d: 29 },
        ],
        assignment: {
          title: "Build a personal portfolio page in React",
          instructions:
            "Create a responsive single-page portfolio using React with at least: a hero section, a projects grid driven by an array of data, and a contact form with validation. Push it to GitHub and share the repository link (and live link if deployed).",
        },
      },
      {
        title: "Full-Stack with Next.js",
        lessons: [
          { t: "App Router, layouts and routing", v: V.react, d: 26 },
          { t: "Server components & server actions", v: V.react, d: 34 },
          { t: "Databases, auth and deployment", v: V.react, d: 38 },
        ],
      },
    ],
  },
];

async function main() {
  console.log(`Seeding (demo content: ${demo ? "yes" : "no"})…`);
  const hash = (p: string) => bcrypt.hash(p, 10);

  const admin = await db.user.upsert({
    where: { email: "admin@shesoftwaresolutions.com" },
    update: {},
    create: { name: "She Admin", email: "admin@shesoftwaresolutions.com", passwordHash: await hash("Admin@12345"), role: "ADMIN", headline: "Platform administrator" },
  });

  for (const c of categories) {
    await db.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
  }

  if (!demo) {
    console.log("Done. Admin:", admin.email);
    return;
  }

  const demoTutor = await db.user.upsert({
    where: { email: "tutor@example.com" },
    update: {},
    create: {
      name: "Demo Tutor",
      email: "tutor@example.com",
      passwordHash: await hash("Tutor@12345"),
      role: "TUTOR",
      headline: "Sample instructor account",
      bio: "This is a demo tutor account used to showcase the platform. Real She Software Solutions mentors will appear here once they join.",
    },
  });
  const tutors = { demo: demoTutor };

  const learner = await db.user.upsert({
    where: { email: "learner@example.com" },
    update: {},
    create: { name: "Demo Learner", email: "learner@example.com", passwordHash: await hash("Learner@12345"), role: "LEARNER" },
  });

  const catIds = Object.fromEntries((await db.category.findMany()).map((c) => [c.slug, c.id]));

  for (const c of courses) {
    const exists = await db.course.findUnique({ where: { slug: c.slug } });
    if (exists) continue;
    await db.course.create({
      data: {
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        price: c.price,
        mrp: c.mrp,
        level: c.level,
        isFeatured: c.featured ?? false,
        outcomes: c.outcomes,
        requirements: c.requirements,
        status: "PUBLISHED",
        publishedAt: new Date(),
        promoVideoUrl: c.sections[0]?.lessons[0]?.v,
        tutorId: tutors[c.tutor].id,
        categoryId: catIds[c.category],
        sections: {
          create: c.sections.map((s, si) => ({
            title: s.title,
            position: si,
            lessons: { create: s.lessons.map((l, li) => ({ title: l.t, videoUrl: l.v, durationMin: l.d, isPreview: l.p ?? false, description: l.desc, position: li })) },
            quizzes: s.quiz
              ? { create: [{ title: s.quiz.title, questions: { create: s.quiz.questions.map((q, qi) => ({ prompt: q.prompt, options: q.options, correctIndex: q.correct, explanation: q.explanation, position: qi })) } }] }
              : undefined,
            assignments: s.assignment ? { create: [{ title: s.assignment.title, instructions: s.assignment.instructions }] } : undefined,
          })),
        },
      },
    });
  }

  // Demo learner enrolled in the demo course (1-year validity) with a little progress
  const demoCourse = await db.course.findUniqueOrThrow({ where: { slug: courses[0]!.slug }, include: { sections: { orderBy: { position: "asc" }, include: { lessons: { orderBy: { position: "asc" } } } } } });
  await db.enrollment.upsert({
    where: { userId_courseId: { userId: learner.id, courseId: demoCourse.id } },
    update: {},
    create: { userId: learner.id, courseId: demoCourse.id, expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) },
  });
  for (const lesson of demoCourse.sections.flatMap((s) => s.lessons).slice(0, 3)) {
    await db.lessonProgress.upsert({ where: { userId_lessonId: { userId: learner.id, lessonId: lesson.id } }, update: {}, create: { userId: learner.id, lessonId: lesson.id } });
  }

  const internships = [
    { title: "Full-Stack Web Development Intern", domain: "Web Development", skills: ["HTML/CSS", "JavaScript", "React", "Node.js"], duration: "8 weeks" },
    { title: "Mobile App Development Intern", domain: "Mobile Development", skills: ["Flutter", "Dart", "REST APIs"], duration: "8 weeks" },
    { title: "AI / ML Intern", domain: "Data Science & AI", skills: ["Python", "pandas", "scikit-learn"], duration: "12 weeks" },
    { title: "UI/UX Design Intern", domain: "Design", skills: ["Figma", "Wireframing", "User research"], duration: "6 weeks" },
  ];
  if ((await db.internship.count()) === 0) {
    for (const it of internships) {
      await db.internship.create({
        data: {
          ...it,
          description: `Work on real production projects with direct mentorship from the She Software Solutions team. You will follow professional practices — code reviews, Git workflows and agile sprints — and receive a verified completion certificate.`,
          mode: "ONLINE",
          stipend: "Non-stipendiary",
          openings: 10,
          deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 45),
        },
      });
    }
  }

  console.log("Done.");
  console.log("  Admin   → admin@shesoftwaresolutions.com / Admin@12345");
  console.log("  Tutor   → tutor@example.com / Tutor@12345");
  console.log("  Learner → learner@example.com / Learner@12345");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
