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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      albums: {
        Row: {
          channel_id: string | null
          cover_photo_id: string | null
          cover_photo_url: string | null
          created_at: string
          description: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          channel_id?: string | null
          cover_photo_id?: string | null
          cover_photo_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          channel_id?: string | null
          cover_photo_id?: string | null
          cover_photo_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "albums_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "albums_cover_photo_id_fkey"
            columns: ["cover_photo_id"]
            isOneToOne: false
            referencedRelation: "photos"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_collaborators: {
        Row: {
          channel_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          channel_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_collaborators_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_collaborators_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      channel_collaborators_display: {
        Row: {
          channel_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          channel_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_collaborators_display_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_follows: {
        Row: {
          channel_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          channel_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_follows_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_groups: {
        Row: {
          avatar_url: string | null
          banner_url: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          spatial_text: string | null
          spatial_url: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          banner_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          spatial_text?: string | null
          spatial_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          banner_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          spatial_text?: string | null
          spatial_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      channel_messages: {
        Row: {
          channel_id: string
          created_at: string
          id: string
          message: string
          sender_id: string | null
          sender_name: string
        }
        Insert: {
          channel_id: string
          created_at?: string
          id?: string
          message: string
          sender_id?: string | null
          sender_name: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          id?: string
          message?: string
          sender_id?: string | null
          sender_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      channels: {
        Row: {
          allow_advertising: boolean | null
          allow_feed_interactions: boolean | null
          allow_user_posts: boolean | null
          allow_user_uploads: boolean | null
          avatar_url: string | null
          banner_url: string | null
          created_at: string
          description: string | null
          group_name: string
          id: string
          name: string
          show_on_profile: boolean | null
          spatial_text: string | null
          spatial_url: string | null
          subscription_fee_cents: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          allow_advertising?: boolean | null
          allow_feed_interactions?: boolean | null
          allow_user_posts?: boolean | null
          allow_user_uploads?: boolean | null
          avatar_url?: string | null
          banner_url?: string | null
          created_at?: string
          description?: string | null
          group_name: string
          id?: string
          name: string
          show_on_profile?: boolean | null
          spatial_text?: string | null
          spatial_url?: string | null
          subscription_fee_cents?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_advertising?: boolean | null
          allow_feed_interactions?: boolean | null
          allow_user_posts?: boolean | null
          allow_user_uploads?: boolean | null
          avatar_url?: string | null
          banner_url?: string | null
          created_at?: string
          description?: string | null
          group_name?: string
          id?: string
          name?: string
          show_on_profile?: boolean | null
          spatial_text?: string | null
          spatial_url?: string | null
          subscription_fee_cents?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      connections: {
        Row: {
          created_at: string
          id: string
          message: string | null
          recipient_id: string
          requester_id: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          recipient_id: string
          requester_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          recipient_id?: string
          requester_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          last_message_id: string | null
          participant_1: string
          participant_2: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          last_message_id?: string | null
          participant_1: string
          participant_2: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          last_message_id?: string | null
          participant_1?: string
          participant_2?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_last_message_fkey"
            columns: ["last_message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_preference_groups: {
        Row: {
          created_at: string
          id: string
          name: string
          preferences: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          preferences: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          preferences?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      hotspots: {
        Row: {
          author_id: string
          color: string | null
          content_type: string
          created_at: string
          description: string | null
          id: string
          is_360: boolean | null
          lat: number
          link_profile: boolean | null
          lng: number
          media_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          author_id: string
          color?: string | null
          content_type?: string
          created_at?: string
          description?: string | null
          id?: string
          is_360?: boolean | null
          lat: number
          link_profile?: boolean | null
          lng: number
          media_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          color?: string | null
          content_type?: string
          created_at?: string
          description?: string | null
          id?: string
          is_360?: boolean | null
          lat?: number
          link_profile?: boolean | null
          lng?: number
          media_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      live_streams: {
        Row: {
          author_id: string
          category: string | null
          created_at: string
          description: string | null
          ended_at: string | null
          id: string
          keep_after_end: boolean | null
          pay_per_view: boolean | null
          price_cents: number | null
          scheduled_at: string | null
          show_on_watch: boolean | null
          started_at: string | null
          status: string
          stream_key: string
          subscription_required: boolean | null
          tags: string[] | null
          title: string
          updated_at: string
          viewer_count: number | null
          visibility: string
        }
        Insert: {
          author_id: string
          category?: string | null
          created_at?: string
          description?: string | null
          ended_at?: string | null
          id?: string
          keep_after_end?: boolean | null
          pay_per_view?: boolean | null
          price_cents?: number | null
          scheduled_at?: string | null
          show_on_watch?: boolean | null
          started_at?: string | null
          status?: string
          stream_key?: string
          subscription_required?: boolean | null
          tags?: string[] | null
          title: string
          updated_at?: string
          viewer_count?: number | null
          visibility?: string
        }
        Update: {
          author_id?: string
          category?: string | null
          created_at?: string
          description?: string | null
          ended_at?: string | null
          id?: string
          keep_after_end?: boolean | null
          pay_per_view?: boolean | null
          price_cents?: number | null
          scheduled_at?: string | null
          show_on_watch?: boolean | null
          started_at?: string | null
          status?: string
          stream_key?: string
          subscription_required?: boolean | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          viewer_count?: number | null
          visibility?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          message_type: string
          read_at: string | null
          recipient_id: string
          sender_id: string
          updated_at: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          message_type?: string
          read_at?: string | null
          recipient_id: string
          sender_id: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          message_type?: string
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      music_remixes: {
        Row: {
          created_at: string
          id: string
          original_post_id: string
          remix_url: string
          title: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          original_post_id: string
          remix_url: string
          title?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          original_post_id?: string
          remix_url?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "music_remixes_original_post_id_fkey"
            columns: ["original_post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string | null
          read: boolean
          related_item_id: string | null
          related_user_id: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean
          related_item_id?: string | null
          related_user_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean
          related_item_id?: string | null
          related_user_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      photos: {
        Row: {
          album_id: string
          caption: string | null
          created_at: string
          display_order: number | null
          id: string
          photo_url: string
          tagged_channel_ids: string[] | null
          tagged_user_ids: string[] | null
          updated_at: string
        }
        Insert: {
          album_id: string
          caption?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          photo_url: string
          tagged_channel_ids?: string[] | null
          tagged_user_ids?: string[] | null
          updated_at?: string
        }
        Update: {
          album_id?: string
          caption?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          photo_url?: string
          tagged_channel_ids?: string[] | null
          tagged_user_ids?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "photos_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          ai_generated: boolean | null
          album_id: string | null
          allow_advertising: boolean | null
          author_id: string
          body: string | null
          category: string | null
          channel_id: string | null
          comment_count: number | null
          content_type: string | null
          created_at: string
          display_order: number | null
          duration_seconds: number | null
          embed_url: string | null
          featured: boolean | null
          featured_only: boolean | null
          id: string
          is_360: boolean | null
          like_count: number | null
          media_url: string | null
          mute_original_audio: boolean | null
          post_to_channel_content: boolean | null
          post_to_channel_feed: boolean | null
          post_to_platform_feed: boolean | null
          post_to_watch: boolean | null
          price_cents: number | null
          published_at: string | null
          scheduled_at: string | null
          soundtrack_url: string | null
          subscription_required: boolean | null
          tags: string[] | null
          thumbnail_url: string | null
          title: string | null
          type: string
          updated_at: string
          uploaded_from: string | null
          visibility: string
        }
        Insert: {
          ai_generated?: boolean | null
          album_id?: string | null
          allow_advertising?: boolean | null
          author_id: string
          body?: string | null
          category?: string | null
          channel_id?: string | null
          comment_count?: number | null
          content_type?: string | null
          created_at?: string
          display_order?: number | null
          duration_seconds?: number | null
          embed_url?: string | null
          featured?: boolean | null
          featured_only?: boolean | null
          id?: string
          is_360?: boolean | null
          like_count?: number | null
          media_url?: string | null
          mute_original_audio?: boolean | null
          post_to_channel_content?: boolean | null
          post_to_channel_feed?: boolean | null
          post_to_platform_feed?: boolean | null
          post_to_watch?: boolean | null
          price_cents?: number | null
          published_at?: string | null
          scheduled_at?: string | null
          soundtrack_url?: string | null
          subscription_required?: boolean | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string | null
          type: string
          updated_at?: string
          uploaded_from?: string | null
          visibility?: string
        }
        Update: {
          ai_generated?: boolean | null
          album_id?: string | null
          allow_advertising?: boolean | null
          author_id?: string
          body?: string | null
          category?: string | null
          channel_id?: string | null
          comment_count?: number | null
          content_type?: string | null
          created_at?: string
          display_order?: number | null
          duration_seconds?: number | null
          embed_url?: string | null
          featured?: boolean | null
          featured_only?: boolean | null
          id?: string
          is_360?: boolean | null
          like_count?: number | null
          media_url?: string | null
          mute_original_audio?: boolean | null
          post_to_channel_content?: boolean | null
          post_to_channel_feed?: boolean | null
          post_to_platform_feed?: boolean | null
          post_to_watch?: boolean | null
          price_cents?: number | null
          published_at?: string | null
          scheduled_at?: string | null
          soundtrack_url?: string | null
          subscription_required?: boolean | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string | null
          type?: string
          updated_at?: string
          uploaded_from?: string | null
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "posts_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          banner_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          handle: string
          id: string
          is_verified: boolean | null
          location: string | null
          updated_at: string
          user_id: string
          website_url: string | null
        }
        Insert: {
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          handle: string
          id?: string
          is_verified?: boolean | null
          location?: string | null
          updated_at?: string
          user_id: string
          website_url?: string | null
        }
        Update: {
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          handle?: string
          id?: string
          is_verified?: boolean | null
          location?: string | null
          updated_at?: string
          user_id?: string
          website_url?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          created_at: string
          id: string
          setting_key: string
          setting_value: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          setting_key: string
          setting_value?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          setting_key?: string
          setting_value?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      stream_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          stream_id: string
          user_id: string | null
          username: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          stream_id: string
          user_id?: string | null
          username: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          stream_id?: string
          user_id?: string | null
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "stream_messages_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "live_streams"
            referencedColumns: ["id"]
          },
        ]
      }
      user_bank_details: {
        Row: {
          account_holder_name: string
          account_number: string
          bank_name: string | null
          created_at: string | null
          id: string
          sort_code: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          account_holder_name: string
          account_number: string
          bank_name?: string | null
          created_at?: string | null
          id?: string
          sort_code: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          account_holder_name?: string
          account_number?: string
          bank_name?: string | null
          created_at?: string | null
          id?: string
          sort_code?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      watch_parties: {
        Row: {
          created_at: string
          host_id: string
          id: string
          is_active: boolean
          title: string
          updated_at: string
          video_id: string | null
          video_url: string
        }
        Insert: {
          created_at?: string
          host_id: string
          id?: string
          is_active?: boolean
          title: string
          updated_at?: string
          video_id?: string | null
          video_url: string
        }
        Update: {
          created_at?: string
          host_id?: string
          id?: string
          is_active?: boolean
          title?: string
          updated_at?: string
          video_id?: string | null
          video_url?: string
        }
        Relationships: []
      }
      watch_party_participants: {
        Row: {
          id: string
          is_active: boolean
          joined_at: string
          party_id: string
          user_id: string
        }
        Insert: {
          id?: string
          is_active?: boolean
          joined_at?: string
          party_id: string
          user_id: string
        }
        Update: {
          id?: string
          is_active?: boolean
          joined_at?: string
          party_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "watch_party_participants_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: false
            referencedRelation: "watch_parties"
            referencedColumns: ["id"]
          },
        ]
      }
      watch_party_state: {
        Row: {
          id: string
          is_playing: boolean
          last_updated: string
          party_id: string
          playback_time: number
          updated_by: string
        }
        Insert: {
          id?: string
          is_playing?: boolean
          last_updated?: string
          party_id: string
          playback_time?: number
          updated_by: string
        }
        Update: {
          id?: string
          is_playing?: boolean
          last_updated?: string
          party_id?: string
          playback_time?: number
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "watch_party_state_party_id_fkey"
            columns: ["party_id"]
            isOneToOne: true
            referencedRelation: "watch_parties"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_delete_user: { Args: { target_user_id: string }; Returns: boolean }
      admin_update_user_email: {
        Args: { new_email: string; target_user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_channel_admin: {
        Args: { _channel_id: string; _user_id: string }
        Returns: boolean
      }
      is_watch_party_participant: {
        Args: { _party_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
