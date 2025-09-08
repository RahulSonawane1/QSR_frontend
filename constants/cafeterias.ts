export interface Cafeteria {
  id: number;
  name: string;
  branchId: number;
  description?: string;
  image?: string;
  rating?: number;
  deliveryTime?: string;
  priceRange?: string;
  cuisine?: string;
  specialOffer?: string;
}
