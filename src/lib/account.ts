/** Shown when an admin has suspended the account. */
export function suspendedText(isBangla: boolean): string {
  return isBangla
    ? 'আপনার অ্যাকাউন্ট সাময়িকভাবে স্থগিত করা হয়েছে। সাহায্যের জন্য সাপোর্টে যোগাযোগ করুন।'
    : 'Your account has been suspended. Please contact support for help.';
}
