import { registerLoadTask } from "./page-loader.js?v=25";
import { API_BASE_URL } from "./config.js?v=25";
import { extraTranslations } from "./i18n-km.js?v=25";
import { getUser } from "./session.js?v=25";
import { setDefaultDormName, setTenantBranding } from "./tenant-branding.js?v=25";

const languageKey = "dormfix.language";
const systemLanguageKey = "dormfix.systemDefaultLanguage";
const translations = {
  "Main navigation": "ការរុករកសំខាន់",
  "How it works": "របៀបដំណើរការ",
  "Features": "មុខងារ",
  "Pricing": "តម្លៃ",
  "FAQ": "សំណួរដែលគេសួរញឹកញាប់",
  "Back to plans": "ត្រឡប់ទៅផែនការ",
  "Your dorm sign-in URL": "តំណចូលប្រព័ន្ធអន្តេវាសិកដ្ឋានរបស់អ្នក",
  "Share this link with residents and staff. Sign-in is available after email verification and, for paid plans, payment approval.": "ចែករំលែកតំណនេះជាមួយអ្នកស្នាក់នៅ និងបុគ្គលិក។ អាចចូលប្រើបានបន្ទាប់ពីផ្ទៀងផ្ទាត់អ៊ីមែល ហើយសម្រាប់គម្រោងបង់ប្រាក់ ត្រូវរង់ចាំការអនុម័តការទូទាត់ផងដែរ។",
  "Share this link with residents and staff so they can sign in to your dorm.": "ចែករំលែកតំណនេះជាមួយអ្នកស្នាក់នៅ និងបុគ្គលិក ដើម្បីឱ្យពួកគេចូលប្រព័ន្ធអន្តេវាសិកដ្ឋានរបស់អ្នក។",
  "Sign-in URL": "URL សម្រាប់ចូលប្រព័ន្ធ",
  "Copy URL": "ចម្លង URL",
  "Sign-in URL copied.": "បានចម្លង URL ចូលប្រព័ន្ធហើយ។",
  "The URL is selected. Copy it to share with your dorm.": "បានជ្រើសរើស URL ហើយ។ សូមចម្លងវាដើម្បីចែករំលែកជាមួយអន្តេវាសិកដ្ឋាន។",
  "DORM REPAIRS, MADE SIMPLE": "ការជួសជុលអន្តេវាសិកដ្ឋាន កាន់តែងាយស្រួល",
  "Make it easier for residents to get things fixed.": "ជួយឱ្យអ្នកស្នាក់នៅអាចស្នើសុំជួសជុលបានកាន់តែងាយស្រួល។",
  "One clear place to report a repair, follow progress, and talk with your dorm team.": "កន្លែងតែមួយសម្រាប់រាយការណ៍បញ្ហា តាមដានវឌ្ឍនភាព និងទាក់ទងក្រុមអន្តេវាសិកដ្ឋាន។",
  "See how it works": "មើលរបៀបដំណើរការ",
  "THREE SIMPLE STEPS": "៣ ជំហានងាយៗ",
  "From problem to progress": "ពីបញ្ហាទៅដំណោះស្រាយ",
  "Report the problem": "រាយការណ៍បញ្ហា",
  "Residents describe what's broken and can add a photo.": "អ្នកស្នាក់នៅអាចពិពណ៌នាអ្វីដែលខូច និងបន្ថែមរូបថត។",
  "Keep everyone updated": "ធ្វើបច្ចុប្បន្នភាពដល់អ្នកពាក់ព័ន្ធ",
  "Your team assigns the work and shares clear progress.": "ក្រុមការងាររបស់អ្នកចាត់តាំងការងារ និងចែករំលែកវឌ្ឍនភាពយ៉ាងច្បាស់។",
  "Confirm the repair": "បញ្ជាក់ការជួសជុល",
  "Residents follow the request until the repair is finished.": "អ្នកស្នាក់នៅអាចតាមដានសំណើរហូតដល់ការជួសជុលរួចរាល់។",
  "BUILT FOR DORM TEAMS": "បង្កើតឡើងសម្រាប់ក្រុមអន្តេវាសិកដ្ឋាន",
  "Less chasing. Clearer updates.": "កាត់បន្ថយការតាមសួរ និងទទួលព័ត៌មានច្បាស់ជាងមុន។",
  "Residents and staff can follow the same request from the first report to the completed repair.": "អ្នកស្នាក់នៅ និងបុគ្គលិកអាចតាមដានសំណើតែមួយ ចាប់ពីពេលរាយការណ៍រហូតដល់ជួសជុលរួចរាល់។",
  "Repair requests with optional photos": "សំណើជួសជុលដែលអាចភ្ជាប់រូបថត",
  "Clear request status and assignment": "ស្ថានភាពសំណើ និងការចាត់តាំងច្បាស់លាស់",
  "Messages and updates in one place": "សារ និងព័ត៌មានថ្មីៗនៅកន្លែងតែមួយ",
  "English and Khmer support": "គាំទ្រភាសាអង់គ្លេស និងខ្មែរ",
  "PLANS FOR EVERY DORM": "ផែនការសម្រាប់អន្តេវាសិកដ្ឋានគ្រប់ទំហំ",
  "Start with a free trial": "ចាប់ផ្តើមដោយការសាកល្បងឥតគិតថ្លៃ",
  "Start free trial": "ចាប់ផ្តើមការសាកល្បងឥតគិតថ្លៃ",
  "Choose the plan and billing period that suit your dorm. No card is needed to start the trial.": "ជ្រើសរើសផែនការ និងរយៈពេលទូទាត់ដែលសមស្រប។ មិនចាំបាច់មានកាតដើម្បីចាប់ផ្តើមសាកល្បងទេ។",
  "Billing period": "រយៈពេលទូទាត់",
  "Monthly": "ប្រចាំខែ",
  "1 year": "១ ឆ្នាំ",
  "2 years": "២ ឆ្នាំ",
  "A 1-year period is selected by default.": "បានជ្រើសរើសរយៈពេល ១ ឆ្នាំជាលំនាំដើម។",
  "Loading plans...": "កំពុងផ្ទុកផែនការ...",
  "Try again": "ព្យាយាមម្តងទៀត",
  "Most popular": "ពេញនិយមបំផុត",
  "No payment required": "មិនចាំបាច់ទូទាត់ប្រាក់ទេ",
  "per month": "ក្នុងមួយខែ",
  "active students": "សិស្សសកម្ម",
  "active technicians": "អ្នកបច្ចេកទេសសកម្ម",
  "Dorm name, logo and background": "ឈ្មោះ និមិត្តសញ្ញា និងរូបភាពផ្ទៃខាងក្រោយ",
  "Cost reports": "របាយការណ៍ចំណាយ",
  "Export reports to CSV": "នាំចេញរបាយការណ៍ជា CSV",
  "Custom main color": "ពណ៌ចម្បងផ្ទាល់ខ្លួន",
  "Hide Powered by DormFix": "លាក់ «Powered by DormFix»",
  "Paid signup coming soon": "ការចុះឈ្មោះគម្រោងបង់ប្រាក់នឹងមានឆាប់ៗនេះ",
  "Plan and billing": "ផែនការ និងការទូទាត់",
  "Loading your plan and payment history...": "កំពុងផ្ទុកផែនការ និងប្រវត្តិការទូទាត់...",
  "See your current plan, account limits, payment status, and renewal options.": "មើលផែនការបច្ចុប្បន្ន កម្រិតគណនី ស្ថានភាពទូទាត់ និងជម្រើសបន្តការជាវ។",
  "Your current plan": "ផែនការបច្ចុប្បន្នរបស់អ្នក",
  "Your plan and billing dates are shown below.": "ព័ត៌មានផែនការ និងកាលបរិច្ឆេទទូទាត់របស់អ្នកមាននៅខាងក្រោម។",
  "Current plan": "ផែនការបច្ចុប្បន្ន",
  "No active plan": "មិនមានផែនការសកម្មទេ",
  "Choose a plan below to start your subscription.": "ជ្រើសរើសផែនការខាងក្រោមដើម្បីចាប់ផ្តើមការជាវ។",
  "Status": "ស្ថានភាព",
  "Started": "ថ្ងៃចាប់ផ្តើម",
  "Ends": "ថ្ងៃបញ្ចប់",
  "Cancellation": "ការលុបចោល",
  "Ends at period end": "បញ្ចប់នៅចុងរយៈពេល",
  "Not scheduled": "មិនបានកំណត់ពេល",
  "Your free trial is active. Upgrade at any time to add more capacity.": "ការសាកល្បងឥតគិតថ្លៃរបស់អ្នកកំពុងដំណើរការ។ អ្នកអាចដំឡើងផែនការគ្រប់ពេលដើម្បីបន្ថែមកម្រិតប្រើប្រាស់។",
  "Your subscription and current account usage.": "ការជាវ និងការប្រើប្រាស់គណនីបច្ចុប្បន្នរបស់អ្នក។",
  "Students": "សិស្ស",
  "Technicians": "អ្នកបច្ចេកទេស",
  "Choose a plan": "ជ្រើសរើសផែនការ",
  "Prices are confirmed by DormFix before you pay. No card details are collected.": "DormFix នឹងបញ្ជាក់តម្លៃមុនពេលអ្នកបង់ប្រាក់។ យើងមិនប្រមូលព័ត៌មានកាតទេ។",
  "1 month": "១ ខែ",
  "12 months": "១២ ខែ",
  "24 months": "២៤ ខែ",
  "Continue to payment": "បន្តទៅការទូទាត់",
  "Payment in progress": "ការទូទាត់កំពុងដំណើរការ",
  "Your receipt is with the DormFix review team. We will email you after the review.": "បង្កាន់ដៃរបស់អ្នកកំពុងរង់ចាំការត្រួតពិនិត្យពីក្រុម DormFix។ យើងនឹងផ្ញើអ៊ីមែលជូនបន្ទាប់ពីពិនិត្យរួច។",
  "Your checkout is ready. Upload the payment receipt to send it for review.": "ការទូទាត់របស់អ្នករួចរាល់។ សូមបញ្ចូលបង្កាន់ដៃដើម្បីផ្ញើទៅពិនិត្យ។",
  "Payment history": "ប្រវត្តិការទូទាត់",
  "Receipts are private to your dorm and the DormFix review team.": "បង្កាន់ដៃនេះអាចមើលបានតែអន្តេវាសិកដ្ឋានអ្នក និងក្រុមពិនិត្យ DormFix ប៉ុណ្ណោះ។",
  "No payments have been made yet.": "មិនទាន់មានការទូទាត់ទេ។",
  "Payment needed": "ត្រូវការទូទាត់",
  "Past due": "ហួសកាលកំណត់",
  "Expired": "ផុតកំណត់",
  "Cancelled": "បានលុបចោល",
  "Receipt needed": "ត្រូវការបង្កាន់ដៃ",
  "Approved": "បានអនុម័ត",
  "Rejected": "បានបដិសេធ",
  "Complete payment": "បញ្ចប់ការទូទាត់",
  "SECURE MANUAL PAYMENT": "ការទូទាត់ដោយដៃមានសុវត្ថិភាព",
  "Complete your payment": "បញ្ចប់ការទូទាត់របស់អ្នក",
  "Pay the amount shown, then upload your payment receipt. DormFix will review the payment before activating your plan.": "សូមបង់ចំនួនទឹកប្រាក់ដែលបានបង្ហាញ រួចបញ្ចូលបង្កាន់ដៃទូទាត់។ DormFix នឹងពិនិត្យការទូទាត់មុនពេលដំណើរការផែនការរបស់អ្នក។",
  "Loading payment details...": "កំពុងផ្ទុកព័ត៌មានទូទាត់...",
  "Amount to pay": "ចំនួនត្រូវបង់",
  "DormFix KHQR payment code": "កូដទូទាត់ KHQR របស់ DormFix",
  "Loading KHQR payment code...": "កំពុងផ្ទុកកូដទូទាត់ KHQR...",
  "This QR includes the exact amount and expires in 30 minutes. Refresh it if needed.": "កូដ QR នេះមានចំនួនទឹកប្រាក់ត្រឹមត្រូវ ហើយផុតកំណត់ក្នុងរយៈពេល ៣០ នាទី។ សូមបង្កើតកូដថ្មីបើចាំបាច់។",
  "This is a static QR. Enter the amount shown above if your banking app asks.": "នេះជាកូដ QR ថេរ។ សូមបញ្ចូលចំនួនទឹកប្រាក់ខាងលើ ប្រសិនបើកម្មវិធីធនាគារសួរ។",
  "Refresh payment QR": "បង្កើតកូដ QR ទូទាត់ថ្មី",
  "Payment QR refreshed. You can scan the new code now.": "កូដ QR ទូទាត់ថ្មីរួចរាល់ហើយ។ អ្នកអាចស្កេនកូដថ្មីឥឡូវនេះ។",
  "Open ABA PayWay": "បើក ABA PayWay",
  "Payment receipt (JPG or PNG, up to 5 MB)": "បង្កាន់ដៃទូទាត់ (JPG ឬ PNG ទំហំរហូតដល់ ៥ MB)",
  "Upload only the payment confirmation. Do not upload identity documents or unrelated files.": "បញ្ចូលតែភស្តុតាងទូទាត់ប៉ុណ្ណោះ។ កុំបញ្ចូលឯកសារអត្តសញ្ញាណ ឬឯកសារមិនពាក់ព័ន្ធ។",
  "Send receipt for review": "ផ្ញើបង្កាន់ដៃទៅពិនិត្យ",
  "Waiting for payment review": "កំពុងរង់ចាំការត្រួតពិនិត្យការទូទាត់",
  "Your receipt has been sent. We will email you after the DormFix team reviews it.": "បង្កាន់ដៃរបស់អ្នកត្រូវបានផ្ញើហើយ។ យើងនឹងផ្ញើអ៊ីមែលជូនបន្ទាប់ពីក្រុម DormFix ពិនិត្យរួច។",
  "View plan and billing": "មើលផែនការ និងការទូទាត់",
  "Back to plan and billing": "ត្រឡប់ទៅផែនការ និងការទូទាត់",
  "DORMFIX PLATFORM": "វេទិកា DORMFIX",
  "This sign-in is only for authorized DormFix payment reviewers.": "ការចូលនេះសម្រាប់តែអ្នកមានសិទ្ធិត្រួតពិនិត្យការទូទាត់របស់ DormFix ប៉ុណ្ណោះ។",
  "Platform owner sign in": "ចូលគណនីម្ចាស់វេទិកា",
  "Dorm manager sign in": "ចូលគណនីអ្នកគ្រប់គ្រងអន្តេវាសិកដ្ឋាន",
  "Payment review": "ការត្រួតពិនិត្យការទូទាត់",
  "Check each private receipt before approving or rejecting a payment.": "ពិនិត្យបង្កាន់ដៃឯកជននីមួយៗ មុនពេលអនុម័ត ឬបដិសេធការទូទាត់។",
  "Loading payments...": "កំពុងផ្ទុកការទូទាត់...",
  "No payments match this filter.": "មិនមានការទូទាត់ដែលត្រូវនឹងការជ្រើសរើសនេះទេ។",
  "Waiting for review": "កំពុងរង់ចាំការត្រួតពិនិត្យ",
  "View private receipt": "មើលបង្កាន់ដៃឯកជន",
  "Reason for rejection (required only when rejecting)": "មូលហេតុនៃការបដិសេធ (ត្រូវបញ្ចូលតែពេលបដិសេធ)",
  "Approve payment": "អនុម័តការទូទាត់",
  "Reject payment": "បដិសេធការទូទាត់",
  "Rejection reason": "មូលហេតុនៃការបដិសេធ",
  "Period": "រយៈពេល",
  "Amount": "ចំនួនទឹកប្រាក់",
  "Review note": "កំណត់ចំណាំការត្រួតពិនិត្យ",
  "Reason for rejection": "មូលហេតុនៃការបដិសេធ",
  "Your payment was received and is waiting for review.": "ការទូទាត់របស់អ្នកត្រូវបានទទួល ហើយកំពុងរង់ចាំការត្រួតពិនិត្យ។",
  "Give the dorm manager a clear reason so they know what to fix.": "សូមផ្តល់មូលហេតុច្បាស់លាស់ដល់អ្នកគ្រប់គ្រង ដើម្បីឱ្យពួកគេដឹងពីអ្វីដែលត្រូវកែតម្រូវ។",
  "Payment approved and the subscription is active.": "ការទូទាត់ត្រូវបានអនុម័ត ហើយការជាវបានដំណើរការ។",
  "Payment rejected. The dorm manager has been emailed.": "ការទូទាត់ត្រូវបានបដិសេធ។ បានផ្ញើអ៊ីមែលជូនអ្នកគ្រប់គ្រងហើយ។",
  "The KHQR payment code has not been configured.": "មិនទាន់បានកំណត់កូដទូទាត់ KHQR ទេ។",
  "The dorm payment QR code is not available.": "កូដទូទាត់របស់អន្តេវាសិកដ្ឋានមិនអាចប្រើបានទេ។",
  "The configured payment QR must be a JPG or PNG image.": "កូដទូទាត់ដែលបានកំណត់ត្រូវជារូបភាព JPG ឬ PNG។",
  "Save": "សន្សំ",
  "Price unavailable for this billing period.": "មិនមានតម្លៃសម្រាប់រយៈពេលទូទាត់នេះទេ។",
  "GOOD TO KNOW": "ព័ត៌មានគួរដឹង",
  "Frequently asked questions": "សំណួរដែលគេសួរញឹកញាប់",
  "How does the free trial work?": "តើការសាកល្បងឥតគិតថ្លៃដំណើរការយ៉ាងដូចម្តេច?",
  "Your 14-day trial starts after you verify your email. You can begin without making a payment.": "ការសាកល្បងរយៈពេល ១៤ ថ្ងៃចាប់ផ្តើមបន្ទាប់ពីអ្នកផ្ទៀងផ្ទាត់អ៊ីមែល។ អ្នកអាចចាប់ផ្តើមដោយមិនចាំបាច់បង់ប្រាក់។",
  "Can residents see other dorms' requests?": "តើអ្នកស្នាក់នៅអាចមើលសំណើរបស់អន្តេវាសិកដ្ឋានផ្សេងបានទេ?",
  "No. Each dorm's requests, messages, photos and account data are kept private to that dorm.": "ទេ។ សំណើ សារ រូបថត និងទិន្នន័យគណនីរបស់អន្តេវាសិកដ្ឋាននីមួយៗត្រូវបានរក្សាទុកជាឯកជន។",
  "Do I need a credit card to try DormFix?": "តើខ្ញុំត្រូវការកាតឥណទានដើម្បីសាកល្បង DormFix ដែរឬទេ?",
  "No. The free trial does not require a card or payment.": "ទេ។ ការសាកល្បងឥតគិតថ្លៃមិនតម្រូវឱ្យមានកាត ឬការទូទាត់ទេ។",
  "Can I change plans later?": "តើខ្ញុំអាចប្តូរផែនការនៅពេលក្រោយបានទេ?",
  "Yes. Dorm managers can upgrade or renew a plan from the billing page using KHQR. DormFix reviews each payment before activating the paid plan.": "បាទ/ចាស។ អ្នកគ្រប់គ្រងអាចដំឡើង ឬបន្តផែនការពីទំព័រទូទាត់ដោយប្រើ KHQR។ DormFix នឹងពិនិត្យការទូទាត់នីមួយៗមុនពេលដំណើរការផែនការបង់ប្រាក់។",
  "Questions about DormFix?": "មានសំណួរអំពី DormFix មែនទេ?",
  "Contact the DormFix team for help choosing a plan.": "ទាក់ទងក្រុម DormFix ដើម្បីសុំជំនួយជ្រើសរើសផែនការ។",
  "Try the existing demo": "សាកល្បងទម្រង់សាកល្បងដែលមានស្រាប់",
  "Choose an account to open the demo dorm sign-in page.": "ជ្រើសរើសគណនីដើម្បីបើកទំព័រចូលគណនីសាកល្បង។",
  "Start your free trial": "ចាប់ផ្តើមការសាកល្បងឥតគិតថ្លៃ",
  "YOUR DORM, BETTER CONNECTED": "អន្តេវាសិកដ្ឋានរបស់អ្នក ភ្ជាប់ទំនាក់ទំនងកាន់តែប្រសើរ",
  "Start your 14-day free trial": "ចាប់ផ្តើមការសាកល្បងឥតគិតថ្លៃរយៈពេល ១៤ ថ្ងៃ",
  "No payment is needed. Your trial begins when you verify your email address.": "មិនចាំបាច់បង់ប្រាក់ទេ។ ការសាកល្បងចាប់ផ្តើមពេលអ្នកផ្ទៀងផ្ទាត់អាសយដ្ឋានអ៊ីមែល។",
  "Sign-up steps": "ជំហានចុះឈ្មោះ",
  "Choose plan": "ជ្រើសរើសផែនការ",
  "Your details": "ព័ត៌មានរបស់អ្នក",
  "Review": "ពិនិត្យ",
  "Loading available plans...": "កំពុងផ្ទុកផែនការដែលអាចជ្រើសរើសបាន...",
  "Choose your plan": "ជ្រើសរើសផែនការរបស់អ្នក",
  "Free trial": "សាកល្បងឥតគិតថ្លៃ",
  "14 days · up to 20 students and 2 technicians": "១៤ ថ្ងៃ · សិស្សរហូតដល់ ២០ នាក់ និងអ្នកបច្ចេកទេស ២ នាក់",
  "No card or payment is required. Paid plan signup will be available soon.": "មិនត្រូវការកាត ឬការទូទាត់ទេ។ ការចុះឈ្មោះផែនការបង់ប្រាក់នឹងមានឆាប់ៗនេះ។",
  "Paid plan signup will be available soon.": "ការចុះឈ្មោះផែនការបង់ប្រាក់នឹងមានឆាប់ៗនេះ។",
  "Choose an available plan to continue.": "ជ្រើសរើសផែនការដែលអាចប្រើបានដើម្បីបន្ត។",
  "View plans": "មើលផែនការ",
  "Continue": "បន្ត",
  "Your name": "ឈ្មោះរបស់អ្នក",
  "Email address": "អាសយដ្ឋានអ៊ីមែល",
  "Use at least 12 characters.": "ប្រើយ៉ាងតិច ១២ តួអក្សរ។",
  "Confirm password": "បញ្ជាក់ពាក្យសម្ងាត់",
  "Review details": "ពិនិត្យព័ត៌មាន",
  "The passwords do not match.": "ពាក្យសម្ងាត់មិនដូចគ្នាទេ។",
  "Plan": "ផែនការ",
  "Email": "អ៊ីមែល",
  "Dorm": "អន្តេវាសិកដ្ឋាន",
  "Today": "ថ្ងៃនេះ",
  "$0 · no payment required": "$0 · មិនចាំបាច់ទូទាត់ប្រាក់ទេ",
  "Trial starts": "ការសាកល្បងចាប់ផ្តើម",
  "After email verification": "បន្ទាប់ពីផ្ទៀងផ្ទាត់អ៊ីមែល",
  "I understand my trial begins after I verify my email address.": "ខ្ញុំយល់ថាការសាកល្បងចាប់ផ្តើមបន្ទាប់ពីខ្ញុំផ្ទៀងផ្ទាត់អាសយដ្ឋានអ៊ីមែល។",
  "Create dorm account": "បង្កើតគណនីអន្តេវាសិកដ្ឋាន",
  "Check your email": "ពិនិត្យអ៊ីមែលរបស់អ្នក",
  "The link is valid for 24 hours. In local development, check the API console for the verification email.": "តំណនេះមានសុពលភាព ២៤ ម៉ោង។ ក្នុងការអភិវឌ្ឍក្នុងម៉ាស៊ីន សូមពិនិត្យកុងសូល API ដើម្បីមើលអ៊ីមែលផ្ទៀងផ្ទាត់។",
  "Back to DormFix": "ត្រឡប់ទៅ DormFix",
  "Already have an account? Use your dorm's sign-in link.": "មានគណនីរួចហើយមែនទេ? ប្រើតំណចូលគណនីរបស់អន្តេវាសិកដ្ឋានអ្នក។",
  "Free trial sign-up is not available right now.": "ការចុះឈ្មោះសាកល្បងឥតគិតថ្លៃមិនអាចប្រើបាននៅពេលនេះទេ។",
  "Plans could not be loaded.": "មិនអាចផ្ទុកផែនការបានទេ។",
  "Your sign-up could not be completed. Please try again.": "មិនអាចបញ្ចប់ការចុះឈ្មោះបានទេ។ សូមព្យាយាមម្តងទៀត។",
  "We sent a verification link to": "យើងបានផ្ញើតំណផ្ទៀងផ្ទាត់ទៅ",
  "EMAIL VERIFICATION": "ការផ្ទៀងផ្ទាត់អ៊ីមែល",
  "Verify your email": "ផ្ទៀងផ្ទាត់អ៊ីមែលរបស់អ្នក",
  "Verifying your email...": "កំពុងផ្ទៀងផ្ទាត់អ៊ីមែលរបស់អ្នក...",
  "This verification link is invalid or has expired. Please try again.": "តំណផ្ទៀងផ្ទាត់នេះមិនត្រឹមត្រូវ ឬផុតកំណត់ហើយ។ សូមព្យាយាមម្តងទៀត។",
  "A new verification email could not be sent. Please try again.": "មិនអាចផ្ញើអ៊ីមែលផ្ទៀងផ្ទាត់ថ្មីបានទេ។ សូមព្យាយាមម្តងទៀត។",
  "If a pending account exists for this email, a new verification link has been sent.": "ប្រសិនបើមានគណនីដែលកំពុងរង់ចាំសម្រាប់អ៊ីមែលនេះ តំណផ្ទៀងផ្ទាត់ថ្មីត្រូវបានផ្ញើហើយ។",
  "Send a new verification link": "ផ្ញើតំណផ្ទៀងផ្ទាត់ថ្មី",
  "Back to plans": "ត្រឡប់ទៅផែនការ",
  "Continue to sign in": "បន្តទៅការចូលគណនី",
  "Start again": "ចាប់ផ្តើមម្តងទៀត",
  "Enter your name.": "បញ្ចូលឈ្មោះរបស់អ្នក។",
  "Enter a valid email address.": "បញ្ចូលអាសយដ្ឋានអ៊ីមែលត្រឹមត្រូវ។",
  "Choose a password.": "ជ្រើសរើសពាក្យសម្ងាត់។",
  "Enter your dorm name.": "បញ្ចូលឈ្មោះអន្តេវាសិកដ្ឋានរបស់អ្នក។",
  "Choose a plan.": "ជ្រើសរើសផែនការ។",
  "A free trial has already been used with this email address.": "អ៊ីមែលនេះធ្លាប់ប្រើការសាកល្បងឥតគិតថ្លៃរួចហើយ។",
  "An account already uses this email address.": "មានគណនីមួយប្រើអាសយដ្ឋានអ៊ីមែលនេះរួចហើយ។",
  "Paid plans are not available for sign-up yet. Choose the free trial.": "មិនទាន់អាចចុះឈ្មោះផែនការបង់ប្រាក់បានទេ។ សូមជ្រើសរើសការសាកល្បងឥតគិតថ្លៃ។",
  "This verification link is invalid or has expired. Please sign up again.": "តំណផ្ទៀងផ្ទាត់នេះមិនត្រឹមត្រូវ ឬផុតកំណត់ហើយ។ សូមចុះឈ្មោះម្តងទៀត។",
  "Too many sign-up attempts. Please wait an hour and try again.": "បានព្យាយាមចុះឈ្មោះច្រើនដងពេក។ សូមរង់ចាំមួយម៉ោង រួចព្យាយាមម្តងទៀត។",
  "Too many sign-in attempts. Please wait 15 minutes and try again.": "បានព្យាយាមចូលគណនីច្រើនដងពេក។ សូមរង់ចាំ ១៥ នាទី រួចព្យាយាមម្តងទៀត។",
  "Your email is verified. Your 14-day free trial is ready.": "អ៊ីមែលរបស់អ្នកត្រូវបានផ្ទៀងផ្ទាត់ហើយ។ ការសាកល្បងឥតគិតថ្លៃ ១៤ ថ្ងៃរបស់អ្នករួចរាល់ហើយ។",
  "The free trial is temporarily unavailable.": "ការសាកល្បងឥតគិតថ្លៃមិនអាចប្រើបានជាបណ្តោះអាសន្នទេ។",
  "Choose an available plan to continue.": "ជ្រើសរើសផែនការដែលអាចប្រើបានដើម្បីបន្ត។",
  "About DormFix": "អំពី DormFix",
  "DormFix features": "មុខងារ DormFix",
  "Track dorm repairs with DormFix": "តាមដានការជួសជុលអន្តេវាសិកដ្ឋានជាមួយ DormFix",
  "Illustration of a dorm building with a repair checklist": "រូបគំនូរអគារអន្តេវាសិកដ្ឋានជាមួយបញ្ជីត្រួតពិនិត្យការជួសជុល",
  "A better way to get things fixed": "វិធីកាន់តែងាយស្រួលក្នុងការជួសជុល",
  "Report a problem, add photos, and follow every update from your dorm team—all in one place.": "រាយការណ៍បញ្ហា បន្ថែមរូបថត និងតាមដានព័ត៌មានថ្មីៗពីក្រុមអន្តេវាសិកដ្ឋានរបស់អ្នកនៅកន្លែងតែមួយ។",
  "Repairs,": "ការជួសជុល",
  "without the runaround.": "ដោយមិនចាំបាច់រង់ចាំយូរ។",
  "Send a request, follow every update, and stay in touch with your dorm team in one place.": "ដាក់សំណើ តាមដានបច្ចុប្បន្នភាព និងទាក់ទងក្រុមការងារអន្តេវាសិកដ្ឋានរបស់អ្នកនៅកន្លែងតែមួយ។",
  "Every repair, tracked": "តាមដានរាល់ការជួសជុល",
  "Clear updates from your team": "ទទួលបានព័ត៌មានថ្មីៗពីក្រុមការងារ",
  "Care that keeps moving": "ការយកចិត្តទុកដាក់បន្តជានិច្ច",
  "Your dorm care, connected.": "ការថែទាំអន្តេវាសិកដ្ឋានរបស់អ្នកនៅជាមួយគ្នា។",
  "Your dorm care, connected": "ការថែទាំអន្តេវាសិកដ្ឋានរបស់អ្នកនៅជាមួយគ្នា",
  "Sign in": "ចូលគណនី",
  "Sign in to DormFix": "ចូលគណនី DormFix",
  "Loading dorm information...": "កំពុងផ្ទុកព័ត៌មានអន្តេវាសិកដ្ឋាន...",
  "Choose a valid dorm.": "សូមជ្រើសរើសអន្តេវាសិកដ្ឋានត្រឹមត្រូវ។",
  "Dorm not found.": "រកមិនឃើញអន្តេវាសិកដ្ឋានទេ។",
  "Welcome back": "សូមស្វាគមន៍មកវិញ",
  "Use your dorm account to continue.": "ប្រើគណនីអន្តេវាសិកដ្ឋានរបស់អ្នកដើម្បីបន្ត។",
  "Login name": "ឈ្មោះចូលគណនី",
  "Login name or email": "ឈ្មោះចូលគណនី ឬអ៊ីមែល",
  "Enter your login name or email.": "បញ្ចូលឈ្មោះចូលគណនី ឬអ៊ីមែលរបស់អ្នក។",
  "Password": "ពាក្យសម្ងាត់",
  "Show": "បង្ហាញ",
  "Hide": "លាក់",
  "Show password": "បង្ហាញពាក្យសម្ងាត់",
  "Hide password": "លាក់ពាក្យសម្ងាត់",
  "Example demo accounts": "គណនីសាកល្បង",
  "Choose an account to fill the username and password, then click Sign in.": "ជ្រើសរើសគណនីដើម្បីបំពេញឈ្មោះ និងពាក្យសម្ងាត់ រួចចុច «ចូលគណនី»។",
  "Need access? Please contact your dorm manager.": "ត្រូវការចូលប្រើមែនទេ? សូមទាក់ទងអ្នកគ្រប់គ្រងអន្តេវាសិកដ្ឋាន។",
  "Dorm repair requests, made simple": "សំណើជួសជុលអន្តេវាសិកដ្ឋាន កាន់តែងាយស្រួល",
  "Or jump into the demo": "ឬចូលមើលគណនីសាកល្បង",
  "Pick one to fill the login form, then click Sign in.": "ជ្រើសរើសគណនីដើម្បីបំពេញទម្រង់ចូល រួចចុច «ចូលគណនី»។",
  "Student": "សិស្ស",
  "Manager": "អ្នកគ្រប់គ្រង",
  "Technician": "អ្នកបច្ចេកទេស",
  "Dorm manager": "អ្នកគ្រប់គ្រងអន្តេវាសិកដ្ឋាន",
  "Easy repair requests": "ដាក់សំណើជួសជុលបានងាយស្រួល",
  "Clear progress updates": "តាមដានវឌ្ឍនភាពយ៉ាងច្បាស់",
  "Updates from your dorm team": "ព័ត៌មានថ្មីៗពីក្រុមអន្តេវាសិកដ្ឋាន",
  "Attach photos": "ភ្ជាប់រូបថត",
  "Show us what needs fixing": "បង្ហាញបញ្ហាដែលត្រូវជួសជុល",
  "A simpler way to keep your dorm in good repair.": "វិធីងាយស្រួលក្នុងការថែរក្សាអន្តេវាសិកដ្ឋានឱ្យបានល្អ។",
  "STUDENT PORTAL": "ផ្ទាំងសិស្ស",
  "Student workspace": "កន្លែងធ្វើការរបស់សិស្ស",
  "Main navigation": "ការរុករកសំខាន់",
  "Request summary": "សេចក្តីសង្ខេបសំណើ",
  "Request pages": "ទំព័រសំណើ",
  "Create a new request": "បង្កើតសំណើថ្មី",
  "Helpful tip": "គន្លឹះមានប្រយោជន៍",
  "there": "នៅទីនេះ",
  "New": "ថ្មី",
  "YOUR SPACE": "កន្លែងរបស់អ្នក",
  "My requests": "សំណើរបស់ខ្ញុំ",
  "Track repair updates": "តាមដានព័ត៌មានជួសជុល",
  "New request": "សំណើថ្មី",
  "Report a repair": "រាយការណ៍បញ្ហាជួសជុល",
  "My profile": "ប្រវត្តិរូបរបស់ខ្ញុំ",
  "Manage your details": "គ្រប់គ្រងព័ត៌មានរបស់អ្នក",
  "HELPFUL TIP": "គន្លឹះមានប្រយោជន៍",
  "Add up to five photos to help your dorm team understand the issue.": "បន្ថែមរូបថតរហូតដល់ ៥ សន្លឹក ដើម្បីជួយឱ្យក្រុមអន្តេវាសិកដ្ឋានយល់ពីបញ្ហា។",
  "Start a request": "ចាប់ផ្តើមដាក់សំណើ",
  "YOUR ACCOUNT": "គណនីរបស់អ្នក",
  "Log out": "ចាកចេញ",
  "Your dorm, taken care of": "អន្តេវាសិកដ្ឋានរបស់អ្នក ត្រូវបានយកចិត្តទុកដាក់",
  "Welcome back,": "សូមស្វាគមន៍មកវិញ",
  "Keep track of your repair requests and updates.": "តាមដានសំណើជួសជុល និងព័ត៌មានថ្មីៗរបស់អ្នក។",
  "All requests": "សំណើទាំងអស់",
  "Open": "កំពុងដំណើរការ",
  "Done": "រួចរាល់",
  "Recent requests": "សំណើថ្មីៗ",
  "Previous": "មុន",
  "Next": "បន្ទាប់",
  "Let us know what needs attention": "ប្រាប់យើងអំពីអ្វីដែលត្រូវជួសជុល",
  "New repair request": "សំណើជួសជុលថ្មី",
  "Share a few details so the dorm team can help.": "ផ្តល់ព័ត៌មានលម្អិតខ្លះ ដើម្បីឱ្យក្រុមអន្តេវាសិកដ្ឋានអាចជួយបាន។",
  "Your account": "គណនីរបស់អ្នក",
  "Update your contact details with your dorm manager's approval.": "ធ្វើបច្ចុប្បន្នភាពព័ត៌មានទំនាក់ទំនង ដោយមានការយល់ព្រមពីអ្នកគ្រប់គ្រងអន្តេវាសិកដ្ឋាន។",
  "Profile information": "ព័ត៌មានប្រវត្តិរូប",
  "Profile photos update immediately. Name, room, and phone changes take effect after manager approval.": "រូបថតប្រវត្តិរូបត្រូវបានធ្វើបច្ចុប្បន្នភាពភ្លាមៗ។ ការផ្លាស់ប្តូរឈ្មោះ បន្ទប់ និងលេខទូរស័ព្ទមានប្រសិទ្ធភាពក្រោយអ្នកគ្រប់គ្រងអនុម័ត។",
  "Full name": "ឈ្មោះពេញ",
  "Phone number": "លេខទូរស័ព្ទ",
  "Your current profile stays unchanged until a dorm manager approves your request. You can revise a pending request here.": "ព័ត៌មានប្រវត្តិរូបបច្ចុប្បន្ននឹងមិនផ្លាស់ប្តូរទេ រហូតដល់អ្នកគ្រប់គ្រងអនុម័តសំណើ។ អ្នកអាចកែសំណើដែលកំពុងរង់ចាំនៅទីនេះ។",
  "Send for approval": "ផ្ញើសុំការអនុម័ត",
  "Your profile change is waiting for dorm manager approval.": "ការផ្លាស់ប្តូរប្រវត្តិរូបរបស់អ្នកកំពុងរង់ចាំការអនុម័តពីអ្នកគ្រប់គ្រងអន្តេវាសិកដ្ឋាន។",
  "Your profile change was approved. Your current details have been updated.": "ការផ្លាស់ប្តូរប្រវត្តិរូបត្រូវបានអនុម័ត។ ព័ត៌មានរបស់អ្នកត្រូវបានធ្វើបច្ចុប្បន្នភាពហើយ។",
  "Your profile change was not approved. You can update the details and submit a new request.": "ការផ្លាស់ប្តូរប្រវត្តិរូបមិនត្រូវបានអនុម័តទេ។ អ្នកអាចកែព័ត៌មាន ហើយផ្ញើសំណើថ្មី។",
  "Your profile change request was sent to the dorm manager.": "សំណើផ្លាស់ប្តូរប្រវត្តិរូបត្រូវបានផ្ញើទៅអ្នកគ្រប់គ្រងអន្តេវាសិកដ្ឋាន។",
  "Your profile request status could not be loaded.": "មិនអាចផ្ទុកស្ថានភាពសំណើប្រវត្តិរូបបានទេ។",
  "Your profile change request could not be sent.": "មិនអាចផ្ញើសំណើផ្លាស់ប្តូរប្រវត្តិរូបបានទេ។",
  "Room number": "លេខបន្ទប់",
  "Problem type": "ប្រភេទបញ្ហា",
  "Plumbing": "ប្រព័ន្ធទឹក",
  "Water, taps, pipes or drains": "ទឹក ក្បាលរ៉ូប៊ីណេ បំពង់ ឬលូ",
  "Electrical": "ប្រព័ន្ធអគ្គិសនី",
  "Lights, fans or power sockets": "ភ្លើង កង្ហារ ឬព្រីភ្លើង",
  "Furniture": "គ្រឿងសង្ហារិម",
  "Beds, desks, chairs or shelves": "គ្រែ តុ កៅអី ឬធ្នើ",
  "Appliances": "ឧបករណ៍ប្រើប្រាស់",
  "Fridge, cooker or other equipment": "ទូទឹកកក ចង្ក្រាន ឬឧបករណ៍ផ្សេងៗ",
  "Doors & locks": "ទ្វារ និងសោ",
  "Door, handle, key or lock issues": "បញ្ហាទ្វារ ដៃទ្វារ សោ ឬកូនសោ",
  "Internet & Wi-Fi": "អ៊ីនធឺណិត និង Wi-Fi",
  "Connection or network problems": "បញ្ហាការតភ្ជាប់ ឬបណ្តាញ",
  "Heating & air conditioning": "កម្តៅ និងម៉ាស៊ីនត្រជាក់",
  "Heating, cooling or ventilation": "កម្តៅ ភាពត្រជាក់ ឬប្រព័ន្ធខ្យល់",
  "Other": "ផ្សេងៗ",
  "Something else that needs attention": "បញ្ហាផ្សេងទៀតដែលត្រូវការការយកចិត្តទុកដាក់",
  "Describe the problem": "ពិពណ៌នាអំពីបញ្ហា",
  "Tell us where it is and what is happening.": "ប្រាប់យើងថាបញ្ហានៅទីណា និងកំពុងកើតឡើងអ្វី។",
  "Photos": "រូបថត",
  "Optional": "មិនចាំបាច់",
  "Add up to 5 JPG or PNG photos, maximum 5 MB each.": "អាចបន្ថែមរូបថត JPG ឬ PNG រហូតដល់ ៥ សន្លឹក ទំហំមិនលើស ៥ MB ក្នុងមួយសន្លឹក។",
  "Choose photos": "ជ្រើសរើសរូបថត",
  "JPG or PNG · up to 5 MB each": "JPG ឬ PNG · មិនលើស ៥ MB ក្នុងមួយសន្លឹក",
  "Cancel": "បោះបង់",
  "Send request": "ផ្ញើសំណើ",
  "Request received": "បានទទួលសំណើ",
  "Your dorm team has been notified. You can follow updates in My requests.": "ក្រុមអន្តេវាសិកដ្ឋានបានទទួលដំណឹងហើយ។ អ្នកអាចតាមដានព័ត៌មានថ្មីៗនៅក្នុង «សំណើរបស់ខ្ញុំ»។",
  "Submitted": "បានដាក់ស្នើ",
  "View this request": "មើលសំណើនេះ",
  "Back to my requests": "ត្រឡប់ទៅសំណើរបស់ខ្ញុំ",
  "A helpful heads-up": "ព័ត៌មានមានប្រយោជន៍",
  "Small details make a big difference.": "ព័ត៌មានលម្អិតតូចៗអាចជួយបានច្រើន។",
  "Clear information helps your dorm team understand what is happening and where to look.": "ព័ត៌មានច្បាស់លាស់ជួយឱ្យក្រុមអន្តេវាសិកដ្ឋានយល់ពីបញ្ហា និងកន្លែងដែលត្រូវពិនិត្យ។",
  "Include your room number": "បញ្ចូលលេខបន្ទប់របស់អ្នក",
  "Choose the closest problem type": "ជ្រើសរើសប្រភេទបញ្ហាដែលត្រូវបំផុត",
  "Describe what you noticed": "ពិពណ៌នាអំពីអ្វីដែលអ្នកបានសង្កេតឃើញ",
  "Request details | DormFix": "ព័ត៌មានលម្អិតសំណើ | DormFix",
  "Loading request details...": "កំពុងផ្ទុកព័ត៌មានលម្អិតសំណើ...",
  "Problem details": "ព័ត៌មានលម្អិតអំពីបញ្ហា",
  "Conversation": "ការសន្ទនា",
  "Loading messages...": "កំពុងផ្ទុកសារ...",
  "New messages": "សារថ្មី",
  "Message": "សារ",
  "Send message": "ផ្ញើសារ",
  "Status history": "ប្រវត្តិស្ថានភាព",
  "Edit request": "កែសម្រួលសំណើ",
  "Delete request": "លុបសំណើ",
  "Save changes": "រក្សាទុកការផ្លាស់ប្តូរ",
  "Saving...": "កំពុងរក្សាទុក...",
  "Deleting...": "កំពុងលុប...",
  "Existing photos": "រូបថតដែលមាន",
  "Uncheck a photo to remove it.": "ដោះធីករូបថតដើម្បីលុបវា។",
  "Add photos": "បន្ថែមរូបថត",
  "Delete this request?": "លុបសំណើនេះមែនទេ?",
  "This submitted request will be removed from your list. Its history is retained for the dorm team.": "សំណើនេះនឹងត្រូវដកចេញពីបញ្ជីរបស់អ្នក។ ប្រវត្តិនឹងត្រូវរក្សាទុកសម្រាប់ក្រុមអន្តេវាសិកដ្ឋាន។",
  "Keep request": "រក្សាសំណើ",
  "Request deleted.": "បានលុបសំណើ។",
  "Request updated.": "បានកែសម្រួលសំណើ។",
  "Request details edited": "បានកែសម្រួលព័ត៌មានលម្អិតសំណើ",
  "No status updates yet.": "មិនទាន់មានព័ត៌មានបច្ចុប្បន្នភាពស្ថានភាពទេ។",
  "No photos attached.": "មិនមានរូបថតភ្ជាប់ទេ។",
  "Room": "បន្ទប់",
  "Not assigned yet": "មិនទាន់ចាត់តាំង",
  "Estimated time": "ពេលវេលាប៉ាន់ស្មាន",
  "Created": "បានបង្កើត",
  "Last updated": "បានធ្វើបច្ចុប្បន្នភាពចុងក្រោយ",
  "Urgent": "បន្ទាន់",
  "Normal": "ធម្មតា",
  "Assigned": "បានចាត់តាំង",
  "In progress": "កំពុងដំណើរការ",
  "Never": "មិនដែល",
  "Workspace": "កន្លែងធ្វើការ",
  "Open requests": "សំណើកំពុងដំណើរការ",
  "Request details": "ព័ត៌មានលម្អិតសំណើ",
  "Staff navigation": "ការរុករកបុគ្គលិក",
  "Staff member": "បុគ្គលិក",
  "Open repair requests": "សំណើជួសជុលកំពុងដំណើរការ",
  "All repair requests": "សំណើជួសជុលទាំងអស់",
  "Open request pages": "ទំព័រសំណើកំពុងដំណើរការ",
  "Quick status filters": "តម្រងស្ថានភាពរហ័ស",
  "Open request summary": "សេចក្តីសង្ខេបសំណើកំពុងដំណើរការ",
  "Back to open requests": "ត្រឡប់ទៅសំណើកំពុងដំណើរការ",
  "Manage request": "គ្រប់គ្រងសំណើ",
  "Priority": "អាទិភាព",
  "Assign technician": "ចាត់តាំងអ្នកបច្ចេកទេស",
  "Choose a technician": "ជ្រើសរើសអ្នកបច្ចេកទេស",
  "Save assignment": "រក្សាទុកការចាត់តាំង",
  "Update status": "ធ្វើបច្ចុប្បន្នភាពស្ថានភាព",
  "Mark this request as done?": "សម្គាល់សំណើនេះថារួចរាល់មែនទេ?",
  "The student will be notified that the repair is complete.": "សិស្សនឹងទទួលដំណឹងថាការជួសជុលបានបញ្ចប់។",
  "Keep in progress": "បន្តដំណើរការ",
  "Mark as done": "សម្គាល់ថារួចរាល់",
  "Your assigned requests that still need attention.": "សំណើដែលបានចាត់តាំងឱ្យអ្នក និងនៅតែត្រូវការការយកចិត្តទុកដាក់។",
  "Requests that still need attention, with urgent work first.": "សំណើដែលត្រូវការការយកចិត្តទុកដាក់ ដោយបង្ហាញការងារបន្ទាន់មុន។",
  "Refresh": "ផ្ទុកឡើងវិញ",
  "Clear filters": "សម្អាតតម្រង",
  "All statuses": "ស្ថានភាពទាំងអស់",
  "All priorities": "អាទិភាពទាំងអស់",
  "All types": "ប្រភេទទាំងអស់",
  "Page 1": "ទំព័រ ១",
  "Page 1 of": "ទំព័រ ១ ក្នុងចំណោម",
  "Needs assignment": "ត្រូវការចាត់តាំង",
  "Search and review every repair request in the dorm.": "ស្វែងរក និងពិនិត្យរាល់សំណើជួសជុលក្នុងអន្តេវាសិកដ្ឋាន។",
  "Search requests": "ស្វែងរកសំណើ",
  "Room, Request ID or problem type": "បន្ទប់ លេខសំណើ ឬប្រភេទបញ្ហា",
  "Status": "ស្ថានភាព",
  "Clear": "សម្អាត",
  "All": "ទាំងអស់",
  "Request ID": "លេខសំណើ",
  "Updated": "បានធ្វើបច្ចុប្បន្នភាព",
  "Notifications": "ការជូនដំណឹង",
  "Select an alert to open its request and conversation.": "ជ្រើសរើសការជូនដំណឹង ដើម្បីបើកសំណើ និងការសន្ទនា។",
  "You’re all caught up.": "អ្នកបានមើលព័ត៌មានថ្មីៗទាំងអស់ហើយ។",
  "Retry": "ព្យាយាមម្តងទៀត",
  "Language": "ភាសា",
  "English": "អង់គ្លេស",
  "Khmer": "ខ្មែរ",
  "ខ្មែរ": "ខ្មែរ",
  "Sign in | DormFix": "ចូលគណនី | DormFix",
  "Open requests | DormFix": "សំណើកំពុងដំណើរការ | DormFix",
  "All requests | DormFix": "សំណើទាំងអស់ | DormFix",
  "New request | DormFix": "សំណើថ្មី | DormFix",
  "My requests | DormFix": "សំណើរបស់ខ្ញុំ | DormFix",
  "My profile | DormFix": "ប្រវត្តិរូបរបស់ខ្ញុំ | DormFix",
  "Manage request | DormFix": "គ្រប់គ្រងសំណើ | DormFix",
  "DormFix | Dorm repairs, made simple": "DormFix | សំណើជួសជុលអន្តេវាសិកដ្ឋានងាយស្រួល",
  "Enter your login name.": "បញ្ចូលឈ្មោះចូលគណនី។",
  "Enter your password.": "បញ្ចូលពាក្យសម្ងាត់។",
  "Please complete the required fields.": "សូមបំពេញចន្លោះដែលត្រូវការ។",
  "Please check the highlighted fields.": "សូមពិនិត្យចន្លោះដែលបានបន្លិច។",
  "Credentials filled. Click Sign in to continue.": "បានបំពេញព័ត៌មានចូលគណនីហើយ។ ចុច «ចូលគណនី» ដើម្បីបន្ត។",
  "That example account is not available.": "គណនីសាកល្បងនេះមិនមានទេ។",
  "Your session expired. Please log in again.": "សម័យប្រើប្រាស់របស់អ្នកបានផុតកំណត់។ សូមចូលគណនីម្តងទៀត។",
  "Browser storage is unavailable. Enable site storage and try again.": "មិនអាចប្រើឃ្លាំងផ្ទុករបស់កម្មវិធីរុករកបានទេ។ សូមបើកឃ្លាំងផ្ទុកគេហទំព័រ ហើយព្យាយាមម្តងទៀត។",
  "Signing in...": "កំពុងចូលគណនី...",
  "Sending...": "កំពុងផ្ញើ...",
  "Sign in failed. Please try again.": "ការចូលគណនីមិនបានសម្រេច។ សូមព្យាយាមម្តងទៀត។",
  "Cannot reach the server. Check your connection and try again.": "មិនអាចភ្ជាប់ទៅម៉ាស៊ីនមេបានទេ។ សូមពិនិត្យការតភ្ជាប់ រួចព្យាយាមម្តងទៀត។",
  "You have no requests yet": "អ្នកមិនទាន់មានសំណើទេ",
  "When something needs fixing in your room, send your first request here.": "នៅពេលមានអ្វីត្រូវជួសជុលក្នុងបន្ទប់ សូមដាក់សំណើដំបូងរបស់អ្នកនៅទីនេះ។",
  "Create a request": "បង្កើតសំណើ",
  "Other repair": "ការជួសជុលផ្សេងៗ",
  "No additional details provided.": "មិនមានព័ត៌មានលម្អិតបន្ថែមទេ។",
  "No requests to show": "មិនមានសំណើសម្រាប់បង្ហាញទេ",
  "No requests match your search.": "មិនមានសំណើត្រូវនឹងការស្វែងរករបស់អ្នកទេ។",
  "No open requests": "មិនមានសំណើកំពុងដំណើរការទេ",
  "You have no open requests assigned to you.": "មិនមានសំណើកំពុងដំណើរការដែលបានចាត់តាំងឱ្យអ្នកទេ។",
  "There are no open requests right now.": "បច្ចុប្បន្នមិនមានសំណើកំពុងដំណើរការទេ។",
  "Loading open requests...": "កំពុងផ្ទុកសំណើកំពុងដំណើរការ...",
  "Loading requests...": "កំពុងផ្ទុកសំណើ...",
  "Loading request...": "កំពុងផ្ទុកសំណើ...",
  "No messages yet. Send a message to start the conversation.": "មិនទាន់មានសារទេ។ ផ្ញើសារដើម្បីចាប់ផ្តើមការសន្ទនា។",
  "Enter a message between 1 and 500 characters.": "បញ្ចូលសារដែលមានពី ១ ដល់ ៥០០ តួអក្សរ។",
  "Your message could not be sent.": "មិនអាចផ្ញើសាររបស់អ្នកបានទេ។",
  "Edited": "បានកែសម្រួល",
  "by": "ដោយ",
  "Updated by": "បានធ្វើបច្ចុប្បន្នភាពដោយ",
  "Edited by": "បានកែសម្រួលដោយ",
  "View notifications": "មើលការជូនដំណឹង",
  "Notifications,": "ការជូនដំណឹង,",
  "Request progress:": "វឌ្ឍនភាពសំណើ៖",
  "Conversation with your dorm team": "ការសន្ទនាជាមួយក្រុមអន្តេវាសិកដ្ឋានរបស់អ្នក",
  "Messages about": "សារអំពី",
  "Waiting": "រង់ចាំ",
  "Less than a day": "តិចជាងមួយថ្ងៃ",
  "Repair": "ការជួសជុល",
  "Not set yet": "មិនទាន់កំណត់",
  "Request not found.": "រកមិនឃើញសំណើទេ។",
  "You cannot edit this request.": "អ្នកមិនអាចកែសម្រួលសំណើនេះបានទេ។",
  "You cannot delete this request.": "អ្នកមិនអាចលុបសំណើនេះបានទេ។",
  "Completed requests cannot be edited.": "មិនអាចកែសម្រួលសំណើដែលបានបញ្ចប់ទេ។",
  "Only submitted requests can be deleted.": "អាចលុបបានតែសំណើដែលបានដាក់ស្នើប៉ុណ្ណោះ។",
  "Choose valid photos to keep.": "ជ្រើសរើសរូបថតត្រឹមត្រូវដែលត្រូវរក្សាទុក។",
  "Choose photos attached to this request.": "ជ្រើសរើសរូបថតដែលភ្ជាប់ជាមួយសំណើនេះ។",
  "Attach no more than 5 photos.": "អាចភ្ជាប់រូបថតបានមិនលើសពី ៥ សន្លឹកទេ។",
  "Choose up to 5 photos.": "ជ្រើសរើសរូបថតរហូតដល់ ៥ សន្លឹក។",
  "Each photo must be 5 MB or smaller.": "រូបថតនីមួយៗត្រូវមានទំហំមិនលើស ៥ MB។",
  "Choose JPG or PNG photos only.": "ជ្រើសរើសតែរូបថត JPG ឬ PNG ប៉ុណ្ណោះ។",
  "Choose up to 5 JPG or PNG photos, each 5 MB or smaller.": "ជ្រើសរើសរូបថត JPG ឬ PNG រហូតដល់ ៥ សន្លឹក ដែលទំហំមិនលើស ៥ MB ក្នុងមួយសន្លឹក។",
  "Enter your room number.": "បញ្ចូលលេខបន្ទប់របស់អ្នក។",
  "Choose a problem type.": "ជ្រើសរើសប្រភេទបញ្ហា។",
  "Choose a problem type": "ជ្រើសរើសប្រភេទបញ្ហា",
  "The request could not be updated.": "មិនអាចកែសម្រួលសំណើបានទេ។",
  "The request could not be deleted.": "មិនអាចលុបសំណើបានទេ។",
  "Cannot verify your session. Please retry.": "មិនអាចផ្ទៀងផ្ទាត់សម័យប្រើប្រាស់របស់អ្នកបានទេ។ សូមព្យាយាមម្តងទៀត។",
  "Cannot verify your session. Please try again.": "មិនអាចផ្ទៀងផ្ទាត់សម័យប្រើប្រាស់របស់អ្នកបានទេ។ សូមព្យាយាមម្តងទៀត។",
  "Only the manager or assigned technician can update this request.": "មានតែអ្នកគ្រប់គ្រង ឬអ្នកបច្ចេកទេសដែលបានចាត់តាំងប៉ុណ្ណោះអាចធ្វើបច្ចុប្បន្នភាពសំណើនេះបាន។",
  "Move the request to its next step.": "ផ្លាស់ទីសំណើទៅជំហានបន្ទាប់។",
  "Assign a technician before work can begin.": "ចាត់តាំងអ្នកបច្ចេកទេសមុនពេលចាប់ផ្តើមការងារ។",
  "This request is waiting for a manager to assign a technician.": "សំណើនេះកំពុងរង់ចាំអ្នកគ្រប់គ្រងចាត់តាំងអ្នកបច្ចេកទេស។",
  "Start work": "ចាប់ផ្តើមការងារ",
  "Priority set to normal.": "បានកំណត់អាទិភាពធម្មតា។",
  "Priority set to urgent.": "បានកំណត់អាទិភាពបន្ទាន់។",
  "Technician and estimated time saved.": "បានរក្សាទុកអ្នកបច្ចេកទេស និងពេលវេលាប៉ាន់ស្មាន។",
  "Request marked done.": "បានសម្គាល់សំណើថារួចរាល់។",
  "Request marked in progress.": "បានសម្គាល់សំណើថាកំពុងដំណើរការ។",
  "Page": "ទំព័រ",
  "Showing": "បង្ហាញ",
  "to": "ដល់",
  "of": "ក្នុងចំណោម",
  "Room number is required.": "ត្រូវបញ្ចូលលេខបន្ទប់។",
  "Room number cannot exceed 20 characters.": "លេខបន្ទប់មិនអាចលើសពី ២០ តួអក្សរបានទេ។",
  "Description is required.": "ត្រូវបញ្ចូលការពិពណ៌នា។",
  "Choose a valid problem type.": "ជ្រើសរើសប្រភេទបញ្ហាត្រឹមត្រូវ។",
  "We could not load this request.": "មិនអាចផ្ទុកសំណើនេះបានទេ។",
  "We could not load open requests.": "មិនអាចផ្ទុកសំណើកំពុងដំណើរការបានទេ។",
  "We could not load requests.": "មិនអាចផ្ទុកសំណើបានទេ។",
  "We could not send your request. Please try again.": "មិនអាចផ្ញើសំណើរបស់អ្នកបានទេ។ សូមព្យាយាមម្តងទៀត។",
  "Something went wrong. Please try again.": "មានបញ្ហាកើតឡើង។ សូមព្យាយាមម្តងទៀត។",
  "The server returned an invalid response. Please try again.": "ម៉ាស៊ីនមេបានផ្ញើការឆ្លើយតបមិនត្រឹមត្រូវ។ សូមព្យាយាមម្តងទៀត។",
  "Cannot load this photo. Check your connection and try again.": "មិនអាចផ្ទុករូបថតនេះបានទេ។ សូមពិនិត្យការតភ្ជាប់ រួចព្យាយាមម្តងទៀត។",
  "Cannot load this photo. Please try again.": "មិនអាចផ្ទុករូបថតនេះបានទេ។ សូមព្យាយាមម្តងទៀត។",
  "This photo is no longer available.": "រូបថតនេះមិនមានទៀតទេ។",
  "Notifications could not be loaded.": "មិនអាចផ្ទុកការជូនដំណឹងបានទេ។",
  "You cannot open this request.": "អ្នកមិនអាចបើកសំណើនេះបានទេ។",
  "This request link is not valid.": "តំណសំណើនេះមិនត្រឹមត្រូវទេ។",
  "The update failed. Please try again.": "ការធ្វើបច្ចុប្បន្នភាពមិនបានសម្រេច។ សូមព្យាយាមម្តងទៀត។",
  "Assignment": "ការចាត់តាំង",
  "Assigned technician": "អ្នកបច្ចេកទេសដែលបានចាត់តាំង",
  "New message": "សារថ្មី",
  "System settings": "ការកំណត់ប្រព័ន្ធ",
  "Manage accounts": "គ្រប់គ្រងគណនី",
  "Profile change requests": "សំណើផ្លាស់ប្តូរប្រវត្តិរូប",
  "Managers": "អ្នកគ្រប់គ្រង",
  "View profile": "មើលប្រវត្តិរូប",
  "User profile": "ប្រវត្តិរូបអ្នកប្រើ",
  "Created": "បានបង្កើត",
  "First sign-in password change": "ការប្តូរពាក្យសម្ងាត់ពេលចូលលើកដំបូង",
  "Required": "តម្រូវឱ្យធ្វើ",
  "Not required": "មិនតម្រូវឱ្យធ្វើ",
  "No profile photo uploaded.": "មិនទាន់មានរូបថតប្រវត្តិរូបទេ។",
  "Profile photo could not be loaded.": "មិនអាចផ្ទុករូបថតប្រវត្តិរូបបានទេ។",
  "Close": "បិទ",
  "Review student name, room, and phone changes before they update the account.": "ពិនិត្យការផ្លាស់ប្តូរឈ្មោះ បន្ទប់ និងលេខទូរស័ព្ទរបស់សិស្ស មុនពេលធ្វើបច្ចុប្បន្នភាពគណនី។",
  "Current details": "ព័ត៌មានបច្ចុប្បន្ន",
  "Requested details": "ព័ត៌មានដែលបានស្នើ",
  "Decision": "ការសម្រេច",
  "There are no pending profile change requests.": "មិនមានសំណើផ្លាស់ប្តូរប្រវត្តិរូបដែលកំពុងរង់ចាំទេ។",
  "Loading profile requests...": "កំពុងផ្ទុកសំណើប្រវត្តិរូប...",
  "Profile request queue unavailable.": "មិនអាចបង្ហាញបញ្ជីសំណើប្រវត្តិរូបបានទេ។",
  "Profile change requests could not be loaded.": "មិនអាចផ្ទុកសំណើផ្លាស់ប្តូរប្រវត្តិរូបបានទេ។",
  "Approve": "អនុម័ត",
  "Reject": "បដិសេធ",
  "Profile change approved.": "បានអនុម័តការផ្លាស់ប្តូរប្រវត្តិរូប។",
  "Profile change rejected.": "បានបដិសេធការផ្លាស់ប្តូរប្រវត្តិរូប។",
  "The profile change could not be reviewed.": "មិនអាចពិនិត្យសំណើផ្លាស់ប្តូរប្រវត្តិរូបបានទេ។",
  "Dorm and request settings": "ការកំណត់អន្តេវាសិកដ្ឋាន និងសំណើ",
  "Set shared preferences for your dorm and its repair requests.": "កំណត់ចំណូលចិត្តរួមសម្រាប់អន្តេវាសិកដ្ឋាន និងសំណើជួសជុល។",
  "Choose how DormFix works for everyone in your dorm. These settings affect all students and staff.": "ជ្រើសរើសរបៀបប្រើ DormFix សម្រាប់មនុស្សគ្រប់គ្នាក្នុងអន្តេវាសិកដ្ឋាន។ ការកំណត់ទាំងនេះមានឥទ្ធិពលលើសិស្ស និងបុគ្គលិកទាំងអស់។",
  "You can change these choices later. Be sure to save when you are done.": "អ្នកអាចផ្លាស់ប្តូរជម្រើសទាំងនេះនៅពេលក្រោយ។ សូមចុចរក្សាទុកនៅពេលរួចរាល់។",
  "Dorm information": "ព័ត៌មានអន្តេវាសិកដ្ឋាន",
  "This information helps users identify and contact your dorm team.": "ព័ត៌មាននេះជួយឱ្យអ្នកប្រើស្គាល់ និងទាក់ទងក្រុមអន្តេវាសិកដ្ឋានរបស់អ្នក។",
  "Shown in the DormFix header.": "បង្ហាញនៅផ្នែកខាងលើនៃ DormFix។",
  "Users can contact the dorm team at this address.": "អ្នកប្រើអាចទាក់ទងក្រុមអន្តេវាសិកដ្ឋានតាមអាសយដ្ឋាននេះ។",
  "A phone number users can call for help.": "លេខទូរស័ព្ទដែលអ្នកប្រើអាចហៅសុំជំនួយបាន។",
  "Used for people who have not chosen a language.": "ប្រើសម្រាប់អ្នកដែលមិនទាន់បានជ្រើសរើសភាសា។",
  "What students can change": "អ្វីដែលសិស្សអាចផ្លាស់ប្តូរ",
  "Choose how long students can edit or remove their repair requests.": "ជ្រើសរើសរយៈពេលដែលសិស្សអាចកែសម្រួល ឬលុបសំណើជួសជុលរបស់ពួកគេ។",
  "Students can edit requests until": "សិស្សអាចកែសម្រួលសំណើរហូតដល់",
  "Students can delete requests until": "សិស្សអាចលុបសំណើរហូតដល់",
  "For example, “Assigned” lets them edit before work starts. “Never” means students cannot edit.": "ឧទាហរណ៍ «បានចាត់តាំង» អនុញ្ញាតឱ្យកែ មុនពេលចាប់ផ្តើមការងារ។ «មិនដែល» មានន័យថាសិស្សមិនអាចកែបានទេ។",
  "“Submitted” allows deletion only before staff begins handling the request. “Never” means students cannot delete.": "«បានដាក់ស្នើ» អនុញ្ញាតឱ្យលុបបានតែមុនពេលបុគ្គលិកចាប់ផ្តើមដោះស្រាយសំណើ។ «មិនដែល» មានន័យថាសិស្សមិនអាចលុបបានទេ។",
  "Photos and updates": "រូបថត និងព័ត៌មានថ្មីៗ",
  "Set limits for photos attached to repair requests and in-app updates.": "កំណត់ចំនួនរូបថតសម្រាប់ភ្ជាប់ជាមួយសំណើជួសជុល និងព័ត៌មានថ្មីៗក្នុងកម្មវិធី។",
  "Photos allowed per request": "ចំនួនរូបថតក្នុងមួយសំណើ",
  "Students can attach JPG or PNG photos to show the problem.": "សិស្សអាចភ្ជាប់រូបថត JPG ឬ PNG ដើម្បីបង្ហាញបញ្ហា។",
  "Maximum size for each photo (MB)": "ទំហំអតិបរមានៃរូបថតនីមួយៗ (MB)",
  "Smaller limits may help users with slower internet connections.": "ការកំណត់ទំហំតូចអាចជួយអ្នកប្រើដែលមានអ៊ីនធឺណិតយឺត។",
  "Send in-app repair updates": "ផ្ញើព័ត៌មានថ្មីៗអំពីការជួសជុលក្នុងកម្មវិធី",
  "Turn this off to stop new request assignment, status, and message notifications for everyone.": "បិទជម្រើសនេះ ដើម្បីបញ្ឈប់ការជូនដំណឹងអំពីការចាត់តាំងសំណើ ស្ថានភាព និងសារ សម្រាប់មនុស្សគ្រប់គ្នា។",
  "Dorm name": "ឈ្មោះអន្តេវាសិកដ្ឋាន",
  "Contact email": "អ៊ីមែលទំនាក់ទំនង",
  "Contact phone": "លេខទូរស័ព្ទទំនាក់ទំនង",
  "Default language": "ភាសាលំនាំដើម",
  "Students can edit requests through": "សិស្សអាចកែសម្រួលសំណើរហូតដល់",
  "Students can delete requests through": "សិស្សអាចលុបសំណើរហូតដល់",
  "Maximum photos per request": "ចំនួនរូបថតអតិបរមាក្នុងមួយសំណើ",
  "Maximum photo size (MB)": "ទំហំរូបថតអតិបរមា (MB)",
  "Enable notifications": "បើកការជូនដំណឹង",
  "Save settings": "រក្សាទុកការកំណត់",
  "Request categories": "ប្រភេទសំណើ",
  "These are the problem types students can choose. Add or rename a category in English and Khmer. Turning one off hides it from new requests but keeps it on old requests.": "នេះជាប្រភេទបញ្ហាដែលសិស្សអាចជ្រើសរើស។ បន្ថែម ឬប្តូរឈ្មោះជាភាសាអង់គ្លេស និងខ្មែរ។ បិទប្រភេទមួយនឹងលាក់វាពីសំណើថ្មី ប៉ុន្តែរក្សាទុកក្នុងសំណើចាស់។",
  "Built-in category": "ប្រភេទដែលមានស្រាប់",
  "Custom category": "ប្រភេទផ្ទាល់ខ្លួន",
  "English name": "ឈ្មោះជាភាសាអង់គ្លេស",
  "Khmer name": "ឈ្មោះជាភាសាខ្មែរ",
  "Active": "សកម្ម",
  "Save category": "រក្សាទុកប្រភេទ",
  "Add a category": "បន្ថែមប្រភេទ",
  "Add category": "បន្ថែមប្រភេទ",
  "System settings saved.": "បានរក្សាទុកការកំណត់ប្រព័ន្ធ។",
  "Category saved.": "បានរក្សាទុកប្រភេទ។",
  "Category added.": "បានបន្ថែមប្រភេទ។",
  "System settings could not be loaded.": "មិនអាចផ្ទុកការកំណត់ប្រព័ន្ធបានទេ។",
  "System settings could not be saved.": "មិនអាចរក្សាទុកការកំណត់ប្រព័ន្ធបានទេ។",
  "The category could not be saved.": "មិនអាចរក្សាទុកប្រភេទបានទេ។",
  "The category could not be added.": "មិនអាចបន្ថែមប្រភេទបានទេ។",
  "Manage accounts | DormFix": "គ្រប់គ្រងគណនី | DormFix",
  "System settings | DormFix": "ការកំណត់ប្រព័ន្ធ | DormFix",
  "Student and technician accounts": "គណនីសិស្ស និងអ្នកបច្ចេកទេស",
  "Create student and technician accounts, update their details, or deactivate access while keeping their request history.": "បង្កើតគណនីសិស្ស និងអ្នកបច្ចេកទេស កែព័ត៌មាន ឬបិទការចូលប្រើដោយរក្សាប្រវត្តិសំណើ។",
  "Temporary passwords require users to choose a new password at first sign-in.": "ពាក្យសម្ងាត់បណ្តោះអាសន្នតម្រូវឱ្យអ្នកប្រើកំណត់ពាក្យសម្ងាត់ថ្មីពេលចូលលើកដំបូង។",
  "Create account": "បង្កើតគណនី",
  "All accounts": "គណនីទាំងអស់",
  "Students": "សិស្ស",
  "Technicians": "អ្នកបច្ចេកទេស",
  "Name": "ឈ្មោះ",
  "Login": "ឈ្មោះចូល",
  "Role": "តួនាទី",
  "Account status": "ស្ថានភាពគណនី",
  "Actions": "សកម្មភាព",
  "Inactive": "អសកម្ម",
  "Edit": "កែសម្រួល",
  "Reset password": "កំណត់ពាក្យសម្ងាត់ឡើងវិញ",
  "Deactivate": "បិទដំណើរការ",
  "Activate": "បើកដំណើរការ",
  "Loading accounts...": "កំពុងផ្ទុកគណនី...",
  "No matching accounts.": "មិនមានគណនីដែលត្រូវគ្នាទេ។",
  "Account list unavailable.": "មិនអាចបង្ហាញបញ្ជីគណនីបានទេ។",
  "Accounts could not be loaded.": "មិនអាចផ្ទុកគណនីបានទេ។",
  "Account created.": "បានបង្កើតគណនី។",
  "Account updated.": "បានធ្វើបច្ចុប្បន្នភាពគណនី។",
  "Account deactivated.": "បានបិទគណនី។",
  "Account activated.": "បានបើកគណនី។",
  "Account status could not be changed.": "មិនអាចផ្លាស់ប្តូរស្ថានភាពគណនីបានទេ។",
  "The account could not be created.": "មិនអាចបង្កើតគណនីបានទេ។",
  "The account could not be updated.": "មិនអាចធ្វើបច្ចុប្បន្នភាពគណនីបានទេ។",
  "This account is no longer available. Refresh and try again.": "គណនីនេះមិនមានទៀតទេ។ សូមផ្ទុកទំព័រឡើងវិញ រួចព្យាយាមម្តងទៀត។",
  "Temporary password": "ពាក្យសម្ងាត់បណ្តោះអាសន្ន",
  "Generate temporary password": "បង្កើតពាក្យសម្ងាត់បណ្តោះអាសន្ន",
  "At least 12 characters. Give this password to the user privately.": "យ៉ាងតិច ១២ តួអក្សរ។ សូមផ្តល់ពាក្យសម្ងាត់នេះដល់អ្នកប្រើដោយសម្ងាត់។",
  "Give this password to the user privately.": "សូមផ្តល់ពាក្យសម្ងាត់នេះដល់អ្នកប្រើដោយសម្ងាត់។",
  "The user must change this password at next sign-in.": "អ្នកប្រើត្រូវប្តូរពាក្យសម្ងាត់នេះពេលចូលគណនីលើកក្រោយ។",
  "Reset temporary password": "កំណត់ពាក្យសម្ងាត់បណ្តោះអាសន្នឡើងវិញ",
  "New temporary password": "ពាក្យសម្ងាត់បណ្តោះអាសន្នថ្មី",
  "Change password | DormFix": "ប្តូរពាក្យសម្ងាត់ | DormFix",
  "Account security": "សុវត្ថិភាពគណនី",
  "Choose a new password": "ជ្រើសរើសពាក្យសម្ងាត់ថ្មី",
  "Your manager gave you a temporary password. Change it before continuing.": "អ្នកគ្រប់គ្រងបានផ្តល់ពាក្យសម្ងាត់បណ្តោះអាសន្ន។ សូមប្តូរវាមុនពេលបន្ត។",
  "Temporary or current password": "ពាក្យសម្ងាត់បណ្តោះអាសន្ន ឬបច្ចុប្បន្ន",
  "New password": "ពាក្យសម្ងាត់ថ្មី",
  "Use at least 12 characters.": "ប្រើយ៉ាងតិច ១២ តួអក្សរ។",
  "Confirm new password": "បញ្ជាក់ពាក្យសម្ងាត់ថ្មី",
  "Change password": "ប្តូរពាក្យសម្ងាត់",
  "The new passwords do not match.": "ពាក្យសម្ងាត់ថ្មីមិនដូចគ្នាទេ។",
  "Password could not be changed.": "មិនអាចប្តូរពាក្យសម្ងាត់បានទេ។",
  "Editing is no longer allowed for this request.": "មិនអាចកែសម្រួលសំណើនេះបានទៀតទេ។",
  "Describe the repair issue.": "ពិពណ៌នាអំពីបញ្ហាជួសជុល។"
};

const textSources = new WeakMap();
const lastTextValues = new WeakMap();
const attributeSources = new WeakMap();
const lastAttributeValues = new WeakMap();
const userContentSelector = [
  "[data-user-content]",
  "[data-user-name]",
  "[data-user-room]",
  "[data-greeting-name]",
  "#request-description",
  ".request-summary",
  ".open-request-description",
  ".chat-message-text",
  ".avatar-initial"
].join(",");
let currentLanguage = "en";
let languageInitialized = false;
let hasTranslatedKm = false;
const khmerMonths = [
  "មករា",
  "កុម្ភៈ",
  "មីនា",
  "មេសា",
  "ឧសភា",
  "មិថុនា",
  "កក្កដា",
  "សីហា",
  "កញ្ញា",
  "តុលា",
  "វិច្ឆិកា",
  "ធ្នូ"
];

function readLanguage() {
  try {
    const preference = window.localStorage.getItem(languageKey);
    if (preference === "en" || preference === "km") {
      return preference;
    }
    return window.localStorage.getItem(systemLanguageKey) === "km" ? "km" : "en";
  } catch (error) {
    console.error("Could not read the language preference:", error.message);
    return "en";
  }
}

Object.assign(translations, extraTranslations);

function translateValue(value) {
  if (currentLanguage !== "km") {
    return value;
  }
  if (Object.prototype.hasOwnProperty.call(translations, value)) {
    return translations[value];
  }

  let match = value.match(/^(\d+) months$/);
  if (match) {
    return `${match[1]} ខែ`;
  }
  match = value.match(/^for (\d+) months\.$/);
  if (match) {
    return `សម្រាប់ ${match[1]} ខែ។`;
  }
  match = value.match(/^(.+) is due for (.+)\. Scan the QR code, then upload the transaction receipt\.$/);
  if (match) {
    return `${match[1]} ត្រូវបង់សម្រាប់ ${translateValue(match[2])}។ សូមស្កេនកូដ QR បន្ទាប់មកបញ្ចូលបង្កាន់ដៃទូទាត់។`;
  }
  match = value.match(/^(Students|Technicians): (\d+) of (\d+)$/);
  if (match) {
    const label = match[1] === "Students" ? "សិស្ស" : "អ្នកបច្ចេកទេស";
    return `${label}៖ ${match[2]} ក្នុងចំណោម ${match[3]}`;
  }
  match = value.match(/^Room (.+)$/);
  if (match) {
    return `បន្ទប់ ${match[1]}`;
  }
  match = value.match(/^Account created for (.+)\. Temporary password: (.+)$/);
  if (match) {
    return `បានបង្កើតគណនីសម្រាប់ ${match[1]}។ ពាក្យសម្ងាត់បណ្តោះអាសន្ន៖ ${match[2]}`;
  }
  match = value.match(/^Temporary password reset\. Give this password to the user privately: (.+)$/);
  if (match) {
    return `បានកំណត់ពាក្យសម្ងាត់បណ្តោះអាសន្នឡើងវិញ។ សូមផ្តល់ពាក្យសម្ងាត់នេះដល់អ្នកប្រើដោយសម្ងាត់៖ ${match[1]}`;
  }
  match = value.match(/^Add up to (\d+) JPG or PNG photos, maximum (\d+) MB each\.$/);
  if (match) {
    return `បន្ថែមរូបថត JPG ឬ PNG រហូតដល់ ${match[1]} សន្លឹក ទំហំអតិបរមា ${match[2]} MB ក្នុងមួយសន្លឹក។`;
  }
  match = value.match(/^Choose up to (\d+) JPG or PNG photos, each (\d+) MB or smaller\.$/);
  if (match) {
    return `ជ្រើសរើសរូបថត JPG ឬ PNG រហូតដល់ ${match[1]} សន្លឹក ដែលមានទំហំមិនលើស ${match[2]} MB ក្នុងមួយសន្លឹក។`;
  }
  match = value.match(/^Choose no more than (\d+) photos\.$/);
  if (match) {
    return `ជ្រើសរើសរូបថតមិនលើសពី ${match[1]} សន្លឹកទេ។`;
  }
  match = value.match(/^Each photo must be (\d+) MB or smaller\.$/);
  if (match) {
    return `រូបថតនីមួយៗត្រូវមានទំហំ ${match[1]} MB ឬតិចជាងនេះ។`;
  }
  match = value.match(/^for (\d+) days$/);
  if (match) {
    return `រយៈពេល ${match[1]} ថ្ងៃ`;
  }
  match = value.match(/^total for (\d+) months$/);
  if (match) {
    return `សរុបសម្រាប់ ${match[1]} ខែ`;
  }
  match = value.match(/^(\$[\d,.]+) per month$/);
  if (match) {
    return `${match[1]} ក្នុងមួយខែ`;
  }
  match = value.match(/^Your email is verified\. Your (\d+)-day free trial is ready\.$/);
  if (match) {
    return `អ៊ីមែលរបស់អ្នកត្រូវបានផ្ទៀងផ្ទាត់ហើយ។ ការសាកល្បងឥតគិតថ្លៃ ${match[1]} ថ្ងៃរបស់អ្នករួចរាល់ហើយ។`;
  }
  match = value.match(/^We sent a verification link to (.+)\.$/);
  if (match) {
    return `យើងបានផ្ញើតំណផ្ទៀងផ្ទាត់ទៅ ${match[1]}។`;
  }
  match = value.match(/^Page (\d+)(?: of (\d+))?$/);
  if (match) {
    return match[2]
      ? `ទំព័រ ${match[1]} ក្នុងចំណោម ${match[2]}`
      : `ទំព័រ ${match[1]}`;
  }
  match = value.match(/^Showing (\d+) to (\d+) of (\d+)$/);
  if (match) {
    return `បង្ហាញ ${match[1]} ដល់ ${match[2]} ក្នុងចំណោម ${match[3]}`;
  }
  match = value.match(/^Waiting (.+)$/);
  if (match) {
    return `រង់ចាំ ${translateValue(match[1])}`;
  }
  match = value.match(/^Photo (\d+)$/);
  if (match) {
    return `រូបថត ${match[1]}`;
  }
  match = value.match(/^Attached photo (\d+)$/);
  if (match) {
    return `រូបថតដែលបានភ្ជាប់ ${match[1]}`;
  }
  match = value.match(/^Preview of (.+)$/);
  if (match) {
    return `មើលជាមុន៖ ${match[1]}`;
  }
  match = value.match(/^Open attached photo (\d+) in a new tab$/);
  if (match) {
    return `បើករូបថតដែលបានភ្ជាប់ ${match[1]} ក្នុងផ្ទាំងថ្មី`;
  }
  match = value.match(/^Remove (.+)$/);
  if (match) {
    return `លុប ${match[1]}`;
  }
  match = value.match(/^(.+) repair$/);
  if (match) {
    return `ជួសជុល៖ ${translateValue(match[1])}`;
  }
  match = value.match(/^(\d+) days?$/);
  if (match) {
    return `${match[1]} ថ្ងៃ`;
  }
  match = value.match(/^Request progress: (.+)$/);
  if (match) {
    return `វឌ្ឍនភាពសំណើ៖ ${translateValue(match[1])}`;
  }
  match = value.match(/^Notifications, (\d+) unread$/);
  if (match) {
    return `ការជូនដំណឹង, មិនទាន់អាន ${match[1]}`;
  }
  match = value.match(/^Request (DF-\d+) was edited by (.+)\.$/);
  if (match) {
    return `សំណើ ${match[1]} ត្រូវបានកែសម្រួលដោយ ${match[2]}។`;
  }
  match = value.match(/^Your request (DF-\d+) was assigned to (.+)\.$/);
  if (match) {
    return `សំណើ ${match[1]} របស់អ្នកត្រូវបានចាត់តាំងឱ្យ ${match[2]}។`;
  }
  match = value.match(/^Request (DF-\d+) was assigned to you\.$/);
  if (match) {
    return `សំណើ ${match[1]} ត្រូវបានចាត់តាំងឱ្យអ្នក។`;
  }
  match = value.match(/^Your request (DF-\d+) is now (.+)\.$/);
  if (match) {
    return `សំណើ ${match[1]} របស់អ្នកឥឡូវនេះមានស្ថានភាព ${translateValue(match[2])}។`;
  }
  match = value.match(/^New message from (.+) on request (DF-\d+)\.$/);
  if (match) {
    return `មានសារថ្មីពី ${match[1]} លើសំណើ ${match[2]}។`;
  }
  match = value.match(/^Edited by (.+)$/);
  if (match) {
    return `បានកែសម្រួលដោយ ${match[1]}`;
  }
  match = value.match(/^Updated by (.+)$/);
  if (match) {
    return `បានធ្វើបច្ចុប្បន្នភាពដោយ ${match[1]}`;
  }
  match = value.match(/^Assigned to (.+)$/);
  if (match) {
    return `បានចាត់តាំងឱ្យ ${match[1]}`;
  }
  match = value.match(/^Assigned by (.+) - Estimated (.+)$/);
  if (match) {
    return `ចាត់តាំងដោយ ${match[1]} - ប៉ាន់ស្មាន ${match[2]}`;
  }
  match = value.match(/^Assigned by (.+)$/);
  if (match) {
    return `ចាត់តាំងដោយ ${match[1]}`;
  }
  match = value.match(/^Attached photos \((\d+)\)$/);
  if (match) {
    return `រូបថតដែលបានភ្ជាប់ (${match[1]})`;
  }
  match = value.match(/^Messages about (.+)$/);
  if (match) {
    return `សារអំពី ${match[1]}`;
  }
  match = value.match(/^([✓✕])\s+(.+)$/);
  if (match) {
    return `${match[1]} ${translateValue(match[2])}`;
  }
  match = value.match(/^:\s+(.+)$/);
  if (match) {
    return `៖ ${translateValue(match[1])}`;
  }
  match = value.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2}), (\d{4})$/);
  if (match) {
    const idx = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(match[1]);
    return `${match[2]} ${khmerMonths[idx]} ${match[3]}`;
  }
  match = value.match(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})$/);
  if (match) {
    const idx = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(match[1]);
    return `${khmerMonths[idx]} ${match[2]}`;
  }
  if (/^\d+ mo \$[\d,.]+(?: · \d+ mo \$[\d,.]+)*$/.test(value)) {
    return value.replace(/(\d+) mo /g, "$1 ខែ ");
  }
  match = value.match(/^(.+) · ends (.+?)( · cancellation scheduled)?$/);
  if (match) {
    return `${translateValue(match[1])} · បញ្ចប់ ${translateValue(match[2])}${match[3] ? " · បានកំណត់បោះបង់" : ""}`;
  }
  match = value.match(/^(.+) \| (DormFix(?: Platform)?)$/);
  if (match) {
    return `${translateValue(match[1])} | ${translateValue(match[2])}`;
  }
  match = value.match(/^Sign in \| (.+)$/);
  if (match) {
    return `ចូលគណនី | ${match[1]}`;
  }
  match = value.match(/^Showing (\d+)[–-](\d+) of (\d+) requests$/);
  if (match) {
    return `បង្ហាញ ${match[1]}–${match[2]} ក្នុងចំណោម ${match[3]} សំណើ`;
  }
  match = value.match(/^Showing (\d+) of (\d+) accounts$/);
  if (match) {
    return `បង្ហាញ ${match[1]} ក្នុងចំណោម ${match[2]} គណនី`;
  }
  match = value.match(/^Showing (\d+) accounts$/);
  if (match) {
    return `បង្ហាញ ${match[1]} គណនី`;
  }
  match = value.match(/^(\d+) of (\d+) dorms$/);
  if (match) {
    return `${match[1]} ក្នុងចំណោម ${match[2]} អន្តេវាសិកដ្ឋាន`;
  }
  match = value.match(/^(\d+) dorms?$/);
  if (match) {
    return `${match[1]} អន្តេវាសិកដ្ឋាន`;
  }
  match = value.match(/^(\d+)% live$/);
  if (match) {
    return `${match[1]}% កំពុងដំណើរការ`;
  }
  match = value.match(/^(\d+)% active$/);
  if (match) {
    return `${match[1]}% សកម្ម`;
  }
  match = value.match(/^(\d+)% resolved$/);
  if (match) {
    return `${match[1]}% បានដោះស្រាយ`;
  }
  match = value.match(/^(\d+) of (\d+) requests fixed$/);
  if (match) {
    return `បានជួសជុល ${match[1]} ក្នុងចំណោម ${match[2]} សំណើ`;
  }
  match = value.match(/^(\d+) open$/);
  if (match) {
    return `កំពុងរង់ចាំ ${match[1]}`;
  }
  match = value.match(/^(\d+) active$/);
  if (match) {
    return `សកម្ម ${match[1]}`;
  }
  match = value.match(/^(\d+) fixed$/);
  if (match) {
    return `ជួសជុលរួច ${match[1]}`;
  }
  match = value.match(/^(\d+) completed$/);
  if (match) {
    return `បានបញ្ចប់ ${match[1]}`;
  }
  match = value.match(/^([\d,]+) students$/);
  if (match) {
    return `សិស្ស ${match[1]} នាក់`;
  }
  match = value.match(/^([\d,]+) technicians$/);
  if (match) {
    return `អ្នកបច្ចេកទេស ${match[1]} នាក់`;
  }
  match = value.match(/^(\d+)-day trial$/);
  if (match) {
    return `សាកល្បង ${match[1]} ថ្ងៃ`;
  }
  match = value.match(/^Plan code: (.+) \(cannot be changed\)$/);
  if (match) {
    return `កូដផែនការ៖ ${match[1]} (មិនអាចប្តូរបានទេ)`;
  }
  match = value.match(/^(Dorm|Plan): (.+)$/);
  if (match) {
    const prefix = match[1] === "Dorm" ? "អន្តេវាសិកដ្ឋាន" : "ផែនការ";
    const rawVal = match[2];
    const capVal = rawVal.charAt(0).toUpperCase() + rawVal.slice(1);
    const trVal = translations[rawVal] || translations[capVal] || translateValue(rawVal);
    return `${prefix}៖ ${trVal}`;
  }
  match = value.match(/^Search: "(.+)"$/);
  if (match) {
    return `ស្វែងរក៖ "${match[1]}"`;
  }
  match = value.match(/^Remove (.+) filter$/);
  if (match) {
    return `លុបតម្រង ${translateValue(match[1])}`;
  }
  match = value.match(/^Payment #(\d+)$/);
  if (match) {
    return `ការទូទាត់ #${match[1]}`;
  }
  match = value.match(/^(\d+) payments? (?:is|are) (.+)\.$/);
  if (match) {
    return `មានការទូទាត់ ${match[1]} (${translateValue(match[2])})។`;
  }
  match = value.match(/^No (.+) payments were found\.$/);
  if (match) {
    return `រកមិនឃើញការទូទាត់ (${translateValue(match[1])}) ទេ។`;
  }
  match = value.match(/^(\d+) subscription\(s\) are scheduled to cancel at period end\.$/);
  if (match) {
    return `ការជាវ ${match[1]} ត្រូវបានកំណត់បោះបង់នៅចុងរយៈពេល។`;
  }
  match = value.match(/^(\d{4}-\d{2}-\d{2}) through (\d{4}-\d{2}-\d{2}) \(UTC\)$/);
  if (match) {
    return `${match[1]} ដល់ ${match[2]} (UTC)`;
  }
  match = value.match(/^Report revision (\d+) - (.+)$/);
  if (match) {
    return `របាយការណ៍កំណែទី ${match[1]} - ${translateValue(match[2])}`;
  }
  match = value.match(/^Labor (.+) \| Materials (.+) \| Submitted by (.+)$/);
  if (match) {
    return `ថ្លៃពលកម្ម ${match[1]} | សម្ភារៈ ${match[2]} | ផ្ញើដោយ ${match[3]}`;
  }
  match = value.match(/^Labor (.+) \| Materials (.+)$/);
  if (match) {
    return `ថ្លៃពលកម្ម ${match[1]} | សម្ភារៈ ${match[2]}`;
  }
  match = value.match(/^Manager feedback: (.+)$/);
  if (match) {
    return `មតិអ្នកគ្រប់គ្រង៖ ${match[1]}`;
  }
  match = value.match(/^Rejection reason: (.+)$/);
  if (match) {
    return `មូលហេតុនៃការបដិសេធ៖ ${match[1]}`;
  }
  match = value.match(/^Review note: (.+)$/);
  if (match) {
    return `កំណត់ចំណាំការត្រួតពិនិត្យ៖ ${match[1]}`;
  }
  match = value.match(/^(.+) is ready$/);
  if (match) {
    return `${match[1]} រួចរាល់ហើយ`;
  }
  match = value.match(/^(.+) was (permanently )?deleted\.$/);
  if (match) {
    return match[2]
      ? `បានលុប ${match[1]} ជាអចិន្ត្រៃយ៍ហើយ។`
      : `បានលុប ${match[1]} ហើយ។`;
  }
  match = value.match(/^(.+) was created and its (.+) plan was activated\.$/);
  if (match) {
    return `បានបង្កើត ${match[1]} ហើយផែនការ ${translateValue(match[2])} ត្រូវបានបើកដំណើរការ។`;
  }
  match = value.match(/^Choose (.+)$/);
  if (match) {
    return `ជ្រើសរើស ${translateValue(match[1])}`;
  }
  match = value.match(/^(\d+)-month period · (\$[\d,.]+)$/);
  if (match) {
    return `រយៈពេល ${match[1]} ខែ · ${match[2]}`;
  }
  match = value.match(/^Monthly · (\$[\d,.]+)$/);
  if (match) {
    return `ប្រចាំខែ · ${match[1]}`;
  }
  match = value.match(/^(\$[\d,.]+) · receipt required$/);
  if (match) {
    return `${match[1]} · ត្រូវការបង្កាន់ដៃ`;
  }
  match = value.match(/^View profile details for (.+)$/);
  if (match) {
    return `មើលព័ត៌មានប្រវត្តិរូបរបស់ ${match[1]}`;
  }
  match = value.match(/^View profile: (.+)$/);
  if (match) {
    return `មើលប្រវត្តិរូប៖ ${match[1]}`;
  }
  match = value.match(/^View (.+)$/);
  if (match) {
    return `មើល ${match[1]}`;
  }
  match = value.match(/^More actions for (.+)$/);
  if (match) {
    return `សកម្មភាពបន្ថែមសម្រាប់ ${match[1]}`;
  }
  match = value.match(/^Focus (.+)$/);
  if (match) {
    return `ផ្តោតលើ ${match[1]}`;
  }
  match = value.match(/^Showing the first (\d+) requests\. Scroll horizontally if a floor has many rooms\.$/);
  if (match) {
    return `បង្ហាញសំណើដំបូង ${match[1]}។ អូសផ្ដេកប្រសិនបើជាន់មានបន្ទប់ច្រើន។`;
  }
  match = value.match(/^Room (.+): (\d+) requests, (.+)$/);
  if (match) {
    return `បន្ទប់ ${match[1]}៖ ${match[2]} សំណើ (${translateValue(match[3])})`;
  }
  match = value.match(/^Your request (DF-\d+) was reopened\.$/);
  if (match) {
    return `សំណើ ${match[1]} របស់អ្នកត្រូវបានបើកឡើងវិញ។`;
  }
  match = value.match(/^Request (DF-\d+) was reopened by the student\.$/);
  if (match) {
    return `សំណើ ${match[1]} ត្រូវបានបើកឡើងវិញដោយសិស្ស។`;
  }
  match = value.match(/^Request (DF-\d+) was reopened and assigned to you again\.$/);
  if (match) {
    return `សំណើ ${match[1]} ត្រូវបានបើកឡើងវិញ និងចាត់តាំងឱ្យអ្នកម្តងទៀត។`;
  }
  match = value.match(/^New message on request (DF-\d+) from (.+)\.$/);
  if (match) {
    return `មានសារថ្មីលើសំណើ ${match[1]} ពី ${match[2]}។`;
  }
  match = value.match(/^Permanently delete (.+) \((.+)\)\? This removes the dorm and all of its accounts, requests, messages, and billing records\. This cannot be undone\.$/);
  if (match) {
    return `លុប ${match[1]} (${match[2]}) ជាអចិន្ត្រៃយ៍មែនទេ? វានឹងលុបអន្តេវាសិកដ្ឋាន គណនី សំណើ សារ និងប្រវត្តិការទូទាត់ទាំងអស់ ហើយមិនអាចស្តារវិញបានទេ។`;
  }
  match = value.match(/^Archive and suspend (.+)\? Sign-in will be blocked, but tenant data and billing history will be retained\. Its current subscription dates will not change\.$/);
  if (match) {
    return `ទុក ${match[1]} ក្នុងប័ណ្ណសារ និងផ្អាកការចូលប្រើមែនទេ? ការចូលគណនីនឹងត្រូវបានបិទ ប៉ុន្តែទិន្នន័យ និងប្រវត្តិការទូទាត់នឹងត្រូវបានរក្សាទុក។`;
  }
  match = value.match(/^Restore (.+) to the dorm list\? Sign-in will remain suspended until you reactivate it\.$/);
  if (match) {
    return `ស្តារ ${match[1]} មកបញ្ជីអន្តេវាសិកដ្ឋានវិញមែនទេ? ការចូលគណនីនឹងនៅតែផ្អាករហូតដល់អ្នកបើកដំណើរការឡើងវិញ។`;
  }
  match = value.match(/^Approve (.+) for (.+) and activate its (.+) plan\?$/);
  if (match) {
    return `អនុម័តការទូទាត់ ${match[1]} សម្រាប់ ${match[2]} និងបើកផែនការ ${translateValue(match[3])} មែនទេ?`;
  }
  match = value.match(/^QR expires in (\d{2}:\d{2})$/);
  if (match) {
    return `កូដ QR នឹងផុតកំណត់ក្នុង ${match[1]}`;
  }
  match = value.match(/^(active|suspended|archived|trial|past due|expired|cancelled|pending|approved|rejected|changes requested|pending review|awaiting receipt|urgent|open|done|quiet)$/i);
  if (match) {
    const cap = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
    if (Object.prototype.hasOwnProperty.call(translations, cap)) {
      return translations[cap];
    }
  }
  return value;
}

export function registerCategoryTranslations(categories) {
  categories.forEach((category) => {
    if (category.labelEn && category.labelKm) {
      translations[category.labelEn] = category.labelKm;
    }
  });
}

export function formatLocalizedDate(date) {
  const options = {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  };
  if (currentLanguage !== "km") {
    return new Intl.DateTimeFormat("en-GB", {
      ...options,
      month: "short"
    }).format(date);
  }

  const parts = new Intl.DateTimeFormat("en-GB", options).formatToParts(date);
  const valueFor = (type) => parts.find((part) => part.type === type).value;
  return `${valueFor("day")} ${khmerMonths[Number(valueFor("month")) - 1]} ${valueFor("year")}, ${valueFor("hour")}:${valueFor("minute")}`;
}

function preserveWhitespace(original, translated) {
  const leading = original.match(/^\s*/)[0];
  const trailing = original.match(/\s*$/)[0];
  const content = original.slice(leading.length, original.length - trailing.length);
  if (!content) {
    return original;
  }
  return `${leading}${translated}${trailing}`;
}

function translateTextNode(node) {
  const parent = node.parentElement;
  if (!parent || parent.closest(userContentSelector)) {
    return;
  }

  const currentValue = node.nodeValue;
  let source = textSources.get(node);
  if (source === undefined || currentValue !== lastTextValues.get(node)) {
    source = currentValue;
    textSources.set(node, source);
  }
  const trimmed = source.trim();
  if (!trimmed) {
    return;
  }
  const translation = translateValue(trimmed);
  const rendered = translation === trimmed
    ? source
    : preserveWhitespace(source, translation);
  if (currentValue !== rendered) {
    node.nodeValue = rendered;
  }
  lastTextValues.set(node, rendered);
}

function translateAttribute(element, attribute) {
  if (element.closest(userContentSelector)) {
    return;
  }
  let sources = attributeSources.get(element);
  if (!sources) {
    sources = new Map();
    attributeSources.set(element, sources);
  }
  let lastValues = lastAttributeValues.get(element);
  if (!lastValues) {
    lastValues = new Map();
    lastAttributeValues.set(element, lastValues);
  }

  const currentValue = element.getAttribute(attribute);
  let source = sources.get(attribute);
  if (source === undefined || currentValue !== lastValues.get(attribute)) {
    source = currentValue;
    sources.set(attribute, source);
  }
  const rendered = translateValue(source);
  if (currentValue !== rendered) {
    element.setAttribute(attribute, rendered);
  }
  lastValues.set(attribute, rendered);
}

function translateTree(root) {
  if (currentLanguage !== "km" && !hasTranslatedKm) return;
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root);
    return;
  }
  if (root.nodeType === Node.ELEMENT_NODE) {
    ["aria-label", "title", "placeholder", "alt"].forEach((attribute) => {
      if (root.hasAttribute(attribute)) {
        translateAttribute(root, attribute);
      }
    });
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    translateTextNode(node);
    node = walker.nextNode();
  }
  if (root.nodeType === Node.ELEMENT_NODE) {
    root.querySelectorAll("[aria-label], [title], [placeholder], [alt]").forEach((element) => {
      ["aria-label", "title", "placeholder", "alt"].forEach((attribute) => {
        if (element.hasAttribute(attribute)) {
          translateAttribute(element, attribute);
        }
      });
    });
  }
}

const FLAG_SVGS = {
  en: '<svg class="df-flag-svg" viewBox="0 0 24 16" aria-hidden="true"><clipPath id="ukClip"><rect width="24" height="16" rx="2"/></clipPath><g clip-path="url(#ukClip)"><rect width="24" height="16" fill="#012169"/><path d="M0 0l24 16M24 0L0 16" stroke="#fff" stroke-width="3"/><path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" stroke-width="1.6"/><path d="M12 0v16M0 8h24" stroke="#fff" stroke-width="5"/><path d="M12 0v16M0 8h24" stroke="#C8102E" stroke-width="3"/></g></svg>',
  km: '<svg class="df-flag-svg" viewBox="0 0 24 16" aria-hidden="true"><clipPath id="khClip"><rect width="24" height="16" rx="2"/></clipPath><g clip-path="url(#khClip)"><rect width="24" height="16" fill="#032EA1"/><rect y="3.5" width="24" height="9" fill="#E00025"/><path d="M7.5 11h9v-1.2h-1V8.2l-1-1V6.3L13.5 5v1.3l-1-1V4.5L12 3.8l-.5.7v.8l-1 1V5l-1 1.3v.9l-1 1v1.6h-1V11Z" fill="#fff"/></g></svg>'
};

function syncFlagDropdownUI(lang) {
  document.querySelectorAll(".df-lang-dropdown").forEach((dropdown) => {
    const triggerFlag = dropdown.querySelector(".df-lang-trigger-flag");
    if (triggerFlag) {
      triggerFlag.innerHTML = FLAG_SVGS[lang] || FLAG_SVGS.en;
    }
    const triggerCode = dropdown.querySelector(".df-lang-trigger-code");
    if (triggerCode) {
      triggerCode.textContent = lang === "km" ? "KH" : "EN";
    }
    const trigger = dropdown.querySelector(".df-lang-trigger");
    if (trigger) {
      trigger.title = lang === "km" ? "ភាសា៖ ខ្មែរ" : "Language: English";
      trigger.setAttribute("aria-label", lang === "km" ? "ប្តូរភាសា (ខ្មែរ)" : "Switch language (English)");
    }
    dropdown.querySelectorAll("[data-lang-option]").forEach((opt) => {
      const active = opt.dataset.langOption === lang;
      opt.classList.toggle("is-active", active);
      opt.setAttribute("aria-checked", String(active));
    });
  });
}

function applyLanguage(language) {
  currentLanguage = language === "km" ? "km" : "en";
  if (currentLanguage === "km") hasTranslatedKm = true;
  document.documentElement.lang = currentLanguage;
  const select = document.querySelector(".language-control select");
  if (select) {
    select.value = currentLanguage;
  }
  syncFlagDropdownUI(currentLanguage);
  translateTree(document.documentElement);
  document.querySelectorAll("time[data-localized-date]").forEach((element) => {
    const date = new Date(element.dataset.localizedDate);
    if (!Number.isNaN(date.getTime())) {
      element.textContent = formatLocalizedDate(date);
    }
  });
  window.dispatchEvent(new CustomEvent("dormfix:language-change", {
    detail: { language: currentLanguage }
  }));
}

export function setSystemDefaultLanguage(language) {
  const defaultLanguage = language === "km" ? "km" : "en";
  try {
    window.localStorage.setItem(systemLanguageKey, defaultLanguage);
    const preference = window.localStorage.getItem(languageKey);
    if (preference === "en" || preference === "km") {
      return;
    }
  } catch (error) {
    console.error("Could not save the system language setting:", error.message);
  }
  applyLanguage(defaultLanguage);
}

async function loadPublicSystemConfig() {
  try {
    const activeUser = getUser();
    if (activeUser && activeUser.role === "platform_admin") {
      return;
    }
  } catch { /* ignore */ }
  const finishConfig = registerLoadTask("system-config", 1800);
  try {
    let dormSlug = new URLSearchParams(window.location.search).get("dorm");
    let hasTenantContext = Boolean(dormSlug);
    if (!dormSlug) {
      try {
        dormSlug = getUser()?.dormSlug;
        hasTenantContext = Boolean(dormSlug);
      } catch {
        dormSlug = null;
      }
    }
    dormSlug = dormSlug || "demo-dorm";
    const response = await fetch(
      `${API_BASE_URL}/auth/config?dorm=${encodeURIComponent(dormSlug)}`
    );
    if (!response.ok) {
      throw new Error(`System configuration request failed with status ${response.status}.`);
    }
    const configuration = await response.json();
    registerCategoryTranslations(configuration.problemCategories || []);
    setDefaultDormName(configuration.systemSettings.dormName);
    if (hasTenantContext && configuration.branding) {
      setTenantBranding(configuration.branding);
    }
    const contact = [
      configuration.systemSettings.contactEmail,
      configuration.systemSettings.contactPhone
    ].filter(Boolean).join(" · ");
    document.querySelectorAll("[data-system-contact]").forEach((element) => {
      element.textContent = contact;
      element.hidden = !contact;
    });
    setSystemDefaultLanguage(configuration.systemSettings.defaultLanguage);
  } catch (error) {
    console.error("Could not load public system configuration:", error.message);
  } finally {
    finishConfig();
  }
}

function createLanguageControl() {
  const wrapper = document.createElement("div");
  wrapper.className = "language-control df-lang-dropdown";

  /* Hidden native select kept synced for backwards compatibility */
  const select = document.createElement("select");
  select.className = "df-lang-native-sr";
  select.setAttribute("aria-hidden", "true");
  select.tabIndex = -1;
  select.add(new Option("English", "en"));
  select.add(new Option("Khmer", "km"));
  select.value = currentLanguage;

  const chooseLanguage = (lang) => {
    select.value = lang;
    try {
      window.localStorage.setItem(languageKey, lang);
    } catch (error) {
      console.error("Could not save the language preference:", error.message);
    }
    applyLanguage(lang);
  };

  select.addEventListener("change", () => chooseLanguage(select.value));

  /* Sleek Flag + Code + Chevron Language Pill Trigger */
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "df-lang-trigger";
  trigger.setAttribute("aria-haspopup", "menu");
  trigger.setAttribute("aria-expanded", "false");
  trigger.innerHTML = `
    <span class="df-lang-trigger-flag">${FLAG_SVGS[currentLanguage] || FLAG_SVGS.en}</span>
    <span class="df-lang-trigger-code">${currentLanguage === "km" ? "KH" : "EN"}</span>
    <svg class="df-lang-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
  `;

  /* Animated Flag Dropdown Menu */
  const menu = document.createElement("div");
  menu.className = "df-lang-menu";
  menu.setAttribute("role", "menu");
  menu.hidden = true;
  menu.innerHTML = `
    <div class="df-lang-menu-header">Language</div>
    <button type="button" class="df-lang-item" role="menuitemradio" data-lang-option="en" aria-checked="${currentLanguage === "en"}">
      <span class="df-lang-item-flag">${FLAG_SVGS.en}</span>
      <span class="df-lang-item-copy"><strong>English</strong><small>United Kingdom · EN</small></span>
      <span class="df-lang-check" aria-hidden="true">✓</span>
    </button>
    <button type="button" class="df-lang-item" role="menuitemradio" data-lang-option="km" aria-checked="${currentLanguage === "km"}">
      <span class="df-lang-item-flag">${FLAG_SVGS.km}</span>
      <span class="df-lang-item-copy"><strong>ភាសាខ្មែរ</strong><small>Cambodia · KH</small></span>
      <span class="df-lang-check" aria-hidden="true">✓</span>
    </button>
  `;

  const closeMenu = () => {
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    wrapper.classList.remove("is-open");
  };

  trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    const opening = menu.hidden;
    menu.hidden = !opening;
    trigger.setAttribute("aria-expanded", String(opening));
    wrapper.classList.toggle("is-open", opening);
  });

  menu.addEventListener("click", (event) => {
    const item = event.target.closest("[data-lang-option]");
    if (!item) return;
    chooseLanguage(item.dataset.langOption);
    closeMenu();
  });

  document.addEventListener("click", (event) => {
    if (!wrapper.contains(event.target)) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  wrapper.append(select, trigger, menu);

  const languageHost = document.querySelector("[data-language-host]");
  const studentProfile = document.querySelector(".student-profile");
  const studentLogout = studentProfile && studentProfile.querySelector("[data-logout]");
  const staffUser = document.querySelector(".staff-top-user");
  const staffLogout = staffUser && staffUser.querySelector("[data-logout]");
  const loginCard = document.querySelector(".login-card");
  const landingHeader = document.querySelector(".landing-header");
  if (languageHost) {
    languageHost.append(wrapper);
  } else if (studentLogout) {
    studentProfile.insertBefore(wrapper, studentLogout);
  } else if (staffLogout) {
    staffUser.insertBefore(wrapper, staffLogout);
  } else if (loginCard) {
    loginCard.insertBefore(wrapper, loginCard.firstChild);
  } else if (landingHeader) {
    landingHeader.insertBefore(wrapper, landingHeader.querySelector(".landing-header-button"));
  } else {
    document.body.prepend(wrapper);
  }
  syncFlagDropdownUI(currentLanguage);
  return select;
}

export function initializeLanguageSupport() {
  if (languageInitialized) return;
  languageInitialized = true;
  currentLanguage = readLanguage();
  if (currentLanguage === "km") hasTranslatedKm = true;
  document.documentElement.lang = currentLanguage;
  const select = createLanguageControl();
  if (hasTranslatedKm) {
    translateTree(document.documentElement);
  }
  select.value = currentLanguage;
  syncFlagDropdownUI(currentLanguage);
  loadPublicSystemConfig();

  const observer = new MutationObserver((records) => {
    if (currentLanguage !== "km" && !hasTranslatedKm) return;
    records.forEach((record) => {
      if (record.type === "characterData") {
        translateTextNode(record.target);
        return;
      }
      if (record.type === "attributes") {
        translateAttribute(record.target, record.attributeName);
        return;
      }
      record.addedNodes.forEach(translateTree);
    });
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["aria-label", "title", "placeholder", "alt"],
    characterData: true,
    childList: true,
    subtree: true
  });
}

export function getLanguage() {
  return currentLanguage;
}

export function translateText(value) {
  return translateValue(value);
}
