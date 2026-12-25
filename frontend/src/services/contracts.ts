import type {
  Agreement, Delivery, DeliveryRates, Every, Farmer, Feedback, FeedbackInput, FeedbackStatus, Harvest, Order, OrderStatus, Payment,
  Payout, PlaceOrderInput, Product, ProductInput, ProductView, ProfileInput, Recurring, Role, Slot, User,
} from '../types'

/**
 * Service interfaces. Components only ever see these.
 * `services/mock` implements them for the demo, `services/api` for the Express + Sequelize backend.
 * Every method acts as the signed-in user, and the implementation decides what that user may see.
 */
export interface DemoAccount { role: Role; label: string; email: string; password: string; can: string }

export interface AuthService {
  current(): Promise<User | null>
  login(email: string, password: string): Promise<User>
  logout(): Promise<void>
  updateProfile(input: ProfileInput): Promise<User>
  /** Empty outside demo mode. */
  demoAccounts(): DemoAccount[]
}
export interface ProductService {
  list(): Promise<ProductView[]>
  mine(): Promise<ProductView[]>
  get(id: string): Promise<ProductView>
  save(input: ProductInput, id?: string): Promise<Product>
  setActive(id: string, active: boolean): Promise<void>
}
export interface FarmerService {
  list(): Promise<Farmer[]>
  get(id: string): Promise<Farmer>
  setVerified(id: string, verified: boolean): Promise<void>
}
export interface OrderService {
  list(): Promise<Order[]>
  get(id: string): Promise<Order>
  /** Creates one order per farm. */
  place(input: PlaceOrderInput): Promise<Order[]>
  setStatus(id: string, status: OrderStatus): Promise<void>
  recurring(): Promise<Recurring[]>
  createRecurring(productId: string, qty: number, every: Every): Promise<void>
  setRecurringActive(id: string, active: boolean): Promise<void>
}
export interface PricingService {
  agreements(): Promise<Agreement[]>
  request(productId: string, weeklyQty: number, offerPaise: number, note: string): Promise<void>
  accept(id: string): Promise<void>
  decline(id: string): Promise<void>
  counter(id: string, offerPaise: number): Promise<void>
}
export interface InventoryService {
  setStock(productId: string, stock: number): Promise<void>
  /** Upcoming harvests of every farm, soonest first. */
  harvests(): Promise<Harvest[]>
  addHarvest(productId: string, date: string, qty: number): Promise<void>
  removeHarvest(id: string): Promise<void>
}
export interface PaymentService {
  list(): Promise<Payment[]>
  /** Own payouts for farmers, every farm's for admins. */
  payouts(): Promise<Payout[]>
}
export interface DeliveryService {
  list(): Promise<Delivery[]>
  /** Buyers can move a delivery until the farm sends it out. */
  reschedule(orderId: string, slot: Slot): Promise<void>
  /** Delivery charges, readable by anyone so guests see them before checkout. */
  rates(): Promise<DeliveryRates>
  /** Admin only. Applies to new orders. */
  setRates(rates: DeliveryRates): Promise<void>
}
export interface WishlistService {
  list(): Promise<string[]>
  toggle(productId: string): Promise<boolean>
}
export interface AdminService {
  users(): Promise<User[]>
  setUserActive(id: string, active: boolean): Promise<void>
  supportStaff(): Promise<string[]>
}
export interface FeedbackService {
  /** Own feedback for buyers, feedback on own products for farmers, everything for admins. */
  list(): Promise<Feedback[]>
  forProduct(productId: string): Promise<Feedback[]>
  create(input: FeedbackInput): Promise<Feedback>
  update(id: string, input: Pick<FeedbackInput, 'rating' | 'aspects' | 'comment'>): Promise<void>
  withdraw(id: string): Promise<void>
  respond(id: string, text: string): Promise<void>
  setStatus(id: string, status: FeedbackStatus): Promise<void>
  addNote(id: string, text: string): Promise<void>
  assign(id: string, staff: string): Promise<void>
}

export interface Services {
  auth: AuthService
  products: ProductService
  farmers: FarmerService
  orders: OrderService
  pricing: PricingService
  inventory: InventoryService
  payments: PaymentService
  deliveries: DeliveryService
  wishlist: WishlistService
  admin: AdminService
  feedback: FeedbackService
}
