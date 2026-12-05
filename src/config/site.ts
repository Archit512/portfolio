export const siteConfig = {
  name: "Archit Goyal",
  bio: "CSE Undergraduate at MNNIT Allahabad · Federated Learning, Systems & Applied ML",
  description:
    "Engineering project portfolio of Archit Goyal: federated learning, systems and applied ML.",
  githubUsername: process.env.GITHUB_USERNAME || "Archit512",
  portfolioTopic: process.env.GITHUB_PORTFOLIO_TOPIC || "portfolio",
  githubUrl: "https://github.com/Archit512",
  linkedinUrl: "https://www.linkedin.com/in/archit-goyal-b27598374",
  email: "architgoyal3049@gmail.com",
  emailHref: "mailto:architgoyal3049@gmail.com",
  resumeUrl: "/resume.pdf",
} as const;
