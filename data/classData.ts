export const quickLinks = [
  {
    title: "Courses",
    subtitle: "Explore your courses",
    number: "01",
    href: "/courses",
    color: "pink",
  },
  {
    title: "Timetable",
    subtitle: "Know where to be",
    number: "02",
    href: "/timetable",
    color: "green",
  },
  {
    title: "Materials",
    subtitle: "Notes & resources",
    number: "03",
    href: "/materials",
    color: "cream",
  },
  {
    title: "Assignments",
    subtitle: "Keep up with tasks",
    number: "04",
    href: "#announcements",
    color: "pink",
  },
];

export const announcements = [
  {
    id: "welcome-2026",
    tag: "CLASS UPDATE",
    date: "November 27, 2026",
    title: "Welcome to your digital class space.",
    description:
      "CS100 HUB is your central place for class information, resources, schedules and important updates.",
    featured: true,
  },
  {
    id: "resources-hub",
    tag: "ACADEMIC",
    date: "Stay updated",
    title: "Your academic resources, all in one place.",
    description:
      "Lecture notes, course materials and past questions will be organized here for easy access.",
    featured: false,
  },
];

export const courses = [
  {
    code: "CSC 101",
    name: "Introduction to Computer Science",
    units: 3,
    lecturer: "Dr. A. O. Adeyemi",
    textbookAvailable: true,
    textbookTitle: "Computer Science: An Overview (13th Ed.)",
    textbookPrice: "₦3,500",
    paymentInfo: {
      bankName: "Opay Digital Services",
      accountNumber: "8123456789",
      accountName: "CS100 Textbook Desk",
      whatsappNumber: "2348169668409",
    },
    purchasedStudents: [
      { name: "Chinedu Okafor", matric: "CSC/26/001", date: "Nov 25" },
      { name: "Amina Yusuf", matric: "CSC/26/014", date: "Nov 26" },
      { name: "David Ero", matric: "CSC/26/029", date: "Nov 27" },
    ],
    topics: "History of computing, binary systems, algorithms, basic programming concepts",
  },
  {
    code: "MTH 101",
    name: "Elementary Mathematics",
    units: 3,
    lecturer: "Prof. B. C. Okonkwo",
    textbookAvailable: true,
    textbookTitle: "Pure Mathematics for Beginners & Dept. Manual",
    textbookPrice: "₦2,500",
    paymentInfo: {
      bankName: "Moniepoint Microfinance Bank",
      accountNumber: "6198765432",
      accountName: "CS100 Academic Coord.",
      whatsappNumber: "2348123456789",
    },
    purchasedStudents: [
      { name: "Blessing Momoh", matric: "CSC/26/008", date: "Nov 26" },
    ],
    topics: "Sets, real numbers, sequences & series, trigonometry, complex numbers",
  },
  {
    code: "PHY 101",
    name: "General Physics",
    units: 3,
    lecturer: "Dr. M. Suleiman",
    textbookAvailable: false,
    textbookTitle: "",
    textbookPrice: "",
    paymentInfo: null,
    purchasedStudents: [],
    topics: "Mechanics, vectors, kinematics, Newton's laws, work and energy",
  },
  {
    code: "GST 101",
    name: "General Studies",
    units: 2,
    lecturer: "Mrs. E. N. Okafor",
    textbookAvailable: true,
    textbookTitle: "Use of English & Communication Skills Handbook",
    textbookPrice: "₦2,000",
    paymentInfo: {
      bankName: "Kuda Microfinance Bank",
      accountNumber: "2045678910",
      accountName: "CS100 Class Treasury",
      whatsappNumber: "2348123456789",
    },
    purchasedStudents: [
      { name: "Samuel Ighodaro", matric: "CSC/26/019", date: "Nov 27" },
      { name: "Zainab Bello", matric: "CSC/26/033", date: "Nov 27" },
    ],
    topics: "Communication in English, study skills, library & information literacy",
  },
];

export const timetableData: Record<
  string,
  { time: string; code: string; title: string; venue: string }[]
> = {
  Monday: [
    { time: "08:00 – 10:00", code: "CSC 101", title: "Introduction to Computer Science", venue: "ICT Auditorium" },
    { time: "11:00 – 13:00", code: "MTH 101", title: "Elementary Mathematics", venue: "Science Hall A" },
  ],
  Tuesday: [
    { time: "09:00 – 11:00", code: "PHY 101", title: "General Physics", venue: "Physics Lecture Theatre" },
    { time: "14:00 – 16:00", code: "GST 101", title: "Use of English", venue: "Main Auditorium" },
  ],
  Wednesday: [
    { time: "10:00 – 12:00", code: "CSC 101", title: "CSC 101 Practical / Lab", venue: "Software Lab 1" },
  ],
  Thursday: [
    { time: "08:00 – 10:00", code: "MTH 101", title: "Elementary Mathematics Tutorial", venue: "Science Hall B" },
    { time: "13:00 – 15:00", code: "PHY 101", title: "Physics Practical", venue: "Physics Lab 2" },
  ],
  Friday: [
    { time: "09:00 – 11:00", code: "GST 101", title: "Library & Study Skills", venue: "ETF Hall" },
  ],
};

