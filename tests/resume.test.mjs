import test from 'node:test'
import assert from 'node:assert/strict'
import { parseResume } from '../src/lib/parseResume.js'

test('common fresher resume', () => {
  const y = new Date().getFullYear()
  const r = parseResume(`RESUME
PRIYA S
Mobile: +91 98765 43210 | Email: Priya.S@Example.com
CAREER OBJECTIVE
To work as a mechanical engineer in a growing company and learn from real plants.
EDUCATION
B.E. Mechanical Engineering, Example Engineering College, Erode
${y - 3} - ${y + 1}  CGPA: 8.24
HSC - Sample Matriculation School, ${y - 3}, 91.5%
SSLC - Sample Matriculation School, ${y - 5}, 95%
TECHNICAL SKILLS
Design: AutoCAD, SolidWorks
Tools: MS Excel
PERSONAL DETAILS
Father's Name : Mr. Suresh K
Date of Birth : 04/05/2004
Gender : Female
Address : 12, Test Street, Perundurai, Erode - 638052, Tamil Nadu
DECLARATION
I declare that the above is true.`)
  assert.equal(r.firstName, 'Priya'); assert.equal(r.lastName, 'S')
  assert.equal(r.mobile, '9876543210'); assert.equal(r.email, 'priya.s@example.com')
  assert.equal(r.dob, '2004-05-04'); assert.equal(r.gender, 'Female'); assert.equal(r.fatherName, 'Suresh K')
  assert.equal(r.street, '12, Test Street'); assert.equal(r.area, 'Perundurai'); assert.equal(r.town, 'Erode'); assert.equal(r.currentCity, 'Erode'); assert.equal(r.state, 'Tamil Nadu'); assert.equal(r.pin, '638052')
  assert.equal(r.skills, 'AutoCAD, SolidWorks, MS Excel')
  assert.match(r.introduction, /^To work as a mechanical/)
  assert.equal(r.highestQualification, "Bachelor's degree"); assert.equal(r.isStudent, 'Yes'); assert.equal(r.gradYear, String(y + 1))
  assert.equal(r.education.length, 3)
  assert.deepEqual(r.education[0], { institution: 'Example Engineering College', qualification: 'B.E.', specialization: 'Mechanical Engineering', fromYear: String(y - 3), toYear: String(y + 1), score: '8.24', scoreType: 'CGPA' })
  assert.equal(r.education[1].qualification, 'HSC'); assert.equal(r.education[1].score, '91.5')
})

test('experienced resume with the college first and initials before the name', () => {
  const r = parseResume(`K. Arun Kumar
Site Engineer
Erode, Tamil Nadu 638001
arun@example.com  9123456780
SUMMARY
Civil engineer with 3.5 years of experience in concrete and site work.
WORK EXPERIENCE
Site Engineer, Example Builders, 2020 - 2023
Checked concrete quality
EDUCATION
Sample Institute of Technology
Bachelor of Engineering in Civil Engineering
2016 - 2020
72%
SKILLS
• Concrete testing
• AutoCAD`)
  assert.equal(r.firstName, 'Arun Kumar'); assert.equal(r.lastName, 'K')
  assert.equal(r.town, 'Erode'); assert.equal(r.pin, '638001')
  assert.equal(r.candidateType, 'Experienced'); assert.equal(r.experienceYears, '3.5')
  assert.deepEqual(r.experience.map((e) => [e.company, e.role, e.fromYear, e.toYear]), [['Example Builders', 'Site Engineer', '2020', '2023']])
  assert.equal(r.education.length, 1); assert.equal(r.education[0].institution, 'Sample Institute of Technology')
  assert.equal(r.education[0].specialization, 'Civil Engineering'); assert.equal(r.education[0].fromYear, '2016'); assert.equal(r.education[0].score, '72')
  assert.equal(r.isStudent, undefined)
})

test('education table', () => {
  const r = parseResume(`Name: Test Person
EDUCATIONAL QUALIFICATION
Course\tInstitution\tYear\tPercentage
B.Tech (Information Technology)\tExample College\t2024\t8.1 CGPA
HSC\tSample School\t2020\t88%`)
  assert.deepEqual(r.education.map((e) => [e.qualification, e.institution, e.toYear, e.score, e.scoreType]), [['B.Tech', 'Example College', '2024', '8.1', 'CGPA'], ['HSC', 'Sample School', '2020', '88', 'Percentage']])
  assert.equal(r.education[0].specialization, 'Information Technology')
})

test('text that is not a resume does not invent details', () => {
  const r = parseResume('Invoice 4471\nTotal due 1200 rupees for items we sent to you.\nPlease let me be sure it will be paid.')
  for (const k of ['email', 'mobile', 'dob', 'education', 'highestQualification', 'candidateType']) assert.equal(r[k], undefined, k)
})

test('side column first, with the name found by its size', () => {
  const r = parseResume(`SKILLS
Machine maintenance
Hydraulics
D.O.B: 3 March 2003
Arun Kumar
Maintenance Engineer
EDUCATION
SSLC\tSample Higher Secondary School\t2016\t94%`, 'Arun Kumar')
  assert.equal(r.firstName, 'Arun'); assert.equal(r.lastName, 'Kumar')
  assert.equal(r.skills, 'Machine maintenance, Hydraulics'); assert.equal(r.dob, '2003-03-03')
  assert.equal(r.education[0].qualification, 'SSLC'); assert.equal(r.education[0].institution, 'Sample Higher Secondary School')
})
