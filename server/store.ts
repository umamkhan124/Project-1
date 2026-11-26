import fs from 'fs';
import path from 'path';
import { hashPassword } from './auth.ts';
import type {
  AvailabilitySlot,
  Booking,
  DatabaseState,
  LawyerProfile,
  LegalSource,
  MatchingWeights,
  QueryRecord,
  User,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'nyayavoice-db.json');

const DEFAULT_WEIGHTS: MatchingWeights = {
  practiceArea: 0.35,
  feeFit: 0.25,
  language: 0.15,
  availability: 0.10,
  location: 0.10,
  ratingExperience: 0.05,
};

function createCoreUsers(): User[] {
  const defaultPasswordHash = hashPassword('Nyaya@2026');

  return [
    // Citizens
    {
      id: 'usr_citizen_1',
      name: 'Aarav Sharma',
      email: 'citizen@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'citizen',
      preferredLanguage: 'hi',
      city: 'Delhi',
      budgetMax: 1500,
      createdAt: '2026-10-12T09:00:00.000Z',
    },
    {
      id: 'usr_citizen_2',
      name: 'Ananya Kulkarni',
      email: 'ananya.k@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'citizen',
      preferredLanguage: 'mr',
      city: 'Mumbai',
      budgetMax: 2000,
      createdAt: '2026-10-15T09:00:00.000Z',
    },
    {
      id: 'usr_citizen_3',
      name: 'Ravi Teja Reddy',
      email: 'ravi.teja@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'citizen',
      preferredLanguage: 'te',
      city: 'Hyderabad',
      budgetMax: 1200,
      createdAt: '2026-10-20T09:00:00.000Z',
    },

    // Named Admins with Distinct Access Levels
    {
      id: 'usr_admin_umam',
      name: 'Umam Khan',
      email: 'umam.khan@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'admin',
      adminLevel: 'super_admin',
      adminTitle: 'Super Admin · Full Governance',
      preferredLanguage: 'en',
      city: 'Delhi',
      createdAt: '2026-09-01T09:00:00.000Z',
    },
    {
      id: 'usr_admin_keerthana',
      name: 'R Keerthana Sai',
      email: 'keerthana.sai@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'admin',
      adminLevel: 'verification_admin',
      adminTitle: 'Verification & Compliance Admin',
      preferredLanguage: 'te',
      city: 'Hyderabad',
      createdAt: '2026-09-01T09:05:00.000Z',
    },
    {
      id: 'usr_admin_shivani',
      name: 'Shivani Chandrol',
      email: 'shivani.chandrol@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'admin',
      adminLevel: 'kb_admin',
      adminTitle: 'Knowledge Base & Ranking Admin',
      preferredLanguage: 'hi',
      city: 'Mumbai',
      createdAt: '2026-09-01T09:10:00.000Z',
    },

    // Lawyers
    {
      id: 'usr_lawyer_1',
      name: 'Adv. Meera Deshmukh',
      email: 'lawyer@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'lawyer',
      preferredLanguage: 'mr',
      city: 'Delhi',
      createdAt: '2026-09-04T09:00:00.000Z',
    },
    {
      id: 'usr_lawyer_2',
      name: 'Adv. Rajeshwar Nair',
      email: 'rajeshwar.nair@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'lawyer',
      preferredLanguage: 'en',
      city: 'Bengaluru',
      createdAt: '2026-09-10T10:00:00.000Z',
    },
    {
      id: 'usr_lawyer_3',
      name: 'Adv. Sunita Verma',
      email: 'sunita.verma@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'lawyer',
      preferredLanguage: 'hi',
      city: 'Lucknow',
      createdAt: '2026-09-15T10:00:00.000Z',
    },
    {
      id: 'usr_lawyer_4',
      name: 'Adv. Vikramaditya Kulkarni',
      email: 'vikram.kulkarni@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'lawyer',
      preferredLanguage: 'mr',
      city: 'Mumbai',
      createdAt: '2026-09-20T10:00:00.000Z',
    },
    {
      id: 'usr_lawyer_5',
      name: 'Adv. Farhana Siddiqui',
      email: 'farhana.siddiqui@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'lawyer',
      preferredLanguage: 'hi',
      city: 'Delhi',
      createdAt: '2026-10-01T10:00:00.000Z',
    },
    {
      id: 'usr_lawyer_6',
      name: 'Adv. Karthik Subramanian',
      email: 'karthik.sub@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'lawyer',
      preferredLanguage: 'te',
      city: 'Hyderabad',
      createdAt: '2026-10-18T10:00:00.000Z',
    },
    {
      id: 'usr_lawyer_7',
      name: 'Adv. Priya Rathore',
      email: 'priya.rathore@nyayavoice.in',
      passwordHash: defaultPasswordHash,
      role: 'lawyer',
      preferredLanguage: 'hi',
      city: 'Jaipur',
      createdAt: '2026-11-05T10:00:00.000Z',
    },
  ];
}

function createSeedState(): DatabaseState {
  const users = createCoreUsers();

  const lawyers: LawyerProfile[] = [
    {
      id: 'law_1',
      userId: 'usr_lawyer_1',
      name: 'Adv. Meera Deshmukh',
      email: 'lawyer@nyayavoice.in',
      barCouncilId: 'D/1842/2016',
      practiceAreas: ['Tenancy & Rent', 'Consumer Disputes', 'Civil & Property'],
      languages: ['Hindi', 'English', 'Marathi'],
      city: 'Delhi',
      feeMin: 800,
      feeMax: 1800,
      experienceYears: 10,
      rating: 4.8,
      bio: 'Practising at Delhi District & High Courts for 10 years, focusing on tenant deposit disputes, rent control notices, and consumer forum filings.',
      verified: true,
      verificationStatus: 'Verified',
      verifiedAt: '2026-09-06T12:00:00.000Z',
    },
    {
      id: 'law_2',
      userId: 'usr_lawyer_2',
      name: 'Adv. Rajeshwar Nair',
      email: 'rajeshwar.nair@nyayavoice.in',
      barCouncilId: 'KAR/2914/2013',
      practiceAreas: ['Employment & Wages', 'Cyber Fraud & IT', 'Consumer Disputes'],
      languages: ['English', 'Hindi', 'Kannada'],
      city: 'Bengaluru',
      feeMin: 1200,
      feeMax: 2500,
      experienceYears: 13,
      rating: 4.9,
      bio: 'Labour law and IT compliance advocate assisting employees with unpaid salaries, wrongful termination notices, and UPI/cyber fraud complaints.',
      verified: true,
      verificationStatus: 'Verified',
      verifiedAt: '2026-09-12T12:00:00.000Z',
    },
    {
      id: 'law_3',
      userId: 'usr_lawyer_3',
      name: 'Adv. Sunita Verma',
      email: 'sunita.verma@nyayavoice.in',
      barCouncilId: 'UP/4421/2017',
      practiceAreas: ['Family & Domestic', 'Criminal & Urgent Rights', 'Tenancy & Rent'],
      languages: ['Hindi', 'English'],
      city: 'Lucknow',
      feeMin: 600,
      feeMax: 1400,
      experienceYears: 9,
      rating: 4.7,
      bio: 'Dedicated Hindi-first legal practitioner supporting domestic protection petitions, urgent bail/FIR advice, and affordable family mediation.',
      verified: true,
      verificationStatus: 'Verified',
      verifiedAt: '2026-09-17T12:00:00.000Z',
    },
    {
      id: 'law_4',
      userId: 'usr_lawyer_4',
      name: 'Adv. Vikramaditya Kulkarni',
      email: 'vikram.kulkarni@nyayavoice.in',
      barCouncilId: 'MAH/5120/2011',
      practiceAreas: ['Consumer Disputes', 'Tenancy & Rent', 'Civil & Property'],
      languages: ['Marathi', 'English', 'Hindi'],
      city: 'Mumbai',
      feeMin: 1500,
      feeMax: 3200,
      experienceYears: 15,
      rating: 4.8,
      bio: 'Consumer Commission & Leave-and-License specialist in Mumbai representing homebuyers, tenants, and e-commerce complainants.',
      verified: true,
      verificationStatus: 'Verified',
      verifiedAt: '2026-09-22T12:00:00.000Z',
    },
    {
      id: 'law_5',
      userId: 'usr_lawyer_5',
      name: 'Adv. Farhana Siddiqui',
      email: 'farhana.siddiqui@nyayavoice.in',
      barCouncilId: 'D/3309/2019',
      practiceAreas: ['Employment & Wages', 'Family & Domestic', 'Criminal & Urgent Rights'],
      languages: ['Hindi', 'English'],
      city: 'Delhi',
      feeMin: 700,
      feeMax: 1500,
      experienceYears: 7,
      rating: 4.6,
      bio: 'Focused on worker wage recovery, workplace harassment redressal, and urgent legal representation in Delhi NCR.',
      verified: true,
      verificationStatus: 'Verified',
      verifiedAt: '2026-10-03T12:00:00.000Z',
    },
    {
      id: 'law_6',
      userId: 'usr_lawyer_6',
      name: 'Adv. Karthik Subramanian',
      email: 'karthik.sub@nyayavoice.in',
      barCouncilId: 'TS/1198/2018',
      practiceAreas: ['Cyber Fraud & IT', 'Consumer Disputes', 'Employment & Wages'],
      languages: ['Telugu', 'English', 'Hindi'],
      city: 'Hyderabad',
      feeMin: 900,
      feeMax: 2000,
      experienceYears: 8,
      rating: 4.7,
      bio: 'Helps citizens freeze fraudulent bank transfers under 1930 cyber rules and file e-Daakhil consumer disputes in Telugu and English.',
      verified: true,
      verificationStatus: 'Verified',
      verifiedAt: '2026-10-19T12:00:00.000Z',
    },
    {
      id: 'law_7',
      userId: 'usr_lawyer_7',
      name: 'Adv. Priya Rathore',
      email: 'priya.rathore@nyayavoice.in',
      barCouncilId: 'RAJ/6081/2021',
      practiceAreas: ['Tenancy & Rent', 'Family & Domestic'],
      languages: ['Hindi', 'English'],
      city: 'Jaipur',
      feeMin: 500,
      feeMax: 1200,
      experienceYears: 5,
      rating: 4.5,
      bio: 'Recently applied for NyayaVoice verification; handles Jaipur rent disputes and maintenance petitions.',
      verified: false,
      verificationStatus: 'Pending',
    },
  ];

  const slots: AvailabilitySlot[] = [
    { id: 'slot_1', lawyerId: 'law_1', date: '2026-11-23', startTime: '10:30', endTime: '11:00', mode: 'Phone', isBooked: false },
    { id: 'slot_2', lawyerId: 'law_1', date: '2026-11-23', startTime: '16:00', endTime: '16:30', mode: 'In-Person', isBooked: false },
    { id: 'slot_3', lawyerId: 'law_1', date: '2026-11-24', startTime: '11:30', endTime: '12:00', mode: 'Video', isBooked: true },
    { id: 'slot_4', lawyerId: 'law_2', date: '2026-11-23', startTime: '14:00', endTime: '14:30', mode: 'Video', isBooked: false },
    { id: 'slot_5', lawyerId: 'law_2', date: '2026-11-24', startTime: '17:00', endTime: '17:30', mode: 'Phone', isBooked: false },
    { id: 'slot_6', lawyerId: 'law_3', date: '2026-11-23', startTime: '09:30', endTime: '10:00', mode: 'Phone', isBooked: false },
    { id: 'slot_7', lawyerId: 'law_3', date: '2026-11-24', startTime: '15:00', endTime: '15:30', mode: 'Phone', isBooked: false },
    { id: 'slot_8', lawyerId: 'law_3', date: '2026-11-25', startTime: '11:00', endTime: '11:30', mode: 'In-Person', isBooked: false },
    { id: 'slot_9', lawyerId: 'law_4', date: '2026-11-24', startTime: '12:00', endTime: '12:30', mode: 'Video', isBooked: false },
    { id: 'slot_10', lawyerId: 'law_5', date: '2026-11-23', startTime: '18:00', endTime: '18:30', mode: 'Phone', isBooked: false },
    { id: 'slot_11', lawyerId: 'law_5', date: '2026-11-24', startTime: '10:00', endTime: '10:30', mode: 'In-Person', isBooked: false },
    { id: 'slot_12', lawyerId: 'law_6', date: '2026-11-23', startTime: '15:30', endTime: '16:00', mode: 'Phone', isBooked: false },
    { id: 'slot_13', lawyerId: 'law_6', date: '2026-11-25', startTime: '16:30', endTime: '17:00', mode: 'Video', isBooked: false },
  ];

  const legalSources: LegalSource[] = [
    {
      id: 'src_tenancy_1',
      category: 'Tenancy & Rent',
      actName: 'Model Tenancy Act, 2021 (MoHUA Framework)',
      section: 'Section 11 & Section 21',
      title: 'Security Deposit Cap & Refund on Vacating Premises',
      summaryEn:
        'Security deposit for residential premises is capped at 2 months rent (1 month for non-residential). Landlords must refund the security deposit at the time of taking possession back after deducting agreed arrears or verifiable damage.',
      summaryHi:
        'मॉडल टेनेंसी एक्ट, 2021 के अनुसार आवासीय किराए के लिए सिक्योरिटी डिपॉजिट अधिकतम 2 महीने के किराए तक सीमित है। मकान खाली करते समय बकाया या सत्यापित नुकसान काटकर शेष राशि लौटाना अनिवार्य है।',
      summaryMr:
        'मॉडेल टेनन्सी ॲक्ट, २०२१ नुसार निवासी घरासाठी सिक्युरिटी डिपॉझिट कमाल २ महिन्यांच्या भाड्याइतके मर्यादित आहे. घर रिकामे करताना थकबाकी किंवा प्रमाणित नुकसान वजा करून उर्वरित रक्कम परत करणे बंधनकारक आहे.',
      summaryTe:
        'మోడల్ టెనెన్సీ చట్టం, 2021 ప్రకారం నివాస గృహాలకు సెక్యూరిటీ డిపాజిట్ గరిష్టంగా 2 నెలల అద్దెకు పరిమితం. ఇల్లు ఖాళీ చేసేటప్పుడు బకాయిలు మినహాయించి మిగిలిన డిపాజిట్ వాపసు ఇవ్వాలి.',
      keywords: ['rent', 'deposit', 'landlord', 'tenant', 'eviction', 'किराया', 'मकान मालिक', 'डिपॉजिट', 'भाडे', 'घरमालक', 'అద్దె', 'డిపాజిట్'],
      versionNumber: 2,
      versionDate: '2025-08-14',
      updatedBy: 'Shivani Chandrol',
    },
    {
      id: 'src_tenancy_2',
      category: 'Tenancy & Rent',
      actName: 'Transfer of Property Act, 1882',
      section: 'Section 106',
      title: 'Notice Period & Protection Against Forcible Eviction',
      summaryEn:
        'In absence of a written contract stating otherwise, a month-to-month residential lease requires 15 days written notice to terminate. A landlord cannot disconnect essential utilities or forcibly lock out a tenant without due process.',
      summaryHi:
        'लिखित समझौते के अभाव में मासिक किरायेदारी समाप्त करने के लिए 15 दिन का लिखित नोटिस आवश्यक है। मकान मालिक बिना कानूनी प्रक्रिया के बिजली-पानी नहीं काट सकता या जबरन ताला नहीं लगा सकता।',
      summaryMr:
        'लिखित कराराच्या अभावी मासिक भाडेकरार संपवण्यासाठी १५ दिवसांची लेखी नोटीस आवश्यक असते. घरमालक कायदेशीर प्रक्रियेशिवाय वीज-पाणी तोडू शकत नाही किंवा जबरदस्तीने कुलूप लावू शकत नाही.',
      summaryTe:
        'రాతపూర్వక ఒప్పందం లేని పక్షంలో నెలవారీ అద్దె ఒప్పందాన్ని రద్దు చేయడానికి 15 రోజుల ముందస్తు నోటీసు అవసరం. ఇంటి యజమాని చట్టపరమైన ప్రక్రియ లేకుండా నీరు, కరెంట్ కట్ చేయకూడదు.',
      keywords: ['eviction', 'lockout', 'electricity', 'notice', 'बेदखली', 'नोटिस', 'बिजली', 'नोटीस'],
      versionNumber: 1,
      versionDate: '2024-11-01',
      updatedBy: 'Umam Khan',
    },
    {
      id: 'src_consumer_1',
      category: 'Consumer Disputes',
      actName: 'Consumer Protection Act, 2019',
      section: 'Section 2(11), Section 35 & E-Commerce Rules 2020',
      title: 'Defective Goods, Deficiency in Service & Refund Timeline',
      summaryEn:
        'Consumers have the right to seek replacement, refund, or compensation for defective goods or deficient services. Under Consumer Protection (E-Commerce) Rules, platforms cannot refuse refund for defective or counterfeit products and must appoint a Grievance Officer.',
      summaryHi:
        'उपभोक्ता संरक्षण अधिनियम, 2019 के तहत खराब उत्पाद या सेवा में कमी पर रिफंड, बदलाव या मुआवजे की मांग की जा सकती है। ई-कॉमर्स कंपनियों को शिकायत अधिकारी रखना और गलत उत्पाद पर रिफंड देना अनिवार्य है।',
      summaryMr:
        'ग्राहक संरक्षण कायदा, २०१९ अंतर्गत सदोष वस्तू किंवा सेवेतील त्रुटीसाठी परतावा, बदली किंवा नुकसानभरपाई मागता येते. ई-कॉमर्स कंपन्यांना तक्रार निवारण अधिकारी नेमणे बंधनकारक आहे.',
      summaryTe:
        'వినియోగదారుల రక్షణ చట్టం, 2019 ప్రకారం లోపభూయిష్ట వస్తువులు లేదా సేవా లోపాలకు రీఫండ్ లేదా పరిహారం కోరవచ్చు. ఇ-కామర్స్ సంస్థలు తప్పనిసరిగా గ్రీవెన్స్ ఆఫీసర్‌ను నియమించాలి.',
      keywords: ['refund', 'defective', 'ecommerce', 'product', 'warranty', 'service', 'रिफंड', 'सामान', 'खराब', 'ग्राहक', 'రీఫండ్'],
      versionNumber: 2,
      versionDate: '2025-06-20',
      updatedBy: 'Shivani Chandrol',
    },
    {
      id: 'src_consumer_2',
      category: 'Consumer Disputes',
      actName: 'Consumer Protection Act, 2019 (e-Daakhil)',
      section: 'Section 34 & Section 69',
      title: 'Filing Complaint Online via e-Daakhil Within 2 Years',
      summaryEn:
        'A consumer complaint can be filed within 2 years from the cause of action before the District Consumer Disputes Redressal Commission (claims up to ₹50 lakh) via edaakhil.nic.in or National Consumer Helpline (1915).',
      summaryHi:
        'घटना के 2 वर्ष के भीतर जिला उपभोक्ता आयोग (₹50 लाख तक के दावे) में edaakhil.nic.in के माध्यम से ऑनलाइन शिकायत दर्ज की जा सकती है, या राष्ट्रीय उपभोक्ता हेल्पलाइन 1915 पर कॉल कर सकते हैं।',
      keywords: ['edaakhil', '1915', 'commission', 'complaint', 'हेल्पलाइन', 'शिकायत'],
      versionNumber: 1,
      versionDate: '2025-01-10',
      updatedBy: 'Umam Khan',
    },
    {
      id: 'src_emp_1',
      category: 'Employment & Wages',
      actName: 'Payment of Wages Act, 1936 & Code on Wages, 2019',
      section: 'Section 5 & Section 15 (Wages Act)',
      title: 'Timely Payment of Earned Salary & Deductions Recovery',
      summaryEn:
        'Employers must pay earned wages within 7–10 days after the wage period ends, and on termination within 2 working days under Code on Wages principles. Delayed or withheld salary can be claimed before the Labour Commissioner.',
      summaryHi:
        'वेतन भुगतान कानून के अनुसार नियोक्ता को तय समय सीमा के भीतर पूरा अर्जित वेतन देना अनिवार्य है। रोके गए वेतन की वसूली के लिए आप श्रम आयुक्त (Labour Commissioner) के समक्ष दावा दायर कर सकते हैं।',
      summaryMr:
        'वेतन देय कायद्यानुसार नियोक्त्याने कमावलेला पगार विहित वेळेत देणे बंधनकारक आहे. थकलेल्या पगाराच्या वसुलीसाठी कामगार आयुक्तांकडे (Labour Commissioner) दावा दाखल करता येतो.',
      summaryTe:
        'వేతన చెల్లింపు చట్టం ప్రకారం యజమాని సంపాదించిన జీతాన్ని నిర్ణీత గడువులోగా చెల్లించాలి. నిలిపివేసిన జీతం కోసం లేబర్ కమిషనర్ వద్ద ఫిర్యాదు చేయవచ్చు.',
      keywords: ['salary', 'wages', 'unpaid', 'employer', 'termination', 'वेतन', 'सैलरी', 'पगार', 'జీతం'],
      versionNumber: 2,
      versionDate: '2025-09-01',
      updatedBy: 'Shivani Chandrol',
    },
    {
      id: 'src_emp_2',
      category: 'Employment & Wages',
      actName: 'Industrial Disputes Act, 1947 & State Shops & Establishments Acts',
      section: 'Section 25F',
      title: 'Retrenchment Notice & Full-and-Final Settlement',
      summaryEn:
        'Workmen with 1 year of continuous service cannot be retrenched without 1 month written notice (or pay in lieu) and retrenchment compensation. White-collar staff are additionally governed by employment contract notice clauses and state Shops & Establishments rules.',
      summaryHi:
        'निरंतर सेवा के बाद बिना उचित नोटिस या नोटिस वेतन के सेवा समाप्त करना गैरकानूनी हो सकता है। आप लिखित लीगल नोटिस और श्रम विभाग में शिकायत दर्ज कर सकते हैं।',
      keywords: ['termination', 'notice period', 'fnf', 'severance', 'बर्खास्तगी', 'नोटिस'],
      versionNumber: 1,
      versionDate: '2024-12-12',
      updatedBy: 'Umam Khan',
    },
    {
      id: 'src_cyber_1',
      category: 'Cyber Fraud & IT',
      actName: 'Information Technology Act, 2000 & RBI Zero-Liability Circular',
      section: 'Section 66C, 66D & RBI 2017 Circular',
      title: 'Immediate Reporting of UPI/Bank Fraud (1930 Helpline)',
      summaryEn:
        'Report unauthorized UPI or banking fraud immediately on National Cyber Crime Helpline 1930 and cybercrime.gov.in, and notify your bank within 3 working days for zero/limited liability protection and fund lien marking.',
      summaryHi:
        'यूपीआई या ऑनलाइन बैंक धोखाधड़ी होने पर तुरंत साइबर हेल्पलाइन 1930 पर कॉल करें और cybercrime.gov.in पर शिकायत दर्ज करें। 3 कार्यदिवसों के भीतर बैंक को सूचित करने से धन वापसी और खाता फ्रीज होने की संभावना बढ़ती है।',
      summaryMr:
        'यूपीआय किंवा ऑनलाइन बँक फसवणूक झाल्यास तात्काळ सायबर हेल्पलाइन १९३० वर कॉल करा आणि cybercrime.gov.in वर तक्रार नोंदवा. ३ कामकाजाच्या दिवसांत बँकेला कळवल्यास रक्कम परत मिळण्याची शक्यता वाढते.',
      summaryTe:
        'అనధికార యూపీఐ లేదా బ్యాంక్ మోసం జరిగిన వెంటనే 1930 సైబర్ హెల్ప్‌లైన్‌కు కాల్ చేసి cybercrime.gov.in లో ఫిర్యాదు చేయండి. 3 పని దినాల్లోపు బ్యాంకుకు తెలియజేయాలి.',
      keywords: ['upi', 'fraud', 'scam', 'cyber', 'bank', '1930', 'धोखाधड़ी', 'ठगी', 'साइबर', 'ఫ్రాడ్'],
      versionNumber: 3,
      versionDate: '2026-02-05',
      updatedBy: 'Shivani Chandrol',
    },
    {
      id: 'src_family_1',
      category: 'Family & Domestic',
      actName: 'Protection of Women from Domestic Violence Act, 2005',
      section: 'Section 12, 18, 19 & 20',
      title: 'Protection Orders, Residence Rights & Maintenance',
      summaryEn:
        'Aggrieved women facing physical, emotional, verbal, or economic abuse in a domestic relationship can seek immediate Protection Orders, Residence Orders, and monetary relief through a Protection Officer, Magistrate, or Women Helpline 181.',
      summaryHi:
        'घरेलू हिंसा से महिलाओं का संरक्षण अधिनियम, 2005 के तहत शारीरिक, मानसिक या आर्थिक प्रताड़ना होने पर मजिस्ट्रेट से सुरक्षा आदेश, आवास अधिकार और भरण-पोषण की मांग की जा सकती है। आपात स्थिति में महिला हेल्पलाइन 181 या 112 पर कॉल करें।',
      keywords: ['domestic', 'violence', 'harassment', 'maintenance', 'family', 'घरेलू हिंसा', 'मारपीट', 'दहेज', 'तलाक'],
      versionNumber: 1,
      versionDate: '2025-03-18',
      updatedBy: 'R Keerthana Sai',
    },
    {
      id: 'src_urgent_1',
      category: 'Criminal & Urgent Rights',
      actName: 'Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023 & Legal Services Authorities Act, 1987',
      section: 'Section 35, Section 173 (Zero FIR) & Section 12 (Free Legal Aid)',
      title: 'Urgent Arrest Safeguards, Zero FIR & Free Legal Aid (15100)',
      summaryEn:
        'Police must issue a Section 35 notice before arrest for offences punishable under 7 years where applicable, and any police station must register a Zero FIR for cognizable offences regardless of jurisdiction. Eligible citizens can obtain free legal aid via NALSA Helpline 15100.',
      summaryHi:
        'बीएनएसएस 2023 की धारा 173 के तहत किसी भी थाने में जीरो एफआईआर (Zero FIR) दर्ज कराई जा सकती है। गिरफ्तारी के समय कारण जानने और वकील से बात करने का अधिकार है। निःशुल्क कानूनी सहायता के लिए NALSA हेल्पलाइन 15100 पर कॉल करें।',
      keywords: ['police', 'fir', 'arrest', 'threat', 'urgent', 'bail', 'पुलिस', 'गिरफ्तारी', 'धमकी', 'एफआईआर'],
      versionNumber: 2,
      versionDate: '2026-01-15',
      updatedBy: 'Umam Khan',
    },
  ];

  const queries: QueryRecord[] = [
    {
      id: 'qry_seed_1',
      userId: 'usr_citizen_1',
      text: 'मेरे मकान मालिक ने घर खाली करने के बाद भी मेरा ₹40,000 का सिक्योरिटी डिपॉजिट वापस नहीं किया है और फोन भी नहीं उठा रहे हैं।',
      inputMode: 'voice',
      language: 'hi',
      category: 'Tenancy & Rent',
      urgent: false,
      createdAt: '2026-11-18T11:20:00.000Z',
      response: {
        id: 'resp_seed_1',
        queryId: 'qry_seed_1',
        needsClarification: false,
        clarifyingQuestions: [],
        category: 'Tenancy & Rent',
        factsExtracted: [
          'किरायेदार ने घर खाली कर दिया है',
          '₹40,000 सिक्योरिटी डिपॉजिट रोका गया है',
          'मकान मालिक संपर्क का जवाब नहीं दे रहे',
        ],
        urgent: false,
        confidence: 'high',
        explanation:
          'मॉडल टेनेंसी एक्ट, 2021 के सिद्धांतों के अनुसार, किरायेदारी समाप्त होने और कब्जा सौंपने के बाद मकान मालिक बिना वैध कारण और सत्यापित नुकसान के सिक्योरिटी डिपॉजिट नहीं रोक सकता। यदि आपने घर की चाबियां वापस कर दी हैं और बकाया बिल चुका दिए हैं, तो आप लिखित लीगल नोटिस भेजकर राशि वापस मांग सकते हैं।',
        nextSteps: [
          'व्हाट्सएप और रजिस्टर्ड डाक (Speed Post) से 15 दिनों की समय-सीमा के साथ लिखित मांग पत्र भेजें।',
          'घर खाली करते समय की गई फोटो/वीडियो और बिजली-पानी के अंतिम बिल संभाल कर रखें।',
          'यदि 15 दिन में भुगतान न हो, तो रेंट अथॉरिटी या सिविल/उपभोक्ता मंच में दावा दायर करने के लिए वकील से परामर्श करें।',
        ],
        documentChecklist: [
          'रेंट एग्रीमेंट (Rent Agreement) की प्रति',
          'सिक्योरिटी डिपॉजिट भुगतान की रसीद / बैंक स्टेटमेंट',
          'मकान खाली करने की तारीख व चाबी सौंपने का प्रमाण (चैट/ईमेल)',
          'बिजली व पानी के अंतिम भुगतान की रसीदें',
        ],
        citations: [
          {
            sourceId: 'src_tenancy_1',
            actName: 'Model Tenancy Act, 2021 (MoHUA Framework)',
            section: 'Section 11 & Section 21',
            versionDate: '2025-08-14',
            relevanceNote: 'सिक्योरिटी डिपॉजिट की सीमा और वापसी का नियम।',
          },
        ],
        uncertaintyNote:
          'किरायेदारी कानून राज्य के अनुसार अलग हो सकते हैं (जैसे दिल्ली रेंट कंट्रोल एक्ट या राज्य किराया अधिनियम)। सटीक प्रक्रिया आपके रेंट एग्रीमेंट की शर्तों पर निर्भर करेगी।',
        disclaimer:
          'यह जानकारी केवल सामान्य कानूनी जागरूकता के लिए है। यह औपचारिक कानूनी सलाह नहीं है और किसी परिणाम की गारंटी नहीं देती।',
        caseSummaryForLawyer:
          'Citizen vacated rented premises in Delhi; landlord withholding ₹40,000 security deposit and unresponsive. Rent agreement and bank transfer proof available.',
        language: 'hi',
        createdAt: '2026-11-18T11:20:03.000Z',
      },
    },
  ];

  const bookings: Booking[] = [
    {
      id: 'bkg_seed_1',
      citizenId: 'usr_citizen_1',
      citizenName: 'Aarav Sharma',
      lawyerId: 'law_1',
      lawyerName: 'Adv. Meera Deshmukh',
      slotId: 'slot_3',
      slotLabel: '2026-11-24 · 11:30–12:00 (Video)',
      practiceArea: 'Tenancy & Rent',
      status: 'Pending',
      consentGiven: true,
      caseSummary:
        'Citizen vacated rented premises in Delhi; landlord withholding ₹40,000 security deposit and unresponsive. Rent agreement and bank transfer proof available.',
      notes: 'Prefer consultation in Hindi.',
      lawyerPrepNotes: 'Verify rent agreement clause on notice period and ask for speed-post copy.',
      createdAt: '2026-11-20T09:15:00.000Z',
      updatedAt: '2026-11-20T09:15:00.000Z',
      notifications: [
        {
          id: 'not_1',
          message: 'Consultation request submitted with consented case summary.',
          timestamp: '2026-11-20T09:15:00.000Z',
          actor: 'citizen',
        },
      ],
    },
  ];

  return {
    users,
    lawyers,
    slots,
    legalSources,
    queries,
    bookings,
    weights: DEFAULT_WEIGHTS,
  };
}

let memoryState: DatabaseState | null = null;

function ensureCoreAccountsPresent(state: DatabaseState): void {
  const coreUsers = createCoreUsers();
  let changed = false;
  for (const cu of coreUsers) {
    const existing = state.users.find((u) => u.email.toLowerCase() === cu.email.toLowerCase());
    if (!existing) {
      state.users.push(cu);
      changed = true;
    } else if (cu.role === 'admin' && !existing.adminLevel) {
      existing.adminLevel = cu.adminLevel;
      existing.adminTitle = cu.adminTitle;
      changed = true;
    }
  }
  if (changed) {
    saveDb(state);
  }
}

function ensureLoaded(): DatabaseState {
  if (memoryState) return memoryState;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    memoryState = createSeedState();
    saveDb(memoryState);
    return memoryState;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    memoryState = JSON.parse(raw) as DatabaseState;
    ensureCoreAccountsPresent(memoryState);
    return memoryState;
  } catch {
    memoryState = createSeedState();
    saveDb(memoryState);
    return memoryState;
  }
}

export function getDb(): DatabaseState {
  return ensureLoaded();
}

export function saveDb(nextState?: DatabaseState): void {
  const state = nextState ?? ensureLoaded();
  memoryState = state;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}
