
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activities": {
                  Row: {
                    "body": NonNullable<Json>,"category": Database["public"]['Enums']["activity_category"],"cover_media_id": string | null,"created_at": string,"created_by": string | null,"id": string,"location_id": string | null,"name": string,"operating_status": Database["public"]['Enums']["operating_status"],"published_at": string | null,"seo_description": string | null,"seo_title": string | null,"slug": string,"sort_order": number,"status": Database["public"]['Enums']["content_status"],"summary": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: NonNullable<Json>,"category": Database["public"]['Enums']["activity_category"],"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"location_id"?: string | null,"name": string,"operating_status"?: Database["public"]['Enums']["operating_status"],"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug": string,"sort_order"?: number,"status"?: Database["public"]['Enums']["content_status"],"summary"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "body"?: NonNullable<Json>,"category"?: Database["public"]['Enums']["activity_category"],"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"location_id"?: string | null,"name"?: string,"operating_status"?: Database["public"]['Enums']["operating_status"],"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug"?: string,"sort_order"?: number,"status"?: Database["public"]['Enums']["content_status"],"summary"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "activities_cover_media_id_fkey"
      columns: ["cover_media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activities_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activities_location_id_fkey"
      columns: ["location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activities_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"activity_section_items": {
                  Row: {
                    "created_at": string,"created_by": string | null,"date_label": string | null,"detail": string | null,"id": string,"is_next": boolean,"is_public": boolean,"photo_media_id": string | null,"rating": number | null,"section_id": string,"sort_order": number,"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"date_label"?: string | null,"detail"?: string | null,"id"?: string,"is_next"?: boolean,"is_public"?: boolean,"photo_media_id"?: string | null,"rating"?: number | null,"section_id": string,"sort_order"?: number,"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"date_label"?: string | null,"detail"?: string | null,"id"?: string,"is_next"?: boolean,"is_public"?: boolean,"photo_media_id"?: string | null,"rating"?: number | null,"section_id"?: string,"sort_order"?: number,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_section_items_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_section_items_photo_media_id_fkey"
      columns: ["photo_media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_section_items_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "activity_sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_section_items_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"activity_sections": {
                  Row: {
                    "activity_id": string,"created_at": string,"created_by": string | null,"id": string,"is_visible": boolean,"kind": string,"league_name": string | null,"league_played": number | null,"league_points": number | null,"league_position": number | null,"league_updated_on": string | null,"league_url": string | null,"sort_order": number,"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_visible"?: boolean,"kind": string,"league_name"?: string | null,"league_played"?: number | null,"league_points"?: number | null,"league_position"?: number | null,"league_updated_on"?: string | null,"league_url"?: string | null,"sort_order"?: number,"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "activity_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_visible"?: boolean,"kind"?: string,"league_name"?: string | null,"league_played"?: number | null,"league_points"?: number | null,"league_position"?: number | null,"league_updated_on"?: string | null,"league_url"?: string | null,"sort_order"?: number,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_sections_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_sections_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_sections_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"activity_staff": {
                  Row: {
                    "activity_id": string,"created_at": string,"created_by": string | null,"id": string,"person_id": string,"role_label": string,"sort_order": number,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"person_id": string,"role_label": string,"sort_order"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "activity_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"person_id"?: string,"role_label"?: string,"sort_order"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_staff_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_staff_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_staff_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "people"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_staff_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": Database["public"]['Enums']["audit_action"],"actor_id": string | null,"actor_role": string | null,"changes": NonNullable<Json>,"created_at": string,"id": number,"record_id": string,"record_label": string | null,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": Database["public"]['Enums']["audit_action"],"actor_id"?: string | null,"actor_role"?: string | null,"changes"?: NonNullable<Json>,"created_at"?: string,"id"?: never,"record_id": string,"record_label"?: string | null,"table_name": string
                  }
                  Update: {
                    "action"?: Database["public"]['Enums']["audit_action"],"actor_id"?: string | null,"actor_role"?: string | null,"changes"?: NonNullable<Json>,"created_at"?: string,"id"?: never,"record_id"?: string,"record_label"?: string | null,"table_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_logs_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"board_members": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"person_id": string,"position": string,"sort_order": number,"term_label": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"person_id": string,"position": string,"sort_order"?: number,"term_label": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"person_id"?: string,"position"?: string,"sort_order"?: number,"term_label"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "board_members_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "board_members_person_id_fkey"
      columns: ["person_id"]
isOneToOne: false
      referencedRelation: "people"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "board_members_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_information": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": string,"is_public": boolean,"kind": Database["public"]['Enums']["contact_kind"],"label": string,"sort_order": number,"updated_at": string,"updated_by": string | null,"url": string | null,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"is_public"?: boolean,"kind": Database["public"]['Enums']["contact_kind"],"label": string,"sort_order"?: number,"updated_at"?: string,"updated_by"?: string | null,"url"?: string | null,"value": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: string,"is_public"?: boolean,"kind"?: Database["public"]['Enums']["contact_kind"],"label"?: string,"sort_order"?: number,"updated_at"?: string,"updated_by"?: string | null,"url"?: string | null,"value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contact_information_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contact_information_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_messages": {
                  Row: {
                    "consent_at": string,"created_at": string,"email": string,"handled_at": string | null,"handled_by": string | null,"id": string,"ip_hash": string | null,"message": string,"name": string,"phone": string | null,"status": Database["public"]['Enums']["message_status"],"subject": Database["public"]['Enums']["message_subject"],"updated_at": string,"user_agent": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_at": string,"created_at"?: string,"email": string,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"ip_hash"?: string | null,"message": string,"name": string,"phone"?: string | null,"status"?: Database["public"]['Enums']["message_status"],"subject"?: Database["public"]['Enums']["message_subject"],"updated_at"?: string,"user_agent"?: string | null
                  }
                  Update: {
                    "consent_at"?: string,"created_at"?: string,"email"?: string,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"ip_hash"?: string | null,"message"?: string,"name"?: string,"phone"?: string | null,"status"?: Database["public"]['Enums']["message_status"],"subject"?: Database["public"]['Enums']["message_subject"],"updated_at"?: string,"user_agent"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "contact_messages_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "activity_id": string | null,"all_day": boolean,"body": NonNullable<Json>,"cover_media_id": string | null,"created_at": string,"created_by": string | null,"ends_at": string | null,"excerpt": string | null,"id": string,"is_featured": boolean,"location_id": string | null,"location_note": string | null,"program_id": string | null,"published_at": string | null,"seo_description": string | null,"seo_title": string | null,"slug": string,"starts_at": string,"status": Database["public"]['Enums']["content_status"],"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id"?: string | null,"all_day"?: boolean,"body"?: NonNullable<Json>,"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string | null,"excerpt"?: string | null,"id"?: string,"is_featured"?: boolean,"location_id"?: string | null,"location_note"?: string | null,"program_id"?: string | null,"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug": string,"starts_at": string,"status"?: Database["public"]['Enums']["content_status"],"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "activity_id"?: string | null,"all_day"?: boolean,"body"?: NonNullable<Json>,"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"ends_at"?: string | null,"excerpt"?: string | null,"id"?: string,"is_featured"?: boolean,"location_id"?: string | null,"location_note"?: string | null,"program_id"?: string | null,"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug"?: string,"starts_at"?: string,"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_cover_media_id_fkey"
      columns: ["cover_media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_location_id_fkey"
      columns: ["location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"galleries": {
                  Row: {
                    "activity_id": string | null,"cover_media_id": string | null,"created_at": string,"created_by": string | null,"description": string | null,"event_id": string | null,"id": string,"program_id": string | null,"published_at": string | null,"seo_description": string | null,"seo_title": string | null,"slug": string,"status": Database["public"]['Enums']["content_status"],"taken_on": string | null,"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id"?: string | null,"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"event_id"?: string | null,"id"?: string,"program_id"?: string | null,"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["content_status"],"taken_on"?: string | null,"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "activity_id"?: string | null,"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"event_id"?: string | null,"id"?: string,"program_id"?: string | null,"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"taken_on"?: string | null,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "galleries_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "galleries_cover_media_id_fkey"
      columns: ["cover_media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "galleries_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "galleries_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "galleries_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "galleries_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"gallery_items": {
                  Row: {
                    "caption": string | null,"created_at": string,"created_by": string | null,"gallery_id": string,"media_id": string,"position": number,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "caption"?: string | null,"created_at"?: string,"created_by"?: string | null,"gallery_id": string,"media_id": string,"position"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "caption"?: string | null,"created_at"?: string,"created_by"?: string | null,"gallery_id"?: string,"media_id"?: string,"position"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "gallery_items_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gallery_items_gallery_id_fkey"
      columns: ["gallery_id"]
isOneToOne: false
      referencedRelation: "galleries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gallery_items_media_id_fkey"
      columns: ["media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gallery_items_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"locations": {
                  Row: {
                    "address": string | null,"created_at": string,"created_by": string | null,"id": string,"latitude": number | null,"longitude": number | null,"maps_url": string | null,"name": string,"notes": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"latitude"?: number | null,"longitude"?: number | null,"maps_url"?: string | null,"name": string,"notes"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"latitude"?: number | null,"longitude"?: number | null,"maps_url"?: string | null,"name"?: string,"notes"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "locations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "locations_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"media": {
                  Row: {
                    "alt_text": string,"bucket": string,"caption": string | null,"created_at": string,"created_by": string | null,"credit": string | null,"height": number | null,"id": string,"is_public": boolean,"mime_type": string,"size_bytes": number,"storage_path": string,"updated_at": string,"updated_by": string | null,"variants": NonNullable<Json>,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string,"bucket"?: string,"caption"?: string | null,"created_at"?: string,"created_by"?: string | null,"credit"?: string | null,"height"?: number | null,"id"?: string,"is_public"?: boolean,"mime_type": string,"size_bytes": number,"storage_path": string,"updated_at"?: string,"updated_by"?: string | null,"variants"?: NonNullable<Json>,"width"?: number | null
                  }
                  Update: {
                    "alt_text"?: string,"bucket"?: string,"caption"?: string | null,"created_at"?: string,"created_by"?: string | null,"credit"?: string | null,"height"?: number | null,"id"?: string,"is_public"?: boolean,"mime_type"?: string,"size_bytes"?: number,"storage_path"?: string,"updated_at"?: string,"updated_by"?: string | null,"variants"?: NonNullable<Json>,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "media_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "media_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"news": {
                  Row: {
                    "activity_id": string | null,"body": NonNullable<Json>,"cover_media_id": string | null,"created_at": string,"created_by": string | null,"excerpt": string | null,"id": string,"program_id": string | null,"published_at": string | null,"seo_description": string | null,"seo_title": string | null,"slug": string,"status": Database["public"]['Enums']["content_status"],"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id"?: string | null,"body"?: NonNullable<Json>,"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"excerpt"?: string | null,"id"?: string,"program_id"?: string | null,"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["content_status"],"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "activity_id"?: string | null,"body"?: NonNullable<Json>,"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"excerpt"?: string | null,"id"?: string,"program_id"?: string | null,"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "news_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "news_cover_media_id_fkey"
      columns: ["cover_media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "news_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "news_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "news_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pages": {
                  Row: {
                    "body": NonNullable<Json>,"cover_media_id": string | null,"created_at": string,"created_by": string | null,"id": string,"key": string,"published_at": string | null,"seo_description": string | null,"seo_title": string | null,"status": Database["public"]['Enums']["content_status"],"summary": string | null,"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: NonNullable<Json>,"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"key": string,"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"summary"?: string | null,"title": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "body"?: NonNullable<Json>,"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"key"?: string,"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"status"?: Database["public"]['Enums']["content_status"],"summary"?: string | null,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pages_cover_media_id_fkey"
      columns: ["cover_media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pages_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pages_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"people": {
                  Row: {
                    "bio": string | null,"created_at": string,"created_by": string | null,"id": string,"is_public": boolean,"name": string,"photo_media_id": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_public"?: boolean,"name": string,"photo_media_id"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "bio"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_public"?: boolean,"name"?: string,"photo_media_id"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "people_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "people_photo_media_id_fkey"
      columns: ["photo_media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "people_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string,"id": string,"is_active": boolean,"role": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string,"id": string,"is_active"?: boolean,"role"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string,"id"?: string,"is_active"?: boolean,"role"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_role_fkey"
      columns: ["role"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["key"]
    }
                  ]
                },"programs": {
                  Row: {
                    "body": NonNullable<Json>,"cover_media_id": string | null,"created_at": string,"created_by": string | null,"edition": string | null,"id": string,"info_for_guardians": NonNullable<Json>,"name": string,"published_at": string | null,"seo_description": string | null,"seo_title": string | null,"slug": string,"status": Database["public"]['Enums']["content_status"],"summary": string | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: NonNullable<Json>,"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"edition"?: string | null,"id"?: string,"info_for_guardians"?: NonNullable<Json>,"name": string,"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["content_status"],"summary"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "body"?: NonNullable<Json>,"cover_media_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"edition"?: string | null,"id"?: string,"info_for_guardians"?: NonNullable<Json>,"name"?: string,"published_at"?: string | null,"seo_description"?: string | null,"seo_title"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["content_status"],"summary"?: string | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "programs_cover_media_id_fkey"
      columns: ["cover_media_id"]
isOneToOne: false
      referencedRelation: "media"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "programs_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "programs_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"results": {
                  Row: {
                    "competition": string | null,"created_at": string,"created_by": string | null,"event_id": string | null,"id": string,"notes": string | null,"opponent": string | null,"played_on": string,"program_id": string | null,"published_at": string | null,"result_text": string | null,"score_against": number | null,"score_for": number | null,"status": Database["public"]['Enums']["content_status"],"team_id": string,"updated_at": string,"updated_by": string | null,"venue": Database["public"]['Enums']["match_venue"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "competition"?: string | null,"created_at"?: string,"created_by"?: string | null,"event_id"?: string | null,"id"?: string,"notes"?: string | null,"opponent"?: string | null,"played_on": string,"program_id"?: string | null,"published_at"?: string | null,"result_text"?: string | null,"score_against"?: number | null,"score_for"?: number | null,"status"?: Database["public"]['Enums']["content_status"],"team_id": string,"updated_at"?: string,"updated_by"?: string | null,"venue"?: Database["public"]['Enums']["match_venue"] | null
                  }
                  Update: {
                    "competition"?: string | null,"created_at"?: string,"created_by"?: string | null,"event_id"?: string | null,"id"?: string,"notes"?: string | null,"opponent"?: string | null,"played_on"?: string,"program_id"?: string | null,"published_at"?: string | null,"result_text"?: string | null,"score_against"?: number | null,"score_for"?: number | null,"status"?: Database["public"]['Enums']["content_status"],"team_id"?: string,"updated_at"?: string,"updated_by"?: string | null,"venue"?: Database["public"]['Enums']["match_venue"] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "results_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "results_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "results_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "results_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "results_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"roles": {
                  Row: {
                    "key": string,"label": string,"rank": number
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"label": string,"rank": number
                  }
                  Update: {
                    "key"?: string,"label"?: string,"rank"?: number
                  }
                  Relationships: [
                    
                  ]
                },"schedules": {
                  Row: {
                    "activity_id": string,"created_at": string,"created_by": string | null,"end_time": string,"id": string,"location_id": string | null,"notes": string | null,"published_at": string | null,"start_time": string,"status": Database["public"]['Enums']["content_status"],"team_id": string | null,"updated_at": string,"updated_by": string | null,"valid_from": string | null,"valid_until": string | null,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id": string,"created_at"?: string,"created_by"?: string | null,"end_time": string,"id"?: string,"location_id"?: string | null,"notes"?: string | null,"published_at"?: string | null,"start_time": string,"status"?: Database["public"]['Enums']["content_status"],"team_id"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"valid_from"?: string | null,"valid_until"?: string | null,"weekday": number
                  }
                  Update: {
                    "activity_id"?: string,"created_at"?: string,"created_by"?: string | null,"end_time"?: string,"id"?: string,"location_id"?: string | null,"notes"?: string | null,"published_at"?: string | null,"start_time"?: string,"status"?: Database["public"]['Enums']["content_status"],"team_id"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"valid_from"?: string | null,"valid_until"?: string | null,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "schedules_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_location_id_fkey"
      columns: ["location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_team_id_fkey"
      columns: ["team_id"]
isOneToOne: false
      referencedRelation: "teams"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "schedules_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"teams": {
                  Row: {
                    "activity_id": string,"age_group": string | null,"competition": string | null,"created_at": string,"created_by": string | null,"id": string,"is_active": boolean,"name": string,"notes": string | null,"program_id": string | null,"season": string | null,"sort_order": number,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_id": string,"age_group"?: string | null,"competition"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"notes"?: string | null,"program_id"?: string | null,"season"?: string | null,"sort_order"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "activity_id"?: string,"age_group"?: string | null,"competition"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"notes"?: string | null,"program_id"?: string | null,"season"?: string | null,"sort_order"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "teams_activity_id_fkey"
      columns: ["activity_id"]
isOneToOne: false
      referencedRelation: "activities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "teams_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "remove_gallery_item":
{ Args: { "p_gallery_id": string,"p_media_id": string }; Returns: undefined
                           },
"save_gallery_item":
{ Args: { "p_alt_text": string,"p_caption": string,"p_gallery_id": string,"p_media_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "activity_category": "desporto"|"cultura"|"outro","audit_action": "insert"|"update"|"delete"|"publish"|"unpublish"|"role_change","contact_kind": "email"|"phone"|"address"|"social"|"hours"|"other","content_status": "draft"|"published"|"archived","match_venue": "casa"|"fora"|"neutro","message_status": "novo"|"lido"|"respondido"|"arquivado","message_subject": "geral"|"socio"|"parceria"|"atividade","operating_status": "ativa"|"planeada"|"suspensa"|"inativa"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "activity_category": ["desporto", "cultura", "outro"],"audit_action": ["insert", "update", "delete", "publish", "unpublish", "role_change"],"contact_kind": ["email", "phone", "address", "social", "hours", "other"],"content_status": ["draft", "published", "archived"],"match_venue": ["casa", "fora", "neutro"],"message_status": ["novo", "lido", "respondido", "arquivado"],"message_subject": ["geral", "socio", "parceria", "atividade"],"operating_status": ["ativa", "planeada", "suspensa", "inativa"]
          }
        }
} as const
