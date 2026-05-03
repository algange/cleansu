export interface ClothingBin {
  id: string | number;
  address: string;
  city: string;
  district: string;
  neighborhood: string | null;
  lat: number;
  lng: number;
  org: string;
  status: string;
  updated_at?: string;
}

export interface Profile {
  id: string;
  updated_at?: string;
  full_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  interested_region: string | null;
  default_address: string | null;
}
