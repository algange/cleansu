export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      clothing_bin: {
        Row: {
          id: number
          address: string
          city: string
          district: string
          neighborhood: string | null
          lat: number
          lng: number
          org: string | null
          status: string
          updated_at: string
        }
        Insert: {
          id?: number
          address: string
          city: string
          district: string
          neighborhood?: string | null
          lat: number
          lng: number
          org?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          id?: number
          address?: string
          city?: string
          district?: string
          neighborhood?: string | null
          lat?: number
          lng?: number
          org?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      advertiser: {
        Row: {
          id: string
          business_name: string
          owner_name: string | null
          business_number: string | null
          business_address: string | null
          owner_phone: string
          contact_phone: string | null
          owner_email: string | null
          description: string | null
          profile_image_url: string | null
          tier: string | null
          service_areas: string[]
          is_approved: boolean
          created_at: string
        }
        Insert: {
          id?: string
          business_name: string
          owner_name?: string | null
          business_number?: string | null
          business_address?: string | null
          owner_phone: string
          contact_phone?: string | null
          owner_email?: string | null
          description?: string | null
          profile_image_url?: string | null
          tier?: string | null
          service_areas?: string[]
          is_approved?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          business_name?: string
          owner_name?: string | null
          business_number?: string | null
          business_address?: string | null
          owner_phone?: string
          contact_phone?: string | null
          owner_email?: string | null
          description?: string | null
          profile_image_url?: string | null
          tier?: string | null
          service_areas?: string[]
          is_approved?: boolean
          created_at?: string
        }
        Relationships: []
      }
      ad_campaign: {
        Row: {
          id: number
          advertiser_id: string
          title: string
          banner_url: string | null
          is_active: boolean
          start_date: string
          end_date: string
          created_at: string
        }
        Insert: {
          id?: number
          advertiser_id: string
          title: string
          banner_url?: string | null
          is_active?: boolean
          start_date: string
          end_date: string
          created_at?: string
        }
        Update: {
          id?: number
          advertiser_id?: string
          title?: string
          banner_url?: string | null
          is_active?: boolean
          start_date?: string
          end_date?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_campaign_advertiser_id_fkey"
            columns: ["advertiser_id"]
            isOneToOne: false
            referencedRelation: "advertiser"
            referencedColumns: ["id"]
          }
        ]
      }
      system_config: {
        Row: {
          id: number
          is_payment_active: boolean
          updated_at: string
        }
        Insert: {
          id?: number
          is_payment_active?: boolean
          updated_at?: string
        }
        Update: {
          id?: number
          is_payment_active?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      collection_requests: {
        Row: {
          id: string
          user_id: string | null
          advertiser_id: string | null
          customer_name: string | null
          customer_phone: string
          address: string | null
          details: string | null
          images: string[] | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          advertiser_id?: string | null
          customer_name?: string | null
          customer_phone: string
          address?: string | null
          details?: string | null
          images?: string[] | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          advertiser_id?: string | null
          customer_name?: string | null
          customer_phone?: string
          address?: string | null
          details?: string | null
          images?: string[] | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_requests_advertiser_id_fkey"
            columns: ["advertiser_id"]
            isOneToOne: false
            referencedRelation: "advertiser"
            referencedColumns: ["id"]
          }
        ]
      }
      phone_click_log: {
        Row: {
          id: string
          user_id: string
          advertiser_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          advertiser_id: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          advertiser_id?: string
          created_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          updated_at: string
          full_name: string | null
          avatar_url: string | null
          phone: string | null
          interested_region: string | null
          default_address: string | null
        }
        Insert: {
          id: string
          updated_at?: string
          full_name?: string | null
          avatar_url?: string | null
          phone?: string | null
          interested_region?: string | null
          default_address?: string | null
        }
        Update: {
          id?: string
          updated_at?: string
          full_name?: string | null
          avatar_url?: string | null
          phone?: string | null
          interested_region?: string | null
          default_address?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
