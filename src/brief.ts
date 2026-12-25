// The brief's questions and rules, shared by the form (src/components/BriefForm.tsx)
// and the Worker that receives it (worker/index.ts).

export const needs = {
  custom: 'A custom system',
  application: 'A ready-made application',
  unsure: 'I’m not sure yet',
} as const;

export const organizations = {
  school: 'School or university',
  government: 'Local government or public office',
  health: 'Clinic or health office',
  business: 'Business',
  community: 'Online community or creator',
  other: 'Something else',
} as const;

export const timelines = {
  soon: 'Within a month',
  quarter: 'In 1 to 3 months',
  later: 'Later than 3 months',
  unsure: 'I’m not sure',
} as const;

export const budgets = {
  under50: 'Under ₱50,000',
  to150: '₱50,000 to ₱150,000',
  to500: '₱150,000 to ₱500,000',
  over500: 'Above ₱500,000',
  unsure: 'I’m not sure',
} as const;

/** Questions answered in the visitor's own words. `short` is the heading used in the email. */
export const questions = {
  problem: {
    ask: 'What’s going wrong, or taking too long?',
    short: 'The problem',
    example: 'Enrollment forms are on paper, so finding one student’s record can take an hour.',
  },
  workflow: {
    ask: 'How is it done today, step by step?',
    short: 'How it’s done today',
    example: 'Parents fill in a form, the registrar types it into Excel, and each adviser gets a printed list.',
  },
  users: {
    ask: 'Who would use the system, and for what?',
    short: 'Who would use it',
    example: 'Two registrars add records, 30 advisers look up their own class, and the principal reads reports.',
  },
  essentials: {
    ask: 'What must it do from day one?',
    short: 'Must do from day one',
    example: 'Enroll a student, find a record by name, and print a class list.',
  },
  extras: {
    ask: 'What can wait, or isn’t needed at all?',
    short: 'Can wait, or not needed',
    example: 'Text message reminders can come later. Payroll isn’t part of this.',
  },
  reports: {
    ask: 'Which reports or lists do you need from it?',
    short: 'Reports and lists',
    example: 'A daily enrollment count, and unpaid balances for each grade level.',
  },
  existing: {
    ask: 'What do you use now, and is there data to bring over?',
    short: 'Current tools and data',
    example: 'Three years of Excel files, around 2,000 records.',
  },
  connections: {
    ask: 'Does it need to connect to anything else?',
    short: 'Connections',
    example: 'Our website, GCash payments, or a text message service.',
  },
  setting: {
    ask: 'Where will people use it, and on what devices?',
    short: 'Places and devices',
    example: 'Office computers and teachers’ own phones. The internet often drops in the afternoon.',
  },
  access: {
    ask: 'Who should see what, and what must stay private?',
    short: 'Access and privacy',
    example: 'Advisers see only their own class. Health records are for the nurse.',
  },
  success: {
    ask: 'How will you know it works?',
    short: 'How they’ll know it works',
    example: 'A registrar can enroll a student in five minutes without asking for help.',
  },
  approver: {
    ask: 'Who will test it, and who gives the final yes?',
    short: 'Testing and approval',
    example: 'The registrar tries it for a week, then the principal approves it.',
  },
} as const;

export type Question = keyof typeof questions;
const questionKeys = Object.keys(questions) as Question[];

export interface Brief extends Record<Question, string> {
  need: keyof typeof needs;
  organization: keyof typeof organizations;
  timeline: keyof typeof timelines;
  budget: keyof typeof budgets;
  name: string;
  email: string;
  company: string;
  phone: string;
}

export type Field = keyof Brief;
export type Errors = Partial<Record<Field, string>>;

export const limits = { answer: 3000, name: 120, email: 254, company: 160, phone: 40 } as const;

/** Which fields belong to which step of the form, in order. */
export const steps: { title: string; fields: Field[] }[] = [
  { title: 'What do you need?', fields: ['need', 'organization'] },
  { title: 'What’s the problem?', fields: ['problem', 'workflow', 'users'] },
  { title: 'What should it do?', fields: ['essentials', 'extras', 'reports'] },
  { title: 'What does it have to fit in with?', fields: ['existing', 'connections', 'setting', 'access'] },
  { title: 'When, how much, and who decides?', fields: ['timeline', 'budget', 'success', 'approver'] },
  { title: 'Where should the reply go?', fields: ['name', 'email', 'company', 'phone'] },
];

const has = (options: object, value: string) => Object.hasOwn(options, value);

export function parseBrief(form: FormData): { brief: Brief; errors: Errors } {
  const text = (key: Field) => {
    const value = form.get(key);
    return typeof value === 'string' ? value.trim() : '';
  };
  // One-line answers end up in the email's subject and headers, so line breaks are removed.
  const line = (key: Field) => text(key).replace(/[\p{Cc}\s]+/gu, ' ');

  const brief = {
    need: text('need'),
    organization: text('organization'),
    ...Object.fromEntries(questionKeys.map((key) => [key, text(key)])),
    timeline: text('timeline'),
    budget: text('budget'),
    name: line('name'),
    email: line('email'),
    company: line('company'),
    phone: line('phone'),
  } as Brief;

  const errors: Errors = {};
  if (!has(needs, brief.need)) errors.need = 'Choose what you need. “I’m not sure yet” is fine.';
  if (!has(organizations, brief.organization)) errors.organization = 'Choose the closest match.';
  if (!brief.problem) errors.problem = 'Describe the problem in a sentence or two.';
  for (const key of questionKeys) {
    if (brief[key].length > limits.answer) errors[key] = `Keep this under ${limits.answer.toLocaleString('en')} characters.`;
  }
  if (!has(timelines, brief.timeline)) errors.timeline = 'Choose a timeline. “I’m not sure” is fine.';
  if (!has(budgets, brief.budget)) errors.budget = 'Choose a range. “I’m not sure” is fine.';
  if (!brief.name) errors.name = 'Enter your name.';
  else if (brief.name.length > limits.name) errors.name = 'Enter a shorter name.';
  if (!/^[^\s@<>"(),;:\\]+@[^\s@<>"(),;:\\]+\.[^\s@<>"(),;:\\.]{2,}$/.test(brief.email) || brief.email.length > limits.email) {
    errors.email = 'Enter an email address like name@example.com.';
  }
  if (brief.company.length > limits.company) errors.company = 'Enter a shorter organization name.';
  if (brief.phone.length > limits.phone) errors.phone = 'Enter a shorter phone number, or leave it blank.';

  return { brief, errors };
}

/** The answers a visitor wrote themselves, as plain text. Used in the email, and to give them back if sending fails. */
export function writtenAnswers(brief: Brief): string {
  return questionKeys
    .filter((key) => brief[key])
    .map((key) => `${questions[key].short}\n${brief[key]}`)
    .join('\n\n');
}
