export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type AppRole = 'student' | 'librarian'
export type CopyStatusDb =
  'available' | 'borrowed' | 'reserved' | 'maintenance' | 'lost' | 'missing'
export type CopyConditionDb = 'Excellent' | 'Good' | 'Fair' | 'Needs Repair'
export type BookDifficultyDb = 'Beginner' | 'Intermediate' | 'Advanced'
export type ReservationStatusDb =
  'pending' | 'approved' | 'ready' | 'collected' | 'cancelled' | 'expired'
export type LoanStatusDb = 'borrowed' | 'returned' | 'overdue'
export type QREntityTypeDb = 'book_copy' | 'rack' | 'checkpoint' | 'entrance' | 'desk'

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          email: string
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name: string
          email: string
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          full_name?: string
          email?: string
          avatar_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          user_id: string
          role: AppRole
          assigned_by: string | null
          created_at: string
        }
        Insert: {
          user_id: string
          role?: AppRole
          assigned_by?: string | null
          created_at?: string
        }
        Update: {
          role?: AppRole
          assigned_by?: string | null
        }
        Relationships: []
      }
      student_profiles: {
        Row: {
          user_id: string
          student_code: string
          department: string
          academic_year: string
          preferred_difficulty: BookDifficultyDb
          status: 'active' | 'suspended'
          onboarding_completed: boolean
          joined_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          student_code: string
          department?: string
          academic_year?: string
          preferred_difficulty?: BookDifficultyDb
          status?: 'active' | 'suspended'
          onboarding_completed?: boolean
          joined_at?: string
          updated_at?: string
        }
        Update: {
          student_code?: string
          department?: string
          academic_year?: string
          preferred_difficulty?: BookDifficultyDb
          status?: 'active' | 'suspended'
          onboarding_completed?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      librarian_profiles: {
        Row: {
          user_id: string
          staff_code: string
          title: string
          desk_location: string
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          staff_code: string
          title?: string
          desk_location?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          staff_code?: string
          title?: string
          desk_location?: string
          updated_at?: string
        }
        Relationships: []
      }
      authors: {
        Row: {
          id: string
          name: string
          slug: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          created_at?: string
        }
        Update: {
          name?: string
          slug?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          id: string
          name: string
          slug: string
          subject_tag: string
          color_hex: string
          parent_category_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          subject_tag: string
          color_hex?: string
          parent_category_id?: string | null
          created_at?: string
        }
        Update: {
          name?: string
          slug?: string
          subject_tag?: string
          color_hex?: string
          parent_category_id?: string | null
        }
        Relationships: []
      }
      books: {
        Row: {
          id: string
          legacy_code: string | null
          title: string
          slug: string
          author_display: string
          description: string
          subject: string
          category: string
          difficulty: BookDifficultyDb
          topics: string[]
          edition: string | null
          publisher: string | null
          publication_year: number | null
          isbn: string | null
          cover_url: string | null
          cover_storage_path: string | null
          cover_motif: string | null
          cover_accent: string
          cover_secondary: string
          call_number: string
          pages: number | null
          archived_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          legacy_code?: string | null
          title: string
          slug: string
          author_display: string
          description: string
          subject: string
          category: string
          difficulty?: BookDifficultyDb
          topics?: string[]
          edition?: string | null
          publisher?: string | null
          publication_year?: number | null
          isbn?: string | null
          cover_url?: string | null
          cover_storage_path?: string | null
          cover_motif?: string | null
          cover_accent?: string
          cover_secondary?: string
          call_number: string
          pages?: number | null
          archived_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          legacy_code?: string | null
          title?: string
          slug?: string
          author_display?: string
          description?: string
          subject?: string
          category?: string
          difficulty?: BookDifficultyDb
          topics?: string[]
          edition?: string | null
          publisher?: string | null
          publication_year?: number | null
          isbn?: string | null
          cover_url?: string | null
          cover_storage_path?: string | null
          cover_motif?: string | null
          cover_accent?: string
          cover_secondary?: string
          call_number?: string
          pages?: number | null
          archived_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      book_authors: {
        Row: {
          book_id: string
          author_id: string
          display_order: number
        }
        Insert: {
          book_id: string
          author_id: string
          display_order?: number
        }
        Update: {
          display_order?: number
        }
        Relationships: []
      }
      book_categories: {
        Row: {
          book_id: string
          category_id: string
          is_primary: boolean
        }
        Insert: {
          book_id: string
          category_id: string
          is_primary?: boolean
        }
        Update: {
          is_primary?: boolean
        }
        Relationships: []
      }
      library_layouts: {
        Row: {
          id: string
          name: string
          version: number
          is_active: boolean
          width_m: number
          depth_m: number
          published_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          version?: number
          is_active?: boolean
          width_m?: number
          depth_m?: number
          published_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          version?: number
          is_active?: boolean
          width_m?: number
          depth_m?: number
          published_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      library_floors: {
        Row: {
          id: string
          layout_id: string
          floor_code: string
          level: number
          name: string
          short_name: string
          width: number
          depth: number
          elevation_y: number
        }
        Insert: {
          id?: string
          layout_id: string
          floor_code: string
          level?: number
          name: string
          short_name: string
          width: number
          depth: number
          elevation_y?: number
        }
        Update: {
          floor_code?: string
          level?: number
          name?: string
          short_name?: string
          width?: number
          depth?: number
          elevation_y?: number
        }
        Relationships: []
      }
      library_sections: {
        Row: {
          id: string
          layout_id: string
          floor_code: string
          section_code: string
          name: string
          subject_area: string
          color: string
          x: number
          z: number
          width: number
          depth: number
        }
        Insert: {
          id?: string
          layout_id: string
          floor_code: string
          section_code: string
          name: string
          subject_area: string
          color: string
          x: number
          z: number
          width: number
          depth: number
        }
        Update: {
          name?: string
          subject_area?: string
          color?: string
          x?: number
          z?: number
          width?: number
          depth?: number
        }
        Relationships: []
      }
      racks: {
        Row: {
          id: string
          layout_id: string
          floor_code: string
          section_code: string
          rack_code: string
          legacy_rack_id: string | null
          label: string
          subject: string
          x: number
          z: number
          width: number
          depth: number
          rotation_y: number
          shelf_count: number
          access_node_key: string
        }
        Insert: {
          id?: string
          layout_id: string
          floor_code: string
          section_code: string
          rack_code: string
          legacy_rack_id?: string | null
          label: string
          subject: string
          x: number
          z: number
          width: number
          depth: number
          rotation_y?: number
          shelf_count?: number
          access_node_key: string
        }
        Update: {
          rack_code?: string
          label?: string
          subject?: string
          x?: number
          z?: number
          width?: number
          depth?: number
          rotation_y?: number
          shelf_count?: number
          access_node_key?: string
        }
        Relationships: []
      }
      shelves: {
        Row: {
          id: string
          rack_id: string
          shelf_number: number
          label: string
          capacity: number
          subject_tag: string
        }
        Insert: {
          id?: string
          rack_id: string
          shelf_number: number
          label: string
          capacity?: number
          subject_tag: string
        }
        Update: {
          label?: string
          capacity?: number
          subject_tag?: string
        }
        Relationships: []
      }
      library_obstacles: {
        Row: {
          id: string
          layout_id: string
          floor_code: string
          obstacle_code: string
          kind: string
          label: string
          x: number
          z: number
          width: number
          depth: number
          height: number
          rotation_y: number
        }
        Insert: {
          id?: string
          layout_id: string
          floor_code: string
          obstacle_code: string
          kind: string
          label: string
          x: number
          z: number
          width: number
          depth: number
          height?: number
          rotation_y?: number
        }
        Update: {
          kind?: string
          label?: string
          x?: number
          z?: number
          width?: number
          depth?: number
          height?: number
          rotation_y?: number
        }
        Relationships: []
      }
      navigation_nodes: {
        Row: {
          id: string
          layout_id: string
          floor_code: string
          node_key: string
          label: string
          kind: string
          x: number
          z: number
          is_checkpoint: boolean
          accessible: boolean
        }
        Insert: {
          id?: string
          layout_id: string
          floor_code: string
          node_key: string
          label: string
          kind: string
          x: number
          z: number
          is_checkpoint?: boolean
          accessible?: boolean
        }
        Update: {
          label?: string
          kind?: string
          x?: number
          z?: number
          is_checkpoint?: boolean
          accessible?: boolean
        }
        Relationships: []
      }
      navigation_edges: {
        Row: {
          id: string
          layout_id: string
          from_node_key: string
          to_node_key: string
          weight: number
          is_vertical: boolean
          vertical_kind: string | null
          accessible: boolean
        }
        Insert: {
          id?: string
          layout_id: string
          from_node_key: string
          to_node_key: string
          weight: number
          is_vertical?: boolean
          vertical_kind?: string | null
          accessible?: boolean
        }
        Update: {
          weight?: number
          is_vertical?: boolean
          vertical_kind?: string | null
          accessible?: boolean
        }
        Relationships: []
      }
      book_copies: {
        Row: {
          id: string
          legacy_code: string | null
          book_id: string
          accession_number: string
          floor_code: string
          section_code: string
          rack_id: string | null
          shelf_id: string | null
          shelf_number: number | null
          status: CopyStatusDb
          condition: CopyConditionDb
          qr_identifier: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          legacy_code?: string | null
          book_id: string
          accession_number: string
          floor_code?: string
          section_code?: string
          rack_id?: string | null
          shelf_id?: string | null
          shelf_number?: number | null
          status?: CopyStatusDb
          condition?: CopyConditionDb
          qr_identifier: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          floor_code?: string
          section_code?: string
          rack_id?: string | null
          shelf_id?: string | null
          shelf_number?: number | null
          status?: CopyStatusDb
          condition?: CopyConditionDb
          qr_identifier?: string
          updated_at?: string
        }
        Relationships: []
      }
      qr_identifiers: {
        Row: {
          id: string
          payload: string
          payload_version: number
          entity_type: QREntityTypeDb
          book_copy_id: string | null
          rack_id: string | null
          navigation_node_id: string | null
          floor_code: string
          label: string
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          payload: string
          payload_version?: number
          entity_type: QREntityTypeDb
          book_copy_id?: string | null
          rack_id?: string | null
          navigation_node_id?: string | null
          floor_code?: string
          label: string
          created_by?: string | null
          created_at?: string
        }
        Update: {
          label?: string
        }
        Relationships: []
      }
      loans: {
        Row: {
          id: string
          student_id: string
          book_copy_id: string
          book_id: string
          issued_by: string | null
          borrowed_at: string
          due_at: string
          returned_at: string | null
          renewal_count: number
          status: LoanStatusDb
          reading_progress: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          student_id: string
          book_copy_id: string
          book_id: string
          issued_by?: string | null
          borrowed_at?: string
          due_at: string
          returned_at?: string | null
          renewal_count?: number
          status?: LoanStatusDb
          reading_progress?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          due_at?: string
          returned_at?: string | null
          renewal_count?: number
          status?: LoanStatusDb
          reading_progress?: number
          updated_at?: string
        }
        Relationships: []
      }
      reservations: {
        Row: {
          id: string
          student_id: string
          book_id: string
          book_copy_id: string | null
          floor_code: string
          rack_code: string | null
          shelf_number: number | null
          pickup_desk: string
          status: ReservationStatusDb
          created_at: string
          expires_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          student_id: string
          book_id: string
          book_copy_id?: string | null
          floor_code?: string
          rack_code?: string | null
          shelf_number?: number | null
          pickup_desk?: string
          status?: ReservationStatusDb
          created_at?: string
          expires_at: string
          updated_at?: string
        }
        Update: {
          book_copy_id?: string | null
          status?: ReservationStatusDb
          expires_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          student_id: string
          book_id: string
          created_at: string
        }
        Insert: {
          student_id: string
          book_id: string
          created_at?: string
        }
        Update: Record<string, never>
        Relationships: []
      }
      reading_lists: {
        Row: {
          id: string
          student_id: string
          name: string
          description: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          student_id: string
          name: string
          description?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          description?: string
          updated_at?: string
        }
        Relationships: []
      }
      reading_list_items: {
        Row: {
          reading_list_id: string
          book_id: string
          position: number
          added_at: string
        }
        Insert: {
          reading_list_id: string
          book_id: string
          position?: number
          added_at?: string
        }
        Update: {
          position?: number
        }
        Relationships: []
      }
      reading_progress: {
        Row: {
          student_id: string
          book_id: string
          progress_pct: number
          current_page: number | null
          updated_at: string
        }
        Insert: {
          student_id: string
          book_id: string
          progress_pct?: number
          current_page?: number | null
          updated_at?: string
        }
        Update: {
          progress_pct?: number
          current_page?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      user_interests: {
        Row: {
          student_id: string
          subject: string
          weight: number
          created_at: string
        }
        Insert: {
          student_id: string
          subject: string
          weight?: number
          created_at?: string
        }
        Update: {
          weight?: number
        }
        Relationships: []
      }
      book_interactions: {
        Row: {
          id: string
          student_id: string
          book_id: string
          interaction_type: string
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          student_id: string
          book_id: string
          interaction_type: string
          metadata?: Json
          created_at?: string
        }
        Update: Record<string, never>
        Relationships: []
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          category: string
          title: string
          message: string
          action_route: string | null
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          category: string
          title: string
          message: string
          action_route?: string | null
          is_read?: boolean
          created_at?: string
        }
        Update: {
          is_read?: boolean
        }
        Relationships: []
      }
      library_settings: {
        Row: {
          id: number
          library_name: string
          opening_hours: string
          default_loan_days: number
          max_borrow_limit: number
          max_reservations_limit: number
          daily_overdue_fine_inr: number
          default_start_node_key: string
          accessible_route_default: boolean
          qr_prefix: string
          updated_at: string
        }
        Insert: {
          id?: number
          library_name: string
          opening_hours: string
          default_loan_days?: number
          max_borrow_limit?: number
          max_reservations_limit?: number
          daily_overdue_fine_inr?: number
          default_start_node_key?: string
          accessible_route_default?: boolean
          qr_prefix?: string
          updated_at?: string
        }
        Update: {
          library_name?: string
          opening_hours?: string
          default_loan_days?: number
          max_borrow_limit?: number
          max_reservations_limit?: number
          daily_overdue_fine_inr?: number
          default_start_node_key?: string
          accessible_route_default?: boolean
          qr_prefix?: string
          updated_at?: string
        }
        Relationships: []
      }
      renewal_requests: {
        Row: {
          id: string
          loan_id: string
          student_id: string
          book_id: string
          requested_days: number
          reason: string
          status: 'pending' | 'approved' | 'rejected' | 'cancelled'
          reviewed_by: string | null
          reviewer_note: string | null
          reviewed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          loan_id: string
          student_id: string
          book_id: string
          requested_days?: number
          reason?: string
          status?: 'pending' | 'approved' | 'rejected' | 'cancelled'
          reviewed_by?: string | null
          reviewer_note?: string | null
          reviewed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          status?: 'pending' | 'approved' | 'rejected' | 'cancelled'
          reviewed_by?: string | null
          reviewer_note?: string | null
          reviewed_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      loan_reminders: {
        Row: {
          id: string
          loan_id: string
          student_id: string
          reminder_type: '5_day' | '1_day' | 'due_date' | 'overdue'
          scheduled_for: string
          notification_id: string | null
          email_status: 'sent' | 'pending' | 'skipped_no_provider' | 'failed'
          email_error: string | null
          sent_at: string
        }
        Insert: {
          id?: string
          loan_id: string
          student_id: string
          reminder_type: '5_day' | '1_day' | 'due_date' | 'overdue'
          scheduled_for: string
          notification_id?: string | null
          email_status?: 'sent' | 'pending' | 'skipped_no_provider' | 'failed'
          email_error?: string | null
          sent_at?: string
        }
        Update: {
          notification_id?: string | null
          email_status?: 'sent' | 'pending' | 'skipped_no_provider' | 'failed'
          email_error?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          id: string
          actor_id: string | null
          action: string
          entity_table: string
          entity_id: string | null
          details: Json
          created_at: string
        }
        Insert: {
          id?: string
          actor_id?: string | null
          action: string
          entity_table: string
          entity_id?: string | null
          details?: Json
          created_at?: string
        }
        Update: Record<string, never>
        Relationships: []
      }
      chat_sessions: {
        Row: {
          id: string
          user_id: string
          title: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          id: string
          session_id: string
          user_id: string
          role: 'user' | 'assistant'
          content: string
          referenced_book_ids: string[]
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          user_id: string
          role: 'user' | 'assistant'
          content: string
          referenced_book_ids?: string[]
          created_at?: string
        }
        Update: Record<string, never>
        Relationships: []
      }
    }
    Views: {
      book_availability_summary: {
        Row: {
          book_id: string
          total_copies: number
          available_copies: number
          borrowed_copies: number
          reserved_copies: number
          maintenance_copies: number
          lost_copies: number
          primary_copy_id: string | null
          primary_rack_id: string | null
          primary_rack_code: string | null
          primary_shelf_number: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      is_librarian: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      borrow_physical_copy: {
        Args: { p_student_id: string; p_copy_id: string }
        Returns: Json
      }
      return_physical_copy: {
        Args: { p_loan_id: string }
        Returns: Json
      }
      reserve_book: {
        Args: { p_book_id: string; p_copy_id?: string | null }
        Returns: Json
      }
      cancel_reservation: {
        Args: { p_reservation_id: string }
        Returns: Json
      }
      update_reservation_status_admin: {
        Args: { p_reservation_id: string; p_status: ReservationStatusDb }
        Returns: Json
      }
      renew_loan: {
        Args: { p_loan_id: string }
        Returns: Json
      }
      expire_stale_reservations: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      save_active_library_layout: {
        Args: { p_payload: Json }
        Returns: Json
      }
      recommend_books_for_student: {
        Args: { p_limit?: number }
        Returns: {
          book_id: string
          score: number
          reason: string
        }[]
      }
      return_copy_by_qr: {
        Args: { p_qr_or_accession: string }
        Returns: Json
      }
      librarian_set_student_status: {
        Args: { p_student_id: string; p_status: string }
        Returns: Json
      }
      request_loan_renewal: {
        Args: { p_loan_id: string; p_reason?: string; p_requested_days?: number }
        Returns: Json
      }
      review_renewal_request: {
        Args: { p_request_id: string; p_decision: string; p_note?: string | null }
        Returns: Json
      }
      process_due_date_reminders_and_overdues: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      send_admin_announcement: {
        Args: { p_title: string; p_message: string; p_target_student_id?: string | null }
        Returns: number
      }
      get_librarian_analytics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
    }
    Enums: {
      app_role: AppRole
      book_difficulty: BookDifficultyDb
      copy_status: CopyStatusDb
      copy_condition: CopyConditionDb
      reservation_status: ReservationStatusDb
      loan_status: LoanStatusDb
      qr_entity_type: QREntityTypeDb
    }
    CompositeTypes: Record<string, never>
  }
}
