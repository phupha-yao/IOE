export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      deletion_log: {
        Row: {
          id: string
          job_name: string
          notes: string | null
          period_end: string
          period_start: string
          ran_at: string
          rows_deleted: number
        }
        Insert: {
          id?: string
          job_name: string
          notes?: string | null
          period_end: string
          period_start: string
          ran_at?: string
          rows_deleted?: number
        }
        Update: {
          id?: string
          job_name?: string
          notes?: string | null
          period_end?: string
          period_start?: string
          ran_at?: string
          rows_deleted?: number
        }
        Relationships: []
      }
      devices: {
        Row: {
          device_id: string
          first_seen_at: string
          has_seen_passport: boolean
          last_seen_at: string
          rating_count: number
        }
        Insert: {
          device_id: string
          first_seen_at?: string
          has_seen_passport?: boolean
          last_seen_at?: string
          rating_count?: number
        }
        Update: {
          device_id?: string
          first_seen_at?: string
          has_seen_passport?: boolean
          last_seen_at?: string
          rating_count?: number
        }
        Relationships: []
      }
      feedback: {
        Row: {
          contact: string | null
          created_at: string
          device_id: string | null
          id: string
          kind: string
          message: string
          path: string | null
          status: string
          user_agent: string | null
        }
        Insert: {
          contact?: string | null
          created_at?: string
          device_id?: string | null
          id?: string
          kind: string
          message: string
          path?: string | null
          status?: string
          user_agent?: string | null
        }
        Update: {
          contact?: string | null
          created_at?: string
          device_id?: string | null
          id?: string
          kind?: string
          message?: string
          path?: string | null
          status?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      rating_moderation_log: {
        Row: {
          actor_id: string
          created_at: string
          id: string
          included_in_public: boolean
          note_visible: boolean
          rating_id: string
          reason: string
        }
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          included_in_public: boolean
          note_visible: boolean
          rating_id: string
          reason: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          included_in_public?: boolean
          note_visible?: boolean
          rating_id?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "rating_moderation_log_rating_id_fkey"
            columns: ["rating_id"]
            isOneToOne: false
            referencedRelation: "ratings"
            referencedColumns: ["id"]
          },
        ]
      }
      ratings: {
        Row: {
          created_at: string
          crowd: number | null
          device_id: string
          elapsed_ms: number | null
          flags: string[]
          id: string
          included_in_public: boolean
          layout: string
          light: number | null
          moderated_at: string | null
          moderated_by: string | null
          noise: number | null
          note: string | null
          note_visible: boolean
          partial: boolean
          review_reason: string | null
          space_id: string
          temp: number | null
        }
        Insert: {
          created_at?: string
          crowd?: number | null
          device_id: string
          elapsed_ms?: number | null
          flags?: string[]
          id?: string
          included_in_public?: boolean
          layout?: string
          light?: number | null
          moderated_at?: string | null
          moderated_by?: string | null
          noise?: number | null
          note?: string | null
          note_visible?: boolean
          partial?: boolean
          review_reason?: string | null
          space_id: string
          temp?: number | null
        }
        Update: {
          created_at?: string
          crowd?: number | null
          device_id?: string
          elapsed_ms?: number | null
          flags?: string[]
          id?: string
          included_in_public?: boolean
          layout?: string
          light?: number | null
          moderated_at?: string | null
          moderated_by?: string | null
          noise?: number | null
          note?: string | null
          note_visible?: boolean
          partial?: boolean
          review_reason?: string | null
          space_id?: string
          temp?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ratings_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_aggregates_daily: {
        Row: {
          created_at: string
          crowd_n: number
          crowd_sum: number
          day: string
          flag_counts: Json
          id: string
          light_n: number
          light_sum: number
          noise_n: number
          noise_sum: number
          partial_count: number
          ratings_count: number
          space_id: string
          temp_n: number
          temp_sum: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          crowd_n?: number
          crowd_sum?: number
          day: string
          flag_counts?: Json
          id?: string
          light_n?: number
          light_sum?: number
          noise_n?: number
          noise_sum?: number
          partial_count?: number
          ratings_count?: number
          space_id: string
          temp_n?: number
          temp_sum?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          crowd_n?: number
          crowd_sum?: number
          day?: string
          flag_counts?: Json
          id?: string
          light_n?: number
          light_sum?: number
          noise_n?: number
          noise_sum?: number
          partial_count?: number
          ratings_count?: number
          space_id?: string
          temp_n?: number
          temp_sum?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_aggregates_daily_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_facts: {
        Row: {
          created_at: string
          display_order: number
          icon: string | null
          id: string
          key: string
          label: string
          space_id: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          icon?: string | null
          id?: string
          key: string
          label: string
          space_id: string
        }
        Update: {
          created_at?: string
          display_order?: number
          icon?: string | null
          id?: string
          key?: string
          label?: string
          space_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_facts_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces: {
        Row: {
          accent_hue: number
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          name: string
          slug: string
          zone: string
        }
        Insert: {
          accent_hue: number
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          name: string
          slug: string
          zone: string
        }
        Update: {
          accent_hue?: number
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          name?: string
          slug?: string
          zone?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      aggregate_and_purge_ratings: { Args: { cutoff: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
