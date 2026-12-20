import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'blocked' | 'suspended';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  /** Google photo URL or a small JPEG data URI. */
  photoURL?: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Timestamp;
}

export interface Category {
  id: string;
  name: string;
  order: number;
}

export type BookCondition = 'new' | 'like_new' | 'good' | 'fair';
export type BookLevel = 'school' | 'plus2' | 'bachelor' | 'master' | 'phd' | 'none';
export type BookStatus = 'pending' | 'approved' | 'rejected' | 'sold';

export interface Book {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  author: string;
  titleLower: string;
  authorLower: string;
  keywords: string[];
  categoryId: string;
  categoryName: string;
  description: string;
  condition: BookCondition;
  /** Study level. Missing on listings made before levels existed. */
  level?: BookLevel;
  /** University id (see constants/levels); only for bachelor level and above. */
  university?: string | null;
  salePrice: number;
  isForSale: boolean;
  isForRent: boolean;
  rentFee?: number;
  rentPeriodDays?: number;
  deposit?: number;
  isRented: boolean;
  /** Set by admin while a confirmed order is waiting for handover. */
  isReserved?: boolean;
  /** Small JPEG data URI (~10KB) of the cover, shown on cards. */
  thumbnail: string;
  /** Number of full-size photos in `bookImages` (0–3). */
  imageCount: number;
  /** @deprecated Old listings only. Seller numbers now live in `bookContacts` (owner and admin only). */
  contactPhone?: string;
  /** District id (see constants/districts). Missing on listings made before locations existed. */
  district?: string;
  /** Optional neighbourhood or town, free text. */
  area?: string;
  status: BookStatus;
  isFeatured: boolean;
  views: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/**
 * Full-size photo, stored apart from the book so list queries stay small.
 * Doc id: `${bookId}_${index}`.
 */
export interface BookImage {
  bookId: string;
  ownerId: string;
  index: number;
  /** JPEG data URI, ~100KB, max 800px wide. */
  data: string;
  /** Same photo as a small thumbnail, so reordering never needs re-encoding. */
  thumb: string;
}

export type RentalStatus = 'requested' | 'active' | 'returned' | 'rejected';

export interface Rental extends RentalPayments {
  id: string;
  bookId: string;
  bookTitle: string;
  /** Cover thumbnail data URI, copied at request time. */
  bookImage: string;
  salePrice: number;
  renterId: string;
  renterName: string;
  ownerId: string;
  ownerName: string;
  rentFee: number;
  rentPeriodDays: number;
  depositAmount: number;
  status: RentalStatus;
  startDate?: Timestamp;
  dueDate?: Timestamp;
  returnedAt?: Timestamp;
  lateDays?: number;
  penaltyTotal?: number;
  deductedFromDeposit?: number;
  extraDue?: number;
  refundAmount?: number;
  appShare?: number;
  ownerShare?: number;
  createdAt: Timestamp;
}

export type OrderStatus = 'new' | 'confirmed' | 'completed' | 'cancelled';

/** A buy order. The buyer pays BookDaraz; admin arranges the handover and pays the seller. */
export interface Order {
  id: string;
  bookId: string;
  bookTitle: string;
  /** Cover thumbnail data URI, copied at order time. */
  bookImage: string;
  price: number;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  status: OrderStatus;
  /** Self-pickup area the buyer asked for. Missing until they choose one. */
  pickupDistrict?: string;
  pickupArea?: string;
  /** Final meeting details, set by admin when confirming. */
  meetingPlace?: string;
  meetingTime?: string;
  paymentReceived?: boolean;
  /** Only meaningful on a cancelled order that had been paid. */
  refunded?: boolean;
  confirmedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Banner {
  id: string;
  /** JPEG data URI, ~150KB. */
  image: string;
  link?: string;
  isActive: boolean;
  order: number;
}

/** Operator contact details, editable by admin (settings/app). */
export interface AppSettings {
  supportPhone?: string;
  supportWhatsapp?: string;
  supportEmail?: string;
}

/** Offline payment bookkeeping on a rental (admin-only writes). */
export interface RentalPayments {
  rentFeeReceived?: boolean;
  depositReceived?: boolean;
  depositRefundedAt?: import('firebase/firestore').Timestamp | null;
  extraDueCollected?: boolean;
}
