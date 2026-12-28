import type {
  AbsenceRequest,
  BusRoute,
  CanteenDayPlan,
  CurriculumSubject,
  DocumentRequest,
  ExpenseRecord,
  GradeEntry,
  GradeSubject,
  HomeworkItem,
  PickupPerson,
  PortfolioItem,
  PreRegistrationRequest,
  PublishedClassMeta,
  PublishedStudentReportMeta,
  StudentTransportAssignment,
  SubjectExemption,
  TermKey,
  TransferRecord,
} from '../types';
import {
  ACTIVITY_PHOTO_PRESETS,
  INITIAL_CLASSES,
  INITIAL_STUDENTS,
  TODAY_ISO,
} from './initialData';
import { buildCurriculumSubjectsForClass, detectPrimaryLevelFromClass } from './algerianPrimaryRules';

export const INITIAL_BUS_ROUTES: BusRoute[] = [
  {
    id: 'bus-1',
    schoolId: 'sch-baraem',
    nameAr: 'الخط 01 — حيدرة / بن عكنون',
    nameFr: 'Ligne 01 — Hydra / Ben Aknoun',
    driverAr: 'عمي رشيد بلقاضي',
    driverFr: 'M. Rachid Belkadi',
    driverPhone: '+213 551 24 89 10',
    plateNumber: '16-48219-124',
    neighborhoodsAr: 'حيدرة، الأبيار، بن عكنون، الشراقة',
    neighborhoodsFr: 'Hydra, El Biar, Ben Aknoun, Chéraga',
    departureTime: '07:20',
    arrivalTime: '08:05',
  },
  {
    id: 'bus-2',
    schoolId: 'sch-baraem',
    nameAr: 'الخط 02 — دالي إبراهيم / أولاد فايت',
    nameFr: 'Ligne 02 — Dely Ibrahim / Ouled Fayet',
    driverAr: 'عمي مراد خالدي',
    driverFr: 'M. Mourad Khaldi',
    driverPhone: '+213 662 41 73 20',
    plateNumber: '16-77340-125',
    neighborhoodsAr: 'دالي إبراهيم، أولاد فايت، العاشور',
    neighborhoodsFr: 'Dely Ibrahim, Ouled Fayet, El Achour',
    departureTime: '07:15',
    arrivalTime: '08:10',
  },
  {
    id: 'bus-3',
    schoolId: 'sch-najah',
    nameAr: 'الخط أ — بئر الجير / إيسطو',
    nameFr: 'Ligne A — Bir El Djir / USTO',
    driverAr: 'عمي عبد النور سليماني',
    driverFr: 'M. Abdenour Slimani',
    driverPhone: '+213 770 88 12 45',
    plateNumber: '31-30912-123',
    neighborhoodsAr: 'بئر الجير، حي الياسمين، إيسطو',
    neighborhoodsFr: 'Bir El Djir, El Yasmine, USTO',
    departureTime: '07:25',
    arrivalTime: '08:00',
  },
];

export const INITIAL_TRANSPORT_ASSIGNMENTS: StudentTransportAssignment[] = [
  {
    studentId: 'st-1',
    schoolId: 'sch-baraem',
    routeId: 'bus-1',
    status: 'arrived',
    updatedAt: '08:04',
  },
  {
    studentId: 'st-2',
    schoolId: 'sch-baraem',
    routeId: 'bus-1',
    status: 'boarded',
    updatedAt: '07:48',
  },
  {
    studentId: 'st-4',
    schoolId: 'sch-baraem',
    routeId: 'bus-2',
    status: 'waiting',
    updatedAt: '07:15',
  },
  {
    studentId: 'st-5',
    schoolId: 'sch-baraem',
    routeId: 'bus-2',
    status: 'arrived',
    updatedAt: '08:09',
  },
  {
    studentId: 'st-3',
    schoolId: 'sch-najah',
    routeId: 'bus-3',
    status: 'arrived',
    updatedAt: '07:58',
  },
  {
    studentId: 'st-7',
    schoolId: 'sch-najah',
    routeId: 'bus-3',
    status: 'boarded',
    updatedAt: '07:42',
  },
];

export const INITIAL_CANTEEN_PLAN: CanteenDayPlan[] = [
  {
    id: 'cnt-sun',
    schoolId: 'sch-baraem',
    dayKey: 'sun',
    dayAr: 'الأحد',
    dayFr: 'Dimanche',
    breakfastAr: 'حليب + خبز بالزبدة والمربى',
    breakfastFr: 'Lait + tartine beurre & confiture',
    lunchAr: 'كسكسي بالدجاج والخضار الطازجة',
    lunchFr: 'Couscous au poulet et légumes frais',
    snackAr: 'ياغورت طبيعي + تفاحة',
    snackFr: 'Yaourt nature + pomme',
    allergens: ['gluten', 'lactose'],
  },
  {
    id: 'cnt-mon',
    schoolId: 'sch-baraem',
    dayKey: 'mon',
    dayAr: 'الإثنين',
    dayFr: 'Lundi',
    breakfastAr: 'حليب + كعك منزلي خفيف',
    breakfastFr: 'Lait + gâteau maison léger',
    lunchAr: 'شوربة عدس + سمك مشوي + بطاطا مهروسة',
    lunchFr: 'Soupe de lentilles + poisson grillé + purée',
    snackAr: 'موزة + بسكويت شوفان',
    snackFr: 'Banane + biscuit avoine',
    allergens: ['gluten', 'eggs'],
  },
  {
    id: 'cnt-tue',
    schoolId: 'sch-baraem',
    dayKey: 'tue',
    dayAr: 'الثلاثاء',
    dayFr: 'Mardi',
    breakfastAr: 'عصير برتقال طازج + جبن وخبز كامل',
    breakfastFr: "Jus d'orange frais + fromage & pain complet",
    lunchAr: 'أرز أبيض مع كرات اللحم وصلصة الطماطم',
    lunchFr: 'Riz blanc aux boulettes sauce tomate',
    snackAr: 'تمر + لوز مطحون (بديل خالٍ من المكسرات متوفر)',
    snackFr: 'Dattes + fruits secs (alternative sans noix)',
    allergens: ['nuts', 'lactose'],
  },
  {
    id: 'cnt-wed',
    schoolId: 'sch-baraem',
    dayKey: 'wed',
    dayAr: 'الأربعاء',
    dayFr: 'Mercredi',
    breakfastAr: 'حليب دافئ + كرواسون طازج',
    breakfastFr: 'Lait chaud + croissant frais',
    lunchAr: 'رشتة تقليدية بالدجاج والحمص',
    lunchFr: 'Rechta traditionnelle poulet & pois chiches',
    snackAr: 'كمثرى + كوب ماء وعسل',
    snackFr: 'Poire + eau citronnée douce',
    allergens: ['gluten'],
  },
  {
    id: 'cnt-thu',
    schoolId: 'sch-baraem',
    dayKey: 'thu',
    dayAr: 'الخميس',
    dayFr: 'Jeudi',
    breakfastAr: 'حليب + بغرير خفيف بالعسل',
    breakfastFr: 'Lait + baghrir léger au miel',
    lunchAr: 'طاجين خضار مع دجاج مشوي وخس طازج',
    lunchFr: 'Tajine de légumes, poulet rôti & salade',
    snackAr: 'كوكيز محضر منزلياً + عصير فواكه',
    snackFr: 'Cookies maison + jus de fruits',
    allergens: ['eggs', 'nuts'],
  },
];

export const INITIAL_EXPENSES: ExpenseRecord[] = [
  {
    id: 'exp-1',
    schoolId: 'sch-baraem',
    category: 'salaries',
    titleAr: 'أجور المربيات والطاقم التربوي — ديسمبر',
    titleFr: 'Salaires éducatrices & personnel — Décembre',
    amount: 410000,
    date: '2026-12-01',
  },
  {
    id: 'exp-2',
    schoolId: 'sch-baraem',
    category: 'rent',
    titleAr: 'كراء مقر الروضة الشهري (حي حيدرة)',
    titleFr: 'Loyer mensuel de la crèche (Hydra)',
    amount: 145000,
    date: '2026-12-03',
  },
  {
    id: 'exp-3',
    schoolId: 'sch-baraem',
    category: 'utilities',
    titleAr: 'فاتورة الكهرباء والغاز والإنترنت (Sonelgaz)',
    titleFr: 'Facture électricité, gaz & fibre (Sonelgaz)',
    amount: 28500,
    date: '2026-12-08',
  },
  {
    id: 'exp-4',
    schoolId: 'sch-baraem',
    category: 'supplies',
    titleAr: 'مستلزمات بيداغوجية ووجبات المطعم',
    titleFr: 'Fournitures pédagogiques & courses cantine',
    amount: 64000,
    date: '2026-12-12',
  },
  {
    id: 'exp-5',
    schoolId: 'sch-najah',
    category: 'salaries',
    titleAr: 'رواتب الأساتذة والمشرفين — ديسمبر',
    titleFr: 'Salaires enseignants & encadrement — Décembre',
    amount: 320000,
    date: '2026-12-02',
  },
  {
    id: 'exp-6',
    schoolId: 'sch-najah',
    category: 'rent',
    titleAr: 'كراء مبنى مدرسة النجاح (وهران)',
    titleFr: "Loyer de l'école En-Nadjah (Oran)",
    amount: 110000,
    date: '2026-12-04',
  },
];

export const INITIAL_PREREGISTRATIONS: PreRegistrationRequest[] = [
  {
    id: 'pr-1',
    schoolId: 'sch-baraem',
    childNameAr: 'سيلينا بوعزيز',
    childNameFr: 'Sylina Bouaziz',
    ageYears: 4,
    preferredGroupId: 'baraem',
    parentNameAr: 'عادل بوعزيز',
    parentNameFr: 'Adel Bouaziz',
    parentPhone: '+213 558 19 44 20',
    allergiesAr: 'حساسية الغلوتين',
    noteAr: 'يفضل الالتحاق بداية من شهر جانفي مع خدمة النقل المدرسي.',
    submittedAt: '2026-12-26',
    status: 'pending',
  },
  {
    id: 'pr-2',
    schoolId: 'sch-baraem',
    childNameAr: 'إياد بن سالم',
    childNameFr: 'Iyad Bensalem',
    ageYears: 5,
    preferredGroupId: 'tahdiri',
    parentNameAr: 'سميرة بن سالم',
    parentNameFr: 'Samira Bensalem',
    parentPhone: '+213 661 73 20 88',
    noteAr: 'انتقلنا حديثاً إلى حي حيدرة ونرغب بزيارة الروضة.',
    submittedAt: '2026-12-25',
    status: 'pending',
  },
  {
    id: 'pr-3',
    schoolId: 'sch-najah',
    childNameAr: 'ملاك حمداني',
    childNameFr: 'Malek Hamdani',
    ageYears: 5,
    preferredGroupId: 'najah-1',
    parentNameAr: 'خالد حمداني',
    parentNameFr: 'Khaled Hamdani',
    parentPhone: '+213 772 90 15 33',
    submittedAt: '2026-12-24',
    status: 'pending',
  },
];

export const INITIAL_PICKUP_PERSONS: Record<string, PickupPerson[]> = {
  'st-1': [
    {
      id: 'pk-1',
      nameAr: 'كريم بن عيسى',
      nameFr: 'Karim Benaisa',
      relationAr: 'الأب',
      relationFr: 'Père',
      phone: '+213 554 21 89 03',
      nationalIdLast4: '4821',
    },
    {
      id: 'pk-2',
      nameAr: 'نوال بن عيسى',
      nameFr: 'Nawel Benaisa',
      relationAr: 'الأم',
      relationFr: 'Mère',
      phone: '+213 559 42 18 77',
      nationalIdLast4: '7310',
    },
    {
      id: 'pk-3',
      nameAr: 'الحاج أحمد بن عيسى',
      nameFr: 'Hadj Ahmed Benaisa',
      relationAr: 'الجد',
      relationFr: 'Grand-père',
      phone: '+213 661 11 45 92',
      nationalIdLast4: '1904',
    },
  ],
  'st-2': [
    {
      id: 'pk-4',
      nameAr: 'فاطمة بوعلام',
      nameFr: 'Fatima Boualem',
      relationAr: 'الأم',
      relationFr: 'Mère',
      phone: '+213 661 32 74 51',
      nationalIdLast4: '5519',
    },
    {
      id: 'pk-5',
      nameAr: 'رابح بوعلام',
      nameFr: 'Rabah Boualem',
      relationAr: 'الأب',
      relationFr: 'Père',
      phone: '+213 664 20 88 14',
      nationalIdLast4: '6208',
    },
  ],
  'st-3': [
    {
      id: 'pk-6',
      nameAr: 'كريم بن عيسى',
      nameFr: 'Karim Benaisa',
      relationAr: 'الأب',
      relationFr: 'Père',
      phone: '+213 554 21 89 03',
      nationalIdLast4: '4821',
    },
  ],
};

export const INITIAL_ABSENCE_REQUESTS: AbsenceRequest[] = [
  {
    id: 'abs-1',
    studentId: 'st-1',
    schoolId: 'sch-baraem',
    date: '2026-12-22',
    reasonAr: 'موعد طبي روتيني في الصباح',
    reasonFr: 'Rendez-vous médical matinal',
    status: 'approved',
    createdAt: '2026-12-21',
  },
];

export const INITIAL_HOMEWORK: HomeworkItem[] = [
  {
    id: 'hw-1',
    schoolId: 'sch-baraem',
    classId: 'baraem',
    subjectAr: 'اللغة العربية',
    subjectFr: 'Langue Arabe',
    titleAr: 'تلوين وكتابة حرف الباء',
    titleFr: 'Coloriage et écriture de la lettre Ba',
    descriptionAr: 'مراجعة الصفحة 14 من كراس الأنشطة مع نطق كلمات تبدأ بحرف الباء.',
    descriptionFr: 'Réviser la page 14 du cahier d’activités avec 3 mots usuels.',
    dueDate: '2026-12-29',
    createdAt: TODAY_ISO,
    attachments: [
      {
        id: 'att-hw1-pdf',
        name: 'Fiche_Lettre_Ba_p14.pdf',
        format: 'pdf',
        sizeLabel: '1.2 MB',
        mimeType: 'application/pdf',
        url: '#demo-pdf-ba',
        isDemoPreview: true,
      },
      {
        id: 'att-hw1-img',
        name: 'Modele_coloriage_Ba.jpg',
        format: 'image',
        sizeLabel: '480 KB',
        mimeType: 'image/jpeg',
        url: ACTIVITY_PHOTO_PRESETS[0].url,
        isDemoPreview: true,
      },
      {
        id: 'att-hw1-aud',
        name: 'Prononciation_Ba_audio.mp3',
        format: 'audio',
        sizeLabel: '640 KB',
        mimeType: 'audio/mpeg',
        url: '#demo-audio-ba',
        isDemoPreview: true,
      },
    ],
  },
  {
    id: 'hw-2',
    schoolId: 'sch-baraem',
    classId: 'tahdiri',
    subjectAr: 'الرياضيات',
    subjectFr: 'Mathématiques',
    titleAr: 'الأعداد من 1 إلى 15',
    titleFr: 'Les nombres de 1 à 15',
    descriptionAr: 'تمرين العدّ وربط الرقم بالمجموعة الصحيحة (ورقة العمل المرفقة).',
    descriptionFr: 'Compter et relier chaque chiffre au bon groupe d’objets.',
    dueDate: '2026-12-30',
    createdAt: TODAY_ISO,
    attachments: [
      {
        id: 'att-hw2-pdf',
        name: 'Exercices_Nombres_1_15.pdf',
        format: 'pdf',
        sizeLabel: '890 KB',
        mimeType: 'application/pdf',
        url: '#demo-pdf-math',
        isDemoPreview: true,
      },
      {
        id: 'att-hw2-docx',
        name: 'Consignes_parents_Maths.docx',
        format: 'docx',
        sizeLabel: '145 KB',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        url: '#demo-docx-math',
        isDemoPreview: true,
      },
    ],
  },
  {
    id: 'hw-3',
    schoolId: 'sch-baraem',
    classId: 'noujoum',
    subjectAr: 'التربية الإسلامية',
    subjectFr: 'Éducation Islamique',
    titleAr: 'مراجعة سورة الإخلاص',
    titleFr: 'Révision Sourate Al-Ikhlas',
    descriptionAr: 'الاستماع المتكرر وترديد الآيات بهدوء قبل النوم.',
    descriptionFr: 'Écoute et répétition douce des versets avec les parents.',
    dueDate: '2026-12-31',
    createdAt: TODAY_ISO,
    attachments: [
      {
        id: 'att-hw3-aud',
        name: 'Recitation_Sourate_Al_Ikhlas.mp3',
        format: 'audio',
        sizeLabel: '1.1 MB',
        mimeType: 'audio/mpeg',
        url: '#demo-audio-ikhlas',
        isDemoPreview: true,
      },
    ],
  },
  {
    id: 'hw-4',
    schoolId: 'sch-najah',
    classId: 'najah-1',
    subjectAr: 'اللغة الفرنسية',
    subjectFr: 'Langue Française',
    titleAr: 'Les couleurs et les formes',
    titleFr: 'Les couleurs et les formes',
    descriptionAr: 'تلوين الدوائر والمربعات حسب اللون المكتوب بالفرنسية.',
    descriptionFr: 'Colorier les cercles et carrés selon la consigne.',
    dueDate: '2026-12-29',
    createdAt: TODAY_ISO,
    attachments: [
      {
        id: 'att-hw4-img',
        name: 'Couleurs_et_Formes.png',
        format: 'image',
        sizeLabel: '520 KB',
        mimeType: 'image/png',
        url: ACTIVITY_PHOTO_PRESETS[2].url,
        isDemoPreview: true,
      },
    ],
  },
];

export const INITIAL_CURRICULUM_SUBJECTS: CurriculumSubject[] = [
  // روضة البراعم — فوج البراعم (mix numeric /20, /10, and qualitative!)
  { id: 'subj-b-ar', schoolId: 'sch-baraem', classId: 'baraem', nameAr: 'اللغة العربية', nameFr: 'Langue Arabe', coefficient: 2, evaluationMode: 'numeric20', order: 1 },
  { id: 'subj-b-ma', schoolId: 'sch-baraem', classId: 'baraem', nameAr: 'الرياضيات', nameFr: 'Mathématiques', coefficient: 2, evaluationMode: 'numeric20', order: 2 },
  { id: 'subj-b-fr', schoolId: 'sch-baraem', classId: 'baraem', nameAr: 'اللغة الفرنسية', nameFr: 'Langue Française', coefficient: 1, evaluationMode: 'numeric20', order: 3 },
  { id: 'subj-b-pe', schoolId: 'sch-baraem', classId: 'baraem', nameAr: 'التربية البدنية', nameFr: 'Éducation Physique', coefficient: 1, evaluationMode: 'numeric10', order: 4 },
  { id: 'subj-b-art', schoolId: 'sch-baraem', classId: 'baraem', nameAr: 'التربية الفنية والرسم', nameFr: 'Arts & Dessin', coefficient: 1, evaluationMode: 'qualitative', order: 5 },

  // روضة البراعم — قسم التحضيري
  { id: 'subj-t-ar', schoolId: 'sch-baraem', classId: 'tahdiri', nameAr: 'اللغة العربية والخط', nameFr: 'Langue Arabe & Écriture', coefficient: 3, evaluationMode: 'numeric20', order: 1 },
  { id: 'subj-t-ma', schoolId: 'sch-baraem', classId: 'tahdiri', nameAr: 'الرياضيات والمنطق', nameFr: 'Mathématiques & Logique', coefficient: 3, evaluationMode: 'numeric20', order: 2 },
  { id: 'subj-t-fr', schoolId: 'sch-baraem', classId: 'tahdiri', nameAr: 'اللغة الفرنسية', nameFr: 'Langue Française', coefficient: 2, evaluationMode: 'numeric20', order: 3 },
  { id: 'subj-t-is', schoolId: 'sch-baraem', classId: 'tahdiri', nameAr: 'التربية الإسلامية', nameFr: 'Éducation Islamique', coefficient: 2, evaluationMode: 'numeric20', order: 4 },
  { id: 'subj-t-pe', schoolId: 'sch-baraem', classId: 'tahdiri', nameAr: 'التربية البدنية', nameFr: 'Éducation Physique', coefficient: 1, evaluationMode: 'numeric20', order: 5 },

  // روضة البراعم — فوج النجوم (younger group: qualitative skills)
  { id: 'subj-n-lang', schoolId: 'sch-baraem', classId: 'noujoum', nameAr: 'التعبير الشفوي واللغوي', nameFr: 'Expression orale', coefficient: 2, evaluationMode: 'qualitative', order: 1 },
  { id: 'subj-n-art', schoolId: 'sch-baraem', classId: 'noujoum', nameAr: 'التخطيط والألوان', nameFr: 'Graphisme & Couleurs', coefficient: 1, evaluationMode: 'qualitative', order: 2 },
  { id: 'subj-n-mot', schoolId: 'sch-baraem', classId: 'noujoum', nameAr: 'الألعاب الحسية والحركية', nameFr: 'Motricité & Éveil', coefficient: 1, evaluationMode: 'qualitative', order: 3 },

  // مدرسة النجاح الخاصة — فوج الإبداع
  { id: 'subj-nj-ar', schoolId: 'sch-najah', classId: 'najah-1', nameAr: 'اللغة العربية', nameFr: 'Langue Arabe', coefficient: 3, evaluationMode: 'numeric20', order: 1 },
  { id: 'subj-nj-fr', schoolId: 'sch-najah', classId: 'najah-1', nameAr: 'اللغة الفرنسية', nameFr: 'Langue Française', coefficient: 3, evaluationMode: 'numeric20', order: 2 },
  { id: 'subj-nj-ma', schoolId: 'sch-najah', classId: 'najah-1', nameAr: 'الرياضيات', nameFr: 'Mathématiques', coefficient: 3, evaluationMode: 'numeric20', order: 3 },
  { id: 'subj-nj-pe', schoolId: 'sch-najah', classId: 'najah-1', nameAr: 'التربية البدنية', nameFr: 'Éducation Physique', coefficient: 1, evaluationMode: 'numeric10', order: 4 },

  // Auto-provisioned official Algerian primary curriculum (1AP–5AP) with CA sub-domains
  ...INITIAL_CLASSES.filter((cls) => detectPrimaryLevelFromClass(cls) !== null).flatMap(
    (cls) => buildCurriculumSubjectsForClass(cls)
  ),
];

export const INITIAL_EXEMPTIONS: SubjectExemption[] = [
  {
    id: 'ex-1',
    studentId: 'st-1',
    subjectId: 'subj-b-pe',
    reasonAr: 'شهادة طبية (ربو تحسسي)',
    reasonFr: 'Certificat médical (asthme)',
  },
];

export const INITIAL_GRADEBOOK: Record<string, Record<string, GradeEntry>> = {
  'st-1': {
    'subj-b-ar': { score: 18.5, remarkAr: 'ممتاز ومشارك بحماس', remarkFr: 'Excellent et très actif' },
    'subj-b-ma': { score: 17.0, remarkAr: 'يتقن العد والربط', remarkFr: 'Maîtrise le dénombrement' },
    'subj-b-fr': { score: 16.5, remarkAr: 'نطق واضح وجميل', remarkFr: 'Bonne prononciation' },
    'subj-b-art': { qualitative: 'excellent', remarkAr: 'مبدع جداً بالألوان', remarkFr: 'Très créatif' },
  },
  'st-2': {
    'subj-b-ar': { score: 17.5, remarkAr: 'عمل منظم وخط جميل', remarkFr: 'Travail très soigné' },
    'subj-b-ma': { score: 16.0, remarkAr: 'تقدم ملحوظ في التمارين', remarkFr: 'Bons progrès' },
    'subj-b-fr': { score: 18.0, remarkAr: 'متميزة في التعبير', remarkFr: 'Excellente expression' },
    'subj-b-pe': { score: 9.0, remarkAr: 'نشيطة ومتعاونة', remarkFr: 'Dynamique et coopérative' },
    'subj-b-art': { qualitative: 'excellent', remarkAr: 'موهبة فنية رائعة', remarkFr: 'Beau talent artistique' },
  },
  'st-4': {
    'subj-t-ar': { score: 16.0, remarkAr: 'مستوى جيد جداً', remarkFr: 'Très bon niveau' },
    'subj-t-ma': { score: 15.5, remarkAr: 'تركيز حسن داخل القسم', remarkFr: 'Bonne concentration' },
    'subj-t-fr': { score: 14.5, remarkAr: 'تحتاج لتشجيع في القراءة', remarkFr: 'À encourager en lecture' },
    'subj-t-is': { score: 18.5, remarkAr: 'حفظ متقن للسور القصيرة', remarkFr: 'Mémorisation exemplaire' },
    'subj-t-pe': { score: 17.5, remarkAr: 'انضباط وروح جماعية', remarkFr: 'Bon esprit d’équipe' },
  },
  'st-5': {
    'subj-t-ar': { score: 18.0, remarkAr: 'مشارك ومتفوق', remarkFr: 'Très bon élément' },
    'subj-t-ma': { score: 19.0, remarkAr: 'تفكير منطقي ممتاز', remarkFr: 'Logique remarquable' },
    'subj-t-fr': { score: 17.0, remarkAr: 'مستوى متقدم', remarkFr: 'Niveau avancé' },
    'subj-t-is': { score: 18.0, remarkAr: 'أدب وحسن سلوك', remarkFr: 'Très respectueux' },
    'subj-t-pe': { score: 16.5, remarkAr: 'مشاركة طيبة', remarkFr: 'Bonne participation' },
  },
  'st-6': {
    'subj-n-lang': { qualitative: 'very_good', remarkAr: 'يتفاعل بابتسامة وكلمات واضحة', remarkFr: 'Interagit avec plaisir' },
    'subj-n-art': { qualitative: 'excellent', remarkAr: 'يحب الرسم والتلوين الحر', remarkFr: 'Aime le coloriage libre' },
    'subj-n-mot': { qualitative: 'developing', remarkAr: 'يتطور بسرعة في التوازن', remarkFr: 'Progresse bien en motricité' },
  },
  'st-3': {
    'subj-nj-ar': { score: 17.5, remarkAr: 'ممتازة ومواظبة', remarkFr: 'Excellente assiduité' },
    'subj-nj-fr': { score: 18.5, remarkAr: 'طلاقة جميلة', remarkFr: 'Belle aisance orale' },
    'subj-nj-ma': { score: 16.0, remarkAr: 'جيد جداً', remarkFr: 'Très bien' },
    'subj-nj-pe': { score: 8.5, remarkAr: 'نشاط ومشاركة', remarkFr: 'Bonne participation' },
  },
  'st-7': {
    'subj-nj-ar': { score: 15.0, remarkAr: 'حسن ومجتهد', remarkFr: 'Bien, sérieux' },
    'subj-nj-fr': { score: 16.5, remarkAr: 'تقدم جيد', remarkFr: 'Bons progrès' },
    'subj-nj-ma': { score: 14.5, remarkAr: 'يواصل المراجعة', remarkFr: 'À poursuivre' },
    'subj-nj-pe': { score: 9.0, remarkAr: 'متفوق رياضياً', remarkFr: 'Très sportif' },
  },
};

export const INITIAL_PUBLISHED_CLASSES: Record<string, PublishedClassMeta> = {
  baraem: {
    classId: 'baraem',
    publishedAt: '2026-12-26',
    termLabelAr: 'الفصل الأول 2026/2027',
    termLabelFr: 'Trimestre 1 (2026/2027)',
  },
  tahdiri: {
    classId: 'tahdiri',
    publishedAt: '2026-12-26',
    termLabelAr: 'الفصل الأول 2026/2027',
    termLabelFr: 'Trimestre 1 (2026/2027)',
  },
  'najah-1': {
    classId: 'najah-1',
    publishedAt: '2026-12-25',
    termLabelAr: 'الفصل الأول 2026/2027',
    termLabelFr: 'Trimestre 1 (2026/2027)',
  },
};

export function buildInitialPublishedStudentReports(): Record<
  TermKey,
  Record<string, PublishedStudentReportMeta>
> {
  const t1: Record<string, PublishedStudentReportMeta> = {};
  INITIAL_STUDENTS.forEach((st) => {
    const clsMeta = INITIAL_PUBLISHED_CLASSES[st.classId];
    if (!clsMeta) return;
    t1[st.id] = {
      studentId: st.id,
      classId: st.classId,
      term: 't1',
      publishedAt: clsMeta.publishedAt,
      termLabelAr: clsMeta.termLabelAr,
      termLabelFr: clsMeta.termLabelFr,
      publishedByAr: 'الإدارة',
      publishedByFr: 'Direction',
    };
  });
  return { t1, t2: {}, t3: {} };
}

export const INITIAL_GRADES: Record<string, GradeSubject[]> = {
  'st-1': [
    { id: 'g-1', subjectAr: 'اللغة العربية والخط', subjectFr: 'Langue Arabe', coefficient: 3, score: 18.5, remarkAr: 'ممتاز ومشارك', remarkFr: 'Excellent & actif' },
    { id: 'g-2', subjectAr: 'اللغة الفرنسية', subjectFr: 'Langue Française', coefficient: 2, score: 17.0, remarkAr: 'نطق جيد جداً', remarkFr: 'Très bonne prononciation' },
    { id: 'g-3', subjectAr: 'الرياضيات والمنطق', subjectFr: 'Mathématiques', coefficient: 3, score: 16.5, remarkAr: 'تفكير منطقي رائع', remarkFr: 'Belle logique' },
    { id: 'g-4', subjectAr: 'التربية الإسلامية', subjectFr: 'Éducation Islamique', coefficient: 2, score: 19.0, remarkAr: 'حفظ متقن', remarkFr: 'Mémorisation exemplaire' },
    { id: 'g-5', subjectAr: 'الفنون والتعبير', subjectFr: 'Arts & Expression', coefficient: 1, score: 18.0, remarkAr: 'مبدع بالألوان', remarkFr: 'Très créatif' },
  ],
  'st-2': [
    { id: 'g-6', subjectAr: 'اللغة العربية والخط', subjectFr: 'Langue Arabe', coefficient: 3, score: 17.5, remarkAr: 'عمل منظم وجميل', remarkFr: 'Travail soigné' },
    { id: 'g-7', subjectAr: 'اللغة الفرنسية', subjectFr: 'Langue Française', coefficient: 2, score: 18.0, remarkAr: 'تقدم ممتاز', remarkFr: 'Excellente progression' },
    { id: 'g-8', subjectAr: 'الرياضيات والمنطق', subjectFr: 'Mathématiques', coefficient: 3, score: 15.5, remarkAr: 'يحتاج لتشجيع بسيط', remarkFr: 'Encouragements' },
    { id: 'g-9', subjectAr: 'التربية الإسلامية', subjectFr: 'Éducation Islamique', coefficient: 2, score: 18.5, remarkAr: 'أدب وحسن سلوك', remarkFr: 'Très respectueuse' },
    { id: 'g-10', subjectAr: 'الفنون والتعبير', subjectFr: 'Arts & Expression', coefficient: 1, score: 19.5, remarkAr: 'موهبة فنية مميزة', remarkFr: 'Talent artistique' },
  ],
};

export const DEFAULT_GRADES_TEMPLATE: GradeSubject[] = [
  { id: 'dg-1', subjectAr: 'اللغة العربية والخط', subjectFr: 'Langue Arabe', coefficient: 3, score: 17.0, remarkAr: 'جيد جداً', remarkFr: 'Très bien' },
  { id: 'dg-2', subjectAr: 'اللغة الفرنسية', subjectFr: 'Langue Française', coefficient: 2, score: 16.0, remarkAr: 'مستوى حسن', remarkFr: 'Bon niveau' },
  { id: 'dg-3', subjectAr: 'الرياضيات والمنطق', subjectFr: 'Mathématiques', coefficient: 3, score: 16.5, remarkAr: 'تقدم ملحوظ', remarkFr: 'Bons progrès' },
  { id: 'dg-4', subjectAr: 'التربية الإسلامية', subjectFr: 'Éducation Islamique', coefficient: 2, score: 18.0, remarkAr: 'ممتاز', remarkFr: 'Excellent' },
  { id: 'dg-5', subjectAr: 'الفنون والتعبير', subjectFr: 'Arts & Expression', coefficient: 1, score: 18.5, remarkAr: 'إبداع جميل', remarkFr: 'Très créatif' },
];

export const INITIAL_PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    id: 'pf-1',
    studentId: 'st-1',
    titleAr: 'لوحة قوس قزح وأوراق الزيتون',
    titleFr: "Tableau arc-en-ciel et feuilles d'olivier",
    categoryAr: 'الرسم بالألوان المائية',
    categoryFr: 'Aquarelle',
    date: '2026-12-18',
    imageUrl: ACTIVITY_PHOTO_PRESETS[0].url,
    noteAr: 'استخدم أمير تدرجات الألوان ببراعة وتحدث عن فصول السنة.',
    noteFr: 'Amir a maîtrisé le mélange des couleurs avec enthousiasme.',
  },
  {
    id: 'pf-2',
    studentId: 'st-1',
    titleAr: 'برج مونتيسوري الخشبي',
    titleFr: 'Tour Montessori en bois',
    categoryAr: 'التركيز والتركيب',
    categoryFr: 'Montessori',
    date: '2026-12-09',
    imageUrl: ACTIVITY_PHOTO_PRESETS[1].url,
    noteAr: 'تعاون رائع مع زملائه لبناء أعلى برج متوازن.',
    noteFr: 'Super esprit d’équipe pour construire la plus haute tour.',
  },
  {
    id: 'pf-3',
    studentId: 'st-1',
    titleAr: 'شهادة نجم القراءة — الفصل الأول',
    titleFr: 'Diplôme Étoile de Lecture — T1',
    categoryAr: 'ركن القصص',
    categoryFr: 'Lecture & Contes',
    date: '2026-11-28',
    imageUrl: ACTIVITY_PHOTO_PRESETS[2].url,
    noteAr: 'أكمل الاستماع وسرد 10 قصص مصورة بالعربية والفرنسية.',
    noteFr: 'A écouté et raconté 10 histoires illustrées bilingues.',
  },
];

export const INITIAL_TRANSFERS: TransferRecord[] = [
  {
    id: 'tr-1',
    studentId: 'st-1',
    type: 'intra',
    date: '2026-09-18',
    fromSchoolId: 'sch-baraem',
    fromSchoolNameAr: 'روضة البراعم — الجزائر',
    fromSchoolNameFr: 'Crèche El-Baraem — Alger',
    fromClassId: 'noujoum',
    fromClassNameAr: 'فوج النجوم',
    fromClassNameFr: 'Groupe Étoiles',
    toSchoolId: 'sch-baraem',
    toSchoolNameAr: 'روضة البراعم — الجزائر',
    toSchoolNameFr: 'Crèche El-Baraem — Alger',
    toClassId: 'baraem',
    toClassNameAr: 'فوج البراعم',
    toClassNameFr: 'Groupe Bourgeons',
    reasonAr: 'توازن الأفواج والطاقة الاستيعابية',
    reasonFr: 'Équilibrage des effectifs',
  },
  {
    id: 'tr-2',
    studentId: 'st-3',
    type: 'inter',
    date: '2026-08-29',
    fromSchoolId: 'sch-baraem',
    fromSchoolNameAr: 'روضة البراعم — الجزائر',
    fromSchoolNameFr: 'Crèche El-Baraem — Alger',
    fromClassId: 'tahdiri',
    fromClassNameAr: 'قسم التحضيري',
    fromClassNameFr: 'Classe Préparatoire',
    toSchoolId: 'sch-najah',
    toSchoolNameAr: 'مدرسة النجاح الخاصة — وهران',
    toSchoolNameFr: 'École Privée En-Nadjah — Oran',
    toClassId: 'najah-1',
    toClassNameAr: 'فوج الإبداع',
    toClassNameFr: 'Groupe Créativité',
    reasonAr: 'انتقال عائلي لولاية أخرى',
    reasonFr: 'Déménagement familial',
    certificateNumber: 'TR-BR-26-0042',
  },
];

export const INITIAL_DOC_REQUESTS: DocumentRequest[] = [
  {
    id: 'dr-1',
    schoolId: 'sch-baraem',
    requesterRole: 'teacher',
    requesterNameAr: 'سارة بن خالدي',
    requesterNameFr: 'Sara Benkhaldi',
    docType: 'work_certificate',
    staffId: 'sf-1',
    note: 'مطلوبة لملف بنكي شخصي',
    status: 'pending',
    createdAt: TODAY_ISO,
  },
  {
    id: 'dr-2',
    schoolId: 'sch-baraem',
    requesterRole: 'parent',
    requesterNameAr: 'كريم بن عيسى',
    requesterNameFr: 'Karim Benaisa',
    docType: 'school_certificate',
    studentId: 'st-1',
    note: 'لإرفاقها بملف المنحة والضمان الاجتماعي',
    status: 'pending',
    createdAt: TODAY_ISO,
  },
];

export function buildInitialTermGradebook(
  baseT1: Record<string, Record<string, GradeEntry>>
): Record<TermKey, Record<string, Record<string, GradeEntry>>> {
  const shiftEntries = (
    src: Record<string, Record<string, GradeEntry>>,
    delta: number
  ): Record<string, Record<string, GradeEntry>> => {
    const out: Record<string, Record<string, GradeEntry>> = {};
    Object.entries(src).forEach(([studentId, subjMap], stIdx) => {
      out[studentId] = {};
      Object.entries(subjMap).forEach(([subjId, entry], sbIdx) => {
        if (typeof entry.score === 'number') {
          const isOutOf10 = entry.score <= 10;
          const max = isOutOf10 ? 10 : 20;
          const jitter = ((stIdx + sbIdx) % 3) * (isOutOf10 ? 0.25 : 0.5) - (isOutOf10 ? 0.25 : 0.5);
          const next = Math.max(0, Math.min(max, Math.round((entry.score + delta + jitter) * 2) / 2));
          out[studentId][subjId] = { ...entry, score: next };
        } else {
          out[studentId][subjId] = { ...entry };
        }
      });
    });
    return out;
  };

  return {
    t1: baseT1,
    t2: shiftEntries(baseT1, 0.5),
    t3: shiftEntries(baseT1, 1.0),
  };
}
