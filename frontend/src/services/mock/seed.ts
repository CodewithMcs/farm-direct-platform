import { DAY } from '../../lib/format'
import { DEFAULT_RATES, deliveryFee } from '../../lib/pricing'
import {
  ORDER_STEPS, type Agreement, type Aspect, type Category, type DeliveryRates, type Farmer, type Feedback, type FeedbackCategory,
  type FeedbackStatus, type Harvest, type Order, type OrderStatus, type PayMethod, type Product, type Recurring, type User, WINDOWS,
} from '../../types'

export interface Db {
  users: User[]
  farmers: Farmer[]
  products: Product[]
  orders: Order[]
  agreements: Agreement[]
  recurring: Recurring[]
  feedback: Feedback[]
  harvests: Harvest[]
  wishlists: Record<string, string[]>
  deliveryRates: DeliveryRates
  seq: number
}

/** Small seeded generator so every visitor starts from the same demo data. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}

const farmerRows: [string, string, string, string, string, boolean, number, string][] = [
  ['f1', 'Murugan Selvam', 'Selvam Family Farm', 'Oddanchatram', 'Dindigul', true, 1998, 'Three generations of vegetable growing on 11 acres. We pick at dawn and dispatch the same morning.'],
  ['f2', 'Kavitha Raj', 'Nilgiri Terrace Farm', 'Kotagiri', 'Nilgiris', true, 2009, 'Hill-grown carrots, beans and greens from terraces at 1,900 metres, watered by a spring on our land.'],
  ['f3', 'Senthil Kumar', 'Kaveri Bend Farm', 'Kumbakonam', 'Thanjavur', true, 1985, 'Traditional rice varieties and groundnut from the Kaveri delta, sun-dried and milled in our village.'],
  ['f4', 'Lakshmi Devi', 'Mettur Orchards', 'Mettur', 'Salem', true, 2004, 'Mango, guava and banana orchards. Fruit is tree-ripened and never treated with carbide.'],
  ['f5', 'Arun Prakash', 'Green Pail Dairy', 'Pollachi', 'Coimbatore', false, 2017, 'Forty native cows on open pasture, with coconut palms, free-range hens and bee boxes along the edge.'],
]

type P = [string, string, string, Category, string, string, number, number, number, number, number, boolean, number, string]
const productRows: P[] = [
  // id, farmer, name, category, art, unit, price, bulk, bulkMin, stock, lowAt, organic, harvested days ago, about
  ['p1', 'f1', 'Vine tomatoes', 'Vegetables', 'tomato', 'kg', 42, 33, 25, 180, 30, true, 0, 'Firm, bright and slightly tart. Good for rasam and chutney, and they hold their shape in a curry.'],
  ['p2', 'f1', 'Small onions', 'Vegetables', 'onion', 'kg', 68, 56, 20, 140, 25, false, 3, 'Sambar onions, cured for a week so they keep well in an open basket.'],
  ['p3', 'f1', 'Long green chillies', 'Vegetables', 'chilli', '250 g', 24, 18, 40, 18, 20, false, 1, 'Medium heat with a clean, grassy flavour. Picked young so the skin stays thin.'],
  ['p4', 'f1', 'Purple brinjal', 'Vegetables', 'brinjal', 'kg', 46, 36, 20, 75, 15, true, 0, 'Small, tender brinjal with few seeds. Made for ennai kathirikai.'],
  ['p5', 'f1', 'Tender okra', 'Vegetables', 'okra', '500 g', 32, 25, 30, 0, 15, true, 1, 'Picked at finger length, so it snaps cleanly and cooks without turning stringy.'],
  ['p6', 'f2', 'Ooty carrots', 'Vegetables', 'carrot', 'kg', 64, 52, 25, 210, 30, true, 1, 'Sweet hill carrots, sold with a little soil on to keep them crisp.'],
  ['p7', 'f2', 'Hill potatoes', 'Vegetables', 'potato', 'kg', 48, 38, 50, 420, 60, false, 6, 'Floury potatoes with thin skins. They mash well and fry crisp.'],
  ['p8', 'f2', 'Baby spinach', 'Leafy greens', 'spinach', '250 g bunch', 28, 21, 30, 64, 20, true, 0, 'Cut this morning and packed damp. Best eaten within two days.'],
  ['p9', 'f2', 'Curry leaves and coriander', 'Leafy greens', 'herbs', 'bundle', 15, 11, 50, 95, 25, true, 0, 'A cook’s bundle: coriander with roots on, and a generous sprig of curry leaves.'],
  ['p10', 'f3', 'Mappillai samba rice', 'Grains and spices', 'rice', '5 kg bag', 590, 505, 10, 85, 12, true, 40, 'A red traditional rice with a nutty bite. Soak for an hour before cooking.'],
  ['p11', 'f3', 'Raw groundnuts', 'Grains and spices', 'groundnut', 'kg', 138, 118, 20, 120, 20, false, 21, 'Sun-dried in the shell. Boil them with salt, or press them for oil.'],
  ['p12', 'f3', 'Turmeric fingers', 'Grains and spices', 'turmeric', '500 g', 125, 102, 20, 58, 10, true, 60, 'Deep orange, boiled and sun-dried the slow way. Grind it as you need it.'],
  ['p13', 'f4', 'Banganapalli mangoes', 'Fruits', 'mango', 'kg', 145, 120, 20, 90, 20, false, 1, 'Fibreless and honey-sweet, ripened in straw. Leave at room temperature for a day.'],
  ['p14', 'f4', 'Hill bananas', 'Fruits', 'banana', 'dozen', 78, 62, 20, 110, 20, true, 2, 'Short, fragrant virupakshi bananas with a slight tang.'],
  ['p15', 'f4', 'White guavas', 'Fruits', 'guava', 'kg', 72, 58, 20, 14, 15, false, 0, 'Crisp and pear-like. Eat them with chilli and salt.'],
  ['p16', 'f5', 'Farm cow milk', 'Dairy and eggs', 'milk', '1 L bottle', 74, 64, 30, 60, 15, false, 0, 'Whole milk from native cows, chilled within an hour. Boil before drinking.'],
  ['p17', 'f5', 'Free-range eggs', 'Dairy and eggs', 'eggs', 'tray of 12', 132, 114, 15, 48, 10, false, 0, 'Brown eggs from hens that forage under the coconut palms.'],
  ['p18', 'f5', 'Wildflower honey', 'Grains and spices', 'honey', '500 g jar', 385, 330, 12, 36, 8, true, 18, 'Raw and unheated, so it may set in cool weather. Stand the jar in warm water to loosen it.'],
  ['p19', 'f5', 'Tender coconuts', 'Fruits', 'coconut', 'piece', 45, 35, 40, 160, 30, false, 0, 'Cut to order, with plenty of water and soft flesh.'],
]

const buyerRows: [string, string, string, 'customer' | 'business', string, string][] = [
  ['u-customer', 'Ananya Iyer', 'customer@farmdirect.demo', 'customer', 'Chennai', '14 Sannidhi Street, Mylapore'],
  ['u-business', 'Marudham Kitchens', 'business@farmdirect.demo', 'business', 'Coimbatore', '88 Race Course Road'],
  ['u3', 'Karthik Subramanian', 'karthik@example.com', 'customer', 'Madurai', '7 West Masi Street'],
  ['u4', 'Fathima Begum', 'fathima@example.com', 'customer', 'Tiruchirappalli', '31 Big Bazaar Street'],
  ['u5', 'Joseph Mathew', 'joseph@example.com', 'customer', 'Coimbatore', '5 Avinashi Road'],
  ['u6', 'Divya Ramesh', 'divya@example.com', 'customer', 'Chennai', '22 Gandhi Nagar, Adyar'],
  ['u7', 'Banyan Leaf Hotels', 'orders@banyanleaf.example', 'business', 'Chennai', '140 Anna Salai'],
  ['u8', 'Thulasi Stores', 'buy@thulasi.example', 'business', 'Salem', '9 Omalur Main Road'],
]

const goodComments = [
  'Arrived cool and clean, and tasted like it was picked that morning.',
  'Much better than what I get at the supermarket. Will order again next week.',
  'Good size and nothing spoiled. My mother approved, which is rare.',
  'Fresh and honestly priced. I like knowing which farm it came from.',
  'Lasted the whole week in the fridge without going soft.',
]
const midComments = [
  'Quality was fine, but two pieces at the bottom of the bag were bruised.',
  'Tasted good. The delivery came later than the slot I was given.',
  'Decent, though the sizes were uneven this time.',
]

export function createSeed(now = Date.now()): Db {
  const rand = rng(20261)
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]
  const at = (daysAgo: number) => new Date(now - daysAgo * DAY).toISOString()

  const farmers: Farmer[] = farmerRows.map(([id, name, farm, village, district, verified, since, about]) => ({ id, name, farm, village, district, verified, since, about }))
  const products: Product[] = productRows.map(([id, farmerId, name, category, art, unit, price, bulk, bulkMin, stock, lowAt, organic, h, about]) => ({
    id, farmerId, name, category, art, unit, pricePaise: price * 100, bulkPricePaise: bulk * 100, bulkMin, stock, lowAt, organic, about, active: true, harvested: at(h),
  }))

  const users: User[] = [
    { id: 'u-admin', name: 'Priya Nair', email: 'admin@farmdirect.demo', role: 'admin', city: 'Chennai', active: true, joined: at(420) },
    ...farmers.map((f, i): User => ({
      id: i ? `uf${i + 1}` : 'u-farmer', name: f.name, email: i ? `${f.name.split(' ')[0].toLowerCase()}@example.com` : 'farmer@farmdirect.demo',
      role: 'farmer', city: f.district, farmerId: f.id, active: true, joined: at(390 - i * 47),
    })),
    ...buyerRows.map(([id, name, email, role, city], i): User => ({ id, name, email, role, city, active: true, joined: at(300 - i * 31), address: buyerRows[i][5] })),
  ]

  const orders: Order[] = []
  const addOrder = (buyer: (typeof buyerRows)[number], farmer: Farmer, age: number, status: OrderStatus, chosen?: Product[]) => {
    const [buyerId, buyerName, , buyerRole, city, address] = buyer
    const own = products.filter((p) => p.farmerId === farmer.id)
    const picked = chosen ?? [...new Set([pick(own), pick(own), pick(own)])].slice(0, 1 + Math.floor(rand() * 3))
    const items = picked.map((p) => {
      const bulk = buyerRole === 'business'
      return { productId: p.id, name: p.name, art: p.art, unit: p.unit, qty: bulk ? p.bulkMin + Math.floor(rand() * 3) * 5 : 1 + Math.floor(rand() * 4), pricePaise: bulk ? p.bulkPricePaise : p.pricePaise }
    })
    const subtotalPaise = items.reduce((s, i) => s + i.qty * i.pricePaise, 0)
    const deliveryPaise = deliveryFee(subtotalPaise, DEFAULT_RATES[buyerRole])
    const method: PayMethod = pick(['UPI', 'UPI', 'Card', 'Cash on delivery'])
    const reached = status === 'Cancelled' ? 1 : ORDER_STEPS.indexOf(status) + 1
    const history: Order['history'] = ORDER_STEPS.slice(0, reached).map((s, i) => ({ status: s, at: new Date(+new Date(at(age)) + Math.min(i * 0.42, age * 0.9) * DAY).toISOString() }))
    if (status === 'Cancelled') history.push({ status, at: at(Math.max(age - 0.2, 0)) })
    orders.push({
      id: `FD-${1041 + orders.length}`, buyerId, buyerName, buyerRole, farmerId: farmer.id, farmName: farmer.farm, items, subtotalPaise, deliveryPaise,
      totalPaise: subtotalPaise + deliveryPaise, status, address, city, createdAt: at(age), history, slot: { date: at(age - 2), window: buyerRole === 'business' ? WINDOWS[0] : WINDOWS[orders.length % 3] },
      payment: { method, status: status === 'Cancelled' ? 'Simulated refund' : method === 'Cash on delivery' && status !== 'Delivered' ? 'Due on delivery' : 'Simulated paid' },
    })
  }
  for (let age = 56; age > 3; age -= 0.72) {
    const buyer = rand() < 0.28 ? pick(buyerRows.filter((b) => b[3] === 'business')) : pick(buyerRows.filter((b) => b[3] === 'customer'))
    addOrder(buyer, rand() < 0.34 ? farmers[0] : pick(farmers), age - rand() * 0.4, rand() < 0.05 ? 'Cancelled' : 'Delivered')
  }
  const P = (id: string) => products.find((p) => p.id === id)!
  const [ananya, marudham, karthik, fathima, , divya, banyan] = buyerRows
  addOrder(ananya, farmers[0], 9.2, 'Delivered', [P('p1'), P('p4')])
  addOrder(ananya, farmers[3], 6.1, 'Delivered', [P('p13'), P('p14')])
  addOrder(marudham, farmers[1], 5.3, 'Delivered', [P('p6'), P('p7')])
  addOrder(marudham, farmers[0], 2.1, 'Out for delivery', [P('p1'), P('p2')])
  addOrder(ananya, farmers[1], 1.3, 'Out for delivery', [P('p6'), P('p8')])
  addOrder(karthik, farmers[0], 1.1, 'Packed', [P('p2')])
  addOrder(banyan, farmers[2], 0.9, 'Confirmed', [P('p10')])
  addOrder(fathima, farmers[0], 0.5, 'Confirmed', [P('p1'), P('p3')])
  addOrder(divya, farmers[0], 0.2, 'Placed', [P('p4'), P('p2')])
  addOrder(marudham, farmers[0], 0.1, 'Placed', [P('p1')])
  addOrder(ananya, farmers[4], 0.05, 'Placed', [P('p16'), P('p17')])

  const feedback: Feedback[] = []
  const addFeedback = (f: Partial<Feedback> & Pick<Feedback, 'kind' | 'userId' | 'category' | 'rating' | 'comment'>, age: number, status: FeedbackStatus = 'New') => {
    const user = users.find((u) => u.id === f.userId)!
    const history: Feedback['history'] = [{ status: 'New', at: at(age) }]
    if (status !== 'New') history.push({ status: 'Under review', at: at(age * 0.8) })
    if (status === 'Resolved' || status === 'Rejected') history.push({ status, at: at(age * 0.5) })
    feedback.push({ id: `FB-${201 + feedback.length}`, userName: user.name, aspects: {}, responses: [], notes: [], createdAt: at(age), history, status, ...f })
  }
  const about = (o: Order, productId?: string) => ({
    orderId: o.id, farmerId: o.farmerId, farmName: o.farmName, productId, productName: productId && o.items.find((i) => i.productId === productId)?.name,
  })
  for (const o of orders) {
    const age = (now - +new Date(o.createdAt)) / DAY - 1.7
    // Ananya's two newest delivered orders stay unreviewed so the demo has something to review.
    if (o.status !== 'Delivered' || age < 3 || rand() > 0.62) continue
    const item = pick(o.items)
    const rating = pick([5, 5, 5, 4, 4, 4, 5, 3, 4, 2])
    const near = () => Math.max(1, Math.min(5, rating + pick([0, 0, 1, -1])))
    const aspects: Partial<Record<Aspect, number>> = { Quality: rating, Freshness: near(), Packaging: near(), Delivery: near(), 'Farmer service': near() }
    addFeedback({ kind: 'review', userId: o.buyerId, category: 'Product', rating, aspects, comment: rating >= 4 ? pick(goodComments) : pick(midComments), ...about(o, item.productId) }, age, rating < 3 ? 'Under review' : 'Resolved')
    if (rand() < 0.25) {
      const farmer = farmers.find((f) => f.id === o.farmerId)!
      feedback[feedback.length - 1].responses.push({ by: farmer.farm, role: 'farmer', text: 'Thank you for telling us. We are glad it reached you in good shape.', at: at(age * 0.7) })
    }
  }
  const delivered = (buyer: string, farmer: string) => orders.filter((o) => o.buyerId === buyer && o.farmerId === farmer && o.status === 'Delivered').at(-1)!
  const complaint = (o: Order, category: FeedbackCategory, comment: string, age: number, status: FeedbackStatus, extra: Partial<Feedback> = {}) =>
    addFeedback({ kind: 'complaint', userId: o.buyerId, category, rating: 2, comment, ...about(o, o.items[0].productId), ...extra }, age, status)
  complaint(delivered('u-customer', 'f1'), 'Product', 'About half a kilo of the tomatoes were split when the box arrived. I have kept them aside in case you need to see them.', 4, 'Under review', {
    assignee: 'Meena Krishnan', notes: [{ by: 'Meena Krishnan', text: 'Asked the courier for the loading photo.', at: at(3) }],
    responses: [{ by: 'FarmDirect support', role: 'admin', text: 'We are checking with the farm and the courier, and will reply by tomorrow evening.', at: at(3) }],
  })
  complaint(delivered('u-business', 'f2'), 'Delivery', 'The potatoes came at 11:30 instead of before 7:00, after our lunch prep had started.', 3, 'New')
  const others = orders.filter((o) => o.status === 'Delivered' && !['u-customer', 'u-business'].includes(o.buyerId)).slice(-9)
  complaint(others[0], 'Delivery', 'Marked as delivered, but the parcel was left with a neighbour and nobody called me.', 6, 'Resolved', { assignee: 'Vignesh Babu' })
  complaint(others[3], 'Payment', 'I paid by UPI and the order still showed payment due.', 5, 'Resolved', { assignee: 'Meena Krishnan' })
  complaint(others[5], 'Delivery', 'The delivery partner could not find the street and asked me to come out to the main road.', 2, 'New')
  complaint(others[7], 'Product', 'The bag weighed less than what I ordered.', 1.5, 'New')
  addFeedback({ kind: 'platform', userId: 'u-customer', category: 'Website/App', rating: 4, comment: 'Easy to find things. I would like to reorder last week’s basket in one tap.' }, 12, 'Resolved')
  addFeedback({ kind: 'platform', userId: 'u6', category: 'Customer support', rating: 5, comment: 'Support called back within the hour and fixed my address.' }, 8, 'Resolved')
  addFeedback({ kind: 'platform', userId: 'u4', category: 'Website/App', rating: 3, comment: 'Please add Tamil. My father would use it himself then.' }, 2, 'New')

  const agree = (id: string, buyer: (typeof buyerRows)[number], pid: string, weeklyQty: number, offer: number, status: Agreement['status'], note: string, age: number): Agreement => {
    const p = P(pid)
    return { id, buyerId: buyer[0], businessName: buyer[1], farmerId: p.farmerId, farmName: farmers.find((f) => f.id === p.farmerId)!.farm, productId: pid, productName: p.name, art: p.art, unit: p.unit, weeklyQty, listPaise: p.pricePaise, offerPaise: offer * 100, status, note, createdAt: at(age) }
  }
  const agreements = [
    agree('PA-31', marudham, 'p7', 100, 35, 'Accepted', 'Standing order for two kitchens.', 34),
    agree('PA-32', marudham, 'p10', 12, 480, 'Countered', 'We can commit to six months.', 5),
    agree('PA-33', marudham, 'p1', 60, 30, 'Requested', 'Medium size, slightly firm, delivered Monday and Thursday.', 1),
    agree('PA-34', banyan, 'p2', 45, 52, 'Requested', 'For our Chennai property. Weekly billing if possible.', 2),
    agree('PA-35', buyerRows[7], 'p4', 30, 30, 'Declined', 'Need it at this price through the season.', 16),
  ]
  const recur = (id: string, pid: string, qty: number, every: Recurring['every'], inDays: number, active: boolean): Recurring => {
    const p = P(pid)
    return { id, buyerId: 'u-business', productId: pid, productName: p.name, art: p.art, unit: p.unit, qty, every, next: at(-inDays), active }
  }
  const recurring = [recur('RO-11', 'p7', 100, 'Week', 3, true), recur('RO-12', 'p16', 30, 'Week', 1, true), recur('RO-13', 'p10', 10, 'Month', 17, false)]

  const harvest = (id: string, pid: string, inDays: number, qty: number): Harvest => {
    const p = P(pid)
    return { id, farmerId: p.farmerId, farmName: farmers.find((f) => f.id === p.farmerId)!.farm, productId: pid, productName: p.name, art: p.art, unit: p.unit, date: at(-inDays), qty }
  }
  const harvests = [harvest('HV-1', 'p5', 2, 60), harvest('HV-2', 'p8', 3, 80), harvest('HV-3', 'p15', 4, 70), harvest('HV-4', 'p3', 5, 90), harvest('HV-5', 'p13', 8, 140), harvest('HV-6', 'p2', 12, 200), harvest('HV-7', 'p10', 24, 120)]
  const wishlists = { 'u-customer': ['p13', 'p18', 'p5'], 'u-business': ['p6'] }

  return { harvests, wishlists, deliveryRates: structuredClone(DEFAULT_RATES), users, farmers, products, orders, agreements, recurring, feedback, seq: 2000 }
}
