import {
  LuCompass, LuCpu, LuNetwork, LuSparkles, LuWorkflow,
} from 'react-icons/lu'

// Profile and case studies are based on TiahMHerantoInfo.md.
export const PORTFOLIO_CONFIG = {
  name: 'TiahM Heranto',
  callsign: 'TMH-787',
  role: 'Technical Solution Consultant',
  tagline: "Bring me the idea, I'll figure out what's possible and build what makes sense",
  introduction: 'Your technical point of contact for IT projects, from the first feasibility assessment to delivery and team training.',
  email: 'mandanianatiaheranto@gmail.com',
  base: 'Antananarivo, Madagascar',
  timeZone: 'UTC+3',
  socials: {
    linkedin: 'https://linkedin.com/in/mandaniaina-tiaheranto-b9a38b393',
    github: 'https://github.com/TiahMHeranto',
  },
  domains: [
    { id: 'Feasibility', code: 'PLAN', desc: 'Define the problem, assess options and scope what to build.' },
    { id: 'Automation', code: 'FLOW', desc: 'Map business processes and automate recurring work.' },
    { id: 'Development', code: 'BUILD', desc: 'Build tailored tools, applications and integrations.' },
    { id: 'Infrastructure', code: 'INFRA', desc: 'Set up the systems and networks your software needs.' },
    { id: 'AI & Training', code: 'AI', desc: 'Integrate AI into practical workflows and teach teams how to use it.' },
  ],
}

export const SERVICES_DATA = [
  {
    id: 'SRV-01', title: 'Idea & Feasibility', icon: LuCompass, tag: 'DISCOVERY',
    desc: 'Bring an idea or an IT problem. I assess technical options, dependencies and trade-offs, then define a scope you can act on.',
    deliverables: ['Feasibility assessment', 'Prototype scope', 'Delivery roadmap'],
  },
  {
    id: 'SRV-02', title: 'Process Modeling & Automation', icon: LuWorkflow, tag: 'WORKFLOWS',
    desc: 'Map how work gets done, identify repeated manual steps and build automations that fit your existing tools.',
    deliverables: ['Process maps', 'Automated workflows', 'System integrations'],
  },
  {
    id: 'SRV-03', title: 'Custom Software Development', icon: LuCpu, tag: 'IMPLEMENTATION',
    desc: 'Turn the agreed scope into a working web app, API or internal tool, from the first prototype through deployment.',
    deliverables: ['Web applications', 'APIs', 'Deployment and handover'],
  },
  {
    id: 'SRV-04', title: 'IT Infrastructure & Networking', icon: LuNetwork, tag: 'SYSTEMS',
    desc: 'Design and set up the infrastructure your tools rely on, including Linux servers, containers, networking and basic hardening.',
    deliverables: ['Infrastructure review', 'Linux & Docker setup', 'Network configuration'],
  },
  {
    id: 'SRV-05', title: 'AI Integration & Training', icon: LuSparkles, tag: 'APPLIED AI',
    desc: 'Choose where AI can help, integrate it into your tools and train your team on prompts, output review and day-to-day use.',
    deliverables: ['AI assistants', 'Workflow integration', 'Hands-on workshops'],
  },
]

export const PROJECTS_DATA = [
  {
    id: 'LOG-01', title: 'Raphia Transformation Platform', client: 'RAMANANDRAIBE Exportation',
    domains: ['Automation', 'Development'], year: '2024',
    summary: 'An end-to-end platform for tracking the transformation of raw raphia into finished products.',
    problem: 'Track production steps, stock and quality across the full transformation process.',
    architecture: 'A Symfony application backed by MySQL.',
    stack: ['Symfony', 'PHP', 'MySQL'],
    outcomes: ['Production workflow and transformation tracking', 'Quality control, inventory and reporting'],
  },
  {
    id: 'LOG-02', title: 'Network Traffic Management', client: 'AUXIMAD',
    domains: ['Infrastructure'], year: '2024',
    summary: 'A desktop application for monitoring, prioritizing and filtering network traffic.',
    problem: 'Give the team visibility into network flows and a way to prioritize traffic.',
    architecture: 'A Python desktop application with a Tkinter interface and network analysis libraries.',
    stack: ['Python', 'Tkinter', 'Network analysis'],
    outcomes: ['Live traffic monitoring and communication analysis', 'Traffic prioritization and torrent flow filtering'],
  },
  {
    id: 'LOG-03', title: 'Madagascar Dilann Tours Website', client: 'Dilann Tours Madagascar',
    domains: ['Development', 'Travel'], year: '2025',
    summary: 'The official responsive website for a Malagasy travel agency.',
    problem: 'Present the agency’s tours and services online across desktop and mobile.',
    architecture: 'React and TypeScript frontend built with Vite and Tailwind CSS.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
    outcomes: ['Published the agency’s official site', 'Showcased tours and services in a responsive layout'],
    link: 'https://dilanntours.com',
    repository: 'https://github.com/TiahMHeranto/madagascar-dilann-tours',
  },
  {
    id: 'LOG-04', title: 'Daiky — Local AI Assistant', client: 'Personal project',
    domains: ['AI', 'Development'], year: '2026', assistant: true,
    summary: 'A local AI assistant designed for privacy-sensitive workflows.',
    problem: 'Explore an AI chat workflow that can run inference locally.',
    architecture: 'Gemma 4 via Ollama, with a FastAPI backend and a React interface using server-sent events.',
    stack: ['Ollama', 'Gemma 4', 'FastAPI', 'React', 'TypeScript'],
    outcomes: ['Real-time streaming and conversation history', 'Multimodal image support in the standalone application'],
  },
  {
    id: 'LOG-05', title: "Kaly’Tao — AI Meal Planning", client: 'Gemmify Madagascar hackathon',
    domains: ['AI', 'Development', 'Automation'], year: '2026',
    summary: 'A mobile app for meal planning around household budgets and available stock.',
    problem: 'Help households choose meals and plan shopping with the ingredients and budget they have.',
    architecture: 'Expo mobile client, FastAPI and SQLite, with a Gemma assistant backed by application tools.',
    stack: ['Expo', 'React Native', 'FastAPI', 'SQLite', 'Ollama'],
    outcomes: ['Meal plans, recipe filtering and shopping lists', 'Assistant uses application tools for prices, stock and distances'],
  },
  {
    id: 'LOG-06', title: 'NovaPedia', client: 'Six-person team project',
    domains: ['Development'], year: '2026',
    summary: 'A collaborative encyclopedia with three reading levels.',
    problem: 'Organize shared articles for readers with different levels of familiarity.',
    architecture: 'React frontend and FastAPI backend with PostgreSQL and authenticated editing.',
    stack: ['React', 'TypeScript', 'FastAPI', 'PostgreSQL'],
    outcomes: ['Three reading modes with puzzles, quizzes and full articles', 'Authenticated article and category editing'],
  },
  {
    id: 'LOG-07', title: 'TiahM Heranto Portfolio', client: 'Personal project',
    domains: ['Development'], year: '2026',
    summary: 'A technical consulting portfolio with a cockpit-style world map and an interactive Daiky assistant.',
    problem: 'Present consulting services, projects and ways to get in touch in one application.',
    architecture: 'React and Vite frontend with a server-side proxy for the portfolio’s Daiky assistant.',
    stack: ['React', 'Vite', 'Tailwind CSS', 'TypeScript'],
    outcomes: ['Spatial navigation, case-study panels and day/night modes', 'Server-side integration for Daiky'],
    link: 'https://tiaheranto.cv',
    repository: 'https://github.com/TiahMHeranto/TiahMHeranto',
  },
  {
    id: 'LOG-08', title: 'Domain Console — Local DNS Setup', client: 'Personal project',
    domains: ['Infrastructure', 'Development'], year: '2026',
    summary: 'A dashboard that routes local development hostnames to services on a Linux workstation.',
    problem: 'Give local services memorable addresses like mydns1.test and manage their routes from one place.',
    architecture: 'Next.js and React with a FastAPI backend. Bash manages hostname resolution through /etc/hosts and reverse proxy routes through Nginx. The app runs with Docker Compose.',
    stack: ['Next.js', 'FastAPI', 'Nginx', 'React', 'TypeScript', 'Bash', 'OpenSSL', 'xterm', 'Docker Compose'],
    outcomes: [
      'Create, edit, pause, resume or delete hostname-to-port mappings.',
      'Enable local HTTPS with a self-signed certificate for each hostname.',
      'Search, filter and sort routes, then copy hostnames with one click.',
      'Enable or disable all managed routes while preserving saved mappings.',
      'Authorize host changes through sudo, validate the Nginx configuration and roll back failed changes.',
    ],
    repository: 'https://github.com/TiahMHeranto/DNS_setup',
  },
]

export const SKILLS_MATRIX = [
  { category: 'Development', code: 'DEV', items: ['React, Next.js, TypeScript', 'FastAPI, Symfony, Express', 'PostgreSQL, MySQL, SQLite', 'React Native, Expo'] },
  { category: 'Infrastructure', code: 'INFRA', items: ['Linux (Debian / Ubuntu)', 'Docker, Nginx, VPS administration', 'VMware and VirtualBox', 'Bash, Git and GitHub'] },
  { category: 'AI & Data', code: 'AI', items: ['Ollama and Gemma', 'Retrieval-augmented generation', 'Prompt engineering and fine-tuning', 'Multimodal AI and tool-based assistants'] },
  { category: 'Networking & Security', code: 'NET', items: ['TCP/IP, DNS and DHCP', 'VLANs and routing', 'Traffic analysis and filtering', 'System hardening and monitoring'] },
]

export const EXPERIENCE_LOG = [
  { id: 'EXP-01', role: 'Automation and Data Science Intern', org: 'IngeData', period: 'NOV 2026 — PRESENT', sector: 'Automation & data science', highlights: [] },
  { id: 'EXP-02', role: 'Full Stack Developer', org: 'Dilann Tours Madagascar', period: 'SEP 2025', sector: 'Travel', highlights: ['Developed the agency’s official website with React and Express.'] },
  { id: 'EXP-03', role: 'Full Stack Developer', org: 'RAMANANDRAIBE Exportation', period: 'AUG 2024', sector: 'Production workflows', highlights: ['Built a Symfony and MySQL platform to manage and track raw raphia through to finished products.'] },
  { id: 'EXP-04', role: 'Network Development & Security', org: 'AUXIMAD', period: 'JUN 2024', sector: 'Networking & security', highlights: ['Built a Python and Tkinter traffic management tool.', 'Implemented traffic prioritization and filtering and analyzed network communications.'] },
  { id: 'EXP-05', role: 'Client Technical Advisor', org: 'CANAL+ International', period: 'NOV 2023 — FEB 2024', sector: 'Technical support', highlights: ['Managed client requests and provided technical support for the Caribbean and Réunion Island.'] },
]

export const EDUCATION_DATA = [
  { type: 'MASTER 1', title: 'Computer Science — Artificial Intelligence', issuer: 'ENI Fianarantsoa', year: '2026 — PRESENT', code: 'EDU-M1', detail: 'Track in Connected Objects & Cybersecurity.' },
  { type: 'BACHELOR’S', title: 'System Administration and Networks', issuer: 'E-media Madagascar', year: '2022 — 2024', code: 'EDU-BSC' },
  { type: 'TRAINING', title: 'Theoretical Aircraft Piloting (CPL-A)', issuer: 'ENEAM, Ivato', year: '2021', code: 'EDU-CPL' },
  { type: 'BACCALAUREATE', title: 'Scientific Series C', issuer: 'Ny Sekolintsika', year: '2020', code: 'EDU-BAC' },
]

export const AWARDS_DATA = [
  {
    id: 'AWD-01', code: '1ST PLACE', title: 'Madagascar Data Science Regional Hackathon',
    issuer: 'Hack4Dev & SakaITany', year: 'NOV 2026', domain: 'DATA SCIENCE',
    summary: 'First place for predicting building age from Landsat imagery.',
    citation: 'The project used machine learning, classification and transfer learning. The event took place at Arato Fianarantsoa.',
  },
  {
    id: 'AWD-02', code: 'PRIX COUP DE CŒUR', title: 'Orange Ainga Data Idéathon',
    issuer: 'Orange Digital Center & IngeData', domain: 'DATA INNOVATION',
    summary: 'Prix coup de cœur for an innovative data-driven solution.',
  },
]
