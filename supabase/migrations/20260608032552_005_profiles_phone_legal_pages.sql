-- Add phone column to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone VARCHAR(20);

-- Legal pages table
CREATE TABLE IF NOT EXISTS legal_pages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  page_type VARCHAR(50) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE legal_pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "legal_pages_select_all" ON legal_pages FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "legal_pages_insert_auth" ON legal_pages FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "legal_pages_update_auth" ON legal_pages FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- Seed default legal pages
INSERT INTO legal_pages (page_type, title, content) VALUES
('terms', 'সেবার শর্তাবলী', '## সেবার শর্তাবলী

Chameli OTT প্ল্যাটফর্ম ব্যবহার করার আগে অনুগ্রহ করে এই শর্তাবলী মনোযোগ দিয়ে পড়ুন।

### ১. সেবা গ্রহণ

Chameli একটি ডিজিটাল বিনোদন প্ল্যাটফর্ম যা বাংলাদেশের দর্শকদের জন্য বিভিন্ন কন্টেন্ট প্রদান করে।

### ২. অ্যাকাউন্ট নিবন্ধন

আপনাকে সঠিক তথ্য দিয়ে নিবন্ধন করতে হবে। একটি অ্যাকাউন্ট শুধুমাত্র একজন ব্যক্তি ব্যবহার করতে পারবেন।

### ৩. সাবস্ক্রিপশন

প্রিমিয়াম কন্টেন্ট দেখতে সাবস্ক্রিপশন প্রয়োজন। সাবস্ক্রিপশন স্বয়ংক্রিয়ভাবে নবায়ন হয়।

### ৪. কন্টেন্ট ব্যবহার

প্ল্যাটফর্মের সকল কন্টেন্ট কপিরাইটযুক্ত। ব্যক্তিগত ব্যবহারের বাইরে বিতরণ নিষিদ্ধ।

### ৫. পরিষেবা পরিবর্তন

Chameli যেকোনো সময় সেবার শর্ত পরিবর্তন করার অধিকার রাখে।'),
('privacy', 'গোপনীয়তা নীতি', '## গোপনীয়তা নীতি

আপনার গোপনীয়তা আমাদের কাছে অত্যন্ত গুরুত্বপূর্ণ।

### তথ্য সংগ্রহ

আমরা নিম্নলিখিত তথ্য সংগ্রহ করি:
- নাম ও ইমেইল ঠিকানা
- ব্যবহারের তথ্য ও পছন্দ
- ডিভাইস ও লোকেশন তথ্য

### তথ্য ব্যবহার

সংগৃহীত তথ্য ব্যবহার করা হয়:
- সেবার মান উন্নয়নে
- ব্যক্তিগতকৃত অভিজ্ঞতা প্রদানে
- নিরাপত্তা নিশ্চিত করতে

### তথ্য সুরক্ষা

আমরা আপনার তথ্য সুরক্ষায় সর্বোচ্চ প্রযুক্তি ব্যবহার করি।'),
('cookies', 'কুকি নীতি', '## কুকি নীতি

Chameli ওয়েবসাইটে কুকি ব্যবহার করা হয়।

### কুকি কী?

কুকি হলো ছোট টেক্সট ফাইল যা আপনার ব্রাউজারে সংরক্ষিত হয়।

### আমরা কোন কুকি ব্যবহার করি?

- **প্রয়োজনীয় কুকি**: সাইটের মৌলিক কার্যকারিতার জন্য
- **বিশ্লেষণ কুকি**: সাইটের ব্যবহার পর্যবেক্ষণের জন্য
- **পছন্দ কুকি**: আপনার পছন্দ মনে রাখার জন্য

### কুকি নিয়ন্ত্রণ

আপনি ব্রাউজার সেটিংস থেকে কুকি নিয়ন্ত্রণ করতে পারেন।'),
('content-guide', 'কন্টেন্ট গাইডলাইন', '## কন্টেন্ট গাইডলাইন

Chameli একটি পরিবারবান্ধব প্ল্যাটফর্ম।

### বয়স রেটিং

- **G**: সকলের জন্য
- **PG**: অভিভাবকদের নির্দেশনায়
- **PG-13**: ১৩+ বছরের জন্য
- **18+**: প্রাপ্তবয়স্কদের জন্য

### নিষিদ্ধ কন্টেন্ট

- হিংসাত্মক বা অশ্লীল কন্টেন্ট
- বৈষম্যমূলক বিষয়বস্তু
- কপিরাইট লঙ্ঘনকারী কন্টেন্ট

### রিপোর্ট করুন

যেকোনো আপত্তিকর কন্টেন্ট রিপোর্ট করতে আমাদের সাথে যোগাযোগ করুন।')
ON CONFLICT (page_type) DO NOTHING;
