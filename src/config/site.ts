export const siteConfig = {
  name: "Archit Goyal",
  bio: "CSE Undergraduate at MNNIT Allahabad · Machine Learning, Computer Vision & Optimization",
  description: "Personal website of Archit Goyal: machine learning, computer vision and optimization.",
  githubUsername: process.env.GITHUB_USERNAME || "Archit512",
  portfolioTopic: process.env.GITHUB_PORTFOLIO_TOPIC || "portfolio",
  githubUrl: "https://github.com/Archit512",
  linkedinUrl: "https://www.linkedin.com/in/archit-goyal-b27598374",
  email: "archit.g2006@gmail.com",
  emailHref: "mailto:archit.g2006@gmail.com",
  resumeUrl: "/resume.pdf",
} as const;
