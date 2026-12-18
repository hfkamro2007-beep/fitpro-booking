// NFR-04: Arabic / English switch. Arabic uses right-to-left layout.
// All screen texts are here. Role names, FSM states and payment methods
// are stored in the database in English exactly as in the SRS; only their
// display is translated.
import { createContext, useContext, useEffect, useState } from 'react'

const en = {
  'common.back': 'Back',
  'common.loading': 'Loading…',
  'common.wait': 'Please wait…',

  'welcome.system': 'FitPro Booking System',
  'welcome.text': 'Book your home personal-training session in a few taps. No more waiting on WhatsApp.',

  'auth.login': 'Log in',
  'auth.signup': 'Sign up',
  'auth.createAccount': 'Create account',
  'auth.haveAccount': 'Already have an account?',
  'auth.noAccount': 'New to FitPro?',
  'auth.consent': 'I agree that FitPro Personal Trainers stores and uses my personal data (name, email, phone and training sessions) to manage my bookings.',
  'auth.checkEmail': 'We sent a link to your email. Open it to finish creating your account, then log in.',
  'auth.noProfile': 'Your account has no user profile. Please contact the manager.',

  'field.fullName': 'Full name',
  'field.email': 'Email',
  'field.phone': 'Phone',
  'field.password': 'Password',
  'field.role': 'Role',
  'field.client': 'Client',
  'field.trainer': 'Trainer',
  'field.dateTime': 'Date and time',
  'field.bookedBy': 'Booked by',
  'field.status': 'Status',
  'field.package': 'Package',
  'field.amount': 'Amount',
  'field.date': 'Date',
  'field.method': 'Payment method',
  'field.session': 'Session',
  'field.consent': 'Data consent',

  'role.Client': 'Client',
  'role.Trainer': 'Trainer',
  'role.Secretary': 'Secretary',
  'role.Manager': 'Manager',

  'status.Booked': 'Booked',
  'status.Ended': 'Ended',
  'status.Cancelled': 'Cancelled',
  'status.Late Cancelled': 'Late Cancelled',

  'method.Cash': 'Cash',
  'method.CliQ': 'CliQ',

  'nav.home': 'Home',
  'nav.book': 'Book',
  'nav.mySessions': 'My sessions',
  'nav.notifications': 'Notifications',
  'nav.myTimes': 'My available times',
  'nav.bookForClient': 'Book for a client',
  'nav.dashboard': 'Dashboard',
  'nav.unpaid': 'Sessions without payment',
  'nav.users': 'Users and roles',
  'nav.unpaidShort': 'Unpaid',
  'nav.usersShort': 'Users',
  'nav.myTimesShort': 'My times',
  'nav.packages': 'Packages',
  'nav.payments': 'Payments',
  'nav.allBookings': 'All bookings',
  'bookings.status': 'Status',
  'bookings.all': 'All',
  'bookings.noPayment': 'No payment',
  'bookings.none': 'No bookings',

  'settings.title': 'Account settings',
  'settings.language': 'Language',
  'settings.logout': 'Log out',
  'settings.save': 'Save',
  'settings.saved': 'Your details were saved.',

  'home.welcome': 'Welcome, {name}',
  'home.remaining': 'Sessions remaining in your package',
  'home.expires': 'Package ends on {date}',
  'home.noPackage': 'No active package',
  'home.nextSession': 'Your next session',
  'home.noNext': 'No upcoming sessions',
  'home.bookNow': 'Book a session',

  'buy.title': 'Buy a package',
  'buy.option4': '4 sessions - 45 JOD',
  'buy.option8': '8 sessions - 85 JOD',
  'buy.confirm': 'Buy the {n}-session package?',
  'buy.yes': 'Yes',
  'buy.no': 'No',

  'book.chooseTitle': 'Choose trainer and day',
  'book.chooseTrainer': 'Choose the trainer',
  'book.chooseDay': 'Choose the day',
  'book.dotHint': 'Days with available times',
  'book.showTimes': 'Show available times',
  'book.noTimes': 'No available times on this day',
  'book.noTrainers': 'No trainers yet',
  'book.timesTitle': 'Available times',
  'book.chooseOtherDay': 'Choose another day',
  'book.book': 'Book',
  'book.forClient': 'Booking for: {name}',

  'confirm.title': 'Booking confirmation',
  'confirm.done': 'Your session is booked',
  'confirm.another': 'Book for another client',

  'sessions.upcoming': 'Upcoming',
  'sessions.history': 'Past and cancelled',
  'sessions.none': 'Nothing here yet',

  'cancel.button': 'Cancel',
  'cancel.title': 'Cancel this session?',
  'cancel.freeRule': 'More than 24 hours are left, so nothing is deducted.',
  'cancel.lateTitle': 'Less than 24 hours are left.',
  'cancel.lateRule': 'FitPro rule: a cancellation less than 24 hours before the session counts as a used session. One session will be deducted from your package. If you have no package, the session price ({price}) will be recorded as unpaid.',
  'cancel.confirm': 'Yes, cancel the session',
  'cancel.keep': 'No, keep it',
  'cancel.doneFree': 'Session cancelled. Nothing was deducted. Your trainer has been notified.',
  'cancel.doneLate': 'Session cancelled late: it was counted as used. Your trainer has been notified.',

  'notifType.Cancellation': 'Session cancelled',
  'notifType.Reminder 24h': 'Reminder: session tomorrow',
  'notifType.Reminder 1h': 'Reminder: session in 1 hour',
  'notif.cancelled': '{client} cancelled the session on {when}.',
  'notif.reminder24h': 'Your session with {trainer} is on {when}.',
  'notif.reminder1h': 'Your session with {trainer} starts at {when}.',
  'notif.emptyClient': 'No notifications. Reminders appear here 24 hours and 1 hour before your sessions.',
  'notif.emptyTrainer': 'No notifications. You will see here when a client cancels a session.',

  'trainer.today': "Today's sessions",
  'trainer.noToday': 'No sessions today',
  'trainer.pastNotEnded': 'Past sessions not ended yet',

  'times.list': 'Available times on this day',
  'times.remove': 'Remove',
  'times.add': 'Add an available time',
  'times.start': 'Start',
  'times.end': 'End',
  'times.addButton': 'Add',
  'times.added': 'Time added.',
  'times.bookedHint': 'Booked times are marked Booked. They cannot be removed, and clients do not see them.',
  'times.booked': 'Booked',

  'session.title': 'Session details',
  'session.pkgInfo': '{r} of {total} sessions left (ends {date})',

  'end.button': 'End session',
  'end.notYet': 'You can end the session from its start time.',
  'end.donePackage': 'Session ended. One session was deducted from the package ({n} left).',
  'end.doneNoPackage': 'Session ended. The client has no package: please record the payment.',

  'pay.record': 'Record payment',
  'pay.save': 'Save payment',
  'pay.paid': 'Paid',
  'pay.unpaid': 'Unpaid',
  'pay.none': 'No payment recorded',
  'pay.noMethod': 'Not paid yet',

  'secretary.intro': 'A client called or sent a WhatsApp message? Book the session for them here.',
  'secretary.today': "Today's bookings",
  'secretary.upcoming': 'Upcoming bookings',
  'secretary.noToday': 'No bookings today',
  'secretary.noUpcoming': 'No upcoming bookings',
  'secretary.chooseClient': 'Choose the client',
  'secretary.search': 'Search by name or phone',
  'secretary.noClients': 'No clients found',

  'dash.today': "Today's sessions",
  'dash.upcoming': 'Upcoming bookings',
  'dash.activePkgs': 'Active packages',
  'dash.expiredPkgs': 'Expired packages',
  'dash.paidTotal': 'Total paid',
  'dash.unpaidTotal': 'Total unpaid',

  'unpaid.intro': 'Sessions that ended with no payment recorded (and not covered by a package).',
  'unpaid.none': 'All ended sessions have a payment recorded.',

  'users.saved': '{name} is now {role}.',

  'pkg.active': 'Active',
  'pkg.expired': 'Expired',
  'pkg.activeList': 'Active packages',
  'pkg.expiredList': 'Expired packages',
  'pkg.remaining': 'Remaining sessions',
  'pkg.purchase': 'Purchase date',
  'pkg.expiry': 'Expiry date',

  'err.NOT_AVAILABLE': 'This time is not available',
  'err.CONSENT_REQUIRED': 'Please tick the data consent box to sign up.',
  'err.NOT_ALLOWED': 'You are not allowed to do this.',
  'err.FINAL_STATE': 'This session is already Ended or Cancelled. No more changes are allowed.',
  'err.NOT_STARTED': 'The session has not started yet.',
  'err.ALREADY_STARTED': 'The session has already started and cannot be cancelled.',
  'err.TIME_IN_PAST': 'This time is in the past.',
  'err.TIME_OVERLAP': 'This time overlaps another available time.',
  'err.TIME_ALREADY_BOOKED': 'You already have a booked session at this time.',
  'err.CLIENT_REQUIRED': 'Please choose a client.',
  'err.NOT_ENDED': 'Payment can be recorded only after the session has ended.',
  'err.BAD_METHOD': 'Choose Cash or CliQ.',
  'err.BAD_AMOUNT': 'Enter an amount greater than 0.',
  'err.ALREADY_PAID': 'A payment is already recorded for this session.',
  'err.LOGIN': 'Wrong email or password.',
  'err.EXISTS': 'An account with this email already exists.',
  'err.INVALID_EMAIL': 'Please enter a valid email, for example name@example.com',
  'err.INVALID_PHONE': 'Enter a Jordanian mobile number, for example 0791234567',
  'err.INVALID_NAME': 'Enter your full name: at least 2 letters, using only Arabic or English letters and spaces.',
  'err.INVALID_PASSWORD': 'The password must have at least 8 characters, with at least one letter and one number.',
  'err.SIGNUP_REJECTED': 'Sign up was refused. Please check every field and tick the consent box.',
  'err.EMAIL_NOT_CONFIRMED': 'Please confirm your email before you log in.',
  'err.HAS_PACKAGE': 'You already have a package with sessions left.',
  'err.BAD_PACKAGE': 'Choose the 4-session or the 8-session package.',
  'err.GENERIC': 'Something went wrong. Please try again.',
}

const ar = {
  'common.back': 'رجوع',
  'common.loading': 'جارٍ التحميل…',
  'common.wait': 'يرجى الانتظار…',

  'welcome.system': 'نظام حجوزات FitPro',
  'welcome.text': 'احجز جلسة التدريب الشخصي في منزلك بضغطات قليلة، بدون انتظار على واتساب.',

  'auth.login': 'تسجيل الدخول',
  'auth.signup': 'إنشاء حساب',
  'auth.createAccount': 'إنشاء الحساب',
  'auth.haveAccount': 'لديك حساب؟',
  'auth.noAccount': 'جديد في FitPro؟',
  'auth.consent': 'أوافق على أن تحفظ FitPro Personal Trainers بياناتي الشخصية (الاسم والبريد الإلكتروني والهاتف وجلسات التدريب) وتستخدمها لإدارة حجوزاتي.',
  'auth.checkEmail': 'أرسلنا رابطاً إلى بريدك الإلكتروني. افتحه لإكمال إنشاء حسابك، ثم سجّل الدخول.',
  'auth.noProfile': 'لا يوجد ملف مستخدم لحسابك. يرجى التواصل مع المدير.',

  'field.fullName': 'الاسم الكامل',
  'field.email': 'البريد الإلكتروني',
  'field.phone': 'الهاتف',
  'field.password': 'كلمة المرور',
  'field.role': 'الدور',
  'field.client': 'العميل',
  'field.trainer': 'المدرب',
  'field.dateTime': 'التاريخ والوقت',
  'field.bookedBy': 'تم الحجز بواسطة',
  'field.status': 'الحالة',
  'field.package': 'الباقة',
  'field.amount': 'المبلغ',
  'field.date': 'التاريخ',
  'field.method': 'طريقة الدفع',
  'field.session': 'الجلسة',
  'field.consent': 'الموافقة على البيانات',

  'role.Client': 'عميل',
  'role.Trainer': 'مدرب',
  'role.Secretary': 'سكرتير',
  'role.Manager': 'مدير',

  'status.Booked': 'محجوزة',
  'status.Ended': 'منتهية',
  'status.Cancelled': 'ملغاة',
  'status.Late Cancelled': 'ملغاة متأخرًا',

  'method.Cash': 'نقدًا',
  'method.CliQ': 'كليك CliQ',

  'nav.home': 'الرئيسية',
  'nav.book': 'احجز',
  'nav.mySessions': 'جلساتي',
  'nav.notifications': 'الإشعارات',
  'nav.myTimes': 'أوقاتي المتاحة',
  'nav.bookForClient': 'حجز لعميل',
  'nav.dashboard': 'لوحة التحكم',
  'nav.unpaid': 'جلسات بدون دفع',
  'nav.users': 'المستخدمون والأدوار',
  'nav.unpaidShort': 'بدون دفع',
  'nav.usersShort': 'المستخدمون',
  'nav.myTimesShort': 'أوقاتي',
  'nav.packages': 'الباقات',
  'nav.payments': 'المدفوعات',
  'nav.allBookings': 'جميع الحجوزات',
  'bookings.status': 'الحالة',
  'bookings.all': 'الكل',
  'bookings.noPayment': 'لا يوجد دفع',
  'bookings.none': 'لا توجد حجوزات',

  'settings.title': 'إعدادات الحساب',
  'settings.language': 'اللغة',
  'settings.logout': 'تسجيل الخروج',
  'settings.save': 'حفظ',
  'settings.saved': 'تم حفظ بياناتك.',

  'home.welcome': 'أهلًا، {name}',
  'home.remaining': 'الجلسات المتبقية في باقتك',
  'home.expires': 'تنتهي الباقة في {date}',
  'home.noPackage': 'لا توجد باقة فعّالة',
  'home.nextSession': 'جلستك القادمة',
  'home.noNext': 'لا توجد جلسات قادمة',
  'home.bookNow': 'احجز جلسة',

  'buy.title': 'شراء باقة',
  'buy.option4': '4 جلسات - 45 د.أ',
  'buy.option8': '8 جلسات - 85 د.أ',
  'buy.confirm': 'شراء باقة الـ {n} جلسات؟',
  'buy.yes': 'نعم',
  'buy.no': 'لا',

  'book.chooseTitle': 'اختر المدرب واليوم',
  'book.chooseTrainer': 'اختر المدرب',
  'book.chooseDay': 'اختر اليوم',
  'book.dotHint': 'أيام فيها أوقات متاحة',
  'book.showTimes': 'اعرض الأوقات المتاحة',
  'book.noTimes': 'لا توجد أوقات متاحة في هذا اليوم',
  'book.noTrainers': 'لا يوجد مدربون بعد',
  'book.timesTitle': 'الأوقات المتاحة',
  'book.chooseOtherDay': 'اختر يومًا آخر',
  'book.book': 'احجز',
  'book.forClient': 'الحجز للعميل: {name}',

  'confirm.title': 'تأكيد الحجز',
  'confirm.done': 'تم حجز جلستك',
  'confirm.another': 'حجز لعميل آخر',

  'sessions.upcoming': 'القادمة',
  'sessions.history': 'السابقة والملغاة',
  'sessions.none': 'لا يوجد شيء بعد',

  'cancel.button': 'إلغاء',
  'cancel.title': 'إلغاء هذه الجلسة؟',
  'cancel.freeRule': 'متبقٍ أكثر من 24 ساعة، لذلك لن يُخصم شيء.',
  'cancel.lateTitle': 'متبقٍ أقل من 24 ساعة.',
  'cancel.lateRule': 'قاعدة FitPro: الإلغاء قبل أقل من 24 ساعة من الجلسة يُحسب جلسةً مستخدمة. ستُخصم جلسة واحدة من باقتك. وإذا لم تكن لديك باقة، يُسجَّل سعر الجلسة ({price}) كمبلغ غير مدفوع.',
  'cancel.confirm': 'نعم، ألغِ الجلسة',
  'cancel.keep': 'لا، أبقِها',
  'cancel.doneFree': 'تم إلغاء الجلسة ولم يُخصم شيء. تم إشعار مدربك.',
  'cancel.doneLate': 'تم إلغاء الجلسة متأخرًا وحُسبت جلسةً مستخدمة. تم إشعار مدربك.',

  'notifType.Cancellation': 'تم إلغاء جلسة',
  'notifType.Reminder 24h': 'تذكير: جلسة غدًا',
  'notifType.Reminder 1h': 'تذكير: جلسة بعد ساعة',
  'notif.cancelled': 'ألغى {client} الجلسة بتاريخ {when}.',
  'notif.reminder24h': 'جلستك مع {trainer} بتاريخ {when}.',
  'notif.reminder1h': 'جلستك مع {trainer} تبدأ {when}.',
  'notif.emptyClient': 'لا توجد إشعارات. تظهر التذكيرات هنا قبل جلستك بـ 24 ساعة وبساعة واحدة.',
  'notif.emptyTrainer': 'لا توجد إشعارات. سترى هنا عندما يلغي عميل جلسة.',

  'trainer.today': 'جلسات اليوم',
  'trainer.noToday': 'لا توجد جلسات اليوم',
  'trainer.pastNotEnded': 'جلسات سابقة لم تُنهَ بعد',

  'times.list': 'الأوقات المتاحة في هذا اليوم',
  'times.remove': 'حذف',
  'times.add': 'إضافة وقت متاح',
  'times.start': 'البداية',
  'times.end': 'النهاية',
  'times.addButton': 'إضافة',
  'times.added': 'تمت إضافة الوقت.',
  'times.bookedHint': 'الأوقات المحجوزة تظهر بعلامة "محجوز"، ولا يمكن حذفها، ولا يراها العملاء.',
  'times.booked': 'محجوز',

  'session.title': 'تفاصيل الجلسة',
  'session.pkgInfo': 'متبقٍ {r} من {total} جلسات (تنتهي {date})',

  'end.button': 'إنهاء الجلسة',
  'end.notYet': 'يمكنك إنهاء الجلسة ابتداءً من وقت بدايتها.',
  'end.donePackage': 'انتهت الجلسة. خُصمت جلسة واحدة من الباقة (متبقٍ {n}).',
  'end.doneNoPackage': 'انتهت الجلسة. لا توجد باقة للعميل: يرجى تسجيل الدفع.',

  'pay.record': 'تسجيل الدفع',
  'pay.save': 'حفظ الدفع',
  'pay.paid': 'مدفوع',
  'pay.unpaid': 'غير مدفوع',
  'pay.none': 'لم يُسجَّل أي دفع',
  'pay.noMethod': 'لم يُدفع بعد',

  'secretary.intro': 'اتصل عميل أو أرسل رسالة واتساب؟ احجز له الجلسة من هنا.',
  'secretary.today': 'حجوزات اليوم',
  'secretary.upcoming': 'الحجوزات القادمة',
  'secretary.noToday': 'لا توجد حجوزات اليوم',
  'secretary.noUpcoming': 'لا توجد حجوزات قادمة',
  'secretary.chooseClient': 'اختر العميل',
  'secretary.search': 'ابحث بالاسم أو الهاتف',
  'secretary.noClients': 'لا يوجد عملاء',

  'dash.today': 'جلسات اليوم',
  'dash.upcoming': 'الحجوزات القادمة',
  'dash.activePkgs': 'الباقات الفعّالة',
  'dash.expiredPkgs': 'الباقات المنتهية',
  'dash.paidTotal': 'إجمالي المدفوع',
  'dash.unpaidTotal': 'إجمالي غير المدفوع',

  'unpaid.intro': 'جلسات انتهت دون تسجيل أي دفع (وغير مغطاة بباقة).',
  'unpaid.none': 'كل الجلسات المنتهية لها دفع مسجل.',

  'users.saved': 'أصبح {name} الآن {role}.',

  'pkg.active': 'فعّالة',
  'pkg.expired': 'منتهية',
  'pkg.activeList': 'الباقات الفعّالة',
  'pkg.expiredList': 'الباقات المنتهية',
  'pkg.remaining': 'الجلسات المتبقية',
  'pkg.purchase': 'تاريخ الشراء',
  'pkg.expiry': 'تاريخ الانتهاء',

  'err.NOT_AVAILABLE': 'هذا الوقت غير متاح',
  'err.CONSENT_REQUIRED': 'يرجى وضع علامة على مربع الموافقة على البيانات لإنشاء الحساب.',
  'err.NOT_ALLOWED': 'غير مسموح لك بهذا الإجراء.',
  'err.FINAL_STATE': 'هذه الجلسة منتهية أو ملغاة، ولا يمكن تغييرها.',
  'err.NOT_STARTED': 'لم تبدأ الجلسة بعد.',
  'err.ALREADY_STARTED': 'بدأت الجلسة ولا يمكن إلغاؤها.',
  'err.TIME_IN_PAST': 'هذا الوقت في الماضي.',
  'err.TIME_OVERLAP': 'هذا الوقت يتداخل مع وقت متاح آخر.',
  'err.TIME_ALREADY_BOOKED': 'لديك جلسة محجوزة في هذا الوقت.',
  'err.CLIENT_REQUIRED': 'يرجى اختيار العميل.',
  'err.NOT_ENDED': 'يمكن تسجيل الدفع فقط بعد انتهاء الجلسة.',
  'err.BAD_METHOD': 'اختر نقدًا أو كليك.',
  'err.BAD_AMOUNT': 'أدخل مبلغًا أكبر من صفر.',
  'err.ALREADY_PAID': 'يوجد دفع مسجل لهذه الجلسة.',
  'err.LOGIN': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  'err.EXISTS': 'يوجد حساب بهذا البريد الإلكتروني.',
  'err.INVALID_EMAIL': 'يرجى إدخال بريد إلكتروني صحيح، مثل name@example.com',
  'err.INVALID_PHONE': 'أدخل رقم هاتف أردني، مثل 0791234567',
  'err.INVALID_NAME': 'أدخل اسمك الكامل: حرفان على الأقل، بأحرف عربية أو إنجليزية ومسافات فقط.',
  'err.INVALID_PASSWORD': 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل، وأن تحتوي على حرف واحد ورقم واحد على الأقل.',
  'err.SIGNUP_REJECTED': 'تم رفض إنشاء الحساب. يرجى التحقق من جميع الحقول ووضع علامة على مربع الموافقة.',
  'err.EMAIL_NOT_CONFIRMED': 'يرجى تأكيد بريدك الإلكتروني قبل تسجيل الدخول.',
  'err.HAS_PACKAGE': 'لديك باقة فيها جلسات متبقية.',
  'err.BAD_PACKAGE': 'اختر باقة الـ 4 جلسات أو باقة الـ 8 جلسات.',
  'err.GENERIC': 'حدث خطأ. يرجى المحاولة مرة أخرى.',
}

export const dictionaries = { en, ar }

const ERROR_CODES = [
  'NOT_AVAILABLE', 'CONSENT_REQUIRED', 'NOT_ALLOWED', 'FINAL_STATE', 'NOT_STARTED',
  'ALREADY_STARTED', 'TIME_IN_PAST', 'TIME_OVERLAP', 'TIME_ALREADY_BOOKED',
  'CLIENT_REQUIRED', 'NOT_ENDED', 'BAD_METHOD', 'BAD_AMOUNT', 'ALREADY_PAID',
  'INVALID_EMAIL', 'INVALID_PHONE', 'INVALID_NAME', 'HAS_PACKAGE', 'BAD_PACKAGE',
]

const LangContext = createContext(null)

function savedLang() {
  try {
    return localStorage.getItem('fitpro-lang') === 'ar' ? 'ar' : 'en'
  } catch {
    return 'en'
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(savedLang)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr' // NFR-04 right-to-left
  }, [lang])

  function setLang(l) {
    setLangState(l)
    try { localStorage.setItem('fitpro-lang', l) } catch { /* private mode */ }
  }

  function t(key, vars = {}) {
    const text = dictionaries[lang][key] ?? en[key] ?? key
    return text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')
  }

  // Turns a database / login error into a readable message.
  function errMsg(error) {
    const m = error?.message || ''
    const authCode = error?.code || ''
    const code = ERROR_CODES.find((c) => m.includes(c))
    if (code) return t(`err.${code}`)
    if (authCode === 'email_not_confirmed' || /email not confirmed/i.test(m)) return t('err.EMAIL_NOT_CONFIRMED')
    if (/invalid login credentials/i.test(m)) return t('err.LOGIN')
    if (/already registered|already exists/i.test(m)) return t('err.EXISTS')
    // Supabase Auth "invalid email" errors
    if (authCode === 'email_address_invalid' || /validate email|invalid format|email address .* is invalid|invalid email/i.test(m)) {
      return t('err.INVALID_EMAIL')
    }
    if (authCode === 'weak_password' || /password/i.test(m)) return t('err.INVALID_PASSWORD')
    // the database refused the sign up (consent or a field rule)
    if (/database error saving new user/i.test(m)) return t('err.SIGNUP_REJECTED')
    if (/row-level security|permission denied/i.test(m)) return t('err.NOT_ALLOWED')
    return `${t('err.GENERIC')} (${m})`
  }

  return <LangContext.Provider value={{ lang, setLang, t, errMsg }}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)
