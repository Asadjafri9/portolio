export const destinations = [
  { id: 'about', title: 'The story', place: 'Hall of beginnings', number: '01', x: -16, z: 11, approach: [-11, 8], height: 5.8, color: '#e9bc80', atmosphere: '#19262b' },
  { id: 'projects', title: 'Selected work', place: 'The living gallery', number: '02', x: -15, z: -12, approach: [-11, -8], height: 5.8, color: '#8ff0cf', atmosphere: '#10282e' },
  { id: 'experience', title: 'The journey', place: 'The foundry', number: '03', x: 0, z: -17, approach: [0, -12], height: 5.8, color: '#f8aa76', atmosphere: '#25232a' },
  { id: 'skills', title: 'The toolkit', place: 'The engine room', number: '04', x: 16, z: -9, approach: [11, -6], height: 5.8, color: '#9bbdf9', atmosphere: '#142237' },
  { id: 'contact', title: 'Say hello', place: 'The observatory', number: '05', x: 17, z: 10, approach: [11, 7], height: 5.8, color: '#f3dca7', atmosphere: '#1e2b31' }
];
export const projects = [
  {
    name: 'SkillPrep', category: 'AI INTERVIEW PRACTICE', image: 'skillprep.jpg',
    description: 'Real-time voice interviews with Gemini Live over WebSockets, plus feedback and performance analysis from DeepSeek via OpenRouter, with configurable interview durations.',
    tags: ['Next.js', 'TypeScript', 'FastAPI', 'MongoDB', 'Gemini Live'],
    live: 'https://skillprep.tech'
  },
  {
    name: 'KhataLens', category: 'AI × FINTECH', image: 'khatalens.jpg',
    description: 'Photograph a handwritten ledger and Gemini OCR extracts structured financial data. RAG-based semantic search then answers questions in English and Roman Urdu.',
    tags: ['FastAPI', 'PostgreSQL', 'React', 'TypeScript', 'Gemini', 'RAG'],
    live: 'https://khatalens-virid.vercel.app', code: 'https://github.com/Asadjafri9/KhataLens'
  },
  {
    name: 'AI Voice Receptionist', category: 'VOICE AGENT · HVAC', image: 'voice-dashboard.jpg',
    description: 'A 24/7 Vapi receptionist that answers calls, verifies service-area zip codes, books appointments and saves transcripts, with an admin dashboard for calls, customers and availability.',
    tags: ['Vapi', 'AI Voice Agents', 'Admin Dashboard'],
    live: 'https://www.youtube.com/watch?v=C-Yv8FLzbME', liveTitle: 'Watch demo'
  }
];
export const exhibits = {
  projects: projects.map((project, index) => ({ ...project, id: `project-${index}`, title: project.name, subtitle: project.category, image: `../images/projects/${project.image}`, links: [{ title: project.liveTitle || 'Visit project', href: project.live }, ...(project.code ? [{ title: 'Source code', href: project.code }] : [])] })),
  about: [
    { id: 'introduction', title: 'Hi, I’m Asad.', subtitle: 'ENGINEER BY TRAINING. COMPETITOR BY HABIT.', description: 'Computer Science student at FAST NUCES, Karachi, and Software Developer at Neospark Solutions. I build production backend, full-stack and AI systems: voice agents, RAG, OCR and multi-tenant SaaS. Clean architecture, honest performance, and software people actually use.', image: '../images/profile.jpg' },
    { id: 'icpc', title: 'ICPC Bronze', subtitle: 'ICPC ASIA REGIONAL 2026', description: 'A bronze medal at the ICPC Asia Regional. Time pressure, algorithms, and the discipline of finding a better solution.' },
    { id: 'problems', title: '700+ problems', subtitle: 'LEETCODE × CODEFORCES', description: 'Hundreds of data structures and algorithms problems solved. A practice of breaking hard problems into clear, testable steps.' },
    { id: 'competitions', title: 'Built to compete.', subtitle: 'IBA PRO BATTLE / FAST CODER’S CUP', description: 'Winner of the Vibe Coding Competition at IBA Pro Battle 2026, and three-time runner-up at FAST Coder’s Cup in 2024, 2025 and 2026.' },
    { id: 'education', title: 'FAST NUCES', subtitle: 'BS COMPUTER SCIENCE / 2023–2027', description: 'FAST National University of Computer & Emerging Sciences, Karachi.' }
  ],
  experience: [
    { id: 'developer', title: 'Software Developer', subtitle: 'NEOSPARK SOLUTIONS / JUN 2026–PRESENT', description: 'Australia (remote). MasterOwl: adaptive exam-prep workflows, interactive Science Labs and a Chrome MV3 extension. DonationSpark.AI: a multi-tenant SaaS with tenant-isolated data, Stripe and PayPal payments, bank reconciliation and Xero integration.', links: [{ title: 'Neospark Solutions', href: 'https://neospark.com.au/' }, { title: 'MasterOwl', href: 'https://masterowl.com.au/' }, { title: 'DonationSpark.AI', href: 'https://donationspark-public.pages.dev/' }] },
    { id: 'automation', title: '8h → under 1h', subtitle: 'CHARITY ONBOARDING, AUTOMATED', description: 'Charity onboarding once took eight hours of manual processing. With Apify, web scraping, database provisioning and Railway deployments, it now runs automatically in under an hour.' },
    { id: 'internship', title: 'Where it started.', subtitle: 'SOFTWARE DEVELOPMENT INTERN / NOV 2025–JUN 2026', description: 'Built Translo, an AI document translation platform: parallel processing, page-aware OCR, ordered merging, resumable batch workflows with pause, resume, cancel and retry, and Stripe-based usage billing.', links: [{ title: 'Translo', href: 'https://translo.ai/' }] }
  ],
  skills: [
    { id: 'languages', title: 'The foundations.', subtitle: 'LANGUAGES', description: 'Tools for clear thinking and reliable implementation.', tags: ['Python', 'C++', 'TypeScript', 'JavaScript', 'SQL'] },
    { id: 'backend', title: 'From idea to product.', subtitle: 'BACKEND', description: 'The frameworks and protocols behind production services.', tags: ['FastAPI', 'Flask', 'REST APIs', 'WebSockets', 'SSE', 'Authentication', 'Multi-tenant SaaS'] },
    { id: 'ai', title: 'A little intelligence.', subtitle: 'AI / ML', description: 'Agents, voice, retrieval and model integration.', tags: ['AI Agents', 'Voice Agents (Vapi)', 'MCP', 'RAG', 'LLM Applications', 'OpenAI', 'Anthropic', 'Gemini', 'DeepSeek', 'OCR'] },
    { id: 'infrastructure', title: 'Built to hold up.', subtitle: 'DATA & CLOUD', description: 'Persistence, caching, containers, and deployment.', tags: ['PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'Railway', 'Azure Blob Storage'] },
    { id: 'tools', title: 'The daily drivers.', subtitle: 'FRONTEND & TOOLS', description: 'Tools I work with to research, build, debug, and ship.', tags: ['React', 'Next.js', 'Git', 'Postman', 'Claude Code', 'Codex', 'Cursor'] }
  ],
  contact: [
    { id: 'email', title: 'Let’s build something.', subtitle: 'OPEN TO OPPORTUNITIES', description: 'Full-time roles, freelance projects, and collaborations. Based in Karachi, open to working remotely worldwide. My inbox is open: s.asadjafri9@gmail.com', links: [{ title: 'Write an email', href: 'mailto:s.asadjafri9@gmail.com' }] },
    { id: 'github', title: 'Under the hood.', subtitle: 'GITHUB / ASADJAFRI9', description: 'Explore my code, projects, and the things I am building.', links: [{ title: 'Open GitHub', href: 'https://github.com/Asadjafri9' }] },
    { id: 'linkedin', title: 'Make a connection.', subtitle: 'LINKEDIN', description: 'Connect with me professionally at /s-m-asadjafri.', links: [{ title: 'Open LinkedIn', href: 'https://linkedin.com/in/s-m-asadjafri' }] },
    { id: 'resume', title: 'The formal version.', subtitle: 'RESUME / PDF', description: 'My experience, education, skills, and projects in one document. No forms, no sign-up.', links: [{ title: 'Open resume PDF', href: '../Asad_Jafri_Resume.pdf' }] },
    { id: 'phone', title: 'A real conversation.', subtitle: 'KARACHI, PAKISTAN', description: 'Reach me at +92 336 3066119.', links: [{ title: 'Call Asad', href: 'tel:+923363066119' }] }
  ]
};
const tags = items => `<div class="tags">${items.map(item => `<span>${item}</span>`).join('')}</div>`;
const external = (href, title) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`;
export const panels = {
  about: () => `
    <div class="panel-header"><div><h2 id="detail-title">Engineer by training.<br><em>Competitor by habit.</em></h2></div><img class="portrait" src="../images/profile.jpg" alt="Asad Jafri — illustrated portrait"></div>
    <p class="panel-lead">I'm Asad Jafri, a Computer Science student at FAST NUCES, Karachi. I work at the intersection of competitive programming and product engineering: building backend, full-stack and AI systems that survive production.</p>
    <p class="panel-lead">At Neospark Solutions, I build production backend, full-stack and AI systems for Western clients: exam-prep platforms, multi-tenant SaaS with payments, and AI document translation. I care about clean architecture, honest performance numbers, and software that people actually use. Based in Karachi; open to remote collaborations worldwide.</p>
    <div class="fact-grid"><div class="fact"><strong>700+</strong><span>DSA problems solved<br>LeetCode × Codeforces</span></div><div class="fact"><strong>ICPC Bronze</strong><span>Asia Regional 2026<br>medalist</span></div><div class="fact"><strong>Winner</strong><span>Vibe Coding Competition<br>IBA Pro Battle 2026</span></div><div class="fact"><strong>3× Runner-up</strong><span>FAST Coder’s Cup<br>2024, 2025 &amp; 2026</span></div></div>
    <h3 class="panel-subtitle">THE ACADEMIC BACKBONE</h3>
    <div class="education-row"><div>BS Computer Science<small>FAST National University of Computer &amp; Emerging Sciences, Karachi</small></div><span>2023 — 2027</span></div>`,
  projects: () => `
    <h2 id="detail-title">Less talk.<br><em>More shipped.</em></h2><p class="panel-lead">Three projects: voice interviews, a voice receptionist, and OCR for handwritten ledgers. Step inside any of them.</p>
    <div class="project-grid">${projects.map((project, index) => `<article class="project-card"><a class="project-image" href="${project.live}" target="_blank" rel="noopener noreferrer" aria-label="Visit ${project.name}"><img src="../images/projects/${project.image}" alt="${project.name} application screenshot" loading="lazy" width="640" height="360"></a><div class="project-copy"><span class="project-number">0${index + 1} / ${project.category}</span><h3>${project.name}</h3><p>${project.description}</p>${tags(project.tags)}<div class="project-links">${external(project.live, project.liveTitle || 'Visit project')}${project.code ? external(project.code, 'Source code') : ''}</div></div></article>`).join('')}</div>`,
  experience: () => `
    <h2 id="detail-title">A little further.<br><em>Every day.</em></h2><p class="panel-lead">Production systems, real users, measurable outcomes. My journey from extending live applications to owning backend features from concept to release.</p>
    <div class="timeline"><article><time>JUN 2026 — PRESENT</time><h3>Software Developer</h3><p>${external('https://neospark.com.au/', 'Neospark Solutions')} · Australia, remote</p><ul><li>${external('https://masterowl.com.au/', 'MasterOwl')}: adaptive exam-preparation workflows on React, TypeScript, FastAPI, PostgreSQL, MongoDB and LLM APIs, plus interactive Science Labs and Worlds packaged as a Chrome MV3 extension.</li><li>${external('https://donationspark-public.pages.dev/', 'DonationSpark.AI')}: a multi-tenant SaaS with tenant-isolated data, Stripe and PayPal payments, bank reconciliation, Xero integration and production financial workflows.</li></ul><div class="impact"><strong>8 hours → under 1 hour</strong><p>Charity onboarding, automated with Apify, web scraping, database provisioning and Railway deployments.</p></div></article>
    <article><time>NOV 2025 — JUN 2026</time><h3>Software Development Intern</h3><p>${external('https://neospark.com.au/', 'Neospark Solutions')} · Australia, remote</p><ul><li>${external('https://translo.ai/', 'Translo')}: an AI document translation platform on Flask, OpenAI, Anthropic, Gemini, MongoDB, Azure Blob Storage, OCR and SSE, with parallel processing, retry handling, page-aware OCR, ordered merging and token tracking.</li><li>Resumable batch processing and AI review workflows (pause, resume, cancel, retry), DOCX/HTML review, page alignment and Stripe-based usage billing.</li></ul></article></div>`,
  skills: () => `
    <h2 id="detail-title">The right tool.<br><em>Not every tool.</em></h2><p class="panel-lead">Chosen for shipping speed. Kept for reliability. These are the technologies I use to turn ideas into things people can actually use.</p>
    <div class="skills-grid">${[
      ['Languages', ['Python', 'C++', 'TypeScript', 'JavaScript', 'SQL']],
      ['Backend', ['FastAPI', 'Flask', 'REST APIs', 'WebSockets', 'SSE', 'Authentication', 'Multi-tenant SaaS']],
      ['AI / ML', ['AI Agents', 'Voice Agents (Vapi)', 'MCP', 'RAG', 'LLM Applications', 'OpenAI', 'Anthropic', 'Gemini', 'DeepSeek', 'OCR']],
      ['Data & cloud', ['PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'Railway', 'Azure Blob Storage']],
      ['Frontend & tools', ['React', 'Next.js', 'Git', 'Postman', 'Claude Code', 'Codex', 'Cursor']]
    ].map(([name, items]) => `<section class="skill-group"><h3>${name}</h3>${tags(items)}</section>`).join('')}</div>`,
  contact: () => `
    <h2 id="detail-title">Something in mind?<br><em>Let's make it real.</em></h2><p class="panel-lead">Open to full-time roles, freelance projects, and collaborations. Backend systems, AI products, or a competitive team: my inbox is open.</p>
    <div class="contact-list"><a class="contact-row" href="mailto:s.asadjafri9@gmail.com"><div><strong>Drop me a line</strong><small>s.asadjafri9@gmail.com</small></div><span>↗</span></a><a class="contact-row" href="https://linkedin.com/in/s-m-asadjafri" target="_blank" rel="noopener noreferrer"><div><strong>Connect on LinkedIn</strong><small>/s-m-asadjafri</small></div><span>↗</span></a><a class="contact-row" href="https://github.com/Asadjafri9" target="_blank" rel="noopener noreferrer"><div><strong>Look under the hood</strong><small>github.com/Asadjafri9</small></div><span>↗</span></a><a class="contact-row" href="tel:+923363066119"><div><strong>Give me a call</strong><small>+92 336 3066119</small></div><span>↗</span></a><a class="contact-row" href="../Asad_Jafri_Resume.pdf" download="Asad_Jafri_Resume.pdf"><div><strong>The formal introduction</strong><small>Download my resume · PDF</small></div><span>↓</span></a></div>`
};
