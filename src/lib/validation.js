// Sign up input rules. The database checks the same rules again
// (public.handle_new_user in supabase/setup.sql), so they cannot be bypassed.
// Each function returns the error code, or '' when the value is valid.

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/ // one @, a dot in the domain, no spaces
const PHONE = /^07[789][0-9]{7}$/ // Jordanian mobile: 077, 078 or 079 + 7 digits
const NAME = /^[A-Za-zء-غف-ي ]+$/ // Arabic or English letters and spaces

export function checkFullName(v) {
  const name = v.trim()
  return NAME.test(name) && name.replace(/ /g, '').length >= 2 ? '' : 'INVALID_NAME'
}

export function checkEmail(v) {
  return EMAIL.test(v.trim()) ? '' : 'INVALID_EMAIL'
}

export function checkPhone(v) {
  return PHONE.test(v.trim()) ? '' : 'INVALID_PHONE'
}

// At least 8 characters, with at least one letter and one number.
export function checkPassword(v) {
  return v.length >= 8 && /[A-Za-z]/.test(v) && /[0-9]/.test(v) ? '' : 'INVALID_PASSWORD'
}
