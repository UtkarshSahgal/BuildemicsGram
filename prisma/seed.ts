/**
 * Sample data so the directory isn't empty. Every person, school, mentor and
 * project below is FICTIONAL. Safe to re-run: profiles are upserted by email.
 * Run with: npm run db:seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

type R = { title: string; summary: string; mentor?: string };
type P = { title: string; description: string; url?: string };
type Seed = {
  name: string;
  school: string;
  grade: string;
  headline: string;
  featured: boolean;
  hideSchool?: boolean;
  skills: string[];
  subjects: string[];
  research: R[];
  projects: P[];
};

const seeds: Seed[] = [
  {
    name: "Aanya Krishnan",
    school: "Lakeview Senior Secondary",
    grade: "Grade 12",
    featured: true,
    headline:
      "Studies how microplastics move through urban lakes, using water-sample data and Python.",
    skills: [
      "Python",
      "Data analysis",
      "Matplotlib",
      "Lab safety",
      "Scientific writing",
    ],
    subjects: ["Environmental science", "Chemistry", "Statistics"],
    research: [
      {
        title: "Microplastic transport in urban lakes",
        mentor: "Dr. R. Menon",
        summary:
          "Collected and analysed water samples from three lakes and modelled how plastic fragments concentrate near drains after rainfall.",
      },
    ],
    projects: [
      {
        title: "Lake Watch dashboard",
        description:
          "A small web dashboard that plots community water-quality readings over time.",
      },
    ],
  },
  {
    name: "Rohan Deshmukh",
    school: "Greenfield International School",
    grade: "Grade 11",
    featured: true,
    headline:
      "Builds machine learning models for early crop-disease detection from leaf photos.",
    skills: ["Python", "PyTorch", "Computer vision", "Git"],
    subjects: ["Machine learning", "Agriculture", "Biology"],
    research: [
      {
        title: "Leaf disease classification on low-cost phones",
        mentor: "Dr. S. Iyer",
        summary:
          "Trained a compact image classifier and compared accuracy against model size so it can run offline on budget phones.",
      },
    ],
    projects: [
      {
        title: "FieldScan prototype",
        description:
          "Mobile-friendly demo that labels common tomato leaf diseases from a photo.",
      },
    ],
  },
  {
    name: "Meera Pillai",
    school: "St. Anselm's High School",
    grade: "Grade 10",
    featured: true,
    hideSchool: true,
    headline:
      "Researches low-cost water filtration materials and tests them against real samples.",
    skills: [
      "Lab techniques",
      "Excel",
      "Data visualisation",
      "Public speaking",
    ],
    subjects: ["Chemistry", "Water quality", "Sustainability"],
    research: [
      {
        title: "Comparing natural filter materials",
        mentor: "Dr. A. Bhatt",
        summary:
          "Tested sand, charcoal and coconut-shell layers for turbidity reduction across 40 trials.",
      },
    ],
    projects: [],
  },
  {
    name: "Kabir Sethi",
    school: "Riverside Public School",
    grade: "Grade 11",
    featured: false,
    headline:
      "Embedded-systems tinkerer who builds sensor-based devices for home and school.",
    skills: ["Arduino", "C++", "Soldering", "3D printing"],
    subjects: ["Electronics", "Physics"],
    research: [],
    projects: [
      {
        title: "Smart attendance beacon",
        description:
          "Bluetooth beacon that logs classroom attendance without paper registers.",
      },
      {
        title: "Desk air-quality monitor",
        description:
          "Measures CO2 and temperature and shows a colour-coded warning light.",
      },
    ],
  },
  {
    name: "Ishita Rao",
    school: "Maple Grove Academy",
    grade: "Grade 9",
    featured: false,
    headline:
      "Young coder making educational games and learning web development.",
    skills: ["JavaScript", "HTML/CSS", "Scratch", "Game design"],
    subjects: ["Computer science", "Mathematics"],
    research: [],
    projects: [
      {
        title: "Fraction Quest",
        description:
          "A browser game that teaches fractions through puzzle levels.",
      },
    ],
  },
  {
    name: "Arjun Malhotra",
    school: "Hillcrest Senior School",
    grade: "Grade 12",
    featured: false,
    headline:
      "Interested in climate modelling and open data for city heat mapping.",
    skills: ["Python", "Pandas", "GIS basics", "Data analysis"],
    subjects: ["Climate science", "Geography", "Statistics"],
    research: [
      {
        title: "Neighbourhood temperature differences",
        summary:
          "Compared surface temperature readings across green and paved areas using public satellite data.",
      },
    ],
    projects: [
      {
        title: "Heat map explorer",
        description:
          "Interactive map showing temperature gaps across city wards.",
      },
    ],
  },
  {
    name: "Sana Qureshi",
    school: "Oakwood International",
    grade: "Grade 11",
    featured: false,
    headline:
      "Explores how language models handle regional languages and writes about the findings.",
    skills: ["Python", "NLP", "Technical writing", "Prompt design"],
    subjects: ["Linguistics", "Artificial intelligence"],
    research: [],
    projects: [
      {
        title: "Regional language test set",
        description:
          "Hand-built set of 200 questions in three languages for checking chatbot accuracy.",
      },
    ],
  },
  {
    name: "Dev Anand Nair",
    school: "Sunrise Public School",
    grade: "Grade 10",
    featured: false,
    headline:
      "Robotics club lead building line-following and obstacle-avoiding robots.",
    skills: ["Robotics", "Arduino", "Teamwork", "CAD"],
    subjects: ["Robotics", "Physics"],
    research: [],
    projects: [
      {
        title: "Maze-solving robot",
        description:
          "Robot that maps and solves a maze using ultrasonic sensors.",
      },
    ],
  },
  {
    name: "Tara Bhandari",
    school: "Cedar Hills School",
    grade: "Grade 12",
    featured: false,
    headline:
      "Biology student studying gut-health claims in popular nutrition advice.",
    skills: ["Literature review", "Statistics", "R", "Critical thinking"],
    subjects: ["Biology", "Health science", "Statistics"],
    research: [
      {
        title: "Evidence behind probiotic claims",
        summary:
          "Reviewed 25 published studies and summarised how strong the evidence is for common marketing claims.",
      },
    ],
    projects: [],
  },
  {
    name: "Naman",
    school: "City Montessori School",
    grade: "Grade 12",
    featured: false,
    headline:
      "Builds machine learning models for early crop-disease detection from leaf photos.",
    skills: ["Python", "PyTorch", "Computer vision", "Git"],
    subjects: ["Machine learning", "Agriculture", "Biology"],
    research: [
      {
        title: "Leaf disease classification on low-cost phones",
        mentor: "Dr. S. Iyer",
        summary:
          "Trained a compact image classifier and compared accuracy against model size so it can run offline on budget phones.",
      },
    ],
    projects: [
      {
        title: "FieldScan prototype",
        description:
          "Mobile-friendly demo that labels common tomato leaf diseases from a photo.",
      },
    ],
  },
];

async function main() {
  for (const [i, s] of seeds.entries()) {
    const email = `sample-student-${i + 1}@example.invalid`; // .invalid can never be a real address
    const slug = `${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-sample`;
    const user = await db.user.upsert({
      where: { email },
      update: {},
      create: { email, name: s.name },
    });

    const data = {
      slug,
      name: s.name,
      school: s.school,
      grade: s.grade,
      headline: s.headline,
      skills: s.skills,
      subjects: s.subjects,
      research: s.research,
      projects: s.projects,
      links: [],
      hideSchool: s.hideSchool ?? false,
      isFeaturedResearcher: s.featured,
      consentPublic: true,
      consentAt: new Date(),
      published: true,
    };
    await db.profile.upsert({
      where: { userId: user.id },
      update: data,
      create: { userId: user.id, ...data },
    });
  }
  console.log(`Seeded ${seeds.length} sample profiles.`);
}

main().finally(() => db.$disconnect());
