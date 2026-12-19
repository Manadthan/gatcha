export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  gatcha: {
    Tables: {
      cartes: {
        Row: {
          collection: string;
          id: string;
          numero: number;
        };
        ComputedFields: never;
        Insert: {
          collection: string;
          id: string;
          numero: number;
        };
        Update: {
          collection?: string;
          id?: string;
          numero?: number;
        };
        Relationships: [
          {
            foreignKeyName: "cartes_collection_fkey";
            columns: ["collection"];
            isOneToOne: false;
            referencedRelation: "collections";
            referencedColumns: ["slug"];
          },
        ];
      };
      collections: {
        Row: {
          publiee_le: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          publiee_le?: string;
          slug: string;
        };
        Update: {
          publiee_le?: string;
          slug?: string;
        };
        Relationships: [];
      };
      membres: {
        Row: {
          cree_le: string;
          pseudo: string;
          role: Database["gatcha"]["Enums"]["role_membre"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cree_le?: string;
          pseudo: string;
          role?: Database["gatcha"]["Enums"]["role_membre"];
          user_id: string;
        };
        Update: {
          cree_le?: string;
          pseudo?: string;
          role?: Database["gatcha"]["Enums"]["role_membre"];
          user_id?: string;
        };
        Relationships: [];
      };
      tirages: {
        Row: {
          carte_id: string;
          hors_quota: boolean;
          jour: string;
          tire_le: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          carte_id: string;
          hors_quota?: boolean;
          jour: string;
          tire_le?: string;
          user_id: string;
        };
        Update: {
          carte_id?: string;
          hors_quota?: boolean;
          jour?: string;
          tire_le?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tirages_carte_id_fkey";
            columns: ["carte_id"];
            isOneToOne: false;
            referencedRelation: "cartes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tirages_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "membres";
            referencedColumns: ["user_id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      a_acces: { Args: Record<PropertyKey, never>; Returns: boolean };
      est_proprietaire: { Args: Record<PropertyKey, never>; Returns: boolean };
      tirer: {
        Args: { collection: string };
        Returns: {
          carte: string;
          nouvelle: boolean;
        }[];
      };
    };
    Enums: {
      role_membre: "proprietaire" | "ami";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "gatcha"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  gatcha: {
    Enums: {
      role_membre: ["proprietaire", "ami"],
    },
  },
} as const;
