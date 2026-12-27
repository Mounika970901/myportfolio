import bcrypt from 'bcrypt';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { Project } from '../models/Project.js';
import { Education } from '../models/Education.js';
import { Experience } from '../models/Experience.js';
import { Settings } from '../models/Settings.js';

/**
 * Idempotent seed script strictly populated from Peethani Mounika's resume details.
 * No invented certifications, GitHub links, live demos, or unstated technologies.
 */
async function seed() {
  await connectDB();

  // 1. Seed or verify Admin account from environment variables
  if (env.adminEmail && env.adminPassword) {
    const existingAdmin = await Admin.findOne({ email: env.adminEmail });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(env.adminPassword, 12);
      await Admin.create({
        email: env.adminEmail,
        name: 'Peethani Mounika',
        passwordHash,
        role: 'admin',
      });
      console.log(`[seed] Created admin account: ${env.adminEmail}`);
    } else {
      console.log(`[seed] Admin account already exists: ${env.adminEmail} (skipped)`);
    }
  } else {
    console.warn('[seed] ADMIN_EMAIL or ADMIN_PASSWORD not set in server/.env — skipped admin initialization.');
  }

  // 2. Seed Settings singleton
  const existingSettings = await Settings.findOne({ key: 'site' });
  if (!existingSettings) {
    await Settings.create({
      key: 'site',
      fullName: 'Peethani Mounika',
      headline: 'Building thoughtful software with clarity, curiosity, and care.',
      subheadline:
        'B.Tech Information Technology graduate · Software development, web technologies, and continuous learning.',
      about:
        'I am a motivated and detail-oriented B.Tech Information Technology graduate with an interest in software development, coding, and learning new technologies.\n\nI enjoy working on projects, collaborating with teams, solving problems, and continuously improving my technical skills. I have experience leading academic project teams and participating in college events.',
      availabilityLabel: 'Open to Software Roles',
      email: 'mounika120613@gmail.com',
      phone: '9100999616',
      location: 'Hyderabad, Telangana, India',
      githubUrl: '',
      linkedinUrl: '',
      accentColor: '#9A3B26',
      skills: [
        { category: 'Programming Language', items: ['Python'] },
        { category: 'Web Development', items: ['HTML', 'CSS', 'JavaScript'] },
        { category: 'Database', items: ['SQL'] },
        {
          category: 'Soft Skills',
          items: ['Communication', 'Leadership', 'Time Management', 'Teamwork'],
        },
      ],
      languages: [
        { name: 'English', proficiency: 'Professional' },
        { name: 'Telugu', proficiency: 'Native' },
        { name: 'Hindi', proficiency: 'Working Proficiency' },
      ],
      seoTitle: 'Peethani Mounika — Software Developer Portfolio',
      seoDescription:
        'Personal portfolio of Peethani Mounika, B.Tech Information Technology graduate based in Hyderabad, Telangana.',
    });
    console.log('[seed] Created default site settings.');
  } else {
    console.log('[seed] Site settings already exist (skipped).');
  }

  // 3. Seed verified Projects (strictly no fabricated technologies/URLs)
  const initialProjects = [
    {
      title: 'SMS Spam Detection System',
      slug: 'sms-spam-detection-system',
      summary:
        'Machine learning model developed to detect spam messages using TF-IDF and RNN on the UCI dataset.',
      description:
        'Developed a machine learning model to detect spam messages using TF-IDF and RNN. The project covered data preprocessing, model training, and model evaluation using the UCI dataset.',
      technologies: [],
      features: [
        'Data preprocessing',
        'Model training using TF-IDF and RNN',
        'Model evaluation',
        'Built with the UCI dataset',
      ],
      role: 'Team Leader',
      contribution:
        'Led the academic project team by assigning roles and responsibilities, managing project timelines, facilitating collaboration, supporting problem-solving, and preparing presentations for final evaluations.',
      category: 'Academic Project',
      githubLink: '',
      liveDemoLink: '',
      displayOrder: 0,
      isFeatured: true,
      isPublished: true,
    },
    {
      title: 'Online Job Portal',
      slug: 'online-job-portal',
      summary:
        'Job portal connecting recruiters and job seekers with authentication, job postings, and resume upload.',
      description:
        'Created a job portal connecting recruiters and job seekers with essential features including user authentication, job postings, and resume upload.',
      technologies: [],
      features: [
        'User authentication',
        'Job postings',
        'Resume upload',
      ],
      role: 'Team Leader',
      contribution:
        'Led the academic project team by assigning roles and responsibilities, managing project timelines, facilitating collaboration, supporting problem-solving, and preparing presentations for final evaluations.',
      category: 'Academic Project',
      githubLink: '',
      liveDemoLink: '',
      displayOrder: 1,
      isFeatured: true,
      isPublished: true,
    },
  ];

  for (const proj of initialProjects) {
    const exists = await Project.findOne({ slug: proj.slug });
    if (!exists) {
      await Project.create(proj);
      console.log(`[seed] Created project: ${proj.title}`);
    } else {
      console.log(`[seed] Project already exists: ${proj.title} (skipped)`);
    }
  }

  // 4. Seed verified Education
  const existingEduCount = await Education.countDocuments();
  if (existingEduCount === 0) {
    await Education.insertMany([
      {
        qualification: 'B.Tech in Information Technology',
        institution: 'Malla Reddy Institute of Technology & Science, Hyderabad',
        affiliation: 'Affiliated to JNTUH',
        location: 'Hyderabad, Telangana',
        year: 'Passed out: 2026',
        grade: 'CGPA: 8.3',
        displayOrder: 0,
        isPublished: true,
      },
      {
        qualification: 'Intermediate (MPC)',
        institution: 'Telangana State Residential Junior College',
        affiliation: '',
        location: 'Telangana',
        year: '',
        grade: 'Marks: 918/1000',
        displayOrder: 1,
        isPublished: true,
      },
      {
        qualification: 'SSC',
        institution: 'Life Line High School',
        affiliation: '',
        location: 'Telangana',
        year: '',
        grade: 'CGPA: 10.0',
        displayOrder: 2,
        isPublished: true,
      },
    ]);
    console.log('[seed] Created 3 education records.');
  } else {
    console.log('[seed] Education records already exist (skipped).');
  }

  // 5. Seed verified Experience & Leadership
  const existingExpCount = await Experience.countDocuments();
  if (existingExpCount === 0) {
    await Experience.insertMany([
      {
        title: 'Team Leader – Academic Projects',
        organization: 'Malla Reddy Institute of Technology & Science (MRITS)',
        period: 'Academic Projects',
        type: 'leadership',
        description:
          'Led student teams across two core academic projects from planning through final evaluation.',
        responsibilities: [
          'Assigned roles and responsibilities',
          'Managed project timelines',
          'Facilitated collaboration',
          'Supported problem-solving',
          'Prepared presentations for final evaluations',
        ],
        relatedItems: ['SMS Spam Detection System', 'Online Job Portal'],
        displayOrder: 0,
        isPublished: true,
      },
      {
        title: 'Volunteer – College Events & Functions',
        organization: 'Malla Reddy Institute of Technology & Science (MRITS)',
        period: 'College Activities',
        type: 'volunteer',
        description:
          'Actively contributed to planning and coordinating campus-wide cultural, technical, and annual events.',
        responsibilities: [
          'Participated in organizing cultural festivals',
          'Helped organize technical fests',
          'Participated in annual functions',
        ],
        relatedItems: [],
        displayOrder: 1,
        isPublished: true,
      },
    ]);
    console.log('[seed] Created 2 experience & leadership records.');
  } else {
    console.log('[seed] Experience records already exist (skipped).');
  }

  // Note: Certifications intentionally NOT seeded because none were provided in the resume.
  console.log('[seed] Certifications left empty (none provided in resume).');
  console.log('[seed] Done.');
}

seed()
  .catch((err) => {
    console.error('[seed] Error:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });

