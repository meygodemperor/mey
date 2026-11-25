/**
 * Generated Supabase types for the Mey monolith.
 *
 * Regenerate after schema changes:
 *   supabase gen types typescript --project-id foabpjdrkjuybprnrgzv > database.types.ts
 */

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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      components: {
        Row: {
          component_id: number
          created_at: string
          custom_default: string | null
          custom_option: boolean
          explain: Json
          fields: Json
          glyph_key: string
          key: string
          kind: string
          label: string
          masked: boolean
          options: Json
          position: number
          required: boolean
          spell_id: number
          user_id: string | null
          visible: Json | null
        }
        Insert: {
          component_id?: never
          created_at?: string
          custom_default?: string | null
          custom_option?: boolean
          explain?: Json
          fields?: Json
          glyph_key: string
          key: string
          kind: string
          label: string
          masked?: boolean
          options?: Json
          position?: number
          required?: boolean
          spell_id: number
          user_id?: string | null
          visible?: Json | null
        }
        Update: {
          component_id?: never
          created_at?: string
          custom_default?: string | null
          custom_option?: boolean
          explain?: Json
          fields?: Json
          glyph_key?: string
          key?: string
          kind?: string
          label?: string
          masked?: boolean
          options?: Json
          position?: number
          required?: boolean
          spell_id?: number
          user_id?: string | null
          visible?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "components_spell_id_fkey"
            columns: ["spell_id"]
            isOneToOne: false
            referencedRelation: "spells"
            referencedColumns: ["spell_id"]
          },
        ]
      }
      meygod_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      meygod_trial_entries: {
        Row: {
          abyss: string | null
          abyss_manual: boolean
          cast_abyss: boolean
          cast_air: boolean
          cast_earth: boolean
          cast_fire: boolean
          cast_sky: boolean
          cast_sun: boolean
          cast_water: boolean
          created_at: string
          date: string
          id: string
          marks_air: string | null
          marks_earth: string | null
          marks_fire: string | null
          marks_water: string | null
          note_abyss: string
          note_air: string
          note_earth: string
          note_fire: string
          note_sky: string
          note_sun: string
          note_water: string
          sealed: boolean
          sealed_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          abyss?: string | null
          abyss_manual?: boolean
          cast_abyss?: boolean
          cast_air?: boolean
          cast_earth?: boolean
          cast_fire?: boolean
          cast_sky?: boolean
          cast_sun?: boolean
          cast_water?: boolean
          created_at?: string
          date: string
          id?: string
          marks_air?: string | null
          marks_earth?: string | null
          marks_fire?: string | null
          marks_water?: string | null
          note_abyss?: string
          note_air?: string
          note_earth?: string
          note_fire?: string
          note_sky?: string
          note_sun?: string
          note_water?: string
          sealed?: boolean
          sealed_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          abyss?: string | null
          abyss_manual?: boolean
          cast_abyss?: boolean
          cast_air?: boolean
          cast_earth?: boolean
          cast_fire?: boolean
          cast_sky?: boolean
          cast_sun?: boolean
          cast_water?: boolean
          created_at?: string
          date?: string
          id?: string
          marks_air?: string | null
          marks_earth?: string | null
          marks_fire?: string | null
          marks_water?: string | null
          note_abyss?: string
          note_air?: string
          note_earth?: string
          note_fire?: string
          note_sky?: string
          note_sun?: string
          note_water?: string
          sealed?: boolean
          sealed_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      meygod_trial_seals: {
        Row: {
          abyss_multiplier: number
          date: string
          element_sum: number
          entry_id: string
          id: string
          power: number
          power_rank: string
          sealed_at: string
          sky_multiplier: number
          sky_rank: string
          user_id: string
        }
        Insert: {
          abyss_multiplier: number
          date: string
          element_sum: number
          entry_id: string
          id?: string
          power: number
          power_rank: string
          sealed_at?: string
          sky_multiplier: number
          sky_rank: string
          user_id: string
        }
        Update: {
          abyss_multiplier?: number
          date?: string
          element_sum?: number
          entry_id?: string
          id?: string
          power?: number
          power_rank?: string
          sealed_at?: string
          sky_multiplier?: number
          sky_rank?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meygod_trial_seals_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "meygod_trial_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      // Hand-added for MeyStream (migration 20261010000000_meystream_state).
      // Will be confirmed by the next `supabase gen types` run after apply.
      meystream_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      meystream_overrides: {
        Row: {
          category: string | null
          created_at: string
          project: string | null
          session: number | null
          stream_date: string
          topic: string | null
          updated_at: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          project?: string | null
          session?: number | null
          stream_date: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          project?: string | null
          session?: number | null
          stream_date?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      meystream_state: {
        Row: {
          category: string
          created_at: string
          day: number
          heartbeat_at: string | null
          id: number
          labor: number
          live: boolean
          project: string
          series: string
          session: number | null
          source: string
          topic: string
          twitch_channel: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          day?: number
          heartbeat_at?: string | null
          id: number
          labor?: number
          live?: boolean
          project?: string
          series?: string
          session?: number | null
          source?: string
          topic?: string
          twitch_channel?: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          day?: number
          heartbeat_at?: string | null
          id?: number
          labor?: number
          live?: boolean
          project?: string
          series?: string
          session?: number | null
          source?: string
          topic?: string
          twitch_channel?: string
          updated_at?: string
        }
        Relationships: []
      }
      spellcast_components: {
        Row: {
          glyph_key: string
          key: string
          kind: string
          label: string
          spellcast_component_id: number
          spellcast_id: number
          value: string | null
          value_label: string | null
        }
        Insert: {
          glyph_key: string
          key: string
          kind: string
          label: string
          spellcast_component_id?: never
          spellcast_id: number
          value?: string | null
          value_label?: string | null
        }
        Update: {
          glyph_key?: string
          key?: string
          kind?: string
          label?: string
          spellcast_component_id?: never
          spellcast_id?: number
          value?: string | null
          value_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "spellcast_components_spellcast_id_fkey"
            columns: ["spellcast_id"]
            isOneToOne: false
            referencedRelation: "spellcasts"
            referencedColumns: ["spellcast_id"]
          },
        ]
      }
      spellcasts: {
        Row: {
          cast_at: string
          data: Json
          duration_seconds: number | null
          ended_at: string | null
          spell_id: number
          spellcast_id: number
          status: Database["public"]["Enums"]["cast_status"]
          user_id: string
        }
        Insert: {
          cast_at?: string
          data?: Json
          duration_seconds?: number | null
          ended_at?: string | null
          spell_id: number
          spellcast_id?: never
          status?: Database["public"]["Enums"]["cast_status"]
          user_id: string
        }
        Update: {
          cast_at?: string
          data?: Json
          duration_seconds?: number | null
          ended_at?: string | null
          spell_id?: number
          spellcast_id?: never
          status?: Database["public"]["Enums"]["cast_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spellcasts_spell_id_fkey"
            columns: ["spell_id"]
            isOneToOne: false
            referencedRelation: "spells"
            referencedColumns: ["spell_id"]
          },
        ]
      }
      spells: {
        Row: {
          cast_hint: string | null
          created_at: string
          glyph_key: string
          key: string
          meaning: string
          name: string
          needs_prep: boolean
          sequence: string[]
          spell_id: number
          user_id: string | null
        }
        Insert: {
          cast_hint?: string | null
          created_at?: string
          glyph_key: string
          key: string
          meaning: string
          name: string
          needs_prep?: boolean
          sequence: string[]
          spell_id?: never
          user_id?: string | null
        }
        Update: {
          cast_hint?: string | null
          created_at?: string
          glyph_key?: string
          key?: string
          meaning?: string
          name?: string
          needs_prep?: boolean
          sequence?: string[]
          spell_id?: never
          user_id?: string | null
        }
        Relationships: []
      }
      survey_answers: {
        Row: {
          field_key: string
          response_id: string
          updated_at: string
          value: Json | null
        }
        Insert: {
          field_key: string
          response_id: string
          updated_at?: string
          value?: Json | null
        }
        Update: {
          field_key?: string
          response_id?: string
          updated_at?: string
          value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "survey_answers_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "survey_responses"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_donations: {
        Row: {
          amount: number
          created_at: string
          currency: string
          donor_name: string | null
          id: string
          message: string | null
          paypal_capture_id: string | null
          paypal_order_id: string | null
          response_id: string | null
          status: string
          survey_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          donor_name?: string | null
          id?: string
          message?: string | null
          paypal_capture_id?: string | null
          paypal_order_id?: string | null
          response_id?: string | null
          status?: string
          survey_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          donor_name?: string | null
          id?: string
          message?: string | null
          paypal_capture_id?: string | null
          paypal_order_id?: string | null
          response_id?: string | null
          status?: string
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_donations_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "survey_responses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_donations_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_fields: {
        Row: {
          created_at: string
          id: string
          key: string
          label: string
          options: Json
          ord: number
          required: boolean
          survey_id: string
          type: string
          visibility: string
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          label: string
          options?: Json
          ord?: number
          required?: boolean
          survey_id: string
          type: string
          visibility?: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          label?: string
          options?: Json
          ord?: number
          required?: boolean
          survey_id?: string
          type?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_fields_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_responses: {
        Row: {
          attending: boolean | null
          created_at: string
          guest_key: string
          id: string
          status: string
          survey_id: string
          updated_at: string
        }
        Insert: {
          attending?: boolean | null
          created_at?: string
          guest_key: string
          id?: string
          status?: string
          survey_id: string
          updated_at?: string
        }
        Update: {
          attending?: boolean | null
          created_at?: string
          guest_key?: string
          id?: string
          status?: string
          survey_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      surveys: {
        Row: {
          created_at: string
          id: string
          slug: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      symbols: {
        Row: {
          created_at: string
          glyph_key: string
          key: string
          lore: Json
          meaning: string
          name: string
          parent_key: string | null
          slot: number | null
          symbol_id: number
          user_id: string | null
        }
        Insert: {
          created_at?: string
          glyph_key: string
          key: string
          lore?: Json
          meaning: string
          name: string
          parent_key?: string | null
          slot?: number | null
          symbol_id?: never
          user_id?: string | null
        }
        Update: {
          created_at?: string
          glyph_key?: string
          key?: string
          lore?: Json
          meaning?: string
          name?: string
          parent_key?: string | null
          slot?: number | null
          symbol_id?: never
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      survey_feed_public: {
        Row: {
          attending: boolean | null
          donated: number | null
          guest_key: string | null
          status: string | null
          survey_slug: string | null
          updated_at: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      meygod_seal_day: {
        Args: {
          p_abyss_multiplier: number
          p_date: string
          p_element_sum: number
          p_power: number
          p_power_rank: string
          p_sky_multiplier: number
          p_sky_rank: string
        }
        Returns: {
          abyss_multiplier: number
          date: string
          element_sum: number
          entry_id: string
          id: string
          power: number
          power_rank: string
          sealed_at: string
          sky_multiplier: number
          sky_rank: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "meygod_trial_seals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      cast_status: "started" | "completed" | "abandoned"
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
      cast_status: ["started", "completed", "abandoned"],
    },
  },
} as const
