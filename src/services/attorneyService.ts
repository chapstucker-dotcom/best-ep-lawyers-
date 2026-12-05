import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { AttorneyProfile, AttorneyProfileInput } from '@/data/attorneyTypes';
import { getPlanRules } from '@/config/planRules';
import { getOwnEffectiveMembership } from '@/services/firmService';

export const attorneyService = {
  async getAttorneysByFirm(firmId: string): Promise<AttorneyProfile[]> {
    if (!isSupabaseConfigured) return [];

    const { data, error } = await supabase
      .rpc('epbl_get_public_attorneys', {
        p_firm_id: firmId,
      })
      .order('display_order', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: true, nullsFirst: false })
      .order('id', { ascending: true });

    if (error) throw error;
    return (data ?? []) as AttorneyProfile[];
  },

  async getAllAttorneysByFirm(firmId: string): Promise<AttorneyProfile[]> {
    if (!isSupabaseConfigured) return [];

    const { data, error } = await supabase
      .from('attorney_profiles')
      .select('*')
      .eq('firm_id', firmId)
      .order('display_order', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async getAttorneyById(id: string): Promise<AttorneyProfile | null> {
    if (!isSupabaseConfigured) return null;

    const { data, error } = await supabase
      .rpc('epbl_get_public_attorney', {
        p_attorney_id: id,
      })
      .maybeSingle();

    if (error) throw error;
    return (data ?? null) as AttorneyProfile | null;
  },

  async createAttorney(
    firmId: string,
    attorney: AttorneyProfileInput
  ): Promise<AttorneyProfile> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured');
    }

    const planName =
      await getOwnEffectiveMembership(firmId);

    const planRules =
      getPlanRules(planName);

    const attorneyLimit =
      planRules.attorneyLimit;

    if (attorneyLimit === 0) {
      throw new Error(
        `${planRules.displayName} does not include attorney profiles. Upgrade your plan to add attorneys.`
      );
    }

    const { count, error: countError } = await supabase
      .from('attorney_profiles')
      .select('id', {
        count: 'exact',
        head: true,
      })
      .eq('firm_id', firmId);

    if (countError) {
      throw countError;
    }

    if (count === null) {
      throw new Error('Attorney capacity could not be verified');
    }

    const currentCount = count;

    if (currentCount >= attorneyLimit) {
      throw new Error(
        `${planRules.displayName} includes up to ${attorneyLimit} attorney profiles. Delete an existing profile or upgrade your plan before adding another.`
      );
    }

    const { data, error } = await supabase
      .from('attorney_profiles')
      .insert([
        {
          ...attorney,
          firm_id: firmId,
        },
      ])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateAttorney(
    id: string,
    attorney: Partial<AttorneyProfileInput>
  ): Promise<AttorneyProfile> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured');
    }

    const { data, error } = await supabase
      .from('attorney_profiles')
      .update(attorney)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteAttorney(id: string): Promise<void> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured');
    }

    const { error } = await supabase
      .from('attorney_profiles')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async uploadPhoto(
    firmId: string,
    file: File
  ): Promise<string> {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase is not configured');
    }

    if (
      !firmId ||
      firmId.includes('/') ||
      firmId.includes('\\') ||
      firmId === '.' ||
      firmId === '..'
    ) {
      throw new Error('Invalid firm profile identifier');
    }

    const allowedTypes: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };

    const extension = allowedTypes[file.type];

    if (!extension) {
      throw new Error(
        'Upload a JPG, PNG, or WebP image.'
      );
    }

    if (
      file.size <= 0 ||
      file.size > 5 * 1024 * 1024
    ) {
      throw new Error(
        'Attorney photos must be non-empty and no larger than 5 MB.'
      );
    }

    const membership =
      await getOwnEffectiveMembership(firmId);

    const rules = getPlanRules(membership);

    if (rules.attorneyLimit <= 0) {
      throw new Error(
        'A verified paid membership is required to upload attorney photos.'
      );
    }

    const fileName =
      `${crypto.randomUUID()}.${extension}`;

    const filePath =
      `${firmId}/${fileName}`;

    const { error: uploadError } =
      await supabase.storage
        .from('attorney-photos')
        .upload(filePath, file, {
          contentType: file.type,
          cacheControl: '3600',
          upsert: false,
        });

    if (uploadError) {
      throw new Error(
        uploadError.message ||
        'Attorney photo upload failed.'
      );
    }

    const { data } =
      supabase.storage
        .from('attorney-photos')
        .getPublicUrl(filePath);

    return data.publicUrl;
  },
};