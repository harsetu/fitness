import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export interface TestimonialRow {
  id: string;
  name: string;
  result: string | null;
  text: string;
  rating: number;
  video_url: string | null;
  is_published: boolean;
}

export interface TransformationRow {
  id: string;
  before_url: string;
  after_url: string;
  caption: string | null;
}

export interface SiteSettings {
  youtube_url: string | null;
  instagram_url: string | null;
  whatsapp_number: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  price_gym: number | null;
  price_home: number | null;
  price_online: number | null;
}

export function useTestimonials() {
  const [rows, setRows] = useState<TestimonialRow[] | null>(null);
  useEffect(() => {
    supabase
      .from('testimonials')
      .select('*')
      .order('sort_order')
      .then(({ data }) => setRows((data as TestimonialRow[]) ?? []));
  }, []);
  return rows;
}

export function useTransformations() {
  const [rows, setRows] = useState<TransformationRow[] | null>(null);
  useEffect(() => {
    supabase
      .from('transformations')
      .select('*')
      .order('sort_order')
      .then(({ data }) => setRows((data as TransformationRow[]) ?? []));
  }, []);
  return rows;
}

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  useEffect(() => {
    supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => setSettings(data as SiteSettings | null));
  }, []);
  return settings;
}
