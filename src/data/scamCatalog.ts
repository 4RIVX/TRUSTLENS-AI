import type { ScanReport } from '../types/trustlens';

export const SAMPLE_INVESTIGATION_REPORTS: ScanReport[] = [
  {
    id: 'sample_kyc_phish',
    createdAt: '2026-12-05T10:15:00.000Z',
    submissionType: 'sms',
    submissionLabel: 'Sample: Urgent Bank KYC Suspension SMS',
    verdict: 'likely_scam',
    risk_score: 91,
    risk_level: 'critical',
    confidence: 'high',
    analysis_type: 'heuristic_only',
    isSampleReport: true,
    summary:
      'Sample Demonstration Report: This SMS uses artificial urgency about immediate account suspension and directs the recipient to a lookalike domain (hdfc-kyc-verify.xyz) rather than an official bank domain.',
    scam_category: 'Banking KYC Phishing (India-Specific)',
    attacker_objective:
      'Harvest netbanking credentials, debit card details, and SMS OTPs to authorize fraudulent transfers.',
    red_flags: [
      {
        title: 'Potential HDFC Bank Brand Impersonation Domain',
        evidence: 'hdfc-kyc-verify.xyz',
        explanation:
          'The domain includes the bank name on an unrelated .xyz domain rather than hdfcbank.com.',
        severity: 'critical',
        source: 'local_rule',
      },
      {
        title: 'Urgent Account Suspension Threat',
        evidence: 'Your HDFC account will be blocked within 2 hours unless KYC is updated',
        explanation:
          'Creates panic so the recipient acts quickly without verifying inside their official banking app.',
        severity: 'high',
        source: 'local_rule',
      },
    ],
    social_engineering: [
      {
        technique: 'Fear & Artificial Time Pressure',
        description: 'Threatens imminent account freeze within hours.',
        evidence: 'Blocked within 2 hours',
      },
      {
        technique: 'Bank Authority Impersonation',
        description: 'Poses as an automated bank compliance alert.',
        evidence: 'HDFC KYC Alert',
      },
    ],
    indicators: {
      urls: ['https://hdfc-kyc-verify.xyz/update'],
      domains: ['hdfc-kyc-verify.xyz'],
      emails: [],
      phone_numbers: ['+91 9800112233'],
      upi_ids: [],
      keywords: ['kyc', 'blocked', 'urgent', 'verify now'],
    },
    external_intelligence: [
      {
        provider: 'Sample Demonstration Mode',
        status: 'unconfigured',
        available: false,
        detail:
          'This is a clearly labeled educational sample report demonstrating TRUSTLENS AI output.',
      },
    ],
    recommended_actions: [
      'Do not tap the link or enter credentials.',
      'Open your official bank mobile app directly to check if any real KYC notice exists.',
      'Block the sender and report suspicious SMS messages via Chakshu (sancharsaathi.gov.in) or cybercrime.gov.in.',
    ],
    things_to_avoid: [
      'Never share OTPs, ATM PINs, CVVs, or netbanking passwords over links or phone calls.',
      'Never install APK files sent via SMS or WhatsApp.',
    ],
    verification_steps: [
      'Call the customer support number printed on the back of your bank card.',
      'Verify domain spelling carefully (official HDFC domain is hdfcbank.com).',
    ],
    limitations: [
      'Sample demonstration report provided for illustration.',
      'Risk score (0–100) is an estimated risk index, not a statistical guarantee of fraud.',
    ],
  },
  {
    id: 'sample_upi_qr',
    createdAt: '2026-12-04T14:30:00.000Z',
    submissionType: 'upi_payment',
    submissionLabel: 'Sample: OLX / Marketplace Refund QR Code',
    verdict: 'likely_scam',
    risk_score: 86,
    risk_level: 'critical',
    confidence: 'high',
    analysis_type: 'heuristic_only',
    isSampleReport: true,
    summary:
      'Sample Demonstration Report: Decoded UPI QR payload requests an outgoing payment of ₹4,500 labeled "Cashback Refund". Scanning a UPI QR and entering a UPI PIN always sends money out—it never receives money.',
    scam_category: 'UPI QR Pull / Refund Scam',
    attacker_objective:
      'Trick the victim into authorizing an outgoing UPI payment by disguising it as an incoming refund or buyer payment.',
    red_flags: [
      {
        title: 'Suspicious UPI Collect / Refund Pretext',
        evidence: 'upi://pay?pa=refunddesk92@ybl&pn=Claim%20Refund&am=4500',
        explanation:
          'A pre-filled payment amount combined with "Claim Refund" wording is a classic marketplace UPI scam.',
        severity: 'critical',
        source: 'local_rule',
      },
    ],
    indicators: {
      urls: [],
      domains: [],
      emails: [],
      phone_numbers: [],
      upi_ids: ['refunddesk92@ybl'],
      keywords: ['refund', 'upi pin'],
    },
    external_intelligence: [],
    recommended_actions: [
      'Decline the request and cancel any pending UPI collect notification immediately.',
      'Remember: receiving money via UPI NEVER requires scanning a QR code or entering your UPI PIN.',
    ],
    things_to_avoid: [
      'Do not enter your UPI PIN to receive a refund, prize, or marketplace buyer payment.',
    ],
    verification_steps: [
      'Check your UPI transaction history directly inside your UPI app before accepting any statement from a buyer.',
    ],
    limitations: ['Sample demonstration report provided for illustration.'],
  },
];

export interface ThreatPatternEntry {
  id: string;
  title: string;
  category:
    | 'Phishing'
    | 'Malware'
    | 'Fraudulent Websites'
    | 'Impersonation'
    | 'Financial Scams'
    | 'Fake Advertisements';
  severity: 'medium' | 'high' | 'critical';
  region: string;
  summary: string;
  indicators: string[];
  redFlags: string[];
  guidance: string;
}

export const EDUCATIONAL_THREAT_PATTERNS: ThreatPatternEntry[] = [
  {
    id: 'pat-digital-arrest',
    title: 'Fake Law Enforcement & "Digital Arrest" Video Calls',
    category: 'Impersonation',
    severity: 'critical',
    region: 'India',
    summary:
      'Scammers impersonate CBI, NCB, Customs, or Cyber Police over WhatsApp/Skype video calls, claiming an Aadhaar-linked parcel contains contraband and demanding immediate "clearance" transfers.',
    indicators: ['"Digital arrest"', 'Skype/WhatsApp video interrogation', 'Fake arrest warrant PDF', 'RBI verification account transfer'],
    redFlags: [
      'Police or courts never conduct arrests over video calls.',
      'Demands secrecy and prohibits speaking to family or lawyers.',
    ],
    guidance: 'Disconnect immediately, verify with local police if unsure, and report at 1930 or cybercrime.gov.in.',
  },
  {
    id: 'pat-apk-delivery',
    title: 'Malicious Android APK Disguised as Courier / Traffic Challan',
    category: 'Malware',
    severity: 'critical',
    region: 'India & Global',
    summary:
      'Attackers send `.apk` installer files on WhatsApp claiming to be an India Post tracking update, RTO e-challan, or bank reward app to harvest SMS OTPs silently.',
    indicators: ['IndiaPost_Track.apk', 'eChallan_Receipt.apk', 'PM_Kisan_Yojana.apk'],
    redFlags: [
      'Legitimate couriers and government portals never distribute apps as `.apk` files in chat.',
      'Android warns about installing from unknown sources.',
    ],
    guidance: 'Never install `.apk` files from messaging apps. Only download apps from Google Play Store or Apple App Store.',
  },
  {
    id: 'pat-upi-qr-pull',
    title: 'UPI QR Code & Collect Request Refund Fraud',
    category: 'Financial Scams',
    severity: 'high',
    region: 'India',
    summary:
      'Fraudsters posing as online marketplace buyers or customer care send QR codes or collect requests claiming you must scan and enter your UPI PIN to receive money.',
    indicators: ['upi://pay?...&am=...', 'Claim Refund', 'GPay/PhonePe fake payment screenshot'],
    redFlags: [
      'Entering a UPI PIN ALWAYS debits money from your account.',
      'Fake confirmation screenshots can be generated in seconds.',
    ],
    guidance: 'Always confirm incoming funds inside your own bank or UPI app statement—never trust screenshots.',
  },
  {
    id: 'pat-kyc-phish',
    title: 'Lookalike Bank KYC & PAN Update Phishing Links',
    category: 'Phishing',
    severity: 'critical',
    region: 'India & Global',
    summary:
      'SMS messages warn that bank accounts or SIM cards will be deactivated within hours unless PAN/KYC details are updated on a lookalike domain.',
    indicators: ['sbi-kyc-update[.]xyz', 'hdfc-verify-pan[.]top', 'trai-sim-block[.]click'],
    redFlags: [
      'Uses newly registered .xyz / .top / .click domains or URL shorteners.',
      'Asks for ATM PIN, CVV, and netbanking passwords together.',
    ],
    guidance: 'Never log into banking via SMS links. Open your bank’s official app or bookmark.',
  },
  {
    id: 'pat-whatsapp-trading',
    title: 'Fake Institutional Stock & Crypto WhatsApp/Telegram Groups',
    category: 'Fake Advertisements',
    severity: 'high',
    region: 'India & Global',
    summary:
      'Sponsored Instagram/Facebook ads invite users to "VIP SEBI-registered" trading groups promising guaranteed daily profits through fake companion trading apps.',
    indicators: ['Guaranteed 15% weekly return', 'VIP IPO allotment', 'Block trade institutional app'],
    redFlags: [
      'Shows fabricated profit dashboards before blocking withdrawals unless "taxes" are paid.',
      'Requests transfers to rotating personal or shell mule accounts.',
    ],
    guidance: 'Verify investment advisors on SEBI’s official portal and never transfer funds via personal chat links.',
  },
  {
    id: 'pat-fake-ecommerce',
    title: 'Deep-Discount Clone Shopping Storefronts',
    category: 'Fraudulent Websites',
    severity: 'medium',
    region: 'Global',
    summary:
      'Social media ads promote flagship electronics or apparel at 80–90% off on cloned storefronts with prepaid-only checkout and non-existent customer care.',
    indicators: ['90% clearance flash sale', 'Prepaid UPI only', 'No verified return address'],
    redFlags: [
      'Prices far below market value with countdown timers.',
      'Domain registered days earlier with copied brand imagery.',
    ],
    guidance: 'Verify merchant reputation independently and prefer Cash-on-Delivery or trusted marketplaces for unfamiliar stores.',
  },
];

export interface AwarenessModule {
  id: string;
  category: string;
  title: string;
  readTime: string;
  summary: string;
  keyTakeaways: string[];
  exampleScam: string;
  exampleLegit: string;
}

export const AWARENESS_MODULES: AwarenessModule[] = [
  {
    id: 'mod-phishing',
    category: 'Phishing Awareness',
    title: 'Spotting Lookalike Domains & Urgency Traps',
    readTime: '3 min',
    summary:
      'Phishing attacks rely on emotional urgency and subtle domain misspellings (e.g. sbi-alerts-kyc.xyz instead of sbi.co.in) to steal passwords and OTPs.',
    keyTakeaways: [
      'Always inspect the domain name immediately before the first single slash (/).',
      'HTTPS padlock only encrypts traffic—scammers also use free HTTPS certificates.',
      'Urgent 2-hour suspension warnings are designed to bypass critical thinking.',
    ],
    exampleScam: 'URGENT: Your SBI Netbanking is blocked. Update PAN now: http://onlinesbi-kyc.xyz/verify',
    exampleLegit: 'Reminder: Please submit your periodic KYC through your nearest branch or the official YONO SBI app.',
  },
  {
    id: 'mod-upi',
    category: 'UPI Safety',
    title: 'How UPI Pull Scams & Fake Payment Screens Work',
    readTime: '3 min',
    summary:
      'Your UPI PIN is strictly an authorization key for outgoing money. Receiving a refund, salary, or marketplace payment never requires scanning a QR code or typing your PIN.',
    keyTakeaways: [
      'UPI PIN = Money Leaving Your Account. No exceptions.',
      'Verify every incoming payment inside your bank balance, not via forwarded screenshots.',
      'Block unknown collect requests immediately inside GPay, PhonePe, or Paytm.',
    ],
    exampleScam: 'I sent ₹5,000 by mistake, scan this QR and enter PIN to receive your ₹2,000 cashback.',
    exampleLegit: 'Incoming credit alerts arrive automatically from your bank SMS sender ID and reflect in your balance.',
  },
  {
    id: 'mod-banking',
    category: 'Online Banking Safety',
    title: 'Protecting Netbanking, Cards & OTPs',
    readTime: '2 min',
    summary:
      'Never share OTPs, CVVs, or card PINs with anyone claiming to be a bank relationship manager, RBI officer, or fraud prevention executive.',
    keyTakeaways: [
      'Banks never ask for OTPs to "cancel" a fraudulent transaction.',
      'Enable transaction limits and international spend locks inside your banking app.',
      'Only call support numbers found on the back of your physical card or official app.',
    ],
    exampleScam: 'Caller: "Someone tried ₹45,000 on your card. Tell me the OTP you just received so I can cancel it."',
    exampleLegit: 'Bank SMS: "Do not share this OTP with anyone, including bank staff, for any reason."',
  },
  {
    id: 'mod-social-eng',
    category: 'Social Engineering',
    title: 'Defending Against "Digital Arrest" & Authority Coercion',
    readTime: '4 min',
    summary:
      'Impersonators exploit fear of police, customs, or TRAI disconnection to isolate victims on continuous video calls and extract money.',
    keyTakeaways: [
      'No Indian law enforcement agency conducts arrests or bail hearings over WhatsApp/Skype.',
      'Hang up immediately if a caller forbids you from consulting family or legal counsel.',
      'Report impersonation calls immediately at 1930 or cybercrime.gov.in.',
    ],
    exampleScam: 'CBI Officer on Skype: "Your Aadhaar was used for money laundering. Stay on camera and transfer ₹1.5L for RBI verification."',
    exampleLegit: 'Official legal notices are served through verifiable physical summons or official court channels—never via instant-transfer demands.',
  },
  {
    id: 'mod-investment',
    category: 'Investment Scam Awareness',
    title: 'Guaranteed Returns, VIP Trading Apps & Task Fraud',
    readTime: '3 min',
    summary:
      'Fraudulent WhatsApp/Telegram trading groups show fake paper profits on rogue apps, then demand repeated tax/fee deposits when you try to withdraw.',
    keyTakeaways: [
      'No legitimate SEBI-registered entity guarantees fixed daily or weekly stock returns.',
      'Small initial payouts (₹150–₹500) in "like & subscribe" tasks are bait for larger deposits.',
      'Verify broker registration directly on sebi.gov.in.',
    ],
    exampleScam: 'Join our VIP Institutional Block Trading group! Guaranteed 20% weekly profit—install our private APK app.',
    exampleLegit: 'Registered brokers warn that market investments carry risk and never operate through personal UPI mule accounts.',
  },
  {
    id: 'mod-jobs',
    category: 'Job Fraud Awareness',
    title: 'Recognizing Fake Recruitment & Advance-Fee Offers',
    readTime: '2 min',
    summary:
      'Genuine employers do not charge "security deposits", "laptop fees", or "document verification charges" from job candidates.',
    keyTakeaways: [
      'Be skeptical of unsolicited high-paying remote offers arriving on WhatsApp from unknown numbers.',
      'Check if the recruiter email uses a free Gmail/Outlook domain while claiming to be a major MNC.',
      'Never pay upfront fees for interviews or offer letters.',
    ],
    exampleScam: 'Amazon HR WhatsApp: Earn ₹4,000/day reviewing products! Deposit ₹1,000 to unlock level 2 tasks.',
    exampleLegit: 'Official corporate hiring happens through official company careers portals and corporate email domains.',
  },
  {
    id: 'mod-shopping',
    category: 'Fake Shopping Website Awareness',
    title: 'Evaluating Unfamiliar Online Stores & Flash Ads',
    readTime: '2 min',
    summary:
      'Scam storefronts run targeted social ads offering branded electronics or fashion at impossible discounts, collecting prepaid UPI payments and vanishing.',
    keyTakeaways: [
      'Inspect the actual URL in your browser, not just the store logo.',
      'Search the domain name + "reviews" or "scam" independently before paying.',
      'Be cautious if a site removes Cash-on-Delivery at checkout or offers only personal UPI IDs.',
    ],
    exampleScam: 'iPhone 16 Pro Flash Clearance ₹14,999 — Prepaid UPI only — Sale ends in 04:12!',
    exampleLegit: 'Verified retailers provide clear GST/company details, realistic pricing, and established return mechanisms.',
  },
  {
    id: 'mod-qr',
    category: 'QR Code Safety',
    title: 'Inspecting QR Codes Before Scanning',
    readTime: '2 min',
    summary:
      'QR codes obscure their destination URL or UPI payment instruction until decoded. Malicious stickers are sometimes pasted over legitimate merchant QR codes.',
    keyTakeaways: [
      'Preview the decoded domain or UPI beneficiary name carefully before confirming.',
      'Verify the merchant name spoken aloud or shown on the shop counter matches your screen.',
      'Never scan QR codes received in chat to claim prizes or refunds.',
    ],
    exampleScam: 'Seller asks you to scan a QR code to "verify your account" so they can send ₹3,000 to you.',
    exampleLegit: 'You scan a verified shop counter QR when YOU are paying the merchant, confirming their registered store name.',
  },
  {
    id: 'mod-passwords',
    category: 'Password Security',
    title: 'Strong Credentials, Passkeys & Multi-Factor Protection',
    readTime: '2 min',
    summary:
      'Reusing one password across email, shopping, and banking allows a single phishing breach to compromise every account.',
    keyTakeaways: [
      'Use unique, long passphrases for email, banking, and social accounts.',
      'Prefer authenticator apps or hardware/device passkeys over SMS OTPs when available.',
      'Enable login alerts and review active sessions regularly.',
    ],
    exampleScam: 'Credential stuffing: attackers test leaked passwords from a minor forum on your primary email and bank.',
    exampleLegit: 'Unique passwords in a trusted password manager + app-based 2FA block automated takeovers.',
  },
  {
    id: 'mod-identity',
    category: 'Identity Protection',
    title: 'Guarding Aadhaar, PAN & Remote Device Access',
    readTime: '3 min',
    summary:
      'Sharing identity documents with unverified callers or installing screen-sharing apps like AnyDesk/TeamViewer hands attackers both your identity and live device control.',
    keyTakeaways: [
      'Use Masked Aadhaar (from uidai.gov.in) when full number disclosure is not legally required.',
      'Never install screen-sharing apps during a support, courier, or bank call.',
      'Lock your Aadhaar biometrics via the official mAadhaar app when not actively verifying.',
    ],
    exampleScam: 'Courier support: "Install QuickSupport so we can fix your delivery address pin code."',
    exampleLegit: 'Delivery companies resolve address updates on their official app/website without accessing your phone screen.',
  },
];

export interface QuizQuestion {
  id: string;
  prompt: string;
  messageSnippet: string;
  correctAnswer: 'Genuine' | 'Suspicious' | 'Fraudulent';
  explanation: string;
}

export const SCAM_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    prompt: 'Assess this SMS received about your bank account:',
    messageSnippet:
      'Dear Customer, Your HDFC Bank account will be suspended today due to incomplete PAN KYC. Click https://hdfc-pan-verify.xyz immediately to avoid freeze.',
    correctAnswer: 'Fraudulent',
    explanation:
      'Fraudulent: Official HDFC Bank links use hdfcbank.com, not hdfc-pan-verify.xyz, and legitimate banks do not threaten instant same-day freeze via third-party .xyz links.',
  },
  {
    id: 'q2',
    prompt: 'Assess this marketplace buyer message:',
    messageSnippet:
      'I want to buy your sofa for ₹12,000. I am sending a QR code—scan it and enter your UPI PIN so the money transfers to your account instantly.',
    correctAnswer: 'Fraudulent',
    explanation:
      'Fraudulent: Entering your UPI PIN always debits money from your account. Receiving money never requires scanning a QR code or entering a PIN.',
  },
  {
    id: 'q3',
    prompt: 'Assess this WhatsApp message from an unknown recruiter:',
    messageSnippet:
      'Hi! Part-time remote work available: earn ₹3,500 daily liking YouTube videos. Join Telegram @hr_task_desk99 to claim your joining bonus.',
    correctAnswer: 'Fraudulent',
    explanation:
      'Fraudulent: Paid social-media "like & subscribe" Telegram task schemes are classic advance-fee frauds that pay small bait amounts before trapping victims in large deposits.',
  },
  {
    id: 'q4',
    prompt: 'Assess this message about a package you do not remember ordering:',
    messageSnippet:
      'Delivery Attempt Failed: Confirm your address and pay ₹15 redelivery fee via bit.ly/track-pkg-91 within 12 hours.',
    correctAnswer: 'Suspicious',
    explanation:
      'Suspicious / High Risk: Unexpected delivery alerts using URL shorteners (bit.ly) and requesting small fees are classic card-harvesting smishing lures. Verify directly on the courier’s official app.',
  },
  {
    id: 'q5',
    prompt: 'Assess this notification inside your official banking app inbox:',
    messageSnippet:
      'Periodic Re-KYC Notice: Please review your profile details under Services > Update KYC inside the official mobile banking app or visit your home branch.',
    correctAnswer: 'Genuine',
    explanation:
      'Genuine: Notices inside the authenticated official app that ask you to use in-app menus or visit a branch—without external links, OTP requests, or threats—reflect standard procedure.',
  },
];

export const SAFETY_CHECKLIST_ITEMS = [
  { id: 'chk-1', label: 'Enable 2-Step Verification (Authenticator / Passkey) on primary email & banking' },
  { id: 'chk-2', label: 'Never share OTP, UPI PIN, CVV, or ATM PIN with anyone—even callers claiming to be bank staff' },
  { id: 'chk-3', label: 'Verify every incoming UPI payment inside your own bank balance, never via screenshots' },
  { id: 'chk-4', label: 'Disable "Install Unknown Apps" permission for WhatsApp, Telegram, and browsers' },
  { id: 'chk-5', label: 'Bookmark official bank and government portals instead of clicking SMS or search ad links' },
  { id: 'chk-6', label: 'Save National Cyber Fraud Helpline 1930 and cybercrime.gov.in for emergency reporting' },
];

export interface EmergencyScenario {
  id: string;
  title: string;
  urgency: 'Immediate Critical Action' | 'High Priority' | 'Preventive Securing';
  summary: string;
  steps: string[];
}

export const EMERGENCY_SCENARIOS: EmergencyScenario[] = [
  {
    id: 'em-money',
    title: 'I transferred money',
    urgency: 'Immediate Critical Action',
    summary:
      'Every minute counts for freezing fraudulent recipient accounts through India’s Cyber Financial Fraud Reporting system.',
    steps: [
      'Call 1930 immediately (National Cyber Financial Fraud Helpline) to log the transaction UTR/reference for a rapid lien/freeze request.',
      'Report the transaction at https://cybercrime.gov.in/ with transaction ID, timestamps, recipient UPI/account, and screenshots.',
      'Call your bank’s official fraud helpline immediately to flag the unauthorized or coerced transaction.',
      'Preserve all chat logs, call recordings, phone numbers, and payment receipts without deleting anything.',
    ],
  },
  {
    id: 'em-upi-pin',
    title: 'I entered my UPI PIN',
    urgency: 'Immediate Critical Action',
    summary:
      'Entering your UPI PIN on an unknown QR or collect request authorizes an immediate debit.',
    steps: [
      'Check your bank balance and UPI transaction history immediately inside your official app.',
      'If money was debited, call 1930 and your bank’s fraud desk immediately with the UPI Transaction ID (UTR).',
      'Temporarily disable UPI or lower your daily UPI transaction limit inside your banking app.',
      'File a formal report on https://cybercrime.gov.in/ and save your acknowledgment number.',
    ],
  },
  {
    id: 'em-otp',
    title: 'I shared an OTP',
    urgency: 'Immediate Critical Action',
    summary:
      'Attackers may attempt immediate card transactions, netbanking logins, or SIM/account takeovers.',
    steps: [
      'Call your bank immediately to block affected debit/credit cards and temporarily freeze netbanking.',
      'Check recent SMS alerts and bank mini-statements for any unauthorized debits.',
      'If funds were debited, call 1930 and file at https://cybercrime.gov.in/ within the golden hour.',
      'Change your netbanking and primary email passwords from a clean, separate device.',
    ],
  },
  {
    id: 'em-bank-details',
    title: 'I shared my banking details',
    urgency: 'Immediate Critical Action',
    summary:
      'Exposed card numbers, CVV, or netbanking passwords require immediate credential and card replacement.',
    steps: [
      'Hotlist/block the exposed debit or credit card immediately via your official banking app or card helpline.',
      'Reset netbanking login and transaction passwords immediately.',
      'Disable international and online card transactions temporarily if you cannot replace the card instantly.',
      'Monitor statements closely and report unauthorized charges at 1930 / cybercrime.gov.in.',
    ],
  },
  {
    id: 'em-apk',
    title: 'I installed an unknown application',
    urgency: 'Immediate Critical Action',
    summary:
      'Malicious APKs or remote-access apps (AnyDesk, TeamViewer) can read SMS OTPs and control your phone.',
    steps: [
      'Immediately turn ON Airplane Mode or disconnect Wi-Fi and mobile data to cut remote attacker access.',
      'Go to Android Settings > Apps and uninstall the suspicious APK or remote-access app immediately.',
      'Revoke Device Admin and Accessibility permissions granted to unfamiliar apps.',
      'From a separate trusted device, change banking/email passwords and check your bank statement; call 1930 if any debit occurred.',
    ],
  },
  {
    id: 'em-link',
    title: 'I clicked a suspicious link',
    urgency: 'High Priority',
    summary:
      'Simply opening a link rarely compromises a modern browser alone unless you entered credentials or downloaded a file.',
    steps: [
      'Close the browser tab immediately and do NOT enter any passwords, OTPs, or personal data.',
      'Check browser downloads to confirm no APK, EXE, or script file was downloaded or opened.',
      'If you entered a password on that page, change that password everywhere you reused it and enable 2FA.',
      'Clear site data/cookies for that domain and inspect your email/bank activity for unusual logins.',
    ],
  },
  {
    id: 'em-social',
    title: 'My social media account was compromised',
    urgency: 'High Priority',
    summary:
      'Hijacked WhatsApp, Instagram, or Telegram accounts are often used to ask your contacts for urgent money.',
    steps: [
      'Warn close family and contacts via another channel not to send money or codes if they receive messages from your account.',
      'Log out all unknown active devices/linked sessions (e.g., WhatsApp Linked Devices) immediately.',
      'Reset your account password and enable Two-Step Verification / App PIN.',
      'Use the platform’s official hacked-account recovery flow and report impersonation to cybercrime.gov.in if financial loss occurs.',
    ],
  },
  {
    id: 'em-docs',
    title: 'I shared personal documents',
    urgency: 'Preventive Securing',
    summary:
      'Shared PAN, Aadhaar, or passport images can be misused for identity impersonation or unauthorized accounts.',
    steps: [
      'Lock your Aadhaar biometrics immediately via the official mAadhaar app or myaadhaar.uidai.gov.in.',
      'Monitor your credit report (CIBIL / Experian) over the next few months for unfamiliar loan inquiries.',
      'If the documents were shared during a financial or loan scam, file a complaint on cybercrime.gov.in and keep the complaint reference.',
      'Use Masked Aadhaar for future verifications wherever full numbers are not legally mandated.',
    ],
  },
];
