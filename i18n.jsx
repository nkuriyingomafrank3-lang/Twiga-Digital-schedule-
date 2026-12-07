import { createContext, useContext, useState, useCallback } from 'react'

const en = {
  appName: 'TWIGA SMART SCHEDULE', subtitle: 'Class Scheduling & Attendance Management System',
  studioName: 'Twiga Digital Smartphone Studio',
  // nav
  'nav.dashboard': 'Dashboard', 'nav.book': 'Book a Class', 'nav.schedule': 'My Schedule', 'nav.attendance': 'Attendance History',
  'nav.warnings': 'My Warnings', 'nav.notifications': 'Notifications', 'nav.profile': 'My Profile',
  'nav.students': 'Students', 'nav.availability': 'Availability', 'nav.bookings': 'Bookings', 'nav.calendar': 'Calendar',
  'nav.attendanceAdmin': 'Attendance', 'nav.warningsAdmin': 'Warnings', 'nav.reports': 'Reports', 'nav.settings': 'Settings',
  'nav.logout': 'Log out', 'nav.menu': 'Menu',
  // common
  save: 'Save', cancel: 'Cancel', close: 'Close', delete: 'Delete', edit: 'Edit', create: 'Create', search: 'Search',
  loading: 'Loading…', none: 'Nothing here yet.', confirm: 'Confirm', back: 'Back', actions: 'Actions', status: 'Status',
  date: 'Date', time: 'Time', course: 'Course', student: 'Student', reason: 'Reason', note: 'Note', all: 'All',
  today: 'Today', day: 'Day', week: 'Week', month: 'Month', prev: 'Previous', next: 'Next', print: 'Print', exportCsv: 'Export CSV',
  saved: 'Saved.', unlimited: 'Unlimited', optional: 'optional', email: 'Email', password: 'Password', phone: 'Phone',
  fullName: 'Full name', language: 'Language', from: 'From', to: 'To', total: 'Total',
  // auth
  signIn: 'Sign in', signInHelp: 'Use the email and password given to you by the Twiga admin. Forgot your password? Ask the admin to reset it.',
  invalidLogin: 'Wrong email or password.', inactiveAccount: 'Your account is deactivated. Contact the admin.',
  // statuses
  'st.booked': 'Booked', 'st.completed': 'Completed', 'st.cancelled': 'Cancelled', 'st.available': 'Available',
  'st.unavailable': 'Unavailable', 'st.mine': 'Your booking', 'st.attended': 'Attended', 'st.late': 'Late', 'st.no_show': 'No show',
  'st.excused': 'Excused absence', 'st.pending': 'Not marked', 'st.active': 'Active', 'st.inactive': 'Inactive', 'st.closed': 'Closed',
  // student dashboard
  welcome: 'Welcome, {name}', myCourses: 'My Courses', upcoming: 'Upcoming Classes', totalAttended: 'Classes Attended',
  remaining: 'Remaining Sessions', attendanceRate: 'Attendance Rate', myWarnings: 'My Warnings', recentNotifs: 'Recent notifications',
  noCourse: 'No course assigned yet.', noUpcoming: 'No upcoming classes. Book one to get started.', seeAll: 'See all',
  sessionsTotal: '{n} sessions in total',
  // booking
  bookTitle: 'Book a Class', pickDate: 'Pick a date', openDates: 'Dates with open times', noOpenDates: 'No open dates right now. Check back soon.',
  noSlots: 'No times on this date.', confirmBookingTitle: 'Confirm booking', confirmBookingText: 'Book {when}?', booking: 'Book this time',
  bookedOk: 'Booked! You will get reminders 24 hours and 1 hour before.', minNotice: 'Bookings need at least {h} hours notice.',
  // schedule
  reschedule: 'Reschedule', cancelClass: 'Cancel class', cancelReasonLabel: 'Why are you cancelling?', rescheduleTitle: 'Choose a new time',
  rescheduledOk: 'Class rescheduled.', cancelledOk: 'Class cancelled.', changeHistory: 'Schedule changes', pastClasses: 'Past classes',
  kindCancel: 'Cancelled', kindReschedule: 'Rescheduled', rescheduleRule: 'Rescheduling closes {h} hours before class.',
  // warnings
  warn1: 'First warning', warnN: 'Additional warning ({n})', noWarnings: 'You have no warnings. Keep it up!', adminNote: 'Admin note',
  'st.warn.active': 'Active', 'st.warn.excused': 'Excused',
  // notifications
  markAllRead: 'Mark all as read', noNotifs: 'No notifications yet.',
  'nt.booking_confirmed': 'Booking confirmed for {when}.',
  'nt.reminder_24h': 'Reminder: your class is tomorrow, {when}.',
  'nt.reminder_1h': 'Your class starts in 1 hour ({when}).',
  'nt.booking_rescheduled': 'Class moved from {old} to {new}.',
  'nt.booking_cancelled': 'Your class on {when} was cancelled.',
  'nt.attendance_updated': 'Attendance for {when}: {status}.',
  'nt.warning_issued': 'You received a warning (level {level}) for a missed class on {when}.',
  'nt.warning_excused': 'A warning was reviewed and excused by the admin.',
  'nt.new_booking': '{name} booked {when}.',
  'nt.booking_cancelled_admin': '{name} cancelled {when}. Reason: {reason}',
  'nt.booking_rescheduled_admin': '{name} moved a class from {old} to {new}.',
  'nt.repeated_absence': '{name} now has {count} active warnings for missed classes.',
  // profile
  profileTitle: 'My Profile', changePassword: 'Change password', newPassword: 'New password', passwordChanged: 'Password changed.',
  pwHint: 'At least 8 characters.',
  // admin dashboard
  'ad.total_students': 'Total students', 'ad.active_students': 'Active students', 'ad.todays_classes': "Today's classes",
  'ad.upcoming_bookings': 'Upcoming bookings', 'ad.available_slots': 'Open slots (next 30 days)', 'ad.attended': 'Attended',
  'ad.late': 'Late', 'ad.no_shows': 'No shows', 'ad.pending_cancellations': 'New cancellations', 'ad.students_with_warnings': 'Students with warnings',
  markReviewed: 'Mark all reviewed', adminDashboard: 'Admin Dashboard', todayList: "Today's schedule",
  // students
  newStudent: 'New student', editStudent: 'Edit student', totalSessions: 'Total sessions', totalSessionsHelp: 'Leave empty for unlimited.',
  initialPassword: 'Initial password', generate: 'Generate', resetPassword: 'Reset password', deactivate: 'Deactivate', activate: 'Activate',
  studentCreated: 'Student created. Share these login details with the student:', copy: 'Copy', copied: 'Copied.', viewSchedule: 'Schedule',
  confirmDeactivate: 'Deactivate this student? They will be signed out and cannot log in.', passwordReset: 'Password updated. Share it with the student:',
  // availability
  availTitle: 'Availability', startTime: 'Start time', endTime: 'End time', classLength: 'Class length', hours1: '1 hour', hours2: '2 hours', hours3: '3 hours',
  breaks: 'Breaks / unavailable periods', addBreak: 'Add break', closeDate: 'Close this date', reopenDate: 'Reopen', dayNote: 'Note',
  saveAvailability: 'Save availability', previewSlots: 'Slots this will create', existingAvail: 'Scheduled dates', confirmDeleteAvail: 'Delete availability for {d}? Existing bookings are kept.',
  confirmCloseWarn: 'This date has {n} booked class(es). Closing it does not cancel them.', slotCount: '{n} slots',
  // bookings admin
  bookingsTitle: 'Bookings', newBooking: 'Book for student', cancelBookingTitle: 'Cancel booking', allStatuses: 'All statuses',
  // attendance admin
  attendanceTitle: 'Attendance', markAs: 'Mark as', notStarted: 'Class has not started yet.', unmarked: 'Needs marking',
  // warnings admin
  warningsTitle: 'Warnings', excuse: 'Excuse', reactivate: 'Reactivate', addNote: 'Add / edit note', repeatedAbsences: 'Repeated absences',
  addWarning: 'Add manual warning', warnReason: 'Reason',
  // calendar
  calendarTitle: 'Calendar', openDay: 'Open', classesCount: '{n} classes',
  // reports
  reportsTitle: 'Reports', daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', totalBookings: 'Bookings', rescheduled: 'Rescheduled',
  cancelledN: 'Cancelled', perStudent: 'Per student',
  // settings
  settingsTitle: 'Settings', courses: 'Courses', addCourse: 'Add course', courseName: 'Course name', description: 'Description', rules: 'Booking rules',
  bookingMinHours: 'Minimum hours before class to book', rescheduleMinHours: 'Minimum hours before class to reschedule', timezone: 'Timezone',
  // errors
  'err.slot_taken': 'Sorry, someone just booked that time. Please pick another.',
  'err.slot_unavailable': 'That time is not available.', 'err.no_sessions_left': 'No sessions left on your plan. Contact the admin.',
  'err.too_late_to_reschedule': 'It is too late to reschedule this class.', 'err.reason_required': 'Please give a reason.',
  'err.class_started': 'This class has already started.', 'err.class_not_started': 'The class has not started yet.',
  'err.booking_not_found': 'Booking not found.', 'err.forbidden': 'You are not allowed to do that.', 'err.same_slot': 'Pick a different time.',
  'err.account_inactive': 'This account is deactivated.', 'err.email_exists': 'That email is already used.', 'err.weak_password': 'Password must be at least 8 characters.',
  'err.missing_fields': 'Please fill in all required fields.', 'err.not_authenticated': 'Please sign in again.', 'err.generic': 'Something went wrong. Please try again.',
}

const rw = {
  appName: 'TWIGA SMART SCHEDULE', subtitle: 'Uburyo bwo gutegura amasomo no gukurikirana ukwitabira',
  studioName: 'Twiga Digital Smartphone Studio',
  'nav.dashboard': 'Imbonerahamwe', 'nav.book': 'Fata isomo', 'nav.schedule': 'Gahunda yanjye', 'nav.attendance': 'Amateka yo kwitabira',
  'nav.warnings': 'Ibihano byanjye', 'nav.notifications': 'Ubutumwa', 'nav.profile': 'Umwirondoro wanjye',
  'nav.students': 'Abanyeshuri', 'nav.availability': 'Igihe gihari', 'nav.bookings': 'Amasomo yafashwe', 'nav.calendar': 'Kalendari',
  'nav.attendanceAdmin': 'Kwitabira', 'nav.warningsAdmin': 'Ibihano', 'nav.reports': 'Raporo', 'nav.settings': 'Igenamiterere',
  'nav.logout': 'Sohoka', 'nav.menu': 'Menyu',
  save: 'Bika', cancel: 'Reka', close: 'Funga', delete: 'Siba', edit: 'Hindura', create: 'Kora', search: 'Shakisha',
  loading: 'Birimo gutegurwa…', none: 'Nta kintu kiraboneka.', confirm: 'Emeza', back: 'Subira inyuma', actions: 'Ibikorwa', status: 'Imimerere',
  date: 'Itariki', time: 'Isaha', course: 'Isomo', student: 'Umunyeshuri', reason: 'Impamvu', note: 'Icyitonderwa', all: 'Byose',
  today: 'Uyu munsi', day: 'Umunsi', week: 'Icyumweru', month: 'Ukwezi', prev: 'Ibibanza', next: 'Ibikurikira', print: 'Sohora', exportCsv: 'Kuramo CSV',
  saved: 'Byabitswe.', unlimited: 'Nta mupaka', optional: 'si ngombwa', email: 'Imeri', password: 'Ijambobanga', phone: 'Telefoni',
  fullName: 'Amazina yombi', language: 'Ururimi', from: 'Kuva', to: 'Kugeza', total: 'Yose hamwe',
  signIn: 'Injira', signInHelp: 'Koresha imeri n’ijambobanga wahawe n’umuyobozi wa Twiga. Wibagiwe ijambobanga? Saba umuyobozi kurihindura.',
  invalidLogin: 'Imeri cyangwa ijambobanga si byo.', inactiveAccount: 'Konti yawe yahagaritswe. Vugana n’umuyobozi.',
  'st.booked': 'Byafashwe', 'st.completed': 'Byarangiye', 'st.cancelled': 'Byahagaritswe', 'st.available': 'Birahari',
  'st.unavailable': 'Ntibihari', 'st.mine': 'Isomo ryawe', 'st.attended': 'Yitabiriye', 'st.late': 'Yatinze', 'st.no_show': 'Ntiyaje',
  'st.excused': 'Yemerewe kudaboneka', 'st.pending': 'Ntibirashyirwaho', 'st.active': 'Ikora', 'st.inactive': 'Ntikora', 'st.closed': 'Bifunze',
  welcome: 'Murakaza neza, {name}', myCourses: 'Amasomo yanjye', upcoming: 'Amasomo ari imbere', totalAttended: 'Amasomo nitabiriye',
  remaining: 'Amasomo asigaye', attendanceRate: 'Ijanisha ryo kwitabira', myWarnings: 'Ibihano byanjye', recentNotifs: 'Ubutumwa buheruka',
  noCourse: 'Nta somo urahabwa.', noUpcoming: 'Nta masomo ari imbere. Fata isomo utangire.', seeAll: 'Reba byose',
  sessionsTotal: 'Amasomo {n} yose hamwe',
  bookTitle: 'Fata isomo', pickDate: 'Hitamo itariki', openDates: 'Amatariki afite ibihe bihari', noOpenDates: 'Nta matariki ahari ubu. Ongera urebe nyuma.',
  noSlots: 'Nta bihe bihari kuri iyi tariki.', confirmBookingTitle: 'Emeza gufata isomo', confirmBookingText: 'Fata {when}?', booking: 'Fata iki gihe',
  bookedOk: 'Byafashwe! Uzibutswa mbere y’amasaha 24 n’isaha 1.', minNotice: 'Ugomba gufata isomo nibura amasaha {h} mbere.',
  reschedule: 'Hindura igihe', cancelClass: 'Hagarika isomo', cancelReasonLabel: 'Ni iyihe mpamvu uhagaritse?', rescheduleTitle: 'Hitamo igihe gishya',
  rescheduledOk: 'Igihe cy’isomo cyahinduwe.', cancelledOk: 'Isomo ryahagaritswe.', changeHistory: 'Impinduka za gahunda', pastClasses: 'Amasomo yashize',
  kindCancel: 'Ryahagaritswe', kindReschedule: 'Igihe cyahinduwe', rescheduleRule: 'Guhindura igihe birangira amasaha {h} mbere y’isomo.',
  warn1: 'Igihano cya mbere', warnN: 'Igihano cyiyongereye ({n})', noWarnings: 'Nta bihano ufite. Komereza aho!', adminNote: 'Icyitonderwa cy’umuyobozi',
  'st.warn.active': 'Gikora', 'st.warn.excused': 'Cyababariwe',
  markAllRead: 'Shyira byose ko byasomwe', noNotifs: 'Nta butumwa buraboneka.',
  'nt.booking_confirmed': 'Isomo ryemejwe kuri {when}.',
  'nt.reminder_24h': 'Wibuke: isomo ryawe ni ejo, {when}.',
  'nt.reminder_1h': 'Isomo ryawe riratangira nyuma y’isaha 1 ({when}).',
  'nt.booking_rescheduled': 'Isomo ryimuwe kuva kuri {old} ryimurirwa kuri {new}.',
  'nt.booking_cancelled': 'Isomo ryawe rya {when} ryahagaritswe.',
  'nt.attendance_updated': 'Kwitabira kuri {when}: {status}.',
  'nt.warning_issued': 'Wahawe igihano (icyiciro {level}) kubera isomo utitabiriye kuri {when}.',
  'nt.warning_excused': 'Umuyobozi yasuzumye igihano akibabarira.',
  'nt.new_booking': '{name} yafashe {when}.',
  'nt.booking_cancelled_admin': '{name} yahagaritse {when}. Impamvu: {reason}',
  'nt.booking_rescheduled_admin': '{name} yimuye isomo kuva kuri {old} ariyimurira kuri {new}.',
  'nt.repeated_absence': '{name} afite ibihano {count} bikora kubera kutitabira.',
  profileTitle: 'Umwirondoro wanjye', changePassword: 'Hindura ijambobanga', newPassword: 'Ijambobanga rishya', passwordChanged: 'Ijambobanga ryahinduwe.',
  pwHint: 'Nibura inyuguti 8.',
  'ad.total_students': 'Abanyeshuri bose', 'ad.active_students': 'Abanyeshuri bakora', 'ad.todays_classes': 'Amasomo y’uyu munsi',
  'ad.upcoming_bookings': 'Amasomo ari imbere', 'ad.available_slots': 'Ibihe bihari (iminsi 30)', 'ad.attended': 'Bitabiriye',
  'ad.late': 'Batinze', 'ad.no_shows': 'Ntibaje', 'ad.pending_cancellations': 'Ihagarikwa rishya', 'ad.students_with_warnings': 'Abafite ibihano',
  markReviewed: 'Shyira byose ko byarebwe', adminDashboard: 'Imbonerahamwe y’umuyobozi', todayList: 'Gahunda y’uyu munsi',
  newStudent: 'Umunyeshuri mushya', editStudent: 'Hindura umunyeshuri', totalSessions: 'Amasomo yose', totalSessionsHelp: 'Siga ubusa niba nta mupaka.',
  initialPassword: 'Ijambobanga ry’itangiriro', generate: 'Rikore', resetPassword: 'Hindura ijambobanga', deactivate: 'Hagarika', activate: 'Zongera gukora',
  studentCreated: 'Umunyeshuri yakozwe. Mumuhe aya makuru yo kwinjira:', copy: 'Koporora', copied: 'Byakoporowe.', viewSchedule: 'Gahunda',
  confirmDeactivate: 'Hagarika uyu munyeshuri? Azasohorwa kandi ntazongera kwinjira.', passwordReset: 'Ijambobanga ryahinduwe. Muritumenyeshe:',
  availTitle: 'Igihe gihari', startTime: 'Isaha yo gutangira', endTime: 'Isaha yo kurangiza', classLength: 'Igihe cy’isomo', hours1: 'Isaha 1', hours2: 'Amasaha 2', hours3: 'Amasaha 3',
  breaks: 'Ikiruhuko / ibihe bidahari', addBreak: 'Ongeraho ikiruhuko', closeDate: 'Funga uyu munsi', reopenDate: 'Ongera ufungure', dayNote: 'Icyitonderwa',
  saveAvailability: 'Bika igihe gihari', previewSlots: 'Ibihe bizakorwa', existingAvail: 'Amatariki yateguwe', confirmDeleteAvail: 'Siba igihe gihari cya {d}? Amasomo yafashwe arasigara.',
  confirmCloseWarn: 'Uyu munsi ufite amasomo {n} yafashwe. Kuwufunga ntibiyahagarika.', slotCount: 'Ibihe {n}',
  bookingsTitle: 'Amasomo yafashwe', newBooking: 'Fatira umunyeshuri', cancelBookingTitle: 'Hagarika isomo', allStatuses: 'Imimerere yose',
  attendanceTitle: 'Kwitabira', markAs: 'Shyiraho', notStarted: 'Isomo ntiriratangira.', unmarked: 'Bikeneye gushyirwaho',
  warningsTitle: 'Ibihano', excuse: 'Babarira', reactivate: 'Subizaho', addNote: 'Ongeraho / hindura icyitonderwa', repeatedAbsences: 'Kutitabira kenshi',
  addWarning: 'Ongeraho igihano', warnReason: 'Impamvu',
  calendarTitle: 'Kalendari', openDay: 'Fungura', classesCount: 'Amasomo {n}',
  reportsTitle: 'Raporo', daily: 'Ya buri munsi', weekly: 'Y’icyumweru', monthly: 'Y’ukwezi', totalBookings: 'Amasomo yafashwe', rescheduled: 'Yimuwe',
  cancelledN: 'Yahagaritswe', perStudent: 'Ku munyeshuri',
  settingsTitle: 'Igenamiterere', courses: 'Amasomo', addCourse: 'Ongeraho isomo', courseName: 'Izina ry’isomo', description: 'Ibisobanuro', rules: 'Amategeko yo gufata isomo',
  bookingMinHours: 'Amasaha make mbere yo gufata isomo', rescheduleMinHours: 'Amasaha make mbere yo guhindura igihe', timezone: 'Isaha y’akarere',
  'err.slot_taken': 'Mbabarira, hari umuntu uherutse gufata iki gihe. Hitamo ikindi.',
  'err.slot_unavailable': 'Iki gihe ntikiboneka.', 'err.no_sessions_left': 'Nta masomo asigaye. Vugana n’umuyobozi.',
  'err.too_late_to_reschedule': 'Byatinze guhindura igihe cy’iri somo.', 'err.reason_required': 'Nyamuneka tanga impamvu.',
  'err.class_started': 'Isomo ryamaze gutangira.', 'err.class_not_started': 'Isomo ntiriratangira.',
  'err.booking_not_found': 'Isomo ntiribonetse.', 'err.forbidden': 'Ntiwemerewe kubikora.', 'err.same_slot': 'Hitamo ikindi gihe.',
  'err.account_inactive': 'Iyi konti yahagaritswe.', 'err.email_exists': 'Iyi imeri isanzwe ikoreshwa.', 'err.weak_password': 'Ijambobanga rigomba kuba rifite nibura inyuguti 8.',
  'err.missing_fields': 'Uzuza ibisabwa byose.', 'err.not_authenticated': 'Nyamuneka ongera winjire.', 'err.generic': 'Hari ikitagenze neza. Ongera ugerageze.',
}

const dict = { en, rw }
const Ctx = createContext(null)

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('lang') || 'en') // UI preference only
  const setLang = useCallback((l) => { localStorage.setItem('lang', l); setLangState(l); document.documentElement.lang = l }, [])
  const t = useCallback((key, vars) => {
    let s = dict[lang]?.[key] ?? en[key] ?? key
    if (vars) for (const k of Object.keys(vars)) s = s.replaceAll(`{${k}}`, vars[k] ?? '')
    return s
  }, [lang])
  const err = useCallback((e) => {
    const code = (e?.message || String(e || '')).trim()
    const k = `err.${code}`
    return dict[lang]?.[k] ?? en[k] ?? t('err.generic')
  }, [lang, t])
  return <Ctx.Provider value={{ lang, setLang, t, err }}>{children}</Ctx.Provider>
}
export const useI18n = () => useContext(Ctx)
