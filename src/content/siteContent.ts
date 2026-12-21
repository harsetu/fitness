export const site = {
  brand: "FitKundu",
  nav: [
    { label: "Services", href: "/#services" },
    { label: "Testimonials", href: "/#testimonials" },
    { label: "Contact", href: "/#contact" },
  ],
  header: {
    memberLogin: "Member Login",
    bookConsultation: "Book Free Consultation",
  },
};

export const hero = {
  tagline: "Transform your",
  taglineAccent: "fitness journey.",
  badge: "Stronger women build a healthier tomorrow",
  intro:
    "Personalized strength and fitness coaching for women. Time-efficient, beginner-friendly training that fits your busy lifestyle.",
  primaryCta: "Book Free Consultation",
  secondaryCta: "View Services",
  photoAlt: "FitKundu, strength and fitness coach",
  photoUrl: "/trainer.jpg",
  stats: [
    { value: "1-on-1", label: "Dedicated guidance" },
    { value: "3", label: "Ways to train" },
    { value: "100%", label: "Beginner-friendly" },
  ],
};

export const services = {
  heading: "Training Services",
  subheading: "Prioritize yourself and build real strength, in the format that fits your life.",
  priceFallback: "Contact for pricing",
  items: [
    {
      id: "home",
      icon: "home",
      title: "Home Sessions",
      description: "Workout in the comfort and privacy of your home.",
      currency: "₹",
      period: "/ month",
    },
    {
      id: "gym",
      icon: "dumbbell",
      title: "Personal Training at Gym",
      description: "1-on-1 dedicated guidance and technique correction.",
      currency: "₹",
      period: "/ month",
    },
    {
      id: "online",
      icon: "video",
      title: "Online Strength Training",
      description: "Flexible, structured programs tailored for your schedule.",
      currency: "₹",
      period: "/ month",
    },
  ],
  enquireLabel: "Enquire",
};

export const videos = {
  heading: "Free Preview Videos",
  subheading: "A sample of my training style. The full video library is inside the member area.",
  // Add real YouTube videos here: { id: "VIDEO_ID", title: "...", category: "..." }
  items: [] as { id: string; title: string; category: string }[],
};

export const testimonials = {
  heading: "What Clients Say",
  subheading: "Real people, real results.",
};

export const transformations = {
  heading: "Before / After",
  subheading: "Client transformations.",
};

export const social = {
  heading: "Follow Along",
  subheading: "Daily tips, client wins, and behind-the-scenes from training sessions.",
  youtube: {
    label: "YouTube",
    handle: "@fitkundu",
    url: "https://youtube.com/@fitkundu",
    description: "Workout videos and form guidance.",
  },
  instagram: {
    label: "Instagram",
    handle: "@fitkundu",
    url: "https://instagram.com/fitkundu",
    description: "Training clips and fitness tips.",
  },
};

export const contact = {
  heading: "Get In Touch",
  subheading: "Tell me a little about your goals and I'll get back to you.",
  form: {
    nameLabel: "Name",
    namePlaceholder: "Your name",
    phoneLabel: "Phone",
    phonePlaceholder: "Your phone number",
    goalLabel: "Your goal",
    goalPlaceholder: "Select a goal",
    goals: ["Fat loss", "Build strength", "Posture & back pain relief", "Bone density & long-term health", "General fitness"],
    trainingTypeLabel: "Training type",
    trainingTypePlaceholder: "Select training type",
    trainingTypes: ["Gym", "Home", "Online"],
    messageLabel: "Message",
    messagePlaceholder: "Anything else I should know? Injuries, schedule, preferences...",
    submitLabel: "Send Enquiry",
    successMessage: "Thanks! Your enquiry has been sent. I'll get back to you soon.",
    whatsappLabel: "Chat on WhatsApp",
    whatsappNumber: "919311102046",
    whatsappPrefill: "Hi! I'm interested in personal training.",
  },
};

export const footer = {
  copyright: `© ${new Date().getFullYear()} FitKundu. All rights reserved.`,
  city: "",
  phone: "+91 93111 02046",
  email: "",
};

export const faq = {
  heading: "Frequently Asked Questions",
  subheading: "Quick answers before you book your free consultation.",
  items: [
    {
      question: "I have never trained before. Can I join?",
      answer: "Yes. Coaching is beginner-friendly, with step-by-step guidance and no prior experience needed.",
    },
    {
      question: "Can training help with posture and back pain?",
      answer:
        "Posture correction is a focus, especially for muscle strain from desk jobs and household routines. If you have an injury or a medical condition, check with your doctor first.",
    },
    {
      question: "I have a very busy schedule. Will this work?",
      answer: "Workouts are time-efficient, and you can train at home, at the gym or online.",
    },
    {
      question: "What does the training focus on?",
      answer: "Real strength, fat loss, bone density, stamina and mental well-being for long-term health.",
    },
  ],
};

export const highlights = {
  heading: "Prioritize yourself.",
  headingAccent: "Build real strength.",
  subheading: "Fitness that fits your busy lifestyle.",
  items: [
    { icon: "timer", title: "Time-efficient workouts", description: "Maximum results in minimum time." },
    { icon: "posture", title: "Posture & back pain relief", description: "For long desk hours and household routines." },
    { icon: "bone", title: "Fat loss & bone density", description: "Built around women's long-term health." },
    { icon: "support", title: "Beginner-friendly", description: "Supportive, step-by-step guidance. No experience needed." },
  ],
};

export const marqueeItems = [
  "Home sessions",
  "Gym personal training",
  "Online strength training",
  "Posture correction",
  "Fat loss",
  "Bone density",
  "Stamina",
  "Mental well-being",
];
