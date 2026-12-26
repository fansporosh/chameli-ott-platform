// English for the starting text of the legal pages, which the database holds in Bangla only.
// If a page is edited in the admin panel, lines missing here make the whole page show in Bangla,
// so a reader never sees English that no longer matches the published text.
const LINES: Record<string, string> = {
  '## সেবার শর্তাবলী': '## Terms of service',
  'Chameli OTT প্ল্যাটফর্ম ব্যবহার করার আগে অনুগ্রহ করে এই শর্তাবলী মনোযোগ দিয়ে পড়ুন।': 'Please read these terms carefully before using the Chameli OTT platform.',
  '### ১. সেবা গ্রহণ': '### 1. The service',
  'Chameli একটি ডিজিটাল বিনোদন প্ল্যাটফর্ম যা বাংলাদেশের দর্শকদের জন্য বিভিন্ন কন্টেন্ট প্রদান করে।': 'Chameli is a digital entertainment platform that provides a range of content for viewers in Bangladesh.',
  '### ২. অ্যাকাউন্ট নিবন্ধন': '### 2. Account registration',
  'আপনাকে সঠিক তথ্য দিয়ে নিবন্ধন করতে হবে। একটি অ্যাকাউন্ট শুধুমাত্র একজন ব্যক্তি ব্যবহার করতে পারবেন।': 'You must register with correct information. An account may be used by one person only.',
  '### ৩. সাবস্ক্রিপশন': '### 3. Subscription',
  'প্রিমিয়াম কন্টেন্ট দেখতে সাবস্ক্রিপশন প্রয়োজন। সাবস্ক্রিপশন স্বয়ংক্রিয়ভাবে নবায়ন হয়।': 'Premium content requires a subscription. Subscriptions renew automatically.',
  '### ৪. কন্টেন্ট ব্যবহার': '### 4. Use of content',
  'প্ল্যাটফর্মের সকল কন্টেন্ট কপিরাইটযুক্ত। ব্যক্তিগত ব্যবহারের বাইরে বিতরণ নিষিদ্ধ।': 'All content on the platform is under copyright. Distribution beyond personal use is prohibited.',
  '### ৫. পরিষেবা পরিবর্তন': '### 5. Changes to the service',
  'Chameli যেকোনো সময় সেবার শর্ত পরিবর্তন করার অধিকার রাখে।': 'Chameli reserves the right to change the terms of service at any time.',

  '## গোপনীয়তা নীতি': '## Privacy policy',
  'আপনার গোপনীয়তা আমাদের কাছে অত্যন্ত গুরুত্বপূর্ণ।': 'Your privacy is very important to us.',
  '### তথ্য সংগ্রহ': '### Information we collect',
  'আমরা নিম্নলিখিত তথ্য সংগ্রহ করি:': 'We collect the following information:',
  '- নাম ও ইমেইল ঠিকানা': '- Name and email address',
  '- ব্যবহারের তথ্য ও পছন্দ': '- Usage information and preferences',
  '- ডিভাইস ও লোকেশন তথ্য': '- Device and location information',
  '### তথ্য ব্যবহার': '### How we use it',
  'সংগৃহীত তথ্য ব্যবহার করা হয়:': 'The information we collect is used to:',
  '- সেবার মান উন্নয়নে': '- Improve the quality of the service',
  '- ব্যক্তিগতকৃত অভিজ্ঞতা প্রদানে': '- Provide a personalised experience',
  '- নিরাপত্তা নিশ্চিত করতে': '- Ensure security',
  '### তথ্য সুরক্ষা': '### Protecting your information',
  'আমরা আপনার তথ্য সুরক্ষায় সর্বোচ্চ প্রযুক্তি ব্যবহার করি।': 'We use the best available technology to protect your information.',

  '## কুকি নীতি': '## Cookie policy',
  'Chameli ওয়েবসাইটে কুকি ব্যবহার করা হয়।': 'The Chameli website uses cookies.',
  '### কুকি কী?': '### What are cookies?',
  'কুকি হলো ছোট টেক্সট ফাইল যা আপনার ব্রাউজারে সংরক্ষিত হয়।': 'Cookies are small text files stored in your browser.',
  '### আমরা কোন কুকি ব্যবহার করি?': '### Which cookies do we use?',
  '- **প্রয়োজনীয় কুকি**: সাইটের মৌলিক কার্যকারিতার জন্য': '- **Necessary cookies**: for the basic functions of the site',
  '- **বিশ্লেষণ কুকি**: সাইটের ব্যবহার পর্যবেক্ষণের জন্য': '- **Analytics cookies**: to monitor how the site is used',
  '- **পছন্দ কুকি**: আপনার পছন্দ মনে রাখার জন্য': '- **Preference cookies**: to remember your preferences',
  '### কুকি নিয়ন্ত্রণ': '### Controlling cookies',
  'আপনি ব্রাউজার সেটিংস থেকে কুকি নিয়ন্ত্রণ করতে পারেন।': 'You can control cookies from your browser settings.',

  '## কন্টেন্ট গাইডলাইন': '## Content guidelines',
  'Chameli একটি পরিবারবান্ধব প্ল্যাটফর্ম।': 'Chameli is a family-friendly platform.',
  '### বয়স রেটিং': '### Age ratings',
  '- **G**: সকলের জন্য': '- **G**: for everyone',
  '- **PG**: অভিভাবকদের নির্দেশনায়': '- **PG**: with parental guidance',
  '- **PG-13**: ১৩+ বছরের জন্য': '- **PG-13**: for ages 13 and over',
  '- **18+**: প্রাপ্তবয়স্কদের জন্য': '- **18+**: for adults',
  '### নিষিদ্ধ কন্টেন্ট': '### Prohibited content',
  '- হিংসাত্মক বা অশ্লীল কন্টেন্ট': '- Violent or obscene content',
  '- বৈষম্যমূলক বিষয়বস্তু': '- Discriminatory material',
  '- কপিরাইট লঙ্ঘনকারী কন্টেন্ট': '- Content that infringes copyright',
  '### রিপোর্ট করুন': '### Report content',
  'যেকোনো আপত্তিকর কন্টেন্ট রিপোর্ট করতে আমাদের সাথে যোগাযোগ করুন।': 'Contact us to report any objectionable content.',
};

/** Returns null when any line has no English. */
export function legalToEnglish(content: string): string | null {
  const lines = content.split('\n').map((line) => line.trim());
  if (lines.some((line) => line && !LINES[line])) return null;
  return lines.map((line) => LINES[line] ?? '').join('\n');
}
