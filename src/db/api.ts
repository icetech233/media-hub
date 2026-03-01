import { supabase } from './supabase';
import type { Category, Asset, Tag, Profile, AssetType } from '../types/types';

/**
 * Categories API
 */
export const categoriesApi = {
  async list(): Promise<Category[]> {
    const { data, error } = await supabase
      .from('categories')
      .select('*, assets(id)')
      .order('sort_order', { ascending: true });
    
    if (error) throw error;
    
    return (data || []).map(cat => ({
      ...cat,
      asset_count: (cat.assets as any[])?.length || 0
    })) as Category[];
  },

  async create(category: Omit<Category, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('categories')
      .insert(category)
      .select()
      .maybeSingle();
    
    if (error) throw error;
    return data as Category;
  },

  async update(id: string, category: Partial<Category>) {
    const { data, error } = await supabase
      .from('categories')
      .update(category)
      .eq('id', id)
      .select()
      .maybeSingle();
    
    if (error) throw error;
    return data as Category;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('categories')
      .delete()
      .match({ id });
    
    if (error) throw error;
  }
};

/**
 * Assets API
 */
export const assetsApi = {
  async list(filters?: { 
    type?: AssetType; 
    categoryId?: string; 
    search?: string; 
    tags?: string[];
    limit?: number;
    offset?: number;
  }) {
    let query = supabase
      .from('assets')
      .select('*, category:categories(*), tags:asset_tags(tag:tags(*))', { count: 'exact' });

    if (filters?.type) {
      query = query.eq('type', filters.type);
    }
    if (filters?.categoryId) {
      query = query.eq('category_id', filters.categoryId);
    }
    if (filters?.search) {
      query = query.ilike('name', `%${filters.search}%`);
    }
    
    // 标签过滤 (较为复杂，通常建议在前端过滤或使用 RPC)
    // 这里简单实现按名称排序
    query = query.order('created_at', { ascending: false });

    if (filters?.limit) {
      const from = filters.offset || 0;
      const to = from + filters.limit - 1;
      query = query.range(from, to);
    }

    const { data, error, count } = await query;
    
    if (error) throw error;

    const formattedData = (data || []).map(asset => ({
      ...asset,
      tags: (asset.tags as any[])?.map(t => t.tag) || []
    })) as Asset[];

    return { data: formattedData, count };
  },

  async create(asset: Omit<Asset, 'id' | 'created_at' | 'category' | 'tags'>, tags?: string[]) {
    // 1. 插入资产
    const { data: assetData, error: assetError } = await supabase
      .from('assets')
      .insert(asset)
      .select()
      .maybeSingle();
    
    if (assetError) throw assetError;
    const newAsset = assetData as Asset;

    // 2. 处理标签
    if (tags && tags.length > 0) {
      await this.attachTags(newAsset.id, tags);
    }

    return newAsset;
  },

  async update(id: string, asset: Partial<Asset>, tags?: string[]) {
    const { data, error } = await supabase
      .from('assets')
      .update(asset)
      .eq('id', id)
      .select()
      .maybeSingle();
    
    if (error) throw error;

    if (tags) {
      // 重新绑定标签
      await supabase.from('asset_tags').delete().eq('asset_id', id);
      await this.attachTags(id, tags);
    }

    return data as Asset;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('assets')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async attachTags(assetId: string, tagNames: string[]) {
    for (const name of tagNames) {
      // 查找或创建标签
      let { data: tagData } = await supabase
        .from('tags')
        .select()
        .eq('name', name)
        .maybeSingle();
      
      if (!tagData) {
        const { data: newTag } = await supabase
          .from('tags')
          .insert({ name })
          .select()
          .maybeSingle();
        tagData = newTag;
      }

      if (tagData) {
        await supabase.from('asset_tags').insert({
          asset_id: assetId,
          tag_id: tagData.id
        });
      }
    }
  }
};

/**
 * Tags API
 */
export const tagsApi = {
  async list() {
    const { data, error } = await supabase
      .from('tags')
      .select('*')
      .order('name');
    
    if (error) throw error;
    return data as Tag[];
  }
};

/**
 * Profiles API
 */
export const profilesApi = {
  async get(id: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    
    if (error) throw error;
    return data as Profile;
  }
};
