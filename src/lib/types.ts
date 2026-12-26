export type Gender = "men" | "women" | "unisex";
export type Department = "clothing" | "footwear" | "accessories";
export type SizeSystem = "apparel" | "waist" | "eu" | "one";
export type Status = "active" | "draft";

export interface Colour {
  id: string;
  name: string;
  hex: string;
  image: string;
  /** true when the image is a digital recolour of another photograph */
  preview?: boolean;
}
export interface GalleryImage { src: string; alt: string; kind: "cutout" | "worn" | "detail"; caption?: string }
export interface ProductVideo { src: string; title: string }

export interface Product {
  id: string;
  name: string;
  department: Department;
  category: string;
  gender: Gender[];
  /** minor units (pesewas) */
  price: number;
  description: string;
  details: string[];
  material: string;
  care: string[];
  sizeSystem: SizeSystem;
  sizes: string[];
  colours: Colour[];
  gallery: GalleryImage[];
  videos: ProductVideo[];
  pairsWith: string[];
  isNew: boolean;
  createdAt: string;
  status: Status;
}
/** stock keyed `${colourId}|${size}` */
export interface InventoryRow { id: string; stock: Record<string, number> }
export type StorefrontProduct = Product & { stock: Record<string, number> };

export interface Hotspot { id: string; productId: string; x: number; y: number; match: "exact" | "closest" }
export interface FashionModel {
  id: string;
  name: string;
  gender: Gender;
  image: string;
  near: string;
  far: string;
  alt: string;
  /** false when the photograph still has its studio background */
  cutout: boolean;
}
export interface Look {
  id: string;
  name: string;
  modelId: string;
  order: number;
  status: Status;
  hotspots: Hotspot[];
}
export type StorefrontLook = Look & { model: FashionModel };

export interface Collection { id: string; name: string; description: string; lookIds: string[]; productIds: string[]; status: Status }
export interface Category { id: string; name: string; department: Department }

export interface Discount { id: string; kind: "percent" | "fixed"; value: number; minSubtotal: number; expires: string; maxUses?: number | null; status: Status }
export interface ShippingZone { id: string; name: string; description: string; fee: number; freeOver: number | null; eta: string; international: boolean; regions?: string[]; status: Status }
export interface PaymentMethod { id: string; name: string; description: string; provider: string; status: Status }
export interface Banner { id: string; text: string; href: string; status: Status }
export interface PageContent { id: string; title: string; body: string; draft?: boolean; hidden?: boolean; image?: string; productId?: string }
export interface MediaItem { id: string; src: string; kind: "image" | "video"; name: string; createdAt: string }

export interface BagLine { productId: string; colourId: string; size: string; qty: number }
export interface Totals { subtotal: number; discount: number; shipping: number; total: number }

export type OrderStatus = "placed" | "packed" | "dispatched" | "delivered" | "cancelled";
export interface Address { name: string; phone: string; line1: string; city: string; region: string; country: string; notes: string }
export interface OrderLine extends BagLine { name: string; colour: string; price: number; image: string }
export interface Order extends Totals {
  id: string;
  createdAt: string;
  userId: string | null;
  email: string;
  address: Address;
  lines: OrderLine[];
  currency: string;
  discountCode: string | null;
  zone: string;
  eta: string;
  paymentMethod: string;
  /** sandbox: simulated online payment. due and paid: collected in person. */
  paymentStatus: "sandbox" | "due" | "paid" | "refunded";
  tracking?: string;
  /** staff only; removed before an order is sent to a customer */
  notes?: string;
  returnStatus?: ReturnRequest["status"];
  status: OrderStatus;
  history: { status: OrderStatus; at: string }[];
}
export interface ReturnRequest { id: string; orderId: string; email: string; reason: string; status: "requested" | "approved" | "refunded" | "declined"; createdAt: string; restocked?: boolean }
export interface Message { id: string; name: string; email: string; topic: string; body: string; createdAt: string; handled?: boolean }
export interface Activity { id: string; at: string; section: string; action: string; item: string }
export interface User { id: string; email: string; name: string; phone: string; role: "customer" | "admin"; passwordHash: string; createdAt: string; disabled?: boolean }
export type PublicUser = Omit<User, "passwordHash">;

export interface Tables {
  products: Product; inventory: InventoryRow; categories: Category; collections: Collection; models: FashionModel; looks: Look;
  discounts: Discount; shipping: ShippingZone; payments: PaymentMethod; banners: Banner; content: PageContent; media: MediaItem;
  orders: Order; returns: ReturnRequest; messages: Message; users: User; activity: Activity;
}
export type TableName = keyof Tables;
