/**
 * KIPI Careers - candidate registration backend.
 * 1. Run setup() once. It creates the private resume folder and the spreadsheet.
 * 2. Deploy as a web app: Execute as "Me", access "Anyone".
 */

const CONFIG = {
  MAX_FILE_BYTES: 5 * 1024 * 1024,
  MIN_FILE_BYTES: 1024,
  MIN_AGE: 18,
  MAX_EDUCATION: 10,
  MAX_EXPERIENCE: 10,
  MAX_PURPOSE: 50, // characters
  MAX_SKILLS: 10,
  MAX_ABOUT: 100, // characters in the introduction, and in skills
  MAX_LOOKUPS_PER_DAY: 900, // Google allows about 1,000 address lookups a day on a free account
  MAX_PER_DAY: 500, // safety limit against spam floods
  MAX_LOGIN_TRIES: 8, // wrong admin logins before a pause
  LOCK_SECONDS: 900,
  SESSION_SECONDS: 3600, // admin is logged out after this long without use
  TIMEZONE: 'Asia/Kolkata',
};

const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];
const QUALIFICATIONS = ["Bachelor's degree", "Master's degree", 'Other'];
const NEEDS_DEGREE = ["Bachelor's degree", "Master's degree"];
const YES_NO = ['Yes', 'No'];
const LOCATION_CHECKS = ['Matched', 'Different', 'PIN code matched', 'Not checked'];
const CANDIDATE_TYPES = ['Fresher', 'Experienced'];
const JOIN_BY = ['Immediately', 'Within 15 days', 'Within 1 month', 'Within 3 months', 'After I graduate'];
const STATES = ['Tamil Nadu', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'];
const DEPARTMENTS = ['Civil Engineering', 'Mechanical Engineering', 'ECE', 'EEE', 'Computer Science', 'Information Technology', 'Biomedical Engineering', 'Other Departments'];
const NAME = /^(?=.*\p{L})[\p{L}\p{M} .'’-]+$/u;
const MIME = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

const CANDIDATE_HEADERS = [
  'Candidate ID', 'Application Status', 'Job ID', 'Job Title', 'Department', 'Mobile Number', 'Email Address',
  'First Name', 'Last Name', "Father's Name", 'Date of Birth', 'Gender', 'Current City', 'Street', 'Area / Locality', 'Town', 'State', 'PIN Code',
  'Willing to Relocate', 'Can Work On Site', 'Can Join', 'Highest Qualification', 'Degree', 'Specialization', 'Current Student', 'Graduation Year',
  'Fresher / Experienced', 'Experience (Years)', 'Introduction', 'Skills', 'Statement of Purpose', 'Resume File ID', 'Resume Link', 'Registration Date', 'Consent Given',
  'Location Check',
];
const EXPERIENCE_HEADERS = ['Candidate ID', 'Company', 'Job Title', 'From Year', 'To Year', 'Work Done'];
const JOB_HEADERS = [
  'Job ID', 'Status', 'Title', 'Department', 'Location', 'Job Type', 'Openings', 'Experience', 'Posted Date', 'Last Date',
  'Description', 'Responsibilities', 'Basic Qualifications', 'Preferred Qualifications',
];
const EDUCATION_HEADERS = ['Candidate ID', 'Institution Name', 'Qualification', 'Specialization', 'From Year', 'To Year', 'Percentage / CGPA'];

/* ---------- one-time setup ---------- */

function setup() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('SHEET_ID')) {
    logLinks_(SpreadsheetApp.openById(props.getProperty('SHEET_ID')), DriveApp.getFolderById(props.getProperty('FOLDER_ID')));
    return;
  }
  const folder = DriveApp.createFolder('KIPI Careers - Resumes (Private)');
  const ss = SpreadsheetApp.create('KIPI Careers - Candidates');
  const candidates = ss.getSheets()[0].setName('Candidates');
  const education = ss.insertSheet('Education');
  const experience = ss.insertSheet('Experience');
  const jobs = ss.insertSheet('Jobs');
  [[candidates, CANDIDATE_HEADERS], [education, EDUCATION_HEADERS], [experience, EXPERIENCE_HEADERS], [jobs, JOB_HEADERS]].forEach(function (pair) {
    fitColumns_(pair[0], pair[1].length); // a new sheet has only 26 columns
    pair[0].getRange(1, 1, 1, pair[1].length).setValues([pair[1]]).setFontWeight('bold').setBackground('#fdb913');
    pair[0].setFrozenRows(1);
    pair[0].getRange(1, 1, pair[0].getMaxRows(), pair[1].length).createFilter();
  });
  // The first opening. Only rows with Status "Open" appear on the website.
  write_(jobs, [[
    'GET-001', 'Open', 'Graduate Engineering Trainees (GETs)', '', 'Chennimalai, Erode', 'Full time', '', 'Fresher', '2026-12-26', '',
    'Learn how our civil, mining, manufacturing and construction teams work, and take on real tasks with guidance. You will work beside experienced engineers on the campus.',
    ['Support daily work in mining, manufacturing and construction', 'Check the quality of materials and finished products', 'Measure, record and report civil work on site', 'Follow site safety rules and report hazards'].join('\n'),
    ['A bachelor\'s or master\'s degree in any stream', 'Interest in site work and a willingness to learn', 'Basic computer skills'].join('\n'),
    'A project or internship in civil, mining, manufacturing or construction',
  ]]);
  props.setProperties({ SHEET_ID: ss.getId(), FOLDER_ID: folder.getId() });
  logLinks_(ss, folder);
}

/** Run setup() again at any time to see these links. */
function logLinks_(ss, folder) {
  console.log('Spreadsheet: ' + ss.getUrl());
  // Opens only for people the spreadsheet is shared with. Each click downloads the newest data.
  console.log('Download as Excel: https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx');
  console.log('Resume folder: ' + folder.getUrl());
}

/**
 * Run this from the editor when applications are not saved. It saves a made-up application the same way as the website,
 * shows the result or the exact error, and then removes the made-up rows and file.
 */
function testSave() {
  const unique = String(new Date().getTime());
  const bytes = [0x25, 0x50, 0x44, 0x46];
  while (bytes.length < 2000) bytes.push(65);
  const secret = PropertiesService.getScriptProperties().getProperty('TURNSTILE_SECRET');
  if (secret) console.log('Note: TURNSTILE_SECRET is set, so every application needs the security check. If the website has no VITE_TURNSTILE_SITE_KEY, delete TURNSTILE_SECRET.');
  const out = register_({
    submissionId: Utilities.getUuid(), firstName: 'Test', lastName: 'Entry', fatherName: 'Test', dob: '2000-01-01', gender: GENDERS[0],
    mobile: '9' + unique.slice(-9), email: 'test' + unique + '@example.com', currentCity: 'Erode', street: '1 Test Street', area: 'Erode', town: 'Erode', state: 'Tamil Nadu', pin: '638001', relocate: 'Yes',
    introduction: 'This is a test entry and can be deleted.', skills: 'Testing', purpose: 'Test', candidateType: 'Fresher', highestQualification: "Bachelor's degree", isStudent: 'No', gradYear: '',
    education: [{ institution: 'Test', qualification: 'B.E.', specialization: 'Test', fromYear: '2018', toYear: '2022', score: '80', scoreType: 'Percentage' }],
    jobId: '', department: DEPARTMENTS[0], siteWork: 'Yes', joinBy: JOIN_BY[0], consent: true, resume: { name: 'test.pdf', data: Utilities.base64Encode(bytes) },
  });
  if (!out.ok) {
    console.log('NOT SAVED. Reason: ' + JSON.stringify(out));
    return;
  }
  const ss = SpreadsheetApp.openById(prop_('SHEET_ID'));
  ['Education', 'Candidates'].forEach(function (name) {
    const sheet = ss.getSheetByName(name);
    const last = sheet.getLastRow();
    const row = sheet.getRange(last, 1, 1, sheet.getLastColumn()).getValues()[0];
    if (row[0] !== out.candidateId) return;
    if (name === 'Candidates') DriveApp.getFileById(row[CANDIDATE_HEADERS.indexOf('Resume File ID')]).setTrashed(true);
    sheet.deleteRows(last, 1);
  });
  console.log('SAVING WORKS. The test entry ' + out.candidateId + ' was saved and removed again.');
  console.log('If the website still does not save, deploy this code as a new version and check VITE_API_URL.');
  logLinks_(ss, DriveApp.getFolderById(prop_('FOLDER_ID')));
}

/* ---------- web app ---------- */

function doGet() {
  try {
    return json_({ ok: true, jobs: openJobs_() });
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, code: 'SERVER' });
  }
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > CONFIG.MAX_FILE_BYTES * 1.4 + 100000) return json_({ ok: false, code: 'BAD_REQUEST' });
    let body;
    try { body = JSON.parse(raw); } catch (err) { return json_({ ok: false, code: 'BAD_REQUEST' }); }
    if (!body || typeof body !== 'object') return json_({ ok: false, code: 'BAD_REQUEST' });
    if (/^admin/.test(String(body.action || ''))) return json_(admin_(body));
    return json_(body.action === 'locate' ? locate_(body) : register_(body));
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, code: 'SERVER' });
  }
}

/* ---------- admin page ---------- */

/*
 * The login is set in Project Settings > Script properties, never in this file or on the website:
 *   ADMIN_PASSWORD  the password. The first login replaces it with a scrambled copy and deletes it.
 *   ADMIN_ID        the user name (optional, "admin" when it is missing).
 * To change the password, add ADMIN_PASSWORD again. That also logs everybody out.
 */
function admin_(body) {
  if (body.action === 'adminLogin') return adminLogin_(body);
  const key = adminSession_(body.token);
  if (!key) return { ok: false, code: 'LOGIN' };
  if (body.action === 'adminLogout') {
    CacheService.getScriptCache().remove(key);
    return { ok: true };
  }
  if (body.action === 'adminData') return adminData_();
  if (body.action === 'adminResume') return adminResume_(body);
  return { ok: false, code: 'BAD_REQUEST' };
}

function hash_(text, salt) {
  return Utilities.base64Encode(Utilities.computeHmacSha256Signature(text, salt));
}

/** The scrambled password, or null when no password has been set. Call inside the lock. */
function adminSecret_() {
  const props = PropertiesService.getScriptProperties();
  const fresh = props.getProperty('ADMIN_PASSWORD');
  if (fresh) {
    const salt = Utilities.getUuid() + Utilities.getUuid();
    props.setProperties({ ADMIN_SALT: salt, ADMIN_HASH: hash_(fresh, salt) });
    props.deleteProperty('ADMIN_PASSWORD');
  }
  const hash = props.getProperty('ADMIN_HASH');
  return hash ? { hash: hash, salt: props.getProperty('ADMIN_SALT'), id: props.getProperty('ADMIN_ID') || 'admin' } : null;
}

function adminLogin_(body) {
  const cache = CacheService.getScriptCache();
  const id = String(body.id || '').trim().slice(0, 100);
  const password = String(body.password || '').slice(0, 200);
  return withLock_(function () {
    const secret = adminSecret_();
    if (!secret) return { ok: false, code: 'ADMIN_OFF' };
    const tries = Number(cache.get('adm_tries') || 0);
    if (tries >= CONFIG.MAX_LOGIN_TRIES) return { ok: false, code: 'LOCKED' };
    // Scrambled values are compared, so the time taken says nothing about the password.
    const right = hash_(password, secret.salt) === secret.hash && hash_(id.toLowerCase(), secret.salt) === hash_(secret.id.toLowerCase(), secret.salt);
    if (!right) {
      cache.put('adm_tries', String(tries + 1), CONFIG.LOCK_SECONDS);
      console.warn('Admin login failed, try ' + (tries + 1));
      return { ok: false, code: 'WRONG' };
    }
    cache.remove('adm_tries');
    const token = Utilities.getUuid() + Utilities.getUuid();
    cache.put('adm_' + hash_(token, secret.salt), secret.hash, CONFIG.SESSION_SECONDS);
    return { ok: true, token: token };
  });
}

/** Returns the session's key and keeps it alive, or null. A session ends after an hour without use. */
function adminSession_(token) {
  if (typeof token !== 'string' || token.length !== 72) return null;
  const props = PropertiesService.getScriptProperties();
  const hash = props.getProperty('ADMIN_HASH');
  if (!hash || props.getProperty('ADMIN_PASSWORD')) return null;
  const cache = CacheService.getScriptCache();
  const key = 'adm_' + hash_(token, props.getProperty('ADMIN_SALT'));
  if (cache.get(key) !== hash) return null;
  cache.put(key, hash, CONFIG.SESSION_SECONDS);
  return key;
}

function adminData_() {
  const ss = SpreadsheetApp.openById(prop_('SHEET_ID'));
  const out = { ok: true };
  ['Candidates', 'Education', 'Experience', 'Jobs'].forEach(function (name) {
    const sheet = ss.getSheetByName(name);
    const last = sheet.getLastRow();
    const rows = last ? sheet.getRange(1, 1, last, sheet.getLastColumn()).getValues().map(function (r) { return r.map(cellText_); }) : [[]];
    out[name.toLowerCase()] = { headers: rows[0], rows: rows.slice(1).filter(function (r) { return r[0]; }) };
  });
  return out;
}

/** Only a file that belongs to a candidate in the spreadsheet can be read, not other files in the Drive. */
function adminResume_(body) {
  const sheet = SpreadsheetApp.openById(prop_('SHEET_ID')).getSheetByName('Candidates');
  const last = sheet.getLastRow();
  const rows = last > 1 ? sheet.getRange(1, 1, last, sheet.getLastColumn()).getValues() : [[]];
  const column = rows[0].indexOf('Resume File ID');
  const row = rows.slice(1).filter(function (r) { return r[0] && r[0] === body.candidateId; })[0];
  if (!row || column < 0 || !row[column]) return { ok: false, code: 'NOT_FOUND' };
  let file;
  try { file = DriveApp.getFileById(row[column]); } catch (err) { return { ok: false, code: 'NOT_FOUND' }; }
  if (file.isTrashed()) return { ok: false, code: 'NOT_FOUND' };
  return { ok: true, name: file.getName(), data: Utilities.base64Encode(file.getBlob().getBytes()) };
}

function cellText_(v) {
  if (v && typeof v.getTime === 'function') return Utilities.formatDate(v, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  return String(v === null || v === undefined ? '' : v).trim();
}

/* ---------- address lookup ---------- */

/** Turns a position into an address with Google Maps. Nothing is written to the spreadsheet. */
function locate_(body) {
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return { ok: false, code: 'BAD_REQUEST' };
  const cache = CacheService.getScriptCache();
  const key = 'loc4_' + lat.toFixed(4) + '_' + lng.toFixed(4);
  const earlier = cache.get(key);
  if (earlier) return JSON.parse(earlier);

  const allowed = withLock_(function () {
    const props = PropertiesService.getScriptProperties();
    const today = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
    const used = props.getProperty('LOOKUP_DAY') === today ? Number(props.getProperty('LOOKUP_COUNT')) : 0;
    if (used >= CONFIG.MAX_LOOKUPS_PER_DAY) return false;
    props.setProperties({ LOOKUP_DAY: today, LOOKUP_COUNT: String(used + 1) });
    return true;
  });
  if (!allowed) return { ok: false, code: 'BUSY' };

  const found = Maps.newGeocoder().setRegion('in').setLanguage('en').reverseGeocode(lat, lng);
  // Google may list a "plus code" first, such as 4J7C+X2. It is not an address, so it is used only when there is nothing else.
  const every = (found && found.results) || [];
  const real = every.filter(function (r) { return (r.types || []).indexOf('plus_code') < 0; });
  const results = real.length ? real : every;
  if (!results.length) return { ok: false, code: 'NOT_FOUND' };
  // The first result is the most exact. Later ones fill in parts that it leaves out.
  const part = function (types) {
    for (let t = 0; t < types.length; t++) {
      for (let i = 0; i < results.length; i++) {
        const hit = (results[i].address_components || []).filter(function (c) { return c.types.indexOf(types[t]) >= 0; })[0];
        if (hit) return hit.long_name;
      }
    }
    return '';
  };
  const street = streetOf_(results);
  const state = part(['administrative_area_level_1']);
  const pin = part(['postal_code']).replace(/\s/g, '');
  // Every name for this place (village, town, taluk, district), used to compare with the typed address.
  const names = [];
  results.forEach(function (r) {
    (r.address_components || []).forEach(function (c) {
      const isPlace = c.types.some(function (t) { return /^(locality|sublocality|sublocality_level_[1-3]|neighborhood|postal_town|administrative_area_level_[2-5])$/.test(t); });
      if (isPlace && names.indexOf(c.long_name) < 0 && names.length < 25) names.push(c.long_name);
    });
  });
  const out = {
    ok: true,
    names: names,
    text: results[0].formatted_address || '',
    address: {
      currentCity: part(['administrative_area_level_3', 'locality', 'administrative_area_level_2']),
      street: street,
      // Villages often have no smaller area, so the village itself is the area.
      area: part(['sublocality_level_2', 'sublocality_level_1', 'sublocality', 'neighborhood', 'sublocality_level_3', 'locality']),
      town: part(['locality', 'administrative_area_level_3']),
      state: STATES.indexOf(state) >= 0 ? state : '',
      pin: /^[1-9]\d{5}$/.test(pin) ? pin : '',
    },
  };
  cache.put(key, JSON.stringify(out), 21600);
  return out;
}

/** House number and street. Google's most exact result may leave out the street, so the others are searched too. */
function streetOf_(results) {
  const usable = function (v) { return v && !/^unnamed|^no name/i.test(v) && !/^[A-Z0-9]{4,8}\+[A-Z0-9]{2,}/.test(v); };
  const pick = function (r, type) {
    const hit = (r.address_components || []).filter(function (c) { return c.types.indexOf(type) >= 0; })[0];
    return hit && usable(hit.long_name) ? hit.long_name : '';
  };
  const near = results.slice(0, 8); // later results are whole towns and districts
  for (let i = 0; i < near.length; i++) {
    const road = pick(near[i], 'route');
    if (road) return [pick(near[i], 'premise') || pick(near[i], 'subpremise'), pick(near[i], 'street_number'), road].filter(String).join(', ').slice(0, 200);
  }
  // No road name: use the written address without the village, taluk, district, state and PIN code.
  const places = { india: true };
  results.forEach(function (r) {
    (r.address_components || []).forEach(function (c) {
      if (/^(locality|sublocality|neighborhood|administrative_area|country|postal)/.test(c.types.join(' ').replace(/^political /, ''))) places[c.long_name.toLowerCase()] = true;
    });
  });
  const parts = String(near[0].formatted_address || '').split(',').map(function (p) { return p.trim(); }).filter(function (p) {
    return usable(p) && !places[p.toLowerCase()] && !places[p.replace(/\s*\d{6}$/, '').toLowerCase()] && !/^\d{6}$/.test(p);
  });
  return parts.slice(0, 2).join(', ').slice(0, 200);
}

/** Jobs with Status "Open" whose last date has not passed. */
function openJobs_() {
  const sheet = SpreadsheetApp.openById(prop_('SHEET_ID')).getSheetByName('Jobs');
  const last = sheet.getLastRow();
  if (last < 2) return [];
  const today = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd');
  const text = function (v) {
    return v && typeof v.getTime === 'function' ? Utilities.formatDate(v, CONFIG.TIMEZONE, 'yyyy-MM-dd') : String(v).trim();
  };
  const lines = function (v) { return v.split('\n').map(function (l) { return l.trim(); }).filter(String); };
  return sheet.getRange(2, 1, last - 1, JOB_HEADERS.length).getValues().map(function (row) {
    const c = row.map(text);
    return {
      id: c[0], status: c[1], title: c[2], department: c[3], location: c[4], type: c[5], openings: c[6], experience: c[7], posted: c[8], lastDate: c[9],
      description: c[10], responsibilities: lines(c[11]), basic: lines(c[12]), preferred: lines(c[13]),
    };
  }).filter(function (j) {
    return /^[A-Za-z0-9-]+$/.test(j.id) && j.title && j.status.toLowerCase() === 'open' && (!j.lastDate || j.lastDate >= today);
  });
}

function register_(body) {
  if (body.website) return { ok: false, code: 'BAD_REQUEST' }; // hidden field: only bots fill it
  const submissionId = String(body.submissionId || '');
  if (!/^[0-9a-f-]{36}$/i.test(submissionId)) return { ok: false, code: 'BAD_REQUEST' };

  const checked = validate_(body);
  if (Object.keys(checked.errors).length) return { ok: false, code: 'VALIDATION', fields: checked.errors };

  // A retry after a dropped connection gets the original ID back, not a second record.
  const cache = CacheService.getScriptCache();
  const key = 'sub_' + submissionId;
  const earlier = cache.get(key);
  if (earlier === 'PENDING') return { ok: false, code: 'IN_PROGRESS' };
  if (earlier) return { ok: true, candidateId: earlier };

  const data = checked.data;
  if (data.jobId) {
    const job = openJobs_().filter(function (j) { return j.id === data.jobId; })[0];
    if (!job) return { ok: false, code: 'JOB_CLOSED' };
    data.jobTitle = job.title;
  }

  if (!captchaOk_(body.captchaToken)) return { ok: false, code: 'CAPTCHA' };

  const candidateId = withLock_(function () { return reserveId_(cache, key, checked.data); });
  if (candidateId === 'DUPLICATE') return duplicate_(checked.data);
  if (candidateId === 'PENDING') return { ok: false, code: 'IN_PROGRESS' };
  if (!candidateId) return { ok: false, code: 'BUSY' };

  let file = null;
  try {
    const d = checked.data;
    const folder = DriveApp.getFolderById(prop_('FOLDER_ID'));
    const fileName = candidateId + '_' + ((d.firstName + '_' + d.lastName).replace(/[^A-Za-z0-9]+/g, '_') || 'resume') + '.' + checked.ext;
    file = folder.createFile(Utilities.newBlob(checked.bytes, MIME[checked.ext], fileName));
    const saved = withLock_(function () { return save_(candidateId, d, file); });
    if (!saved) {
      file.setTrashed(true);
      cache.remove(key);
      return duplicate_(d);
    }
  } catch (err) {
    if (file) file.setTrashed(true);
    cache.remove(key);
    throw err;
  }
  cache.put(key, candidateId, 21600);
  return { ok: true, candidateId: candidateId };
}

function reserveId_(cache, key, d) {
  const existing = cache.get(key);
  if (existing) return existing;
  const match = findDuplicate_(SpreadsheetApp.openById(prop_('SHEET_ID')).getSheetByName('Candidates'), d);
  if (match.mobile || match.email) return 'DUPLICATE';
  const props = PropertiesService.getScriptProperties();
  const now = new Date();
  const today = Utilities.formatDate(now, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  const used = props.getProperty('DAY') === today ? Number(props.getProperty('DAY_COUNT')) : 0;
  if (used >= CONFIG.MAX_PER_DAY) return null;
  const next = Number(props.getProperty('LAST_NUMBER') || 0) + 1;
  props.setProperties({ DAY: today, DAY_COUNT: String(used + 1), LAST_NUMBER: String(next) });
  cache.put(key, 'PENDING', 300);
  return 'KIPI-' + today.slice(0, 4) + '-' + ('00000' + next).slice(-Math.max(5, String(next).length));
}

/** Returns false when the same mobile or email was saved while this resume was uploading. */
function save_(candidateId, d, file) {
  const ss = SpreadsheetApp.openById(prop_('SHEET_ID'));
  const candidates = ss.getSheetByName('Candidates');
  const education = ss.getSheetByName('Education');
  const experience = ss.getSheetByName('Experience');
  const now = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
  const match = findDuplicate_(candidates, d);
  if (match.mobile || match.email) return false;
  addNewColumn_(candidates);

  const eduStart = write_(education, d.education.map(function (r) {
    return [candidateId, r.institution, r.qualification, r.specialization, r.fromYear, r.toYear, r.score + (r.scoreType === 'CGPA' ? ' CGPA' : '%')];
  }));
  let expStart = 0;
  try {
    if (d.experience.length) {
      expStart = write_(experience, d.experience.map(function (x) {
        return [candidateId, x.company, x.role, x.fromYear, x.current ? 'Present' : x.toYear, x.work];
      }));
    }
    write_(candidates, [[
      candidateId, 'New', d.jobId, d.jobTitle || 'General registration', d.department === 'Other Departments' ? 'Other: ' + d.otherDepartment : d.department, d.mobile, d.email,
      d.firstName, d.lastName, d.fatherName, d.dob, d.gender, d.currentCity, d.street, d.area, d.town, d.state, d.pin,
      d.relocate, d.siteWork, d.joinBy, d.highestQualification, d.education[0].qualification, d.education[0].specialization, d.isStudent, d.gradYear,
      d.candidateType, d.experienceYears, d.introduction, d.skills, d.purpose, file.getId(), file.getUrl(), now, 'Yes, ' + now,
      d.locationCheck,
    ]]);
    SpreadsheetApp.flush();
  } catch (err) {
    education.deleteRows(eduStart, d.education.length);
    if (expStart) experience.deleteRows(expStart, d.experience.length);
    throw err;
  }
  return true;
}

function fitColumns_(sheet, count) {
  const missing = count - sheet.getMaxColumns();
  if (missing > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), missing);
}

/** Sheets made before "Location Check" was added get its heading with the next application. */
function addNewColumn_(sheet) {
  fitColumns_(sheet, CANDIDATE_HEADERS.length);
  const cell = sheet.getRange(1, CANDIDATE_HEADERS.length, 1, 1);
  if (!cell.getValues()[0][0]) cell.setValues([['Location Check']]).setFontWeight('bold').setBackground('#fdb913');
}

function write_(sheet, rows) {
  const start = sheet.getLastRow() + 1;
  const missing = start + rows.length - 1 - sheet.getMaxRows();
  if (missing > 0) sheet.insertRowsAfter(sheet.getMaxRows(), missing);
  sheet.getRange(start, 1, rows.length, rows[0].length)
    .setNumberFormat('@')
    .setValues(rows.map(function (r) { return r.map(safeCell_); }));
  return start;
}

/** Stops text such as =IMPORTXML(...) from running as a formula in Sheets or Excel. */
function safeCell_(v) {
  const s = String(v === undefined || v === null ? '' : v);
  return /^\s*[=+\-@]/.test(s) ? "'" + s : s;
}

/** One registration per mobile number and per email address. */
function findDuplicate_(sheet, d) {
  const found = { mobile: false, email: false };
  const last = sheet.getLastRow();
  if (last < 2) return found;
  sheet.getRange(2, 6, last - 1, 2).getValues().forEach(function (row) {
    if (String(row[0]) === d.mobile) found.mobile = true;
    if (String(row[1]).toLowerCase() === d.email) found.email = true;
  });
  return found;
}

function duplicate_(d) {
  const match = findDuplicate_(SpreadsheetApp.openById(prop_('SHEET_ID')).getSheetByName('Candidates'), d);
  const fields = {};
  if (match.mobile) fields.mobile = 'This mobile number is already registered.';
  if (match.email) fields.email = 'This email address is already registered.';
  return { ok: false, code: 'DUPLICATE', fields: fields };
}

/* ---------- validation (the browser checks too, but only this one can be trusted) ---------- */

function validate_(b) {
  const errors = {};
  const d = {};
  const text = function (name, max, required, src, key) {
    const v = String((src || b)[name] === undefined || (src || b)[name] === null ? '' : (src || b)[name]).trim();
    if (required && !v) errors[key || name] = 'This field is required.';
    else if (v.length > max) errors[key || name] = 'Use ' + max + ' characters or fewer.';
    return v;
  };
  const oneOf = function (name, list) {
    const v = String(b[name] || '');
    if (list.indexOf(v) < 0) errors[name] = 'Choose an option.';
    return v;
  };

  ['firstName', 'lastName', 'fatherName'].forEach(function (n) {
    d[n] = text(n, 80, true);
    if (!errors[n] && !NAME.test(d[n])) errors[n] = 'Use letters only.';
  });
  d.dob = text('dob', 10, true);
  if (!errors.dob) {
    const age = age_(d.dob);
    if (age === null || age > 100) errors.dob = 'Enter a valid date of birth.';
    else if (age < CONFIG.MIN_AGE) errors.dob = 'You must be at least ' + CONFIG.MIN_AGE + ' years old.';
  }
  d.gender = oneOf('gender', GENDERS);
  d.mobile = text('mobile', 20, true).replace(/[\s-]/g, '').replace(/^(\+91|0)(?=\d{10}$)/, '');
  if (!errors.mobile && (!/^[6-9]\d{9}$/.test(d.mobile) || /^(\d)\1{9}$/.test(d.mobile))) errors.mobile = 'Enter a 10-digit Indian mobile number.';
  d.email = text('email', 120, true).toLowerCase();
  if (!errors.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) errors.email = 'Enter a valid email address.';
  d.street = text('street', 200, true);
  ['currentCity', 'area', 'town'].forEach(function (n) {
    d[n] = text(n, 80, true);
    if (!errors[n] && !/\p{L}{2}/u.test(d[n])) errors[n] = 'Enter a place name.';
  });
  d.state = oneOf('state', STATES);
  d.pin = text('pin', 6, true);
  if (!errors.pin && !/^[1-9]\d{5}$/.test(d.pin)) errors.pin = 'Enter a 6-digit PIN code.';
  // Reported by the browser: a help for HR, not proof of where the person was.
  d.locationCheck = LOCATION_CHECKS.indexOf(b.locationCheck) >= 0 ? b.locationCheck : 'Not checked';
  d.relocate = oneOf('relocate', YES_NO);

  d.introduction = text('introduction', CONFIG.MAX_ABOUT, true);
  if (!errors.introduction && d.introduction.length < 30) errors.introduction = 'Write at least 30 characters.';
  d.skills = text('skills', CONFIG.MAX_ABOUT, true);
  if (!errors.skills && d.skills.split(/[,;\n]/).filter(function (s) { return s.trim(); }).length > CONFIG.MAX_SKILLS) errors.skills = 'Enter up to ' + CONFIG.MAX_SKILLS + ' skills.';
  d.purpose = text('purpose', CONFIG.MAX_PURPOSE, true);
  d.candidateType = oneOf('candidateType', CANDIDATE_TYPES);
  d.experienceYears = '0';
  d.experience = [];
  if (d.candidateType === 'Experienced') {
    d.experienceYears = text('experienceYears', 4, true);
    if (!errors.experienceYears && !(/^\d{1,2}(\.\d)?$/.test(d.experienceYears) && Number(d.experienceYears) > 0 && Number(d.experienceYears) <= 60)) {
      errors.experienceYears = 'Enter years as a number, such as 2 or 2.5.';
    }
    const jobs = Array.isArray(b.experience) ? b.experience : [];
    if (!jobs.length || jobs.length > CONFIG.MAX_EXPERIENCE) errors.experience = 'Add between 1 and ' + CONFIG.MAX_EXPERIENCE + ' jobs.';
    const thisYear = new Date().getFullYear();
    d.experience = jobs.slice(0, CONFIG.MAX_EXPERIENCE).map(function (item, i) {
      const x = item && typeof item === 'object' ? item : {};
      const k = function (n) { return 'experience.' + i + '.' + n; };
      const current = x.current === true;
      const out = {
        company: text('company', 160, true, x, k('company')),
        role: text('role', 120, true, x, k('role')),
        fromYear: text('fromYear', 4, true, x, k('fromYear')),
        toYear: current ? '' : text('toYear', 4, true, x, k('toYear')),
        work: text('work', 500, false, x, k('work')),
        current: current,
      };
      ['fromYear', 'toYear'].forEach(function (y) {
        if (y === 'toYear' && current) return;
        if (!errors[k(y)] && !(/^\d{4}$/.test(out[y]) && out[y] >= 1950 && out[y] <= thisYear)) errors[k(y)] = 'Enter a valid year.';
      });
      if (!current && !errors[k('fromYear')] && !errors[k('toYear')] && Number(out.toYear) < Number(out.fromYear)) errors[k('toYear')] = 'Must be the same as or after From year.';
      return out;
    });
  }

  d.highestQualification = oneOf('highestQualification', QUALIFICATIONS);
  d.isStudent = oneOf('isStudent', YES_NO);
  d.gradYear = '';
  if (d.isStudent === 'Yes') {
    d.gradYear = text('gradYear', 4, true);
    const thisYear = new Date().getFullYear();
    if (!errors.gradYear && !(/^\d{4}$/.test(d.gradYear) && d.gradYear >= thisYear && d.gradYear <= thisYear + 6)) errors.gradYear = 'Choose a year.';
  }

  d.jobId = text('jobId', 40, false);
  d.department = oneOf('department', DEPARTMENTS);
  d.otherDepartment = text('otherDepartment', 80, d.department === 'Other Departments');
  d.siteWork = oneOf('siteWork', YES_NO);
  d.joinBy = oneOf('joinBy', JOIN_BY);

  const birthYear = errors.dob ? 0 : Number(d.dob.slice(0, 4));
  if (d.candidateType === 'Experienced' && birthYear && !errors.experienceYears && Number(d.experienceYears) > age_(d.dob) - 14) {
    errors.experienceYears = 'This does not match your date of birth.';
  }

  const seen = {};
  const maxYear = new Date().getFullYear() + 6;
  const list = Array.isArray(b.education) ? b.education : [];
  if (!list.length || list.length > CONFIG.MAX_EDUCATION) errors.education = 'Add between 1 and ' + CONFIG.MAX_EDUCATION + ' education records.';
  d.education = list.slice(0, CONFIG.MAX_EDUCATION).map(function (item, i) {
    const r = item && typeof item === 'object' ? item : {};
    const k = function (n) { return 'education.' + i + '.' + n; };
    const out = {
      institution: text('institution', 160, true, r, k('institution')),
      qualification: text('qualification', 80, true, r, k('qualification')),
      specialization: text('specialization', 120, i === 0 && NEEDS_DEGREE.indexOf(d.highestQualification) >= 0, r, k('specialization')),
      fromYear: text('fromYear', 4, true, r, k('fromYear')),
      toYear: text('toYear', 4, true, r, k('toYear')),
      score: text('score', 6, true, r, k('score')),
      scoreType: r.scoreType === 'CGPA' ? 'CGPA' : 'Percentage',
    };
    ['fromYear', 'toYear'].forEach(function (y) {
      if (!errors[k(y)] && !(/^\d{4}$/.test(out[y]) && out[y] >= 1950 && out[y] <= maxYear)) errors[k(y)] = 'Enter a valid year.';
    });
    if (!errors[k('fromYear')] && !errors[k('toYear')] && Number(out.toYear) < Number(out.fromYear)) errors[k('toYear')] = 'Must be the same as or after From year.';
    if (!errors[k('fromYear')] && birthYear && Number(out.fromYear) < birthYear + 3) errors[k('fromYear')] = 'This does not match your date of birth.';
    const same = [out.institution, out.qualification, out.fromYear].join('|').toLowerCase();
    if (out.institution && seen[same]) errors[k('institution')] = 'You have already added this record.';
    seen[same] = true;
    const max = out.scoreType === 'CGPA' ? 10 : 100;
    if (!errors[k('score')] && !(/^\d{1,3}(\.\d{1,2})?$/.test(out.score) && Number(out.score) > 0 && Number(out.score) <= max)) errors[k('score')] = 'Enter a number up to ' + max + '.';
    return out;
  });

  if (b.consent !== true) errors.consent = 'Your consent is needed to register.';

  const f = b.resume && typeof b.resume === 'object' ? b.resume : {};
  const match = /\.(pdf|docx?)$/i.exec(String(f.name || ''));
  const ext = match ? match[1].toLowerCase() : '';
  let bytes = null;
  if (!f.data) errors.resume = 'Upload your resume.';
  else if (!ext) errors.resume = 'Upload a PDF, DOC or DOCX file.';
  else {
    try { bytes = Utilities.base64Decode(String(f.data)); } catch (err) { bytes = null; }
    if (!bytes) errors.resume = 'The file could not be read. Choose it again.';
    else if (bytes.length > CONFIG.MAX_FILE_BYTES) errors.resume = 'The file must be 5 MB or smaller.';
    else if (bytes.length < CONFIG.MIN_FILE_BYTES) errors.resume = 'The file looks empty. Choose another file.';
    else if (!signatureOk_(bytes, ext)) errors.resume = 'The file content does not match its type. Save it again as PDF and upload.';
  }
  return { errors: errors, data: d, bytes: bytes, ext: ext };
}

/** Checks the first bytes, so a renamed .exe is refused. Apps Script bytes are signed. */
function signatureOk_(bytes, ext) {
  const sig = { pdf: [0x25, 0x50, 0x44, 0x46], doc: [0xd0, 0xcf, 0x11, 0xe0], docx: [0x50, 0x4b, 0x03, 0x04] }[ext];
  return sig.every(function (v, i) { return (bytes[i] & 0xff) === v; });
}

function age_(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (dt.toISOString().slice(0, 10) !== iso) return null;
  const t = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd').split('-').map(Number);
  const age = t[0] - m[1] - (t[1] < +m[2] || (t[1] === +m[2] && t[2] < +m[3]) ? 1 : 0);
  return age < 0 ? null : age;
}

/* ---------- helpers ---------- */

/** Active only when the TURNSTILE_SECRET script property is set. */
function captchaOk_(token) {
  const secret = PropertiesService.getScriptProperties().getProperty('TURNSTILE_SECRET');
  if (!secret) return true;
  if (!token) return false;
  const res = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'post', payload: { secret: secret, response: String(token) }, muteHttpExceptions: true,
  });
  try { return JSON.parse(res.getContentText()).success === true; } catch (err) { return false; }
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function prop_(name) {
  const v = PropertiesService.getScriptProperties().getProperty(name);
  if (!v) throw new Error(name + ' is missing. Run setup() first.');
  return v;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
