export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      consignments: {
        Row: {
          closed_at: string | null;
          created_at: string;
          id: string;
          name: string;
          profit_percent: number;
          received_on: string;
          return_by: string;
          status: string;
          store_id: string;
          supplier_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          closed_at?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          profit_percent?: number;
          received_on?: string;
          return_by: string;
          status?: string;
          store_id: string;
          supplier_id?: string | null;
        };
        Update: {
          closed_at?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          profit_percent?: number;
          received_on?: string;
          return_by?: string;
          status?: string;
          store_id?: string;
          supplier_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "consignments_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "consignments_supplier_id_fkey";
            columns: ["supplier_id"];
            isOneToOne: false;
            referencedRelation: "suppliers";
            referencedColumns: ["id"];
          },
        ];
      };
      installments: {
        Row: {
          amount: number;
          created_at: string;
          due_on: string;
          id: string;
          last_reminder_on: string | null;
          number: number;
          overdue_reminders_sent: number;
          paid_at: string | null;
          reminders_sent: number;
          sale_id: string;
          store_id: string;
          total_installments: number;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          due_on: string;
          id?: string;
          last_reminder_on?: string | null;
          number: number;
          overdue_reminders_sent?: number;
          paid_at?: string | null;
          reminders_sent?: number;
          sale_id: string;
          store_id: string;
          total_installments: number;
        };
        Update: {
          amount?: number;
          created_at?: string;
          due_on?: string;
          id?: string;
          last_reminder_on?: string | null;
          number?: number;
          overdue_reminders_sent?: number;
          paid_at?: string | null;
          reminders_sent?: number;
          sale_id?: string;
          store_id?: string;
          total_installments?: number;
        };
        Relationships: [
          {
            foreignKeyName: "installments_sale_id_fkey";
            columns: ["sale_id"];
            isOneToOne: false;
            referencedRelation: "sales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "installments_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      product_variants: {
        Row: {
          barcode: string | null;
          id: string;
          product_id: string;
          size: string;
          sold: number;
          stock: number;
          store_id: string;
        };
        ComputedFields: never;
        Insert: {
          barcode?: string | null;
          id?: string;
          product_id: string;
          size: string;
          sold?: number;
          stock?: number;
          store_id: string;
        };
        Update: {
          barcode?: string | null;
          id?: string;
          product_id?: string;
          size?: string;
          sold?: number;
          stock?: number;
          store_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_variants_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          announced_at: string | null;
          category: string;
          color: string | null;
          consignment_id: string | null;
          created_at: string;
          description: string | null;
          id: string;
          name: string;
          photos: string[];
          price: number;
          store_id: string;
          visible: boolean;
        };
        ComputedFields: never;
        Insert: {
          announced_at?: string | null;
          category?: string;
          color?: string | null;
          consignment_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          name: string;
          photos?: string[];
          price: number;
          store_id: string;
          visible?: boolean;
        };
        Update: {
          announced_at?: string | null;
          category?: string;
          color?: string | null;
          consignment_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          name?: string;
          photos?: string[];
          price?: number;
          store_id?: string;
          visible?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "products_consignment_id_fkey";
            columns: ["consignment_id"];
            isOneToOne: false;
            referencedRelation: "consignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      sale_items: {
        Row: {
          consignment_id: string | null;
          id: string;
          price: number;
          product_name: string;
          profit: number;
          quantity: number;
          sale_id: string;
          size: string;
          variant_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          consignment_id?: string | null;
          id?: string;
          price: number;
          product_name: string;
          profit?: number;
          quantity?: number;
          sale_id: string;
          size: string;
          variant_id?: string | null;
        };
        Update: {
          consignment_id?: string | null;
          id?: string;
          price?: number;
          product_name?: string;
          profit?: number;
          quantity?: number;
          sale_id?: string;
          size?: string;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sale_items_consignment_id_fkey";
            columns: ["consignment_id"];
            isOneToOne: false;
            referencedRelation: "consignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_items_sale_id_fkey";
            columns: ["sale_id"];
            isOneToOne: false;
            referencedRelation: "sales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      sales: {
        Row: {
          auto_reminders: boolean;
          consignment_id: string | null;
          created_at: string;
          customer_name: string | null;
          customer_whatsapp: string | null;
          id: string;
          installments: number;
          paid: boolean;
          payment_method: string;
          profit: number;
          store_id: string;
          total: number;
        };
        ComputedFields: never;
        Insert: {
          auto_reminders?: boolean;
          consignment_id?: string | null;
          created_at?: string;
          customer_name?: string | null;
          customer_whatsapp?: string | null;
          id?: string;
          installments?: number;
          paid?: boolean;
          payment_method: string;
          profit: number;
          store_id: string;
          total: number;
        };
        Update: {
          auto_reminders?: boolean;
          consignment_id?: string | null;
          created_at?: string;
          customer_name?: string | null;
          customer_whatsapp?: string | null;
          id?: string;
          installments?: number;
          paid?: boolean;
          payment_method?: string;
          profit?: number;
          store_id?: string;
          total?: number;
        };
        Relationships: [
          {
            foreignKeyName: "sales_consignment_id_fkey";
            columns: ["consignment_id"];
            isOneToOne: false;
            referencedRelation: "consignments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sales_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      stores: {
        Row: {
          about_text: string | null;
          about_title: string | null;
          benefits: Json | null;
          city: string | null;
          contact_text: string | null;
          cover_url: string | null;
          created_at: string;
          custom_color: string | null;
          font: string;
          highlight_button: string | null;
          highlight_label: string | null;
          highlight_text: string | null;
          highlight_title: string | null;
          id: string;
          instagram: string | null;
          logo_url: string | null;
          name: string;
          new_arrivals_title: string | null;
          owner_id: string;
          photo_shape: string;
          pix_key: string | null;
          reminder_days_before: number;
          reminder_max_overdue: number;
          reminder_message: string | null;
          reminder_repeat_days: number;
          reminders_enabled: boolean;
          sections: NonNullable<Json>;
          slug: string;
          theme: string;
          tiktok: string | null;
          top_notice: string | null;
          wa_group_id: string | null;
          wa_group_name: string | null;
          wa_instance: string | null;
          whatsapp: string | null;
        };
        ComputedFields: never;
        Insert: {
          about_text?: string | null;
          about_title?: string | null;
          benefits?: Json | null;
          city?: string | null;
          contact_text?: string | null;
          cover_url?: string | null;
          created_at?: string;
          custom_color?: string | null;
          font?: string;
          highlight_button?: string | null;
          highlight_label?: string | null;
          highlight_text?: string | null;
          highlight_title?: string | null;
          id?: string;
          instagram?: string | null;
          logo_url?: string | null;
          name: string;
          new_arrivals_title?: string | null;
          owner_id: string;
          photo_shape?: string;
          pix_key?: string | null;
          reminder_days_before?: number;
          reminder_max_overdue?: number;
          reminder_message?: string | null;
          reminder_repeat_days?: number;
          reminders_enabled?: boolean;
          sections?: NonNullable<Json>;
          slug: string;
          theme?: string;
          tiktok?: string | null;
          top_notice?: string | null;
          wa_group_id?: string | null;
          wa_group_name?: string | null;
          wa_instance?: string | null;
          whatsapp?: string | null;
        };
        Update: {
          about_text?: string | null;
          about_title?: string | null;
          benefits?: Json | null;
          city?: string | null;
          contact_text?: string | null;
          cover_url?: string | null;
          created_at?: string;
          custom_color?: string | null;
          font?: string;
          highlight_button?: string | null;
          highlight_label?: string | null;
          highlight_text?: string | null;
          highlight_title?: string | null;
          id?: string;
          instagram?: string | null;
          logo_url?: string | null;
          name?: string;
          new_arrivals_title?: string | null;
          owner_id?: string;
          photo_shape?: string;
          pix_key?: string | null;
          reminder_days_before?: number;
          reminder_max_overdue?: number;
          reminder_message?: string | null;
          reminder_repeat_days?: number;
          reminders_enabled?: boolean;
          sections?: NonNullable<Json>;
          slug?: string;
          theme?: string;
          tiktok?: string | null;
          top_notice?: string | null;
          wa_group_id?: string | null;
          wa_group_name?: string | null;
          wa_instance?: string | null;
          whatsapp?: string | null;
        };
        Relationships: [];
      };
      suppliers: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          profit_percent: number;
          store_id: string;
          term_days: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          profit_percent?: number;
          store_id: string;
          term_days?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          profit_percent?: number;
          store_id?: string;
          term_days?: number;
        };
        Relationships: [
          {
            foreignKeyName: "suppliers_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      finalize_sale: {
        Args: {
          p_auto_reminders?: boolean;
          p_customer_name?: string;
          p_customer_whatsapp?: string;
          p_due_by_consignment?: boolean;
          p_first_due_on?: string;
          p_installments?: number;
          p_items: Json;
          p_method: string;
        };
        Returns: string;
      };
      is_slug_available: { Args: { p_slug: string }; Returns: boolean };
      my_store_id: { Args: Record<PropertyKey, never>; Returns: string };
      record_reminder: {
        Args: { p_installment: string; p_kind: string; p_secret: string };
        Returns: undefined;
      };
      reminders_due_today: {
        Args: { p_secret: string };
        Returns: {
          amount: number;
          customer_name: string;
          customer_whatsapp: string;
          due_on: string;
          installment_id: string;
          kind: string;
          message_template: string;
          number: number;
          pix_key: string;
          store_name: string;
          store_slug: string;
          total_installments: number;
          wa_instance: string;
        }[];
      };
      today_brazil: { Args: Record<PropertyKey, never>; Returns: string };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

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
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
