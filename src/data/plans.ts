import { Plan } from './types';

export const plans: Plan[] = [
  {
    id: 'free',
    name: 'Free Listing',
    priceMonth: 0,
    features: [
      'Firm name listing',
      'Address display',
      'Phone number',
      'Website link',
      '1 practice area',
      'Basic profile page',
    ],
    stripePriceId: '',
    attorneyProfileLimit: 0,
  },

  {
    id: 'expert',
    name: 'Expert',
    priceMonth: 299,
    features: [
      'Everything in Free',
      'Enhanced firm profile',
      'Up to 3 practice areas',
      'Lead capture form',
      'Analytics dashboard',
      'Up to 5 attorney profiles',
    ],
    stripePriceId: 'price_expert_monthly',
    attorneyProfileLimit: 5,
  },

  {
    id: 'category-featured',
    name: 'Category Featured',
    priceMonth: 2000,
    features: [
      'Everything in Expert',
      'Up to 6 practice areas',
      'Premium placement in an approved legal market',
      'Rotating homepage exposure',
      'Maximum 2 Featured firms per legal market',
      'Enhanced consultation inquiry tools',
      'Up to 10 attorney profiles',
      'Firm video introduction via YouTube or Vimeo',
      'Subject to commercial availability',
    ],
    stripePriceId: 'price_category_featured_monthly',
    attorneyProfileLimit: 10,
    popular: true,
  },

  {
    id: 'category-exclusive',
    name: 'Category Exclusive',
    priceMonth: 5000,
    features: [
      'Everything in Category Featured',
      'Up to 9 practice areas',
      'One Exclusive firm per legal market',
      'Top placement in category',
      'Exclusive advertising designation',
      'Full homepage exposure',
      'No competing paid premium placement in the approved market',
      'Up to 20 attorney profiles',
      'Firm video introduction via YouTube or Vimeo',
      'Subject to commercial availability',
    ],
    stripePriceId: 'price_category_exclusive_monthly',
    attorneyProfileLimit: 20,
  },
];