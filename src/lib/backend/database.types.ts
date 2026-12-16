export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      entitlements: {
        Row: {
          access_expires_at: string | null
          plan: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_expires_at?: string | null
          plan?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_expires_at?: string | null
          plan?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      focus_sessions: {
        Row: {
          actual_ms: number | null
          deadline: string | null
          ended_at: string | null
          equipped_keepsake: string | null
          id: string
          is_current: boolean
          kind: string
          mission_id: string | null
          outcome: string | null
          pause_mode: string | null
          planned_minutes: number
          receipt: Json | null
          remaining_ms: number | null
          revision: number
          running_since: string | null
          scene_id: string
          source: string
          started_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actual_ms?: number | null
          deadline?: string | null
          ended_at?: string | null
          equipped_keepsake?: string | null
          id: string
          is_current?: boolean
          kind: string
          mission_id?: string | null
          outcome?: string | null
          pause_mode?: string | null
          planned_minutes: number
          receipt?: Json | null
          remaining_ms?: number | null
          revision?: number
          running_since?: string | null
          scene_id: string
          source: string
          started_at?: string | null
          status: string
          user_id: string
        }
        Update: {
          actual_ms?: number | null
          deadline?: string | null
          ended_at?: string | null
          equipped_keepsake?: string | null
          id?: string
          is_current?: boolean
          kind?: string
          mission_id?: string | null
          outcome?: string | null
          pause_mode?: string | null
          planned_minutes?: number
          receipt?: Json | null
          remaining_ms?: number | null
          revision?: number
          running_since?: string | null
          scene_id?: string
          source?: string
          started_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      guest_imports: {
        Row: {
          baseline: NonNullable<Json>
          import_id: string
          imported_at: string
          status: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          baseline: NonNullable<Json>
          import_id: string
          imported_at?: string
          status?: string
          user_id: string
          version: number
        }
        Update: {
          baseline?: NonNullable<Json>
          import_id?: string
          imported_at?: string
          status?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          timezone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          timezone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          timezone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      progression: {
        Row: {
          completed_sessions: number
          equipped_keepsake: string | null
          focus_minutes: number
          rest_credits: number
          retreat_points: number
          retreat_tokens: number
          revision: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_sessions?: number
          equipped_keepsake?: string | null
          focus_minutes?: number
          rest_credits?: number
          retreat_points?: number
          retreat_tokens?: number
          revision?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_sessions?: number
          equipped_keepsake?: string | null
          focus_minutes?: number
          rest_credits?: number
          retreat_points?: number
          retreat_tokens?: number
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "progression_user_id_equipped_keepsake_fkey"
            columns: ["user_id", "equipped_keepsake"]
            isOneToOne: false
            referencedRelation: "user_keepsakes"
            referencedColumns: ["user_id", "keepsake_id"]
          },
        ]
      }
      reward_transactions: {
        Row: {
          amount: number
          id: number
          operation_id: string
          recorded_at: string
          reward_type: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          id?: never
          operation_id: string
          recorded_at?: string
          reward_type: string
          session_id: string
          user_id: string
        }
        Update: {
          amount?: number
          id?: never
          operation_id?: string
          recorded_at?: string
          reward_type?: string
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_transactions_user_id_session_id_fkey"
            columns: ["user_id", "session_id"]
            isOneToOne: false
            referencedRelation: "focus_sessions"
            referencedColumns: ["user_id", "id"]
          },
        ]
      }
      user_keepsakes: {
        Row: {
          keepsake_id: string
          unlocked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          keepsake_id: string
          unlocked_at?: string | null
          user_id: string
        }
        Update: {
          keepsake_id?: string
          unlocked_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          duration_max: number | null
          duration_min: number | null
          pause_mode: string
          preferred_environment: string | null
          revision: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          duration_max?: number | null
          duration_min?: number | null
          pause_mode?: string
          preferred_environment?: string | null
          revision?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          duration_max?: number | null
          duration_min?: number | null
          pause_mode?: string
          preferred_environment?: string | null
          revision?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_history: {
        Args: {
          p_after_id: string
          p_before: string
          p_size?: number
          p_user: string
        }
        Returns: Json
      }
      cloud_session: {
        Args: {
          p_action?: string
          p_known_revision?: number
          p_operation?: string
          p_payload?: Json
          p_revision?: number
          p_timezone?: string
          p_user: string
        }
        Returns: Json
      }
      delete_account: {
        Args: { p_confirmation: string; p_expected_user: string }
        Returns: string
      }
      export_account: { Args: { p_user: string }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
