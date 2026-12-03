import { buildReport } from "./report";
import type { Report } from "./types";

interface Sample {
  slug: string;
  createdAt: string;
  text: string;
}

const SAMPLES: Sample[] = [
  {
    slug: "sample-linkedin-poet",
    createdAt: "2026-11-28T09:12:00.000Z",
    text: `ALEX RIVERA
Marketing Manager | Brand Storyteller | Growth Hacker
alex.rivera@email.com | 555-0142 | linkedin.com/in/alexrivera

SUMMARY
Passionate and results-driven marketing professional with a proven track record of leveraging
synergy to deliver world-class campaigns in fast-paced environments. Seeking a challenging role
where I can utilize my excellent communication skills and think outside the box.

EXPERIENCE
Marketing Manager, BrightWave Solutions | 2021 - Present
• Responsible for managing social media accounts and helping with content creation
• Worked on campaigns that increased engagement
• Assisted the team with brand strategy and participated in weekly meetings
• Involved in the launch of several product initiatives
• Tasked with reporting on performance metrics to stakeholders

Marketing Coordinator, BlueSky Media | 2018 - 2021
• Supported the marketing director with various projects
• Helped create email newsletters and social posts
• Responsible for coordinating events and managing vendor relationships

SKILLS
Social Media, Content Creation, Brand Strategy, Microsoft Word, Microsoft Office, Google Docs,
Email Marketing, SEO, SEM, Canva, Photoshop, Team Player, Detail-Oriented, Hard-Working,
Excellent Communication, Problem Solving, Time Management, Leadership, Creativity, Adaptability,
Strategic Thinking, Project Management, Copywriting, Analytics, Collaboration

EDUCATION
B.A. Communications, State University | 2018

References available upon request.`,
  },
  {
    slug: "sample-unquantified",
    createdAt: "2026-11-27T16:40:00.000Z",
    text: `DEV PATEL
Software Engineer
dev.patel@email.com | github.com/devpatel

EXPERIENCE
Software Engineer, Nimbus Labs | 2022 - Present
• Worked on backend services using Node.js and PostgreSQL
• Helped migrate the monolith to microservices
• Responsible for fixing bugs and improving performance
• Participated in code reviews and sprint planning
• Involved in building internal tools for the operations team

Junior Developer, Pixelworks | 2020 - 2022
• Assisted senior engineers with frontend development
• Worked on React components and helped with testing
• Contributed to the design system

SKILLS
JavaScript, TypeScript, React, Node.js, Python, Java, C++, Go, Rust, SQL, MongoDB, Redis,
Docker, Kubernetes, AWS, GCP, Azure, Terraform, GraphQL, REST, Git, Linux, Agile, Scrum,
Machine Learning, Data Science, Blockchain, Web3, Figma, Photoshop, Excel, PowerPoint

EDUCATION
B.Tech Computer Science, Institute of Technology | 2020`,
  },
  {
    slug: "sample-time-traveller",
    createdAt: "2026-11-26T11:05:00.000Z",
    text: `JORDAN LEE
SENIOR OPERATIONS MANAGER

SUMMARY
Dynamic self-starter with extensive experience and a proven track record of excellence.

EXPERIENCE
SENIOR OPERATIONS MANAGER | ACME CORP
• Managed a team
• Oversaw operations
• Improved processes
• Handled budgets

OPERATIONS ASSOCIATE | GLOBEX
• Assisted with daily operations
• Worked on special projects

EDUCATION
MBA, University of Somewhere

SKILLS
Leadership, Management, Operations, Strategy, Excel, PowerPoint, Communication

REFERENCES AVAILABLE UPON REQUEST`,
  },
];

let cache: Report[] | null = null;

export function getSeedReports(): Report[] {
  if (!cache) {
    cache = SAMPLES.map((s) =>
      buildReport({
        slug: s.slug,
        text: s.text,
        tone: "savage",
        createdAt: s.createdAt,
      }),
    );
  }
  return cache;
}

export function getSeedReport(slug: string): Report | null {
  return getSeedReports().find((r) => r.slug === slug) ?? null;
}

export function isSeedSlug(slug: string): boolean {
  return SAMPLES.some((s) => s.slug === slug);
}
