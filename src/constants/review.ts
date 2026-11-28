/**
 * App Review sign-in (ROADMAP 1.2).
 *
 * Apple's reviewers cannot read an inbox, so they cannot receive the one-time
 * code. This single account is created in the Supabase dashboard with a long
 * random password, and the password is given to Apple in the App Review notes.
 *
 * Typing exactly this address on the sign-in screen shows a password field
 * instead of sending a code. That is a UI convenience only, not a control:
 * Supabase Auth accepts password sign-in for any account that has a password,
 * and no other account has one (sign-in elsewhere is code only). The address is
 * public; the password is the secret.
 */
export const APP_REVIEW_EMAIL = 'appreview@heimvis.no';
