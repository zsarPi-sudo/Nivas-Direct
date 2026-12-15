import type { AppLanguage } from '../types/domain';

export const LANGUAGE_OPTIONS: { code: AppLanguage; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English (EN)' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी (HI)' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी (MR)' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ் (TA)' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ (KN)' },
];

type TranslationKeys = {
  siteTitle: string;
  navBrowse: string;
  navLegal: string;
  navWorkspace: string;
  navTeam: string;
  navFaq: string;
  navSupport: string;
  translateLabel: string;
  registerBtn: string;
  signInBtn: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaBrowse: string;
  heroCtaPost: string;
  browseHeading: string;
  propertyNatureHeading: string;
  workspaceTenantTitle: string;
  workspaceOwnerTitle: string;
  workspaceAdminTitle: string;
  workspaceLockedTitle: string;
  workspaceLockedBody: string;
  teamHeading: string;
  faqHeading: string;
  reviewsHeading: string;
  depositHeading: string;
  formsHeading: string;
  supportHeading: string;
  stampDutyHeading: string;
  exportDataLabel: string;
  assistantTitle: string;
  footerTagline: string;
};

const TRANSLATIONS: Record<AppLanguage, TranslationKeys> = {
  en: {
    siteTitle: 'NivasDirect',
    navBrowse: 'Browse',
    navLegal: 'Laws & Stamp Duty',
    navWorkspace: 'Workspace',
    navTeam: 'Team & Desk',
    navFaq: 'FAQ & Reviews',
    navSupport: 'Support',
    translateLabel: 'Translate',
    registerBtn: 'Register',
    signInBtn: 'Sign In',
    heroEyebrow: '2026+ Direct India & NRI Real Estate · Zero Brokerage · Non-Escrow',
    heroTitle: 'Direct owner rentals, PGs & commercial spaces with delegated statutory registration.',
    heroSubtitle:
      'Built for modern Indian and global NRI transactions without middlemen or broker syndicates. Negotiate transparent deposits directly—while our Paralegal & Admin Desk handles e-Stamp calculation, Aadhaar biometric Leave & License, BNS Sec. 223 police KYC, FEMA/NRO compliance, and clean termination.',
    heroCtaBrowse: 'Browse Direct Properties',
    heroCtaPost: 'List Property Directly',
    browseHeading: 'Verified Direct Properties Across India',
    propertyNatureHeading: 'Property Types, Definitions & Legal Nature',
    workspaceTenantTitle: 'Tenant & Paying Guest Property Workspace',
    workspaceOwnerTitle: 'Property Owner & NRI Landlord Workspace',
    workspaceAdminTitle: 'Approved Admin & Paralegal Operations Desk',
    workspaceLockedTitle: 'Register First to Access the Secured Workspace',
    workspaceLockedBody:
      'Deals, direct messages, property deposit ledgers, documents, and statutory forms are strictly protected. Register or sign in as a verified Tenant, Owner, or approved Admin to unlock your role-isolated workspace.',
    teamHeading: 'Direct Developer, Admin & Paralegal Team Contact',
    faqHeading: 'Frequently Asked Questions',
    reviewsHeading: 'Client Feedback & Verified Property Reviews',
    depositHeading: 'Property Security Deposit Operations (Non-Escrow)',
    formsHeading: 'Property Forms & Statutory Filings',
    supportHeading: 'Support the Developer & Zero-Broker Platform',
    stampDutyHeading: 'Indian & State-Wise Rental Stamp Duty Calculator',
    exportDataLabel: 'Export My Data',
    assistantTitle: 'Search & Workspace Assistant',
    footerTagline: 'Zero-Broker Direct India & NRI Housing · Non-Escrow Documentation Platform',
  },
  hi: {
    siteTitle: 'निवासडायरेक्ट (NivasDirect)',
    navBrowse: 'संपत्तियाँ देखें',
    navLegal: 'कानून और स्टांप शुल्क',
    navWorkspace: 'कार्यक्षेत्र',
    navTeam: 'टीम और डेस्क',
    navFaq: 'प्रश्न और समीक्षाएं',
    navSupport: 'सहयोग करें',
    translateLabel: 'अनुवाद',
    registerBtn: 'पंजीकरण',
    signInBtn: 'साइन इन',
    heroEyebrow: '2026+ प्रत्यक्ष भारत और NRI प्रॉपर्टी प्लेटफ़ॉर्म · शून्य ब्रोकरेज · नॉन-एस्क्रो',
    heroTitle: 'सीधे मालिक से किराया, PG और कमर्शियल स्पेस—पूर्ण डिजिटल व कानूनी पंजीकरण के साथ।',
    heroSubtitle:
      'बिना किसी ब्रोकर या दलाल नेटवर्क के भारत और NRI मालिकों से सीधे पारदर्शी समझौते करें। हमारी पैरालीगल टीम ई-स्टांप ड्यूटी, आधार बायोमेट्रिक लीव एंड लाइसेंस, BNS धारा 223 पुलिस KYC, FEMA/NRO और समाप्ति प्रक्रिया संभालती है।',
    heroCtaBrowse: 'संपत्तियाँ देखें',
    heroCtaPost: 'संपत्ति सूचीबद्ध करें',
    browseHeading: 'भारत भर में सत्यापित सीधी संपत्तियाँ',
    propertyNatureHeading: 'संपत्ति के प्रकार, परिभाषा और कानूनी प्रकृति',
    workspaceTenantTitle: 'किरायेदार और PG अतिथि कार्यक्षेत्र',
    workspaceOwnerTitle: 'संपत्ति मालिक और NRI कार्यक्षेत्र',
    workspaceAdminTitle: 'अनुमोदित एडमिन और पैरालीगल संचालन डेस्क',
    workspaceLockedTitle: 'सुरक्षित कार्यक्षेत्र खोलने के लिए पहले पंजीकरण करें',
    workspaceLockedBody:
      'सौदे, संदेश, सुरक्षा जमा खाते और दस्तावेज़ सुरक्षित हैं। अपने रोल-आधारित कार्यक्षेत्र तक पहुंचने के लिए पहले पंजीकरण या साइन इन करें।',
    teamHeading: 'डेवलपर, एडमिन और पैरालीगल टीम से सीधा संपर्क',
    faqHeading: 'अक्सर पूछे जाने वाले प्रश्न',
    reviewsHeading: 'ग्राहक प्रतिक्रिया और सत्यापित समीक्षाएं',
    depositHeading: 'संपत्ति सुरक्षा जमा संचालन (नॉन-एस्क्रो)',
    formsHeading: 'संपत्ति फॉर्म और वैधानिक दाखिलियां',
    supportHeading: 'डेवलपर और शून्य-ब्रोकर प्लेटफ़ॉर्म को सहयोग करें',
    stampDutyHeading: 'भारतीय और राज्य-वार किराया स्टांप शुल्क कैलकुलेटर',
    exportDataLabel: 'मेरा डेटा निर्यात करें',
    assistantTitle: 'खोज और कार्यक्षेत्र सहायक',
    footerTagline: 'शून्य-ब्रोकर प्रत्यक्ष भारत और NRI आवास · नॉन-एस्क्रो दस्तावेज़ीकरण',
  },
  mr: {
    siteTitle: 'निवासडायरेक्ट (NivasDirect)',
    navBrowse: 'मालमत्ता पहा',
    navLegal: 'कायदा व मुद्रांक शुल्क',
    navWorkspace: 'कार्यक्षेत्र',
    navTeam: 'टीम व डेस्क',
    navFaq: 'प्रश्न व अभिप्राय',
    navSupport: 'सहकार्य करा',
    translateLabel: 'भाषांतर',
    registerBtn: 'नोंदणी',
    signInBtn: 'साइन इन',
    heroEyebrow: '2026+ थेट भारत व NRI मालमत्ता प्लॅटफॉर्म · शून्य दलाली · नॉन-एस्क्रो',
    heroTitle: 'थेट मालकाकडून भाडे, PG आणि व्यावसायिक जागा—कायदेशीर ई-नोंदणीसह.',
    heroSubtitle:
      'कोणत्याही दलालाशिवाय भारत आणि NRI मालकांशी पारदर्शक थेट व्यवहार करा. ई-मुद्रांक शुल्क, आधार बायोमेट्रिक लिव्ह अँड लायसन्स, BNS कलम 223 पोलिस पडताळणी, FEMA/NRO व करार समाप्ती आमची पॅरालीगल टीम हाताळते.',
    heroCtaBrowse: 'मालमत्ता पहा',
    heroCtaPost: 'थेट मालमत्ता नोंदवा',
    browseHeading: 'भारतातील सत्यापित थेट मालमत्ता',
    propertyNatureHeading: 'मालमत्ता प्रकार, व्याख्या आणि कायदेशीर स्वरूप',
    workspaceTenantTitle: 'भाडेकरू व PG अतिथी कार्यक्षेत्र',
    workspaceOwnerTitle: 'मालमत्ता मालक व NRI कार्यक्षेत्र',
    workspaceAdminTitle: 'मान्यताप्राप्त ॲडमिन व पॅरालीगल डेस्क',
    workspaceLockedTitle: 'सुरक्षित कार्यक्षेत्रासाठी प्रथम नोंदणी करा',
    workspaceLockedBody:
      'करार, संदेश, ठेव नोंदी आणि दस्तऐवज सुरक्षित आहेत. तुमच्या भूमिकेनुसार कार्यक्षेत्र उघडण्यासाठी प्रथम नोंदणी किंवा साइन इन करा.',
    teamHeading: 'डेव्हलपर, ॲडमिन व पॅरालीगल टीम थेट संपर्क',
    faqHeading: 'वारंवार विचारले जाणारे प्रश्न',
    reviewsHeading: 'ग्राहक अभिप्राय आणि पुनरावलोकने',
    depositHeading: 'सुरक्षा ठेव व्यवहार (नॉन-एस्क्रो ट्रॅकिंग)',
    formsHeading: 'मालमत्ता अर्ज व कायदेशीर फॉर्म',
    supportHeading: 'डेव्हलपर आणि शून्य-दलाली प्लॅटफॉर्मला सहकार्य करा',
    stampDutyHeading: 'भारतीय व राज्यनिहाय भाडे मुद्रांक शुल्क गणकयंत्र',
    exportDataLabel: 'माझा डेटा डाउनलोड करा',
    assistantTitle: 'शोध व कार्यक्षेत्र सहाय्यक',
    footerTagline: 'शून्य-दलाल थेट भारत व NRI गृहनिर्माण · नॉन-एस्क्रो दस्तऐवजीकरण',
  },
  ta: {
    siteTitle: 'நிவாஸ்டைரக்ட் (NivasDirect)',
    navBrowse: 'சொத்துகள்',
    navLegal: 'சட்டம் & முத்திரை தீர்வை',
    navWorkspace: 'பணியிடம்',
    navTeam: 'குழு & தொடர்பு',
    navFaq: 'கேள்விகள் & கருத்துகள்',
    navSupport: 'ஆதரவு',
    translateLabel: 'மொழி',
    registerBtn: 'பதிவு செய்',
    signInBtn: 'உள்நுழைக',
    heroEyebrow: '2026+ நேரடி இந்தியா & NRI சொத்து தளம் · தரகர் இல்லை · நன்-எஸ்க்ரோ',
    heroTitle: 'நேரடி உரிமையாளர் வாடகை, PG & வணிக இடங்கள்—முழு சட்டப் பதிவுடன்.',
    heroSubtitle:
      'தரகர்கள் இன்றி இந்தியா மற்றும் NRI உரிமையாளர்களுடன் நேரடியாக ஒப்பந்தம் செய்யுங்கள். இ-ஸ்டாம்ப் தீர்வை, பயோமெட்ரிக் லீவ் & லைசென்ஸ், BNS Sec. 223 காவல்துறை சரிபார்ப்பு மற்றும் FEMA இணக்கத்தை எங்கள் சட்டக் குழு நிர்வகிக்கிறது.',
    heroCtaBrowse: 'சொத்துகளைப் பார்க்க',
    heroCtaPost: 'சொத்தை வெளியிடு',
    browseHeading: 'இந்தியா முழுவதும் சரிபார்க்கப்பட்ட நேரடி சொத்துகள்',
    propertyNatureHeading: 'சொத்து வகைகள், வரையறை மற்றும் சட்ட இயல்பு',
    workspaceTenantTitle: 'குடியிருப்பாளர் & PG பணியிடம்',
    workspaceOwnerTitle: 'சொத்து உரிமையாளர் & NRI பணியிடம்',
    workspaceAdminTitle: 'அங்கீகரிக்கப்பட்ட நிர்வாக & சட்ட உதவிக் குழு',
    workspaceLockedTitle: 'பாதுகாக்கப்பட்ட பணியிடத்தை அணுக முதலில் பதிவு செய்யவும்',
    workspaceLockedBody:
      'ஒப்பந்தங்கள், நேரடி செய்திகள் மற்றும் ஆவணங்கள் பாதுகாக்கப்பட்டுள்ளன. உங்கள் பணியிடத்தைத் திறக்க முதலில் பதிவு அல்லது உள்நுழையவும்.',
    teamHeading: 'டெவலப்பர், நிர்வாகம் & சட்டக் குழு நேரடி தொடர்பு',
    faqHeading: 'அடிக்கடி கேட்கப்படும் கேள்விகள்',
    reviewsHeading: 'பயனர் கருத்துகள் & மதிப்பீடுகள்',
    depositHeading: 'பாதுகாப்பு வைப்பு நடவடிக்கைகள் (எஸ்க்ரோ அல்ல)',
    formsHeading: 'சொத்து படிவங்கள் & சட்டப் பதிவுகள்',
    supportHeading: 'டெவலப்பர் மற்றும் தரகர் இல்லாத தளத்தை ஆதரிக்கவும்',
    stampDutyHeading: 'இந்திய & மாநில வாரியான வாடகை முத்திரை தீர்வை கணிப்பான்',
    exportDataLabel: 'எனது தரவை ஏற்றுமதி செய்',
    assistantTitle: 'தேடல் & பணியிட உதவியாளர்',
    footerTagline: 'தரகர் இல்லாத நேரடி இந்தியா & NRI வீட்டு வசதி தளம்',
  },
  kn: {
    siteTitle: 'ನಿವಾಸ್‌ಡೈರೆಕ್ಟ್ (NivasDirect)',
    navBrowse: 'ಆಸ್ತಿಗಳು',
    navLegal: 'ಕಾನೂನು ಮತ್ತು ಸ್ಟಾಂಪ್ ಶುಲ್ಕ',
    navWorkspace: 'ಕಾರ್ಯಕ್ಷೇತ್ರ',
    navTeam: 'ತಂಡ ಮತ್ತು ಡೆಸ್ಕ್',
    navFaq: 'ಪ್ರಶ್ನೆಗಳು ಮತ್ತು ವಿಮರ್ಶೆಗಳು',
    navSupport: 'ಬೆಂಬಲ',
    translateLabel: 'ಭಾಷೆ',
    registerBtn: 'ನೋಂದಣಿ',
    signInBtn: 'ಸೈನ್ ಇನ್',
    heroEyebrow: '2026+ ನೇರ ಭಾರತ ಮತ್ತು NRI ಆಸ್ತಿ ವೇದಿಕೆ · ಶೂನ್ಯ ದಲ್ಲಾಳಿ · ನಾನ್-ಎಸ್ಕ್ರೋ',
    heroTitle: 'ನೇರ ಮಾಲೀಕರಿಂದ ಬಾಡಿಗೆ, PG ಮತ್ತು ವಾಣಿಜ್ಯ ಸ್ಥಳಗಳು—ಪೂರ್ಣ ಕಾನೂನು ನೋಂದಣಿಯೊಂದಿಗೆ.',
    heroSubtitle:
      'ದಲ್ಲಾಳಿಗಳಿಲ್ಲದೆ ಭಾರತದ ಮತ್ತು NRI ಆಸ್ತಿ ಮಾಲೀಕರೊಂದಿಗೆ ನೇರವಾಗಿ ಒಪ್ಪಂದ ಮಾಡಿಕೊಳ್ಳಿ. ಇ-ಸ್ಟಾಂಪ್ ಶುಲ್ಕ, ಬಯೋಮೆಟ್ರಿಕ್ ಲೀವ್ & ಲೈಸೆನ್ಸ್, BNS Sec. 223 ಪೊಲೀಸ್ KYC ಮತ್ತು FEMA ಅನುಸರಣೆಯನ್ನು ನಮ್ಮ ಪ್ಯಾರಾಲೀಗಲ್ ತಂಡ ನಿರ್ವಹಿಸುತ್ತದೆ.',
    heroCtaBrowse: 'ಆಸ್ತಿಗಳನ್ನು ನೋಡಿ',
    heroCtaPost: 'ಆಸ್ತಿ ಪಟ್ಟಿ ಮಾಡಿ',
    browseHeading: 'ಭಾರತದಾದ್ಯಂತ ಪರಿಶೀಲಿಸಿದ ನೇರ ಆಸ್ತಿಗಳು',
    propertyNatureHeading: 'ಆಸ್ತಿ ವಿಧಗಳು, ವ್ಯಾಖ್ಯಾನ ಮತ್ತು ಕಾನೂನು ಸ್ವರೂಪ',
    workspaceTenantTitle: 'ಬಾಡಿಗೆದಾರ ಮತ್ತು PG ಕಾರ್ಯಕ್ಷೇತ್ರ',
    workspaceOwnerTitle: 'ಆಸ್ತಿ ಮಾಲೀಕ ಮತ್ತು NRI ಕಾರ್ಯಕ್ಷೇತ್ರ',
    workspaceAdminTitle: 'ಅನುಮೋದಿತ ಆಡಳಿತ ಮತ್ತು ಪ್ಯಾರಾಲೀಗಲ್ ಡೆಸ್ಕ್',
    workspaceLockedTitle: 'ಸುರಕ್ಷಿತ ಕಾರ್ಯಕ್ಷೇತ್ರವನ್ನು ಪ್ರವೇಶಿಸಲು ಮೊದಲು ನೋಂದಾಯಿಸಿ',
    workspaceLockedBody:
      'ಒಪ್ಪಂದಗಳು, ಸಂದೇಶಗಳು ಮತ್ತು ಠೇವಣಿ ದಾಖಲೆಗಳು ಸುರಕ್ಷಿತವಾಗಿವೆ. ನಿಮ್ಮ ಪಾತ್ರದ ಕಾರ್ಯಕ್ಷೇತ್ರವನ್ನು ತೆರೆಯಲು ಮೊದಲು ನೋಂದಾಯಿಸಿ ಅಥವಾ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
    teamHeading: 'ಡೆವಲಪರ್, ಆಡಳಿತ ಮತ್ತು ಪ್ಯಾರಾಲೀಗಲ್ ತಂಡದ ನೇರ ಸಂಪರ್ಕ',
    faqHeading: 'ಪದೇ ಪದೇ ಕೇಳಲಾಗುವ ಪ್ರಶ್ನೆಗಳು',
    reviewsHeading: 'ಗ್ರಾಹಕರ ಪ್ರತಿಕ್ರಿಯೆ ಮತ್ತು ವಿಮರ್ಶೆಗಳು',
    depositHeading: 'ಭದ್ರತಾ ಠೇವಣಿ ಕಾರ್ಯಾಚರಣೆಗಳು (ನಾನ್-ಎಸ್ಕ್ರೋ)',
    formsHeading: 'ಆಸ್ತಿ ಅರ್ಜಿಗಳು ಮತ್ತು ಶಾಸನಬದ್ಧ ಫಾರ್ಮ್‌ಗಳು',
    supportHeading: 'ಡೆವಲಪರ್ ಮತ್ತು ಶೂನ್ಯ-ದಲ್ಲಾಳಿ ವೇದಿಕೆಯನ್ನು ಬೆಂಬಲಿಸಿ',
    stampDutyHeading: 'ಭಾರತೀಯ ಮತ್ತು ರಾಜ್ಯವಾರು ಬಾಡಿಗೆ ಸ್ಟಾಂಪ್ ಶುಲ್ಕ ಕ್ಯಾಲ್ಕುಲೇಟರ್',
    exportDataLabel: 'ನನ್ನ ಡೇಟಾ ರಫ್ತು ಮಾಡಿ',
    assistantTitle: 'ಹುಡುಕಾಟ ಮತ್ತು ಕಾರ್ಯಕ್ಷೇತ್ರ ಸಹಾಯಕ',
    footerTagline: 'ಶೂನ್ಯ-ದಲ್ಲಾಳಿ ನೇರ ಭಾರತ ಮತ್ತು NRI ವಸತಿ · ನಾನ್-ಎಸ್ಕ್ರೋ ದಾಖಲೆ ವೇದಿಕೆ',
  },
};

export function t(lang: AppLanguage, key: keyof TranslationKeys): string {
  return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key];
}
