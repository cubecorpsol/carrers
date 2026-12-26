// These lists must match the ones at the top of apps-script/Code.gs (npm test checks this).
export const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say']
export const QUALIFICATIONS = ["Bachelor's degree", "Master's degree", 'Other']
export const NEEDS_DEGREE = ["Bachelor's degree", "Master's degree"]
export const CANDIDATE_TYPES = ['Fresher', 'Experienced']
export const MAX_EXPERIENCE = 10
export const MAX_PURPOSE = 50
export const MAX_SKILLS = 10
export const MAX_ABOUT = 100 // characters in the introduction, and in skills
export const countSkills = (text) => text.split(/[,;\n]/).filter((s) => s.trim()).length
export const LOCATION_CHECKS = ['Matched', 'Different', 'PIN code matched', 'Not checked']
export const YES_NO = ['Yes', 'No']
export const JOIN_BY = ['Immediately', 'Within 15 days', 'Within 1 month', 'Within 3 months', 'After I graduate']
export const STATES = ['Tamil Nadu', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry']
export const DEPARTMENTS = ['Civil Engineering', 'Mechanical Engineering', 'ECE', 'EEE', 'Computer Science', 'Information Technology', 'Biomedical Engineering', 'Other Departments']
export const MIN_AGE = 18
export const MAX_EDUCATION = 10
export const MAX_FILE_BYTES = 5 * 1024 * 1024

// The live Google backend. It is public by design: the browser has to call it. VITE_API_URL replaces it, and "off" disconnects the site.
const LIVE_API = 'https://script.google.com/macros/s/AKfycbyUUwrbU8fXDp6qsyzov0rndt7SbJCEUU12vsfck_0h4VBe4LgDOigh2czjZX7ovOuu-A/exec'
const chosen = (import.meta.env?.VITE_API_URL || '').trim() || LIVE_API
export const API_URL = chosen === 'off' ? '' : chosen
export const TURNSTILE_SITE_KEY = import.meta.env?.VITE_TURNSTILE_SITE_KEY || ''
