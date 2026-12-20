export const site = {
  brand: "[TRAINER NAME].fit",
  nav: [
    { label: "Services", href: "/#services" },
    { label: "Videos", href: "/#videos" },
    { label: "Testimonials", href: "/#testimonials" },
    { label: "Contact", href: "/#contact" },
  ],
  header: {
    memberLogin: "Member Login",
    bookConsultation: "Book Free Consultation",
  },
};

export const hero = {
  tagline: "Train smarter. Eat right. See the change.",
  intro:
    "One-on-one coaching that fits your life. Personalized training plans, simple nutrition guidance, and real accountability — so you build strength that lasts.",
  primaryCta: "Book Free Consultation",
  secondaryCta: "View Services",
  photoAlt: "Personal trainer in the gym",
  photoUrl:
    "https://images.pexels.com/photos/3912944/pexels-photo-3912944.jpeg?auto=compress&cs=tinysrgb&h=1200&w=900",
  stats: [
    { value: "12+", label: "Years experience" },
    { value: "850+", label: "Clients trained" },
    { value: "300+", label: "Transformations" },
  ],
};

export const services = {
  heading: "Training Services",
  subheading: "Pick the format that fits your life. Every plan includes nutrition guidance and weekly progress check-ins.",
  items: [
    {
      id: "gym",
      icon: "dumbbell",
      title: "Gym Training",
      description:
        "One-on-one sessions at a fully equipped gym. Strength, hypertrophy, and conditioning programs built around your goals.",
      price: 6000,
      currency: "₹",
      period: "/ month",
    },
    {
      id: "home",
      icon: "home",
      title: "Home Training",
      description:
        "I come to your home with portable equipment. Perfect if you prefer privacy or can't make it to a gym.",
      price: 8000,
      currency: "₹",
      period: "/ month",
    },
    {
      id: "online",
      icon: "video",
      title: "Online Training",
      description:
        "Live video-call coaching plus a training app with your workouts, form checks, and daily accountability.",
      price: 4500,
      currency: "₹",
      period: "/ month",
    },
  ],
  enquireLabel: "Enquire",
};

export const videos = {
  heading: "Free Preview Videos",
  subheading: "A sample of my training style and coaching philosophy. Full video library inside the member area.",
  items: [
    { id: "dQw4w9WgXcQ", title: "Full Body Beginner Workout", category: "Workout" },
    { id: "dQw4w9WgXcQ", title: "5 Nutrition Myths, Busted", category: "Nutrition" },
    { id: "dQw4w9WgXcQ", title: "Fix Your Squat Form", category: "Technique" },
  ],
};

export const testimonials = {
  heading: "What Clients Say",
  subheading: "Real people, real results. Here's what training together actually looks like.",
  items: [
    {
      rating: 5,
      text: "I'd tried every app and diet. The accountability made the difference — I actually stuck with it this time and the results speak for themselves.",
      name: "Priya S.",
      result: "Lost 8 kg",
    },
    {
      rating: 5,
      text: "The home training sessions fit perfectly around my work schedule. Every session is planned, every week I'm stronger. Worth every rupee.",
      name: "Rahul M.",
      result: "Added 12 kg to bench press",
    },
    {
      rating: 5,
      text: "Online coaching sounded too good to be true, but the form-check videos and daily check-ins kept me on track better than any gym membership ever did.",
      name: "Anita K.",
      result: "Ran her first 10K",
    },
    {
      rating: 4,
      text: "Great structured program. The nutrition guidance was simple and realistic — no crazy diets, just habits I can keep. Months in and still going.",
      name: "Vikram T.",
      result: "Lost 6 kg",
    },
  ],
  videoTestimonial: {
    youtubeId: "dQw4w9WgXcQ",
    title: "Arjun's 6-Month Transformation",
    quote: "The best decision I made for my health. The structure and support are on another level.",
  },
};

export const transformations = {
  heading: "Before / After",
  subheading: "A few client transformations. Your starting point is exactly that — a starting point.",
  pairs: [
    {
      label: "12-week cut",
      beforeUrl:
        "https://images.pexels.com/photos/4162553/pexels-photo-4162553.jpeg?auto=compress&cs=tinysrgb&h=800&w=600",
      afterUrl:
        "https://images.pexels.com/photos/17210041/pexels-photo-17210041.jpeg?auto=compress&cs=tinysrgb&h=800&w=600",
    },
    {
      label: "Strength build",
      beforeUrl:
        "https://images.pexels.com/photos/1552104/pexels-photo-1552104.jpeg?auto=compress&cs=tinysrgb&h=800&w=600",
      afterUrl:
        "https://images.pexels.com/photos/1552106/pexels-photo-1552106.jpeg?auto=compress&cs=tinysrgb&h=800&w=600",
    },
    {
      label: "Consistency win",
      beforeUrl:
        "https://images.pexels.com/photos/34791493/pexels-photo-34791493.jpeg?auto=compress&cs=tinysrgb&h=800&w=600",
      afterUrl:
        "https://images.pexels.com/photos/34791487/pexels-photo-34791487.jpeg?auto=compress&cs=tinysrgb&h=800&w=600",
    },
  ],
};

export const social = {
  heading: "Follow Along",
  subheading: "Daily tips, client wins, and behind-the-scenes from training sessions.",
  youtube: {
    label: "YouTube",
    handle: "@trainerfit",
    url: "https://youtube.com/@trainerfit",
    description: "Free workout videos, form breakdowns, and nutrition explainers every week.",
  },
  instagram: {
    label: "Instagram",
    handle: "@trainerfit",
    url: "https://instagram.com/trainerfit",
    description: "Client transformations, training clips, and quick daily tips in your feed.",
  },
};

export const contact = {
  heading: "Get In Touch",
  subheading: "Tell me a little about your goals and I'll get back to you within 24 hours.",
  form: {
    nameLabel: "Name",
    namePlaceholder: "Your name",
    phoneLabel: "Phone",
    phonePlaceholder: "Your phone number",
    goalLabel: "Your goal",
    goalPlaceholder: "Select a goal",
    goals: ["Lose weight", "Build muscle", "Improve fitness", "Sports performance", "General health"],
    trainingTypeLabel: "Training type",
    trainingTypePlaceholder: "Select training type",
    trainingTypes: ["Gym", "Home", "Online"],
    messageLabel: "Message",
    messagePlaceholder: "Anything else I should know? Injuries, schedule, preferences...",
    submitLabel: "Send Enquiry",
    successMessage: "Thanks! Your enquiry has been sent. I'll get back to you within 24 hours.",
    whatsappLabel: "Chat on WhatsApp",
    whatsappNumber: "919999999999",
    whatsappPrefill: "Hi! I'm interested in personal training.",
  },
};

export const footer = {
  copyright: `© ${new Date().getFullYear()} [TRAINER NAME].fit. All rights reserved.`,
  city: "Austin, TX",
  phone: "(512) 555-0134",
  email: "hello@trainerfit.com",
};

export const faq = {
  heading: "Frequently Asked Questions",
  subheading: "Quick answers before you book your free consultation.",
  items: [
    {
      question: "Do I need a gym membership for Gym Training?",
      answer:
        "Yes, you'll need access to a gym for in-person sessions. If you don't have a membership yet, I can recommend partner gyms near you that offer trial passes so you can start right away.",
    },
    {
      question: "What equipment do I need for Home Training?",
      answer:
        "Almost nothing — I bring portable equipment (resistance bands, dumbbells, and a mat) to every session. A small clear space of about 2m x 2m is all we need to get started.",
    },
    {
      question: "How does Online Training actually work?",
      answer:
        "You get a personalized program in my training app, a weekly live video check-in, and form-feedback on your lifting videos within 24 hours. Daily messaging keeps you accountable between check-ins.",
    },
    {
      question: "How soon will I see results?",
      answer:
        "Most clients notice improved energy and strength within 3–4 weeks. Visible body changes typically show around the 8–12 week mark, depending on consistency and nutrition.",
    },
    {
      question: "Can I switch between Gym, Home, and Online plans?",
      answer:
        "Absolutely. You can switch plans at the start of any month, and many clients combine formats — for example, weekly gym sessions plus online coaching during busy work periods.",
    },
  ],
};
