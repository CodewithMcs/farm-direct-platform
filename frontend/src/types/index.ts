/** Domain types shared by every service. All money is integer paise. All dates are ISO strings. */
export type Role = 'admin' | 'farmer' | 'customer' | 'business'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  city: string
  farmerId?: string
  active: boolean
  joined: string
  phone?: string
  address?: string
}
export type ProfileInput = Pick<User, 'name' | 'city'> & { phone: string; address: string }

export interface Farmer {
  id: string
  name: string
  farm: string
  village: string
  district: string
  verified: boolean
  since: number
  about: string
}

export const CATEGORIES = ['Vegetables', 'Fruits', 'Leafy greens', 'Grains and spices', 'Dairy and eggs'] as const
export type Category = (typeof CATEGORIES)[number]

export interface Product {
  id: string
  farmerId: string
  name: string
  category: Category
  art: string
  unit: string
  pricePaise: number
  bulkPricePaise: number
  bulkMin: number
  stock: number
  lowAt: number
  active: boolean
  organic: boolean
  harvested: string
  about: string
}

/** Product plus the public data a card needs, so lists never trigger a request per row. */
export interface ProductView extends Product {
  farmer: Farmer
  rating: number
  ratingCount: number
}

export type ProductInput = Pick<
  Product,
  'name' | 'category' | 'unit' | 'pricePaise' | 'bulkPricePaise' | 'bulkMin' | 'stock' | 'lowAt' | 'organic' | 'about' | 'art'
>

export const ORDER_STEPS = ['Placed', 'Confirmed', 'Packed', 'Out for delivery', 'Delivered'] as const
export type OrderStatus = (typeof ORDER_STEPS)[number] | 'Cancelled'

export interface OrderItem {
  productId: string
  name: string
  art: string
  unit: string
  qty: number
  pricePaise: number
}

export const WINDOWS = ['Morning, 6 to 10', 'Afternoon, 12 to 4', 'Evening, 5 to 8'] as const
export interface Slot { date: string; window: (typeof WINDOWS)[number] }

/** What one farm's delivery costs a buyer. `freeAbovePaise` is null when delivery is never free. */
export interface DeliveryRate {
  chargePaise: number
  freeAbovePaise: number | null
  /** Days from ordering to the earliest delivery. */
  days: number
}
export type DeliveryRates = Record<'customer' | 'business', DeliveryRate>

export type PayMethod = 'UPI' | 'Card' | 'Cash on delivery'

export interface Order {
  id: string
  buyerId: string
  buyerName: string
  buyerRole: 'customer' | 'business'
  farmerId: string
  farmName: string
  items: OrderItem[]
  subtotalPaise: number
  deliveryPaise: number
  totalPaise: number
  status: OrderStatus
  payment: { method: PayMethod; status: 'Simulated paid' | 'Due on delivery' | 'Simulated refund' }
  address: string
  city: string
  createdAt: string
  /** When the buyer wants it. Older demo orders may not have one. */
  slot?: Slot
  history: { status: OrderStatus; at: string }[]
}

export interface CartLine {
  productId: string
  qty: number
}

export interface PlaceOrderInput {
  lines: CartLine[]
  address: string
  city: string
  method: PayMethod
  slot?: Slot
  /** The total the buyer saw. The order is refused if prices or charges have changed since. */
  expectedPaise?: number
}

/** Produce a farmer expects to pick soon. */
export interface Harvest {
  id: string
  farmerId: string
  farmName: string
  productId: string
  productName: string
  art: string
  unit: string
  date: string
  qty: number
}

/** One farm's earnings for one Monday-to-Sunday week. */
export interface Payout {
  id: string
  farmerId: string
  farmName: string
  weekStart: string
  payOn: string
  orders: number
  soldPaise: number
  feePaise: number
  netPaise: number
  status: 'Simulated paid' | 'Upcoming'
}

export type AgreementStatus = 'Requested' | 'Countered' | 'Accepted' | 'Declined'

export interface Agreement {
  id: string
  buyerId: string
  businessName: string
  farmerId: string
  farmName: string
  productId: string
  productName: string
  art: string
  unit: string
  weeklyQty: number
  listPaise: number
  offerPaise: number
  status: AgreementStatus
  note: string
  createdAt: string
}

export type Every = 'Week' | 'Two weeks' | 'Month'

export interface Recurring {
  id: string
  buyerId: string
  productId: string
  productName: string
  art: string
  unit: string
  qty: number
  every: Every
  next: string
  active: boolean
}

export interface Payment {
  id: string
  orderId: string
  payer: string
  farmName: string
  amountPaise: number
  method: PayMethod
  status: Order['payment']['status']
  at: string
}

export interface Delivery {
  id: string
  orderId: string
  farmName: string
  city: string
  status: OrderStatus
  partner: string
  chargePaise: number
  due: string
}

export const FEEDBACK_CATEGORIES = ['Product', 'Farmer', 'Delivery', 'Payment', 'Website/App', 'Customer support', 'Other'] as const
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]
export const FEEDBACK_STATUSES = ['New', 'Under review', 'Resolved', 'Rejected'] as const
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number]
export const ASPECTS = ['Quality', 'Freshness', 'Packaging', 'Delivery', 'Farmer service'] as const
export type Aspect = (typeof ASPECTS)[number]

export interface Feedback {
  id: string
  kind: 'review' | 'platform' | 'complaint'
  userId: string
  userName: string
  orderId?: string
  productId?: string
  productName?: string
  farmerId?: string
  farmName?: string
  category: FeedbackCategory
  rating: number
  aspects: Partial<Record<Aspect, number>>
  comment: string
  status: FeedbackStatus
  createdAt: string
  history: { status: FeedbackStatus; at: string }[]
  responses: { by: string; role: Role; text: string; at: string }[]
  /** Admin only. Services strip this for every other role. */
  notes: { by: string; text: string; at: string }[]
  assignee?: string
}

export type FeedbackInput = Pick<Feedback, 'kind' | 'orderId' | 'productId' | 'category' | 'rating' | 'aspects' | 'comment'>
